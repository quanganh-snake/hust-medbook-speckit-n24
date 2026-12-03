const { query } = require("../db/pool");

function slotSelect(where = "") {
  return `
    select
      s.id,
      s.doctor_id as "doctorId",
      d.name as "doctorName",
      d.title,
      d.room,
      sp.id as "specializationId",
      sp.name as specialization,
      to_char(s.date, 'YYYY-MM-DD') as date,
      to_char(s.start_time, 'HH24:MI') as "startTime",
      to_char(s.end_time, 'HH24:MI') as "endTime",
      s.status
    from slots s
    join doctors d on d.id = s.doctor_id
    join specializations sp on sp.id = d.specialization_id
    ${where}
    order by s.date, s.start_time, d.name
  `;
}

async function listAvailable() {
  return query(slotSelect("where s.status = 'available' and s.date >= current_date"));
}

async function listAllUpcoming({ date } = {}) {
  const params = [];
  let where = "where s.date >= current_date";
  if (date) {
    params.push(date);
    where += ` and s.date = $${params.length}`;
  }
  return query(slotSelect(where), params);
}

async function listAvailableByDoctor(doctorId, date) {
  const params = [doctorId];
  let where = "where s.doctor_id = $1 and s.status = 'available' and s.date >= current_date";
  if (date) {
    params.push(date);
    where += ` and s.date = $${params.length}`;
  }
  return query(slotSelect(where), params);
}

async function createSlot({ doctorId, date, startTime, endTime, status = "available" }) {
  const rows = await query(
    `insert into slots (doctor_id, date, start_time, end_time, status)
     values ($1, $2, $3, $4, $5)
     returning id`,
    [doctorId, date, startTime, endTime, status],
  );
  return findDetailedById(rows[0].id);
}

async function findDetailedById(id) {
  const rows = await query(slotSelect("where s.id = $1"), [id]);
  return rows[0] || null;
}

async function findForUpdate(client, slotId) {
  const result = await client.query(
    "select id, status from slots where id = $1 for update",
    [slotId],
  );
  return result.rows[0] || null;
}

async function updateStatus(client, slotId, status) {
  await client.query("update slots set status = $2 where id = $1", [slotId, status]);
}

/** BR-23, R-08: thời điểm bắt đầu slot theo giờ Việt Nam. */
const SLOT_START_AT = "((s.date + s.start_time) at time zone 'Asia/Ho_Chi_Minh')";

/** Khóa slot kèm ngữ cảnh mà engine / chấp nhận đề xuất cần (bác sĩ, chuyên khoa, giờ). */
async function findForUpdateWithContext(client, slotId) {
  const result = await client.query(
    `select
       s.id,
       s.status,
       s.doctor_id as "doctorId",
       d.name as "doctorName",
       d.specialization_id as "specializationId",
       to_char(s.date, 'YYYY-MM-DD') as date,
       to_char(s.start_time, 'HH24:MI') as "startTime",
       to_char(s.end_time, 'HH24:MI') as "endTime",
       ${SLOT_START_AT} as "startAt"
     from slots s
     join doctors d on d.id = s.doctor_id
     where s.id = $1
     for update of s`,
    [slotId],
  );
  return result.rows[0] || null;
}

/** BR-12: còn ít nhất `minutes` phút tới giờ khám. So với `now()` của CSDL. */
async function hasLeadTime(client, slotId, minutes) {
  const result = await client.query(
    `select ${SLOT_START_AT} >= now() + make_interval(mins => $2::int) as ok
     from slots s where s.id = $1`,
    [slotId, minutes],
  );
  return Boolean(result.rows[0] && result.rows[0].ok);
}

async function updateTimesAndStatus(client, { id, startTime, endTime, status }) {
  await client.query(
    `update slots
     set
       start_time = coalesce($2, start_time),
       end_time = coalesce($3, end_time),
       status = coalesce($4, status)
     where id = $1`,
    [id, startTime || null, endTime || null, status || null],
  );
}

async function updateSlot({ id, startTime, endTime, status }) {
  const rows = await query(
    `update slots
     set
       start_time = coalesce($2, start_time),
       end_time = coalesce($3, end_time),
       status = coalesce($4, status)
     where id = $1
     returning id`,
    [id, startTime || null, endTime || null, status || null],
  );
  return rows[0] ? findDetailedById(rows[0].id) : null;
}

module.exports = {
  slotSelect,
  listAvailable,
  listAllUpcoming,
  listAvailableByDoctor,
  createSlot,
  findDetailedById,
  findForUpdate,
  updateStatus,
  updateSlot,
  SLOT_START_AT,
  findForUpdateWithContext,
  hasLeadTime,
  updateTimesAndStatus,
};
