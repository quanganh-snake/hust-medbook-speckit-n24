const { withTransaction } = require("../db/pool");
const waitlistRepository = require("../repositories/waitlistRepository");
const patientRepository = require("../repositories/patientRepository");
const doctorRepository = require("../repositories/doctorRepository");
const appointmentRepository = require("../repositories/appointmentRepository");
const { toInt, required } = require("../utils/validate");
const { httpError } = require("../errors");

const PRIORITIES = [1, 2, 3]; // 1 Khẩn, 2 Cao, 3 Thường (BR-04)
const ENTRY_STATUSES = ["waiting", "scheduled", "left", "removed", "expired"];
const DUPLICATE_ENTRY = "Bệnh nhân đã có mục chờ ở chuyên khoa này";

function parsePriority(value) {
  const priority = Number(required(value, "mức ưu tiên"));
  if (!PRIORITIES.includes(priority)) throw httpError(400, "Mức ưu tiên không hợp lệ");
  return priority;
}

function parseDate(value) {
  if (value === undefined || value === null || value === "") return null;
  const text = String(value);
  const valid =
    /^\d{4}-\d{2}-\d{2}$/.test(text) &&
    !Number.isNaN(Date.parse(`${text}T00:00:00Z`)) &&
    new Date(`${text}T00:00:00Z`).toISOString().slice(0, 10) === text;
  if (!valid) throw httpError(400, "Khoảng ngày không hợp lệ");
  return text;
}

/** Hôm nay theo giờ Việt Nam (UTC+7, không có giờ mùa hè) — BR-23. */
function vietnamToday() {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

async function listPatients() {
  return patientRepository.list();
}

async function listEntries({ specializationId, status }) {
  const wanted = status || "waiting";
  if (!ENTRY_STATUSES.includes(wanted)) throw httpError(400, "Trạng thái mục chờ không hợp lệ");
  return waitlistRepository.listQueue({
    specializationId: toInt(specializationId),
    status: wanted,
  });
}

/** US-01 — BR-04, BR-06, BR-07. */
async function createEntry(body, user) {
  const patientId = toInt(required(body.patientId, "bệnh nhân"));
  const specializationId = toInt(required(body.specializationId, "chuyên khoa"));
  const priority = parsePriority(body.priority);
  const preferredFrom = parseDate(body.preferredFrom);
  const preferredTo = parseDate(body.preferredTo);
  if (preferredFrom && preferredTo && preferredFrom > preferredTo) {
    throw httpError(400, "Khoảng ngày không hợp lệ");
  }
  if (preferredTo && preferredTo < vietnamToday()) {
    throw httpError(400, "Khoảng ngày không hợp lệ");
  }

  if (!patientId || !(await patientRepository.exists(patientId))) {
    throw httpError(404, "Không tìm thấy bệnh nhân");
  }
  if (!specializationId || !(await doctorRepository.specializationExists(specializationId))) {
    throw httpError(404, "Không tìm thấy chuyên khoa");
  }

  let doctorId = null;
  if (body.doctorId !== undefined && body.doctorId !== null && body.doctorId !== "") {
    doctorId = toInt(body.doctorId);
    const doctor = doctorId ? await doctorRepository.findById(doctorId) : null;
    if (!doctor || doctor.specializationId !== specializationId) {
      throw httpError(400, "Bác sĩ không thuộc chuyên khoa");
    }
  }

  if (await waitlistRepository.hasWaitingEntry(patientId, specializationId)) {
    throw httpError(409, DUPLICATE_ENTRY);
  }
  if (await appointmentRepository.countActiveInSpecialization(null, patientId, specializationId)) {
    throw httpError(409, "Bệnh nhân đang có lịch hẹn ở chuyên khoa này");
  }

  let created;
  try {
    created = await waitlistRepository.create({
      patientId,
      specializationId,
      doctorId,
      priority,
      preferredFrom,
      preferredTo,
      createdBy: user.id,
    });
  } catch (error) {
    // Hai yêu cầu đồng thời vượt qua bước kiểm tra: chỉ mục duy nhất quyết định (BR-06).
    if (error.code === "23505") throw httpError(409, DUPLICATE_ENTRY);
    throw error;
  }
  return waitlistRepository.findDetailedById(created.id);
}

/** US-05 — BR-05, BR-22, BR-24: đổi mức, bắt buộc lý do, giữ nguyên joined_at. */
async function changePriority(id, body, user) {
  const entryId = toInt(id);
  const priority = parsePriority(body.priority);
  const reason = String(body.reason ?? "").trim();
  if (!reason) throw httpError(400, "Thiếu lý do");

  await withTransaction(async (client) => {
    const entry = entryId ? await waitlistRepository.findForUpdate(client, entryId) : null;
    if (!entry) throw httpError(404, "Không tìm thấy mục chờ");
    if (entry.status !== "waiting") throw httpError(409, "Mục chờ không còn ở trạng thái chờ");

    await waitlistRepository.updatePriority(client, { id: entry.id, priority });
    await waitlistRepository.insertPriorityChange(client, {
      entryId: entry.id,
      oldPriority: entry.priority,
      newPriority: priority,
      reason,
      changedBy: user.id,
    });
  });
  return waitlistRepository.findDetailedById(entryId);
}

module.exports = { listPatients, listEntries, createEntry, changePriority };
