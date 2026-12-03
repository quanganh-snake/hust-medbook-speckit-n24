// T004: khóa các quy tắc cũ chưa có test trước khi sửa cancelAppointment / updateSlot
// (10-RequirementTraceability §4 (1)). Seed: lịch 1 của An (user 1) ở slot 2.
const test = require("node:test");
const assert = require("node:assert/strict");
const { USERS, useTestServer, api, sql } = require("./helpers");

useTestServer();

test("HT-BR-09: patient cannot cancel another patient's appointment", async () => {
  const { status, body } = await api(USERS.linh, "/api/appointments/1/cancel", { method: "POST", body: {} });
  assert.equal(status, 403);
  assert.equal(body.error, "Không đủ quyền");
  const rows = await sql("select status from appointments where id = 1");
  assert.equal(rows[0].status, "booked");
});

test("HT-BR-09: cancelling twice is rejected with 409", async () => {
  const first = await api(USERS.an, "/api/appointments/1/cancel", { method: "POST", body: {} });
  assert.equal(first.status, 200);
  const second = await api(USERS.an, "/api/appointments/1/cancel", { method: "POST", body: {} });
  assert.equal(second.status, 409);
  assert.equal(second.body.error, "Lịch hẹn đã bị hủy");
});

test("HT-BR-09: cancelling a missing appointment returns 404", async () => {
  const { status, body } = await api(USERS.staff, "/api/appointments/9999/cancel", { method: "POST", body: {} });
  assert.equal(status, 404);
  assert.equal(body.error, "Không tìm thấy lịch hẹn");
});

test("HT-BR-15: invalid slot status is rejected with 400", async () => {
  const { status, body } = await api(USERS.staff, "/api/slots/1", { method: "PUT", body: { status: "held" } });
  assert.equal(status, 400);
  assert.equal(body.error, "Trạng thái slot không hợp lệ");
  const rows = await sql("select status from slots where id = 1");
  assert.equal(rows[0].status, "available");
});

test("HT-BR-15: updating a missing slot returns 404", async () => {
  const { status, body } = await api(USERS.staff, "/api/slots/9999", { method: "PUT", body: { status: "booked" } });
  assert.equal(status, 404);
  assert.equal(body.error, "Không tìm thấy khung giờ");
});
