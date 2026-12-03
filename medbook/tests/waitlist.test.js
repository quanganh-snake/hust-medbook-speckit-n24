// Test theo Acceptance Criteria của 001-waiting-list (spec.md). Mỗi test ghi mã AC.
// Seed: An (bệnh nhân 1) có lịch `booked` Tim mạch ở slot 2 ⇒ ví dụ dùng Nam thay An khi cần mục chờ Tim mạch.
// Engine chạy bằng offerEngine.tick() trực tiếp (R-09); sweeper không chạy trong test.
const test = require("node:test");
const assert = require("node:assert/strict");
const offerEngine = require("../src/services/offerEngine");
const {
  USERS,
  PATIENTS,
  DOCTORS,
  SPECIALIZATIONS,
  useTestServer,
  api,
  sql,
  createSlot,
  createSlotInMinutes,
  bookDirectly,
  addEntry,
  offersOfSlot,
  slotStatus,
  staffNotifications,
} = require("./helpers");

useTestServer();

/** Slot trống không được giữ ở giao dịch nguồn — tương đương sự kiện EV-01 với hold_applied = false. */
async function freeSlotEvent(slotId) {
  await sql(
    "insert into slot_events (slot_id, source, hold_applied) values ($1, 'appointment_cancelled', false)",
    [slotId],
  );
}

/* ─────────────  US-01 — tạo mục chờ  ───────────── */

test("AC-01.1: staff creates a waiting entry stamped with its join time", async () => {
  const before = Date.now();
  const { status, body } = await api(USERS.staff, "/api/waitlist", {
    method: "POST",
    body: { patientId: PATIENTS.nam, specializationId: SPECIALIZATIONS.timMach, priority: 2 },
  });
  assert.equal(status, 201);
  assert.equal(body.data.status, "waiting");
  assert.equal(body.data.priority, 2);
  assert.equal(body.data.patientName, "Đỗ Hoàng Nam");
  assert.equal(body.data.specialization, "Tim mạch");
  const joinedAt = Date.parse(body.data.joinedAt);
  assert.ok(Math.abs(joinedAt - before) < 60000, "joinedAt phải là thời điểm tạo");
});

test("AC-01.2: a second waiting entry in the same specialization is rejected", async () => {
  await addEntry({ patientId: PATIENTS.nam, priority: 2 });
  const { status, body } = await api(USERS.staff, "/api/waitlist", {
    method: "POST",
    body: { patientId: PATIENTS.nam, specializationId: SPECIALIZATIONS.timMach, priority: 1 },
  });
  assert.equal(status, 409);
  assert.equal(body.error, "Bệnh nhân đã có mục chờ ở chuyên khoa này");
  const rows = await sql("select count(*)::int as n from waitlist_entries");
  assert.equal(rows[0].n, 1);
});

test("AC-01.2: concurrent duplicate entries produce exactly one success", async () => {
  const create = () =>
    api(USERS.staff, "/api/waitlist", {
      method: "POST",
      body: { patientId: PATIENTS.nam, specializationId: SPECIALIZATIONS.timMach, priority: 2 },
    });
  const results = await Promise.all([create(), create(), create()]);
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409, 409]);
});

test("AC-01.3: patient with an active appointment in the specialization is rejected", async () => {
  const { status, body } = await api(USERS.staff, "/api/waitlist", {
    method: "POST",
    body: { patientId: PATIENTS.an, specializationId: SPECIALIZATIONS.timMach, priority: 2 },
  });
  assert.equal(status, 409);
  assert.equal(body.error, "Bệnh nhân đang có lịch hẹn ở chuyên khoa này");
});

