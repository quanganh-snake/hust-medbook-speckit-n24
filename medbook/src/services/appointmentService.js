const { getClient } = require("../db/pool");
const config = require("../config");
const appointmentRepository = require("../repositories/appointmentRepository");
const slotRepository = require("../repositories/slotRepository");
const waitlistRepository = require("../repositories/waitlistRepository");
const offerRepository = require("../repositories/offerRepository");
const slotEventRepository = require("../repositories/slotEventRepository");
const { signalWork } = require("../events/waitlistBus");
const { toInt, required } = require("../utils/validate");
const { httpError } = require("../errors");

async function bookAppointment({ slotId, patientId, type }) {
  const normalizedSlotId = toInt(required(slotId, "slotId"));
  const normalizedType = type === "online" ? "online" : "in_person";

  const client = await getClient();
  let appointmentId;
  try {
    await client.query("begin");
    const slot = await slotRepository.findForUpdate(client, normalizedSlotId);
    if (!slot) throw httpError(404, "Không tìm thấy khung giờ");
    if (slot.status !== "available") throw httpError(409, "Khung giờ đã được đặt");

    await slotRepository.updateStatus(client, normalizedSlotId, "booked");
    const appointment = await appointmentRepository.create(client, {
      patientId,
      slotId: normalizedSlotId,
      type: normalizedType,
    });
    await client.query("commit");
    appointmentId = appointment.id;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }

  return appointmentRepository.findDetailedById(appointmentId);
}

async function listMyAppointments(patientId) {
  return appointmentRepository.listByPatient(patientId);
}

async function listAppointmentsForStaff({ date }) {
  return appointmentRepository.listForStaff({ date });
}

async function confirmAppointment(id) {
  const appointmentId = toInt(id);
  const updated = await appointmentRepository.confirmBooked(appointmentId);
  if (!updated) {
    throw httpError(409, "Chỉ xác nhận được lịch đang chờ xác nhận");
  }
  return appointmentRepository.findDetailedById(appointmentId);
}

async function cancelAppointment({ appointmentId, user }) {
  const id = toInt(appointmentId);

  const client = await getClient();
  let signal = false;
  try {
    await client.query("begin");
    const appointment = await appointmentRepository.findForUpdate(client, id);
    if (!appointment) throw httpError(404, "Không tìm thấy lịch hẹn");
    if (user.role === "patient" && appointment.patient_id !== user.patientId) {
      throw httpError(403, "Không đủ quyền");
    }
    if (appointment.status === "cancelled") {
      throw httpError(409, "Lịch hẹn đã bị hủy");
    }

    await appointmentRepository.updateStatus(client, id, "cancelled");
    if (config.waitlistEngineEnabled) {
      await releaseToWaitlist(client, appointment.slot_id);
      signal = true;
    } else {
      // RD-05 chế độ xả: hành vi cũ.
      await slotRepository.updateStatus(client, appointment.slot_id, "available");
    }
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }

  if (signal) signalWork();
  return appointmentRepository.findDetailedById(id);
}

/**
 * BR-09 a, AD-06 (research R-06): có người chờ cùng chuyên khoa ⇒ giữ slot và mở vòng ngay trong
 * giao dịch hủy, để đặt thường không chen vào trước người ưu tiên; không có ⇒ slot trống như cũ.
 * Cả hai trường hợp ghi sự kiện EV-01 cho Offer Engine.
 */
async function releaseToWaitlist(client, slotId) {
  const slot = await slotRepository.findForUpdateWithContext(client, slotId);
  const hold = await waitlistRepository.hasWaitingInSpecialization(client, slot.specializationId);
  const round = hold ? await offerRepository.openRound(client, slot.id) : null;
  await slotRepository.updateStatus(client, slot.id, hold ? "booked" : "available");
  await slotEventRepository.insert(client, {
    slotId: slot.id,
    source: "appointment_cancelled",
    roundId: round ? round.id : null,
  });
}

module.exports = {
  bookAppointment,
  listMyAppointments,
  listAppointmentsForStaff,
  confirmAppointment,
  cancelAppointment,
};
