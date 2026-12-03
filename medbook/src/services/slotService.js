const { withTransaction } = require("../db/pool");
const config = require("../config");
const slotRepository = require("../repositories/slotRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const waitlistRepository = require("../repositories/waitlistRepository");
const offerRepository = require("../repositories/offerRepository");
const slotEventRepository = require("../repositories/slotEventRepository");
const notificationRepository = require("../repositories/notificationRepository");
const { signalWork } = require("../events/waitlistBus");
const { renderMessage } = require("../utils/notificationTemplates");
const { toInt, required } = require("../utils/validate");
const { httpError } = require("../errors");

function normalizeStatus(status) {
  if (!status) return undefined;
  if (!["available", "booked"].includes(status)) {
    throw httpError(400, "Trạng thái slot không hợp lệ");
  }
  return status;
}

async function listManageableSlots({ date }) {
  return slotRepository.listAllUpcoming({ date });
}

async function createSlot({ doctorId, date, startTime, endTime }) {
  return slotRepository.createSlot({
    doctorId: toInt(required(doctorId, "doctorId")),
    date: required(date, "date"),
    startTime: required(startTime, "startTime"),
    endTime: required(endTime, "endTime"),
    status: "available",
  });
}

/**
 * HT-API-11. Giao dịch + khóa slot (đóng HT-GAP-10). Thông báo / mã lỗi cũ giữ nguyên (HT-BR-15, 16).
 * Slot đang giữ cho danh sách chờ (có vòng `open`, BR-27): chặn ⇒ hủy đề xuất, dừng vòng;
 * mở lại / đổi giờ ⇒ 409. Mở lại slot bị chặn ⇒ như hủy lịch (BR-09 b, AD-06).
 */
async function updateSlot({ id, startTime, endTime, status }) {
  const slotId = toInt(id);
  const normalizedStatus = normalizeStatus(status);
  let signal = false;

  await withTransaction(async (client) => {
    const slot = slotId ? await slotRepository.findForUpdateWithContext(client, slotId) : null;
    if (!slot) throw httpError(404, "Không tìm thấy khung giờ");

    const round = await offerRepository.findOpenRoundForUpdate(client, slot.id);
    if (round) {
      if (startTime || endTime || normalizedStatus === "available") {
        throw httpError(409, "Khung giờ đang được giữ cho danh sách chờ");
      }
      if (normalizedStatus === "booked") await stopRound(client, slot, round.id);
      return;
    }

    if (normalizedStatus === "available") {
      // Mở lại slot đang có lịch hẹn sẽ khiến slots.status lệch với appointments,
      // và người đặt tiếp theo va vào unique index rồi nhận lỗi 500 khó hiểu.
      const active = await appointmentRepository.countActiveBySlot(slot.id, client);
      if (active > 0) {
        throw httpError(409, "Không thể mở lại khung giờ đang có lịch hẹn");
      }
    }

    const reopening = normalizedStatus === "available" && slot.status === "booked";
    if (!reopening || !config.waitlistEngineEnabled) {
      await slotRepository.updateTimesAndStatus(client, {
        id: slot.id,
        startTime,
        endTime,
        status: normalizedStatus,
      });
      return;
    }

    const hold = await waitlistRepository.hasWaitingInSpecialization(client, slot.specializationId);
    const newRound = hold ? await offerRepository.openRound(client, slot.id) : null;
    await slotRepository.updateTimesAndStatus(client, {
      id: slot.id,
      startTime,
      endTime,
      status: hold ? "booked" : "available",
    });
    await slotEventRepository.insert(client, {
      slotId: slot.id,
      source: "slot_reopened",
      roundId: newRound ? newRound.id : null,
    });
    signal = true;
  });

  if (signal) signalWork();
  return slotRepository.findDetailedById(slotId);
}

/** BR-27: staff chặn slot đang giữ — đề xuất đang chờ bị hủy, vòng dừng, slot vẫn `booked`. */
async function stopRound(client, slot, roundId) {
  const cancelled = await offerRepository.cancelPendingInRound(client, roundId, "slot_unavailable");
  for (const offer of cancelled) {
    await notificationRepository.notifyPatient(client, offer.patientId, {
      type: "offer_cancelled",
      message: renderMessage("offer_cancelled", slot),
      offerId: offer.id,
      slotId: slot.id,
    });
  }
  await offerRepository.endRound(client, roundId, "stopped");
}

module.exports = { listManageableSlots, createSlot, updateSlot };
