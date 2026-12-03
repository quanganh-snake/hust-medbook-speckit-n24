const { queryWith } = require("../db/pool");

async function get(client = null) {
  const rows = await queryWith(
    client,
    `select response_minutes as "responseMinutes", min_lead_minutes as "minLeadMinutes",
       updated_at as "updatedAt"
     from waitlist_settings where id = 1`,
  );
  if (!rows[0]) throw new Error("Thiếu cấu hình waitlist_settings (chạy npm run seed)");
  return rows[0];
}

/** US-18: gọi bên trong một giao dịch, thay đổi cấu hình và ghi audit cùng commit. */
async function update(client, { responseMinutes, minLeadMinutes, changedBy }) {
  const currentRows = await client.query(
    `select response_minutes as "responseMinutes", min_lead_minutes as "minLeadMinutes"
     from waitlist_settings where id = 1 for update`,
  );
  const previous = currentRows.rows[0];
  const next = {
    responseMinutes: responseMinutes ?? previous.responseMinutes,
    minLeadMinutes: minLeadMinutes ?? previous.minLeadMinutes,
  };
  await client.query(
    `update waitlist_settings set response_minutes = $1, min_lead_minutes = $2,
       updated_by = $3, updated_at = now() where id = 1`,
    [next.responseMinutes, next.minLeadMinutes, changedBy],
  );
  for (const [field, column] of [
    ["responseMinutes", "response_minutes"],
    ["minLeadMinutes", "min_lead_minutes"],
  ]) {
    if (previous[field] !== next[field]) {
      await client.query(
        `insert into settings_changes (field, old_value, new_value, changed_by)
         values ($1, $2, $3, $4)`,
        [column, previous[field], next[field], changedBy],
      );
    }
  }
  return get(client);
}

async function history() {
  return queryWith(
    null,
    `select field, old_value as "oldValue", new_value as "newValue",
       changed_by as "changedBy", changed_at as "changedAt"
     from settings_changes order by changed_at desc, id desc`,
  );
}

module.exports = { get, update, history };
