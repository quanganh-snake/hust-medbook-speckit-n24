// Tiện ích dùng chung cho các file test mới (không phải file test: không khớp *.test.js).
const test = require("node:test");
const { app, migrateAndSeed, pool } = require("../server");

const USERS = { an: 1, staff: 2, linh: 3, huy: 4, nhi: 5, nam: 6, doctorTuan: 12, admin: 15 };
const PATIENTS = { an: 1, linh: 2, huy: 3, nhi: 4, nam: 5 };
const DOCTORS = { hung: 1, mai: 2, tuan: 4 };
const SPECIALIZATIONS = { timMach: 1, daLieu: 2 };

let server;
let baseUrl;

/** Đăng ký hook: CSDL làm mới trước mỗi test, một server HTTP cho cả file. */
function useTestServer() {
  test.before(async () => {
    await migrateAndSeed({ reset: true });
    server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  test.beforeEach(async () => {
    await migrateAndSeed({ reset: true });
  });

  test.after(async () => {
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => (error ? reject(error) : resolve()));
      });
    }
    await pool.end();
  });
}

async function api(userId, path, { method = "GET", body } = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: { "Content-Type": "application/json", "X-Demo-User-Id": String(userId) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

async function sql(text, params = []) {
  const result = await pool.query(text, params);
  return result.rows;
}

/** Làm mới CSDL giữa các lần lặp trong cùng một test. */
async function resetDatabase() {
  await migrateAndSeed({ reset: true });
}

/** Slot theo ngày giờ Việt Nam: `days` ngày sau hôm nay (UTC+7). */
async function createSlot({ doctorId, days = 1, start = "10:00", end = "10:30", status = "available" }) {
  const rows = await sql(
    `insert into slots (doctor_id, date, start_time, end_time, status)
     values ($1, (now() at time zone 'Asia/Ho_Chi_Minh')::date + $2::int, $3, $4, $5)
     returning id`,
    [doctorId, days, start, end, status],
  );
  return rows[0].id;
}

/** Slot bắt đầu sau `minutes` phút tính từ bây giờ (giờ Việt Nam), dài 30 phút. */
async function createSlotInMinutes({ doctorId, minutes }) {
  const rows = await sql(
    `insert into slots (doctor_id, date, start_time, end_time, status)
     select $1, t.ts::date, t.ts::time, (t.ts + interval '30 minutes')::time, 'available'
     from (select (now() at time zone 'Asia/Ho_Chi_Minh') + make_interval(mins => $2::int) as ts) t
     returning id`,
    [doctorId, minutes],
  );
  return rows[0].id;
}

/** Lịch hẹn hoạt động gắn sẵn cho bệnh nhân (slot chuyển `booked`). */
async function bookDirectly(patientId, slotId, status = "booked") {
  await sql("update slots set status = 'booked' where id = $1", [slotId]);
  const rows = await sql(
    "insert into appointments (patient_id, slot_id, status) values ($1, $2, $3) returning id",
    [patientId, slotId, status],
  );
  return rows[0].id;
}

async function addEntry(fields) {
  const result = await api(USERS.staff, "/api/waitlist", {
    method: "POST",
    body: { specializationId: SPECIALIZATIONS.timMach, priority: 3, ...fields },
  });
  if (result.status !== 201) throw new Error(`addEntry ${result.status}: ${result.body.error}`);
  return result.body.data;
}

async function offersOfSlot(slotId) {
  return sql(
    `select id, patient_id as "patientId", status, sent_at as "sentAt", expires_at as "expiresAt"
     from offers where slot_id = $1 order by id`,
    [slotId],
  );
}

async function slotStatus(slotId) {
  const rows = await sql("select status from slots where id = $1", [slotId]);
  return rows[0].status;
}

async function staffNotifications(type) {
  return sql(
    "select slot_id as \"slotId\", message from notifications where recipient_role = 'staff' and type = $1",
    [type],
  );
}

module.exports = {
  USERS,
  PATIENTS,
  DOCTORS,
  SPECIALIZATIONS,
  useTestServer,
  api,
  sql,
  resetDatabase,
  createSlot,
  createSlotInMinutes,
  bookDirectly,
  addEntry,
  offersOfSlot,
  slotStatus,
  staffNotifications,
};
