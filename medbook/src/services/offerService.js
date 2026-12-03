const { withTransaction } = require("../db/pool");
const offerRepository = require("../repositories/offerRepository");
const slotRepository = require("../repositories/slotRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const waitlistRepository = require("../repositories/waitlistRepository");
const notificationRepository = require("../repositories/notificationRepository");
const { signalWork } = require("../events/waitlistBus");
const { renderMessage } = require("../utils/notificationTemplates");
const { toInt } = require("../utils/validate");
const { httpError } = require("../errors");

const OFFER_STATUSES = ["pending", "accepted", "declined", "expired", "withdrawn", "cancelled"];
const APPOINTMENT_TYPES = ["in_person", "online"];
const NOT_FOUND = "Không tìm thấy đề xuất";
const EXPIRED = "Đề xuất đã hết hạn";
const INACTIVE = "Đề xuất không còn hiệu lực";

function parseStatus(status, fallback) {
  const value = status || fallback;
  if (value && !OFFER_STATUSES.includes(value)) throw httpError(400, "Trạng thái đề xuất không hợp lệ");
  return value;
}

/** API-07 (US-04). */
async function listForStaff({ status }) {
  return offerRepository.listForStaff(parseStatus(status, "pending"));
}

/** API-11 (US-10): chỉ đề xuất của chính bệnh nhân (BR-21). */
async function listMine(user, { status }) {
  return offerRepository.listByPatient(user.patientId, parseStatus(status, null));
}

/** Đề xuất của người khác trả 404 giống như không tồn tại — không lộ thông tin (AC-11.10). */
async function findOwnRef(id, user) {
  const offerId = toInt(id);
  const ref = offerId ? await offerRepository.findOfferRef(offerId) : null;
  if (!ref || ref.patientId !== user.patientId) throw httpError(404, NOT_FOUND);
  return ref;
}

/**
 * Khóa slot → đề xuất (research R-07) rồi kiểm tra trạng thái bằng đồng hồ CSDL.
 * Quá hạn mà sweeper chưa đánh dấu: đánh dấu `expired` ngay tại đây (BR-14, BR-17).
 * Trả về `{ slot, offer }` khi còn hiệu lực, hoặc `{ error }` — lỗi được ném SAU commit để giữ thay đổi.
 */
async function lockPendingOffer(client, ref) {
  const slot = await slotRepository.findForUpdateWithContext(client, ref.slotId);
  const offer = await offerRepository.findOfferForUpdate(client, ref.id);
  if (offer.status === "expired") return { error: EXPIRED };
  if (offer.status !== "pending") return { error: INACTIVE };
  if (offer.isExpired) {
    await offerRepository.endOffer(client, offer.id, "expired");
    await notificationRepository.notifyPatient(client, offer.patientId, {
      type: "offer_expired",
      message: renderMessage("offer_expired", slot),
      offerId: offer.id,
      slotId: slot.id,
    });
    return { error: EXPIRED, changed: true };
  }
  return { slot, offer };
}

/** API-12 (US-11) — BR-14, BR-16, BR-20, BR-21. */
async function accept(id, body, user) {
  const type = body.type;
  if (!APPOINTMENT_TYPES.includes(type)) throw httpError(400, "Hình thức khám không hợp lệ");
  const ref = await findOwnRef(id, user);

  const outcome = await withTransaction(async (client) => {
    const locked = await lockPendingOffer(client, ref);
    if (locked.error) return locked;
    const { slot, offer } = locked;

    if (await appointmentRepository.countOverlapping(client, offer.patientId, slot.id)) {
      await offerRepository.endOffer(client, offer.id, "cancelled", { endReason: "conflict" });
      await notificationRepository.notifyPatient(client, offer.patientId, {
        type: "offer_cancelled",
        message: renderMessage("offer_cancelled", slot),
        offerId: offer.id,
        slotId: slot.id,
      });
      return { error: "Bạn đã có lịch hẹn trùng giờ", changed: true };
    }

    // Slot đã `booked` từ lúc giữ; lịch mới đi vào luồng xác nhận cũ (HT-BR-10).
    const appointment = await appointmentRepository.create(client, {
      patientId: offer.patientId,
      slotId: slot.id,
      type,
    });
    await offerRepository.endOffer(client, offer.id, "accepted", { appointmentId: appointment.id });
    await waitlistRepository.close(client, offer.entryId, "scheduled");
    await offerRepository.endRound(client, offer.roundId, "filled");

    const filled = { type: "slot_filled", message: renderMessage("slot_filled", slot), offerId: offer.id, slotId: slot.id };
    await notificationRepository.notifyPatient(client, offer.patientId, {
      type: "offer_accepted",
      message: renderMessage("offer_accepted", slot),
      offerId: offer.id,
      slotId: slot.id,
    });
    await notificationRepository.notifyStaff(client, filled);
    await notificationRepository.notifyDoctor(client, slot.doctorId, filled);
    return { appointmentId: appointment.id };
  });

  if (outcome.changed) signalWork();
  if (outcome.error) throw httpError(409, outcome.error);
  return {
    offer: await offerRepository.findMyOffer(ref.id),
    appointment: await appointmentRepository.findDetailedById(outcome.appointmentId),
  };
}

/** API-13 (US-12) — BR-17: từ chối, giữ vị trí trong danh sách chờ, mời người tiếp theo. */
async function decline(id, user) {
  const ref = await findOwnRef(id, user);

  const outcome = await withTransaction(async (client) => {
    const locked = await lockPendingOffer(client, ref);
    if (locked.error) return locked;
    await offerRepository.endOffer(client, locked.offer.id, "declined");
    return { changed: true };
  });

  if (outcome.changed) signalWork();
  if (outcome.error) throw httpError(409, outcome.error);
  return offerRepository.findMyOffer(ref.id);
}

module.exports = { listForStaff, listMine, accept, decline };