test("AC-01.4: invalid doctor or date range creates nothing", async () => {
  const cases = [
    [{ doctorId: DOCTORS.mai }, "Bác sĩ không thuộc chuyên khoa"],
    [{ preferredFrom: "2099-01-10", preferredTo: "2099-01-05" }, "Khoảng ngày không hợp lệ"],
    [{ preferredTo: "2000-01-01" }, "Khoảng ngày không hợp lệ"],
    [{ preferredFrom: "2099-02-30" }, "Khoảng ngày không hợp lệ"],
    [{ priority: 4 }, "Mức ưu tiên không hợp lệ"],
  ];
  for (const [extra, message] of cases) {
    const { status, body } = await api(USERS.staff, "/api/waitlist", {
      method: "POST",
      body: { patientId: PATIENTS.nam, specializationId: SPECIALIZATIONS.timMach, priority: 2, ...extra },
    });
    assert.equal(status, 400, JSON.stringify(extra));
    assert.equal(body.error, message);
  }
  const missing = await api(USERS.staff, "/api/waitlist", { method: "POST", body: { patientId: 999, specializationId: 1, priority: 2 } });
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error, "Không tìm thấy bệnh nhân");
  const rows = await sql("select count(*)::int as n from waitlist_entries");
  assert.equal(rows[0].n, 0);
});

test("AC-01.5: patient, doctor and admin cannot create entries", async () => {
  for (const userId of [USERS.nam, USERS.doctorTuan, USERS.admin]) {
    const { status, body } = await api(userId, "/api/waitlist", {
      method: "POST",
      body: { patientId: PATIENTS.nam, specializationId: SPECIALIZATIONS.timMach, priority: 2 },
    });
    assert.equal(status, 403);
    assert.equal(body.error, "Không đủ quyền");
  }
  const patients = await api(USERS.nam, "/api/patients");
  assert.equal(patients.status, 403);
});

/* ─────────────  US-05 — đổi ưu tiên  ───────────── */

test("AC-05.1: priority change keeps join time and records history", async () => {
  const entry = await addEntry({ patientId: PATIENTS.nhi, priority: 3 });
  const { status, body } = await api(USERS.staff, `/api/waitlist/${entry.id}/priority`, {
    method: "PATCH",
    body: { priority: 1, reason: "Triệu chứng nặng hơn" },
  });
  assert.equal(status, 200);
  assert.equal(body.data.priority, 1);
  assert.equal(body.data.joinedAt, entry.joinedAt);
  const history = await sql(
    "select old_priority, new_priority, reason, changed_by, changed_at from priority_changes where entry_id = $1",
    [entry.id],
  );
  assert.equal(history.length, 1);
  assert.deepEqual(
    [history[0].old_priority, history[0].new_priority, history[0].reason, history[0].changed_by],
    [3, 1, "Triệu chứng nặng hơn", USERS.staff],
  );
  assert.ok(history[0].changed_at instanceof Date);
});

test("AC-05.2: priority change without a reason is rejected", async () => {
  const entry = await addEntry({ patientId: PATIENTS.nhi, priority: 3 });
  for (const reason of [undefined, "", "   "]) {
    const { status, body } = await api(USERS.staff, `/api/waitlist/${entry.id}/priority`, {
      method: "PATCH",
      body: { priority: 1, reason },
    });
    assert.equal(status, 400);
    assert.equal(body.error, "Thiếu lý do");
  }
  const rows = await sql("select priority from waitlist_entries where id = $1", [entry.id]);
  assert.equal(rows[0].priority, 3);
});

test("AC-09.2: queue order is priority then join time, unaffected by priority changes", async () => {
  const huy = await addEntry({ patientId: PATIENTS.huy, priority: 1 });
  const nhi = await addEntry({ patientId: PATIENTS.nhi, priority: 2 });
  const nam = await addEntry({ patientId: PATIENTS.nam, priority: 2 });
  await sql("update waitlist_entries set joined_at = now() - interval '2 hours' where id = $1", [huy.id]);
  await sql("update waitlist_entries set joined_at = now() - interval '1 hour' where id = $1", [nhi.id]);
  await sql("update waitlist_entries set joined_at = now() - interval '3 hours' where id = $1", [nam.id]);

  await api(USERS.staff, `/api/waitlist/${nhi.id}/priority`, {
    method: "PATCH",
    body: { priority: 1, reason: "Bác sĩ đề nghị" },
  });
  const { status, body } = await api(USERS.staff, `/api/waitlist?specializationId=${SPECIALIZATIONS.timMach}`);
  assert.equal(status, 200);
  assert.deepEqual(
    body.data.map((entry) => entry.patientId),
    [PATIENTS.huy, PATIENTS.nhi, PATIENTS.nam],
  );
});

