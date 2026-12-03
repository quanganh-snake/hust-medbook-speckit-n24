const { query } = require("../db/pool");
const { QUEUE_ORDER } = require("./waitlistRepository");
const { SLOT_START_AT } = require("./slotRepository");

/* ─────────────  Vòng mời  ───────────── */

async function openRound(client, slotId) {
  const result = await client.query(
    "insert into offer_rounds (slot_id) values ($1) returning id",
    [slotId],
  );
  return result.rows[0];
}

/** Gọi sau khi đã khóa slot (thứ tự khóa slot → vòng). */
async function findOpenRoundForUpdate(client, slotId) {
  const result = await client.query(
    "select id, slot_id as \"slotId\" from offer_rounds where slot_id = $1 and status = 'open' for update",
    [slotId],
  );
  return result.rows[0] || null;
}

async function endRound(client, roundId, status) {
  const result = await client.query(
    `update offer_rounds set status = $2, ended_at = now()
     where id = $1 and status = 'open' returning id`,
    [roundId, status],
  );
  return result.rows[0] || null;
}

async function hasPendingInRound(client, roundId) {
  const result = await client.query(
    "select 1 from offers where round_id = $1 and status = 'pending'",
    [roundId],
  );
  return result.rows.length > 0;
}

/** Slot có vòng `open` nhưng chưa có đề xuất `pending` — cần mời người tiếp theo (EV-04 việc 4). */
async function listSlotsNeedingOffer(limit = 20) {
  const rows = await query(
    `select r.slot_id as "slotId"
     from offer_rounds r
     where r.status = 'open'
       and not exists (select 1 from offers o where o.round_id = r.id and o.status = 'pending')
     order by r.id
     limit $1`,
    [limit],
  );
  return rows.map((row) => row.slotId);
}

/* ─────────────  Chọn ứng viên  ───────────── */

/**
 * BR-10 a–g, BR-11, BR-26, BR-28. `slot` từ slotRepository.findForUpdateWithContext.
 * Chồng giờ: cùng ngày và a.start < b.end và b.start < a.end (FR-008).
 * Người đã có đề xuất trong vòng này (từ chối / hết hạn / bị rút / xung đột) bị loại;
 * người đang giữ đề xuất `pending` ở slot khác bị bỏ qua (BR-13).
 */
async function findCandidate(client, slot, roundId) {
  const result = await client.query(
    `select e.id, e.patient_id as "patientId"
     from waitlist_entries e
     where e.status = 'waiting'
       and e.specialization_id = $1
       and (e.doctor_id is null or e.doctor_id = $2)
       and (e.preferred_from is null or e.preferred_from <= $3::date)
       and (e.preferred_to is null or e.preferred_to >= $3::date)
       and not exists (
         select 1 from appointments a
         join slots x on x.id = a.slot_id
         where a.patient_id = e.patient_id
           and a.status in ('booked', 'confirmed')
           and x.date = $3::date
           and x.start_time < $5::time
           and $4::time < x.end_time
       )
       and not exists (
         select 1 from appointments a
         join slots x on x.id = a.slot_id
         join doctors xd on xd.id = x.doctor_id
         where a.patient_id = e.patient_id
           and a.status in ('booked', 'confirmed')
           and xd.specialization_id = e.specialization_id
       )
       and not exists (
         select 1 from offers o
         where o.patient_id = e.patient_id and (o.round_id = $6 or o.status = 'pending')
       )
     order by ${QUEUE_ORDER}
     limit 1
     for update of e`,
    [slot.specializationId, slot.doctorId, slot.date, slot.startTime, slot.endTime, roundId],
  );
  return result.rows[0] || null;
}

/* ─────────────  Đề xuất  ───────────── */

/** BR-14: hạn = min(now + X, giờ bắt đầu slot). `deadline` là giờ Việt Nam để ghi vào thông báo. */
async function createOffer(client, { roundId, slotId, entryId, patientId, responseMinutes }) {
  const result = await client.query(
    `insert into offers (round_id, slot_id, entry_id, patient_id, expires_at)
     select $1, s.id, $3, $4, least(now() + make_interval(mins => $5::int), ${SLOT_START_AT})
     from slots s where s.id = $2
     returning id, expires_at as "expiresAt",
       to_char(expires_at at time zone 'Asia/Ho_Chi_Minh', 'HH24:MI DD/MM/YYYY') as deadline`,
    [roundId, slotId, entryId, patientId, responseMinutes],
  );
  return result.rows[0];
}

/** Đọc không khóa để biết slot cần khóa trước (thứ tự khóa slot → đề xuất, research R-07). */
async function findOfferRef(id) {
  const rows = await query(
    `select id, slot_id as "slotId", patient_id as "patientId" from offers where id = $1`,
    [id],
  );
  return rows[0] || null;
}

/** `isExpired` dùng đồng hồ CSDL — chấp nhận đúng lúc hết hạn vẫn bị từ chối (BR-14). */
async function findOfferForUpdate(client, id) {
  const result = await client.query(
    `select id, round_id as "roundId", slot_id as "slotId", entry_id as "entryId",
       patient_id as "patientId", status, expires_at <= now() as "isExpired"
     from offers where id = $1 for update`,
    [id],
  );
  return result.rows[0] || null;
}

