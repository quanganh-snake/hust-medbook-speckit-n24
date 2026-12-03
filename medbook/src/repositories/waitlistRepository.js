const { query, queryWith } = require("../db/pool");

/** BR-11: thứ tự xét dùng chung cho danh sách staff (US-09) và bộ chọn ứng viên (offerRepository). */
const QUEUE_ORDER = "e.priority, e.joined_at, e.id";

function entrySelect(where = "") {
  return `
    select
      e.id,
      e.patient_id as "patientId",
      p.name as "patientName",
      e.specialization_id as "specializationId",
      sp.name as specialization,
      e.doctor_id as "doctorId",
      d.name as "doctorName",
      e.priority,
      to_char(e.preferred_from, 'YYYY-MM-DD') as "preferredFrom",
      to_char(e.preferred_to, 'YYYY-MM-DD') as "preferredTo",
      e.status,
      e.joined_at as "joinedAt"
    from waitlist_entries e
    join patients p on p.id = e.patient_id
    join specializations sp on sp.id = e.specialization_id
    left join doctors d on d.id = e.doctor_id
    ${where}
    order by ${QUEUE_ORDER}
  `;
}

async function findDetailedById(id) {
  const rows = await query(entrySelect("where e.id = $1"), [id]);
  return rows[0] || null;
}

async function listQueue({ specializationId, status }) {
  const params = [status];
  const filters = ["e.status = $1"];
  if (specializationId) {
    params.push(specializationId);
    filters.push(`e.specialization_id = $${params.length}`);
  }
  return query(entrySelect(`where ${filters.join(" and ")}`), params);
}

async function hasWaitingEntry(patientId, specializationId) {
  const rows = await query(
    `select 1 from waitlist_entries
     where patient_id = $1 and specialization_id = $2 and status = 'waiting'`,
    [patientId, specializationId],
  );
  return rows.length > 0;
}

/** AD-06: có ai đang chờ ở chuyên khoa của slot vừa trống không. */
async function hasWaitingInSpecialization(client, specializationId) {
  const rows = await queryWith(
    client,
    "select 1 from waitlist_entries where specialization_id = $1 and status = 'waiting' limit 1",
    [specializationId],
  );
  return rows.length > 0;
}

async function create({ patientId, specializationId, doctorId, priority, preferredFrom, preferredTo, createdBy }) {
  const rows = await query(
    `insert into waitlist_entries
       (patient_id, specialization_id, doctor_id, priority, preferred_from, preferred_to, created_by)
     values ($1, $2, $3, $4, $5, $6, $7)
     returning id`,
    [patientId, specializationId, doctorId, priority, preferredFrom, preferredTo, createdBy],
  );
  return rows[0];
}

async function findForUpdate(client, id) {
  const result = await client.query(
    `select id, patient_id as "patientId", specialization_id as "specializationId", priority, status
     from waitlist_entries where id = $1 for update`,
    [id],
  );
  return result.rows[0] || null;
}

async function updatePriority(client, { id, priority }) {
  const result = await client.query(
    "update waitlist_entries set priority = $2 where id = $1 and status = 'waiting' returning id",
    [id, priority],
  );
  return result.rows[0] || null;
}

async function insertPriorityChange(client, { entryId, oldPriority, newPriority, reason, changedBy }) {
  await client.query(
    `insert into priority_changes (entry_id, old_priority, new_priority, reason, changed_by)
     values ($1, $2, $3, $4, $5)`,
    [entryId, oldPriority, newPriority, reason, changedBy],
  );
}

/** Đóng mục chờ; chỉ thành công khi còn `waiting` (cập nhật có điều kiện). */
async function close(client, id, status) {
  const result = await client.query(
    `update waitlist_entries set status = $2, closed_at = now()
     where id = $1 and status = 'waiting' returning id`,
    [id, status],
  );
  return result.rows[0] || null;
}

/** US-13: nguồn dữ liệu cho mục chờ của bệnh nhân; service P2 sẽ bỏ trường priority. */
async function listByPatient(patientId) {
  return query(
    entrySelect("where e.patient_id = $1"),
    [patientId],
  );
}

/** US-08: lịch sử đề xuất và đổi ưu tiên của một mục chờ, mới nhất trước. */
async function history(entryId) {
  const [offers, priorityChanges] = await Promise.all([
    query(
      `select id, slot_id as "slotId", status, sent_at as "sentAt",
         expires_at as "expiresAt", ended_at as "endedAt", end_reason as "endReason"
       from offers where entry_id = $1 order by sent_at desc, id desc`,
      [entryId],
    ),
    query(
      `select id, old_priority as "oldPriority", new_priority as "newPriority",
         reason, changed_by as "changedBy", changed_at as "changedAt"
       from priority_changes where entry_id = $1 order by changed_at desc, id desc`,
      [entryId],
    ),
  ]);
  return { offers, priorityChanges };
}

module.exports = {
  QUEUE_ORDER,
  findDetailedById,
  listQueue,
  hasWaitingEntry,
  hasWaitingInSpecialization,
  create,
  findForUpdate,
  updatePriority,
  insertPriorityChange,
  close,
  listByPatient,
  history,
};
