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

module.exports = { get };
