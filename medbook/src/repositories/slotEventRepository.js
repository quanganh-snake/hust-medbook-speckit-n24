const { query } = require("../db/pool");

// EV-01, EV-02 (contracts/events.md §1): outbox ghi cùng giao dịch nguồn, engine tiêu thụ đúng một lần.

async function insert(client, { slotId, source, roundId = null }) {
  await client.query(
    `insert into slot_events (slot_id, source, hold_applied, round_id) values ($1, $2, $3, $4)`,
    [slotId, source, roundId !== null, roundId],
  );
}

/** Một lượt đọc ID, sau đó claim từng sự kiện trong giao dịch riêng (lỗi một ID không chặn ID sau). */
async function listPendingIds(limit = 20) {
  const rows = await query(
    "select id from slot_events where processed_at is null order by id limit $1",
    [limit],
  );
  return rows.map((row) => row.id);
}

async function claimById(client, id) {
  const result = await client.query(
    `select id, slot_id as "slotId", source, round_id as "roundId"
     from slot_events
     where id = $1 and processed_at is null
     for update skip locked`, [id],
  );
  return result.rows[0] || null;
}

async function markProcessed(client, id) {
  await client.query("update slot_events set processed_at = now() where id = $1", [id]);
}

module.exports = { insert, listPendingIds, claimById, markProcessed };