/* ─────────────  US-02 — Offer Engine chọn và mời  ───────────── */

test("AC-02.1: freed slot is offered to the urgent patient with a 15 minute window", async () => {
  await addEntry({ patientId: PATIENTS.nam, priority: 2 });
  await addEntry({ patientId: PATIENTS.nhi, priority: 2 });
  await addEntry({ patientId: PATIENTS.huy, priority: 1 });
  const slotId = await createSlot({ doctorId: DOCTORS.tuan });
  await freeSlotEvent(slotId);

  await offerEngine.tick();

  const offers = await offersOfSlot(slotId);
  assert.equal(offers.length, 1);
  assert.equal(offers[0].patientId, PATIENTS.huy);
  assert.equal(offers[0].status, "pending");
  assert.equal(offers[0].expiresAt - offers[0].sentAt, 15 * 60 * 1000);
  assert.equal(await slotStatus(slotId), "booked");

  const available = await api(USERS.nam, `/api/doctors/${DOCTORS.tuan}/slots`);
  assert.ok(!available.body.data.some((slot) => slot.id === slotId), "S không còn trong danh sách trống");

  const notes = await sql(
    "select message from notifications where recipient_user_id = $1 and type = 'offer_created'",
    [USERS.huy],
  );
  assert.equal(notes.length, 1);
  assert.match(notes[0].message, /BS\. Hoàng Anh Tuấn/);
  assert.match(notes[0].message, /10:00/);

  const events = await sql("select processed_at from slot_events");
  assert.ok(events[0].processed_at, "sự kiện được đánh dấu đã xử lý");
});

test("AC-02.2: same priority goes to the earlier join time", async () => {
  await addEntry({ patientId: PATIENTS.nam, priority: 2 });
  await addEntry({ patientId: PATIENTS.nhi, priority: 2 });
  const slotId = await createSlot({ doctorId: DOCTORS.tuan });
  await freeSlotEvent(slotId);

  await offerEngine.tick();

  const offers = await offersOfSlot(slotId);
  assert.deepEqual(offers.map((offer) => offer.patientId), [PATIENTS.nam]);
});

test("AC-02.3: doctor preference and date range filter candidates", async () => {
  await addEntry({ patientId: PATIENTS.huy, priority: 1, doctorId: DOCTORS.hung });
  const today = (await sql("select to_char((now() at time zone 'Asia/Ho_Chi_Minh')::date, 'YYYY-MM-DD') as d"))[0].d;
  await addEntry({ patientId: PATIENTS.nam, priority: 2, preferredTo: today });
  await addEntry({ patientId: PATIENTS.nhi, priority: 2 });
  const slotId = await createSlot({ doctorId: DOCTORS.tuan, days: 1 });
  await freeSlotEvent(slotId);

  await offerEngine.tick();

  const offers = await offersOfSlot(slotId);
  assert.deepEqual(offers.map((offer) => offer.patientId), [PATIENTS.nhi]);
});

test("AC-02.5: no candidate leaves the slot open and tells staff", async () => {
  await addEntry({ patientId: PATIENTS.nam, priority: 2, doctorId: DOCTORS.hung });
  const slotId = await createSlot({ doctorId: DOCTORS.tuan });
  await freeSlotEvent(slotId);

  await offerEngine.tick();

  assert.equal((await offersOfSlot(slotId)).length, 0);
  assert.equal(await slotStatus(slotId), "available");
  const notes = await staffNotifications("no_candidate");
  assert.deepEqual(notes.map((note) => note.slotId), [slotId]);
  const rounds = await sql("select status from offer_rounds where slot_id = $1", [slotId]);
  assert.deepEqual(rounds.map((round) => round.status), ["no_candidate"]);
});

