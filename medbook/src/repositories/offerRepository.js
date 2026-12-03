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

module.exports = {
  openRound,
  findOpenRoundForUpdate,
  endRound,
  hasPendingInRound,
  listSlotsNeedingOffer,
  findCandidate,
  createOffer,
};
