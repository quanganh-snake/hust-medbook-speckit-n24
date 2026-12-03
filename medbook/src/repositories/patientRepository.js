const { query } = require("../db/pool");

async function list() {
  return query("select id, name, phone from patients order by name, id");
}

async function exists(id) {
  const rows = await query("select 1 from patients where id = $1", [id]);
  return rows.length > 0;
}

module.exports = { list, exists };