test("AC-02.6 / FR-022: lead time T is measured in Vietnam time", async () => {
  await addEntry({ patientId: PATIENTS.nam, priority: 2 });
  const tooSoon = await createSlotInMinutes({ doctorId: DOCTORS.tuan, minutes: 90 });
  await freeSlotEvent(tooSoon);
  await offerEngine.tick();

  assert.equal((await offersOfSlot(tooSoon)).length, 0);
  assert.equal(await slotStatus(tooSoon), "available");
  assert.deepEqual((await staffNotifications("insufficient_time")).map((n) => n.slotId), [tooSoon]);

  // Cùng bác sĩ, 150 phút nữa (> T = 120): phải mời. Nếu giờ slot bị hiểu theo UTC thì cả hai ca đều sai.
  const enough = await createSlotInMinutes({ doctorId: DOCTORS.tuan, minutes: 150 });
  await freeSlotEvent(enough);
  await offerEngine.tick();
  assert.deepEqual((await offersOfSlot(enough)).map((offer) => offer.patientId), [PATIENTS.nam]);
});

test("AC-02.7: patient with an overlapping appointment is skipped; touching times are not overlap", async () => {
  await addEntry({ patientId: PATIENTS.huy, priority: 1 });
  await addEntry({ patientId: PATIENTS.nam, priority: 2 });
  // Huy có lịch Da liễu chồng giờ 10:15–10:45 cùng ngày với S (10:00–10:30).
  const other = await createSlot({ doctorId: DOCTORS.mai, start: "10:15", end: "10:45" });
  await bookDirectly(PATIENTS.huy, other);
  const slotId = await createSlot({ doctorId: DOCTORS.tuan });
  await freeSlotEvent(slotId);
  await offerEngine.tick();
  assert.deepEqual((await offersOfSlot(slotId)).map((offer) => offer.patientId), [PATIENTS.nam]);

  // Lịch kết thúc đúng lúc S2 bắt đầu (10:45 / 10:45) không bị coi là chồng giờ (FR-008).
  await sql("update offers set status = 'declined', ended_at = now() where slot_id = $1", [slotId]);
  await sql("update offer_rounds set status = 'stopped' where slot_id = $1", [slotId]);
  const touching = await createSlot({ doctorId: DOCTORS.tuan, start: "10:45", end: "11:15" });
  await freeSlotEvent(touching);
  await offerEngine.tick();
  assert.deepEqual((await offersOfSlot(touching)).map((offer) => offer.patientId), [PATIENTS.huy]);
});

test("AC-02.8: patient already holding a pending offer is skipped", async () => {
  await addEntry({ patientId: PATIENTS.huy, priority: 1 });
  await addEntry({ patientId: PATIENTS.nam, priority: 2 });
  const first = await createSlot({ doctorId: DOCTORS.tuan, start: "08:00", end: "08:30" });
  const second = await createSlot({ doctorId: DOCTORS.hung, start: "11:00", end: "11:30" });
  await freeSlotEvent(first);
  await freeSlotEvent(second);

  await offerEngine.tick();

  assert.deepEqual((await offersOfSlot(first)).map((offer) => offer.patientId), [PATIENTS.huy]);
  assert.deepEqual((await offersOfSlot(second)).map((offer) => offer.patientId), [PATIENTS.nam]);
});

test("AC-02.10: a patient who declined in this round is not offered the slot again", async () => {
  await addEntry({ patientId: PATIENTS.huy, priority: 1 });
  await addEntry({ patientId: PATIENTS.nam, priority: 2 });
  const slotId = await createSlot({ doctorId: DOCTORS.tuan });
  await freeSlotEvent(slotId);
  await offerEngine.tick();

  await sql("update offers set status = 'declined', ended_at = now() where slot_id = $1", [slotId]);
  await offerEngine.tick();

  const offers = await offersOfSlot(slotId);
  assert.deepEqual(
    offers.map((offer) => [offer.patientId, offer.status]),
    [
      [PATIENTS.huy, "declined"],
      [PATIENTS.nam, "pending"],
    ],
  );
});
