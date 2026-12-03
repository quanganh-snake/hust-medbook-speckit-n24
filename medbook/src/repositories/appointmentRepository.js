const { query, queryWith } = require("../db/pool");

function appointmentSelect(where = "") {
  return `
    select
      a.id,
      a.patient_id as "patientId",
      p.name as "patientName",
      p.phone as "patientPhone",
      a.slot_id as "slotId",
      a.status,
      a.type,
      to_char(a.created_at, 'YYYY-MM-DD HH24:MI') as "createdAt",
      s.doctor_id as "doctorId",
      d.name as "doctorName",
      sp.name as specialization,
      d.room,
      to_char(s.date, 'YYYY-MM-DD') as date,
      to_char(s.start_time, 'HH24:MI') as "startTime",
      to_char(s.end_time, 'HH24:MI') as "endTime"
    from appointments a
    join patients p on p.id = a.patient_id
    join slots s on s.id = a.slot_id
    join doctors d on d.id = s.doctor_id
    join specializations sp on sp.id = d.specialization_id
    ${where}
    order by s.date desc, s.start_time desc
  `;
}

async function findDetailedById(id) {
  const rows = await query(appointmentSelect("where a.id = $1"), [id]);
  return rows[0] || null;
}

async function listByPatient(patientId) {
  return query(appointmentSelect("where a.patient_id = $1"), [patientId]);
}

async function listForStaff({ date }) {
  const params = [];
  const filters = [];
  if (date) {
    params.push(date);
    filters.push(`s.date = $${params.length}`);
  }
  const where = filters.length ? `where ${filters.join(" and ")}` : "";
  return query(appointmentSelect(where), params);
}

async function create(client, { patientId, slotId, type }) {
  const result = await client.query(
    `insert into appointments (patient_id, slot_id, status, type)
     values ($1, $2, 'booked', $3)
     returning id`,
    [patientId, slotId, type],
  );
  return result.rows[0];
}

async function findForUpdate(client, id) {
  const result = await client.query(
    "select id, patient_id, slot_id, status from appointments where id = $1 for update",
    [id],
  );
  return result.rows[0] || null;
}

async function updateStatus(client, id, status) {
  await client.query("update appointments set status = $2 where id = $1", [id, status]);
}

async function countActiveBySlot(slotId, client = null) {
  const rows = await queryWith(
    client,
    `select count(*)::int as count from appointments
     where slot_id = $1 and status in ('booked', 'confirmed')`,
    [slotId],
  );
  return rows[0].count;
}

/** FR-008: lịch hoạt động cùng ngày, a.start < b.end và b.start < a.end (chạm mép không tính). */
async function countOverlapping(client, patientId, slotId) {
  const rows = await queryWith(
    client,
    `select count(*)::int as count
     from appointments a
     join slots x on x.id = a.slot_id
     join slots s on s.id = $2
     where a.patient_id = $1
       and a.status in ('booked', 'confirmed')
       and x.date = s.date
       and x.start_time < s.end_time
       and s.start_time < x.end_time`,
    [patientId, slotId],
  );
  return rows[0].count;
}

/** BR-07, BR-28: lịch hoạt động của bệnh nhân ở một chuyên khoa. */
async function countActiveInSpecialization(client, patientId, specializationId) {
  const rows = await queryWith(
    client,
    `select count(*)::int as count
     from appointments a
     join slots s on s.id = a.slot_id
     join doctors d on d.id = s.doctor_id
     where a.patient_id = $1
       and a.status in ('booked', 'confirmed')
       and d.specialization_id = $2`,
    [patientId, specializationId],
  );
  return rows[0].count;
}

/** BR-31: lịch của một bác sĩ — không trả số điện thoại bệnh nhân. */
async function listByDoctor(doctorId, date = null) {
  const params = [doctorId];
  const filters = ["s.doctor_id = $1"];
  if (date) {
    params.push(date);
    filters.push(`s.date = $${params.length}`);
  }
  return query(
    `select a.id, p.name as "patientName", to_char(s.date, 'YYYY-MM-DD') as date,
       to_char(s.start_time, 'HH24:MI') as "startTime", to_char(s.end_time, 'HH24:MI') as "endTime",
       a.type, a.status
     from appointments a
     join patients p on p.id = a.patient_id
     join slots s on s.id = a.slot_id
     where ${filters.join(" and ")}
     order by s.date, s.start_time`,
    params,
  );
}

async function confirmBooked(id) {
  const rows = await query(
    "update appointments set status = 'confirmed' where id = $1 and status = 'booked' returning id",
    [id],
  );
  return rows[0] || null;
}

module.exports = {
  appointmentSelect,
  findDetailedById,
  listByPatient,
  listForStaff,
  create,
  findForUpdate,
  updateStatus,
  countActiveBySlot,
  confirmBooked,
  countOverlapping,
  countActiveInSpecialization,
  listByDoctor,
};