/** Kết thúc một đề xuất đang chờ; không còn `pending` thì không đổi gì và trả null. */
async function endOffer(client, id, status, { endReason = null, appointmentId = null } = {}) {
  const result = await client.query(
    `update offers
     set status = $2, ended_at = now(), end_reason = $3, appointment_id = $4
     where id = $1 and status = 'pending'
     returning id, patient_id as "patientId"`,
    [id, status, endReason, appointmentId],
  );
  return result.rows[0] || null;
}

/** BR-27: slot đang giữ bị chặn ⇒ hủy đề xuất đang chờ của vòng. */
async function cancelPendingInRound(client, roundId, endReason) {
  const result = await client.query(
    `update offers
     set status = 'cancelled', ended_at = now(), end_reason = $2
     where round_id = $1 and status = 'pending'
     returning id, patient_id as "patientId"`,
    [roundId, endReason],
  );
  return result.rows;
}

function offerSelect(where) {
  return `
    select
      o.id,
      o.slot_id as "slotId",
      to_char(s.date, 'YYYY-MM-DD') as date,
      to_char(s.start_time, 'HH24:MI') as "startTime",
      to_char(s.end_time, 'HH24:MI') as "endTime",
      d.name as "doctorName",
      d.room,
      sp.name as specialization,
      o.patient_id as "patientId",
      p.name as "patientName",
      o.entry_id as "entryId",
      o.status,
      o.sent_at as "sentAt",
      o.expires_at as "expiresAt",
      o.ended_at as "endedAt",
      o.end_reason as "endReason"
    from offers o
    join slots s on s.id = o.slot_id
    join doctors d on d.id = s.doctor_id
    join specializations sp on sp.id = d.specialization_id
    join patients p on p.id = o.patient_id
    ${where}
  `;
}

/** API-07: đề xuất cho staff, hạn gần nhất trước. */
async function listForStaff(status) {
  return query(`${offerSelect("where o.status = $1")} order by o.expires_at, o.id`, [status]);
}

/** MyOffer (BR-21): không có bệnh nhân, mục chờ, vị trí hàng chờ, ưu tiên. */
function toMyOffer(row) {
  return {
    id: row.id,
    date: row.date,
    startTime: row.startTime,
    endTime: row.endTime,
    doctorName: row.doctorName,
    specialization: row.specialization,
    room: row.room,
    status: row.status,
    expiresAt: row.expiresAt,
    endReason: row.endReason,
  };
}

async function listByPatient(patientId, status = null) {
  const params = [patientId];
  let where = "where o.patient_id = $1";
  if (status) {
    params.push(status);
    where += " and o.status = $2";
  }
  const rows = await query(`${offerSelect(where)} order by o.sent_at desc, o.id desc`, params);
  return rows.map(toMyOffer);
}

async function findMyOffer(id) {
  const rows = await query(offerSelect("where o.id = $1"), [id]);
  return rows[0] ? toMyOffer(rows[0]) : null;
}

/** EV-04: đọc khóa tham chiếu trước, luôn khóa slot trước đề xuất trong giao dịch xử lý. */
async function listOverdue(limit = 20) {
  return query(
    `select id, slot_id as "slotId" from offers
     where status = 'pending' and expires_at <= now()
     order by expires_at, id limit $1`,
    [limit],
  );
}

/** BR-33: ngưỡng là nửa khoảng trả lời thực, không phải nửa cấu hình X. */
async function listUrgentToAlert(limit = 20) {
  return query(
    `select o.id, o.slot_id as "slotId"
     from offers o join waitlist_entries e on e.id = o.entry_id
     where o.status = 'pending' and e.priority = 1
       and o.staff_alerted_at is null
       and now() >= o.sent_at + (o.expires_at - o.sent_at) / 2
       and o.expires_at > now()
     order by o.sent_at, o.id limit $1`,
    [limit],
  );
}

async function markUrgentAlerted(client, id) {
  const result = await client.query(
    `update offers set staff_alerted_at = now()
     where id = $1 and status = 'pending' and staff_alerted_at is null
       and expires_at > now()
       and now() >= sent_at + (expires_at - sent_at) / 2
     returning id`,
    [id],
  );
  return Boolean(result.rows[0]);
}

async function listEntryExpirations(limit = 20) {
  return query(
    `select e.id, o.id as "offerId", o.slot_id as "slotId"
     from waitlist_entries e left join offers o
       on o.entry_id = e.id and o.status = 'pending'
     where e.status = 'waiting'
       and e.preferred_to < (now() at time zone 'Asia/Ho_Chi_Minh')::date
     order by e.id limit $1`,
    [limit],
  );
}

async function listOpenRoundsForDrain(limit = 20) {
  const rows = await query(
    `select r.slot_id as "slotId" from offer_rounds r
     where r.status = 'open'
       and not exists (select 1 from offers o where o.round_id = r.id and o.status = 'pending')
     order by r.id limit $1`,
    [limit],
  );
  return rows.map((row) => row.slotId);
}

module.exports = {
  openRound,
  findOpenRoundForUpdate,
  endRound,
  hasPendingInRound,
  listSlotsNeedingOffer,
  findCandidate,
  createOffer,
  findOfferRef,
  findOfferForUpdate,
  endOffer,
  cancelPendingInRound,
  listForStaff,
  listByPatient,
  findMyOffer,
  listOverdue,
  listUrgentToAlert,
  markUrgentAlerted,
  listEntryExpirations,
  listOpenRoundsForDrain,
};
