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
  resetDatabase,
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

/* ─────────────  Batch 2 — luồng thật qua API hủy / mở lại / chấp nhận / từ chối  ───────────── */

/**
 * Dữ liệu chung: Huy (Khẩn), Nam (Cao) chờ Tim mạch; Linh có lịch ở S (BS Tuấn, ngày mai 10:00).
 * Linh hủy qua API ⇒ S được giữ; tick ⇒ đề xuất cho Huy.
 */
async function heldOfferForHuy() {
  await addEntry({ patientId: PATIENTS.huy, priority: 1 });
  await addEntry({ patientId: PATIENTS.nam, priority: 2 });
  const slotId = await createSlot({ doctorId: DOCTORS.tuan });
  const appointmentId = await bookDirectly(PATIENTS.linh, slotId);
  const cancel = await api(USERS.linh, `/api/appointments/${appointmentId}/cancel`, { method: "POST", body: {} });
  assert.equal(cancel.status, 200);
  await offerEngine.tick();
  const [offer] = await offersOfSlot(slotId);
  return { slotId, offerId: offer.id };
}

async function activeAppointmentsOnSlot(slotId) {
  return sql(
    "select patient_id as \"patientId\", type, status from appointments where slot_id = $1 and status in ('booked', 'confirmed')",
    [slotId],
  );
}

test("HT-API-16 / AC-02.1: cancelling with people waiting holds the slot in the same transaction", async () => {
  await addEntry({ patientId: PATIENTS.huy, priority: 1 });
  const slotId = await createSlot({ doctorId: DOCTORS.tuan });
  const appointmentId = await bookDirectly(PATIENTS.linh, slotId);

  const { status, body } = await api(USERS.linh, `/api/appointments/${appointmentId}/cancel`, { method: "POST", body: {} });
  assert.equal(status, 200);
  assert.equal(body.data.status, "cancelled");
  assert.equal(await slotStatus(slotId), "booked");
  const events = await sql("select source, hold_applied, round_id from slot_events where slot_id = $1", [slotId]);
  assert.equal(events.length, 1);
  assert.equal(events[0].source, "appointment_cancelled");
  assert.equal(events[0].hold_applied, true);

  // Trước khi engine chạy, đặt thường vẫn không chen vào được (AC-02.9).
  const booking = await api(USERS.nam, "/api/appointments", { method: "POST", body: { slotId, type: "in_person" } });
  assert.equal(booking.status, 409);
  assert.equal(booking.body.error, "Khung giờ đã được đặt");

  await offerEngine.tick();
  assert.deepEqual((await offersOfSlot(slotId)).map((offer) => offer.patientId), [PATIENTS.huy]);
});

test("HT-API-16: cancelling without anyone waiting keeps the old behaviour", async () => {
  const slotId = await createSlot({ doctorId: DOCTORS.tuan });
  const appointmentId = await bookDirectly(PATIENTS.linh, slotId);
  const { status } = await api(USERS.linh, `/api/appointments/${appointmentId}/cancel`, { method: "POST", body: {} });
  assert.equal(status, 200);
  assert.equal(await slotStatus(slotId), "available");
  const events = await sql("select hold_applied from slot_events where slot_id = $1", [slotId]);
  assert.deepEqual(events.map((event) => event.hold_applied), [false]);
});

test("AC-02.4: reopening a blocked slot starts a round; adding a new slot does not", async () => {
  await addEntry({ patientId: PATIENTS.huy, priority: 1 });
  const slotId = await createSlot({ doctorId: DOCTORS.tuan, status: "booked" });

  const reopen = await api(USERS.staff, `/api/slots/${slotId}`, { method: "PUT", body: { status: "available" } });
  assert.equal(reopen.status, 200);
  assert.equal(reopen.body.data.status, "booked");
  await offerEngine.tick();
  assert.deepEqual((await offersOfSlot(slotId)).map((offer) => offer.patientId), [PATIENTS.huy]);

  const tomorrow = (await sql("select to_char((now() at time zone 'Asia/Ho_Chi_Minh')::date + 1, 'YYYY-MM-DD') as d"))[0].d;
  const created = await api(USERS.staff, "/api/slots", {
    method: "POST",
    body: { doctorId: DOCTORS.tuan, date: tomorrow, startTime: "16:00", endTime: "16:30" },
  });
  assert.equal(created.status, 201);
  await offerEngine.tick();
  assert.equal((await offersOfSlot(created.body.data.id)).length, 0);
  assert.equal(await slotStatus(created.body.data.id), "available");
});

test("AC-02.9: a regular booking cannot take a slot held for the waiting list", async () => {
  const { slotId } = await heldOfferForHuy();
  const { status, body } = await api(USERS.nam, "/api/appointments", { method: "POST", body: { slotId, type: "online" } });
  assert.equal(status, 409);
  assert.equal(body.error, "Khung giờ đã được đặt");
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 0);
});

test("AC-02.11: blocking a held slot cancels the offer; reopening or retiming is refused", async () => {
  const { slotId, offerId } = await heldOfferForHuy();

  for (const change of [{ status: "available" }, { startTime: "10:15" }, { endTime: "11:00", status: "booked" }]) {
    const { status, body } = await api(USERS.staff, `/api/slots/${slotId}`, { method: "PUT", body: change });
    assert.equal(status, 409, JSON.stringify(change));
    assert.equal(body.error, "Khung giờ đang được giữ cho danh sách chờ");
  }
  assert.equal((await offersOfSlot(slotId))[0].status, "pending");

  const block = await api(USERS.staff, `/api/slots/${slotId}`, { method: "PUT", body: { status: "booked" } });
  assert.equal(block.status, 200);
  const rows = await sql("select status, end_reason from offers where id = $1", [offerId]);
  assert.deepEqual([rows[0].status, rows[0].end_reason], ["cancelled", "slot_unavailable"]);
  const rounds = await sql("select status from offer_rounds where slot_id = $1", [slotId]);
  assert.deepEqual(rounds.map((round) => round.status), ["stopped"]);
  const notes = await sql("select 1 from notifications where recipient_user_id = $1 and type = 'offer_cancelled'", [USERS.huy]);
  assert.equal(notes.length, 1);

  await offerEngine.tick();
  assert.equal((await offersOfSlot(slotId)).length, 1, "vòng đã dừng thì không mời người khác");
  assert.equal(await slotStatus(slotId), "booked");
});

test("AC-10.1 / AC-10.2: patients see only their own offers, without queue data", async () => {
  await heldOfferForHuy();

  const mine = await api(USERS.huy, "/api/my-offers");
  assert.equal(mine.status, 200);
  assert.equal(mine.body.data.length, 1);
  const offer = mine.body.data[0];
  assert.deepEqual(
    Object.keys(offer).sort(),
    ["date", "doctorName", "endReason", "endTime", "expiresAt", "id", "room", "specialization", "startTime", "status"],
  );
  assert.equal(offer.status, "pending");
  assert.equal(offer.startTime, "10:00");

  const notes = await api(USERS.huy, "/api/notifications");
  assert.deepEqual(notes.body.data.map((note) => note.type), ["offer_created"]);

  const other = await api(USERS.nam, "/api/my-offers");
  assert.deepEqual(other.body.data, []);
  const otherNotes = await api(USERS.nam, "/api/notifications");
  assert.deepEqual(otherNotes.body.data, []);
  assert.equal((await api(USERS.staff, "/api/my-offers")).status, 403);
});

test("AC-11.1: accepting online books the slot and notifies patient, staff and doctor", async () => {
  const { slotId, offerId } = await heldOfferForHuy();

  const { status, body } = await api(USERS.huy, `/api/offers/${offerId}/accept`, { method: "POST", body: { type: "online" } });
  assert.equal(status, 200);
  assert.equal(body.data.offer.status, "accepted");
  assert.equal(body.data.appointment.status, "booked");
  assert.equal(body.data.appointment.type, "online");
  assert.equal(body.data.appointment.slotId, slotId);

  assert.deepEqual(await activeAppointmentsOnSlot(slotId), [{ patientId: PATIENTS.huy, type: "online", status: "booked" }]);
  const entry = await sql("select status from waitlist_entries where patient_id = $1", [PATIENTS.huy]);
  assert.equal(entry[0].status, "scheduled");
  const rounds = await sql("select status from offer_rounds where slot_id = $1", [slotId]);
  assert.deepEqual(rounds.map((round) => round.status), ["filled"]);

  const huyNotes = await api(USERS.huy, "/api/notifications");
  assert.deepEqual(huyNotes.body.data.map((note) => note.type), ["offer_accepted", "offer_created"]);
  const staffNotes = await api(USERS.staff, "/api/notifications");
  assert.ok(staffNotes.body.data.some((note) => note.type === "slot_filled" && note.slotId === slotId));
  const doctorNotes = await api(USERS.doctorTuan, "/api/notifications");
  assert.deepEqual(doctorNotes.body.data.map((note) => note.type), ["slot_filled"]);
  assert.ok(!doctorNotes.body.data[0].message.includes("Lê Quang Huy"), "không lộ tên bệnh nhân trong thông báo");
});

test("AC-11.2: an accepted in-person appointment is confirmed through the existing flow", async () => {
  const { offerId } = await heldOfferForHuy();
  const accepted = await api(USERS.huy, `/api/offers/${offerId}/accept`, { method: "POST", body: { type: "in_person" } });
  assert.equal(accepted.status, 200);
  const appointmentId = accepted.body.data.appointment.id;
  const confirmed = await api(USERS.staff, `/api/appointments/${appointmentId}/confirm`, { method: "POST", body: {} });
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.body.data.status, "confirmed");
});

test("AC-11.3: an invalid appointment type is rejected and the offer stays pending", async () => {
  const { offerId } = await heldOfferForHuy();
  for (const type of [undefined, "video", ""]) {
    const { status, body } = await api(USERS.huy, `/api/offers/${offerId}/accept`, { method: "POST", body: { type } });
    assert.equal(status, 400);
    assert.equal(body.error, "Hình thức khám không hợp lệ");
  }
  assert.equal((await sql("select status from offers where id = $1", [offerId]))[0].status, "pending");
});

test("AC-11.4: accepting after the deadline fails even before the sweeper marks it", async () => {
  const { slotId, offerId } = await heldOfferForHuy();
  await sql("update offers set expires_at = now() - interval '1 second' where id = $1", [offerId]);

  const { status, body } = await api(USERS.huy, `/api/offers/${offerId}/accept`, { method: "POST", body: { type: "online" } });
  assert.equal(status, 409);
  assert.equal(body.error, "Đề xuất đã hết hạn");
  assert.equal((await sql("select status from offers where id = $1", [offerId]))[0].status, "expired");
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 0);

  const again = await api(USERS.huy, `/api/offers/${offerId}/accept`, { method: "POST", body: { type: "online" } });
  assert.equal(again.body.error, "Đề xuất đã hết hạn");
});

test("AC-11.5 / AC-11.6: accepting a withdrawn or declined offer fails", async () => {
  const { slotId, offerId } = await heldOfferForHuy();
  await sql("update offers set status = 'withdrawn', withdraw_reason = 'Bác sĩ đổi lịch', ended_at = now() where id = $1", [offerId]);
  const withdrawn = await api(USERS.huy, `/api/offers/${offerId}/accept`, { method: "POST", body: { type: "online" } });
  assert.equal(withdrawn.status, 409);
  assert.equal(withdrawn.body.error, "Đề xuất không còn hiệu lực");

  await offerEngine.tick();
  const [, namOffer] = await offersOfSlot(slotId);
  const declined = await api(USERS.nam, `/api/offers/${namOffer.id}/decline`, { method: "POST", body: {} });
  assert.equal(declined.status, 200);
  const late = await api(USERS.nam, `/api/offers/${namOffer.id}/accept`, { method: "POST", body: { type: "online" } });
  assert.equal(late.status, 409);
  assert.equal(late.body.error, "Đề xuất không còn hiệu lực");
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 0);
});

test("AC-11.7: a new overlapping appointment cancels the offer and the next patient is invited", async () => {
  const { slotId, offerId } = await heldOfferForHuy();
  const other = await createSlot({ doctorId: DOCTORS.mai, start: "10:15", end: "10:45" });
  await bookDirectly(PATIENTS.huy, other);

  const { status, body } = await api(USERS.huy, `/api/offers/${offerId}/accept`, { method: "POST", body: { type: "online" } });
  assert.equal(status, 409);
  assert.equal(body.error, "Bạn đã có lịch hẹn trùng giờ");
  const rows = await sql("select status, end_reason from offers where id = $1", [offerId]);
  assert.deepEqual([rows[0].status, rows[0].end_reason], ["cancelled", "conflict"]);

  await offerEngine.tick();
  const offers = await offersOfSlot(slotId);
  assert.deepEqual(offers.map((offer) => [offer.patientId, offer.status]), [
    [PATIENTS.huy, "cancelled"],
    [PATIENTS.nam, "pending"],
  ]);
});

test("AC-11.8: two concurrent accepts produce exactly one appointment", async () => {
  const { slotId, offerId } = await heldOfferForHuy();
  const accept = (type) => api(USERS.huy, `/api/offers/${offerId}/accept`, { method: "POST", body: { type } });
  const results = await Promise.all([accept("online"), accept("in_person"), accept("online")]);

  assert.deepEqual(results.map((result) => result.status).sort(), [200, 409, 409]);
  for (const result of results.filter((r) => r.status === 409)) {
    assert.equal(result.body.error, "Đề xuất không còn hiệu lực");
  }
  assert.equal((await activeAppointmentsOnSlot(slotId)).length, 1);
});

test("AC-11.9: accepting right at the deadline while the engine runs gives exactly one outcome", async () => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await resetDatabase();
    const { slotId, offerId } = await heldOfferForHuy();
    await sql("update offers set expires_at = now() + interval '15 milliseconds' where id = $1", [offerId]);
    await new Promise((resolve) => setTimeout(resolve, 10));

    const [response] = await Promise.all([
      api(USERS.huy, `/api/offers/${offerId}/accept`, { method: "POST", body: { type: "online" } }),
      offerEngine.tick(),
    ]);

    const offer = (await sql("select status, appointment_id from offers where id = $1", [offerId]))[0];
    const active = await activeAppointmentsOnSlot(slotId);
    if (response.status === 200) {
      assert.equal(offer.status, "accepted");
      assert.deepEqual(active.map((row) => row.patientId), [PATIENTS.huy]);
      assert.ok(offer.appointment_id);
    } else {
      assert.equal(response.status, 409);
      assert.equal(response.body.error, "Đề xuất đã hết hạn");
      assert.equal(offer.status, "expired");
      assert.ok(active.every((row) => row.patientId !== PATIENTS.huy));
    }
    assert.ok(active.length <= 1);
  }
});

test("AC-11.10: a patient cannot accept someone else's offer and learns nothing", async () => {
  const { offerId } = await heldOfferForHuy();
  const { status, body } = await api(USERS.nam, `/api/offers/${offerId}/accept`, { method: "POST", body: { type: "online" } });
  assert.equal(status, 404);
  assert.equal(body.error, "Không tìm thấy đề xuất");
  const missing = await api(USERS.nam, "/api/offers/99999/accept", { method: "POST", body: { type: "online" } });
  assert.deepEqual([missing.status, missing.body], [status, body]);
  assert.equal((await sql("select status from offers where id = $1", [offerId]))[0].status, "pending");
  assert.equal((await api(USERS.staff, `/api/offers/${offerId}/accept`, { method: "POST", body: { type: "online" } })).status, 403);
});

test("AC-12.1 / AC-03.1: declining keeps the queue position and invites the next patient", async () => {
  const { slotId, offerId } = await heldOfferForHuy();
  const joinedBefore = (await sql("select joined_at from waitlist_entries where patient_id = $1", [PATIENTS.huy]))[0].joined_at;

  const { status, body } = await api(USERS.huy, `/api/offers/${offerId}/decline`, { method: "POST", body: {} });
  assert.equal(status, 200);
  assert.equal(body.data.status, "declined");
  const entry = (await sql("select status, joined_at from waitlist_entries where patient_id = $1", [PATIENTS.huy]))[0];
  assert.equal(entry.status, "waiting");
  assert.equal(entry.joined_at.getTime(), joinedBefore.getTime());

  await offerEngine.tick();
  assert.deepEqual((await offersOfSlot(slotId)).map((offer) => [offer.patientId, offer.status]), [
    [PATIENTS.huy, "declined"],
    [PATIENTS.nam, "pending"],
  ]);
});

test("AC-12.2 / AC-03.8: declining someone else's, an expired or an already declined offer changes nothing", async () => {
  const { offerId } = await heldOfferForHuy();

  const foreign = await api(USERS.nam, `/api/offers/${offerId}/decline`, { method: "POST", body: {} });
  assert.equal(foreign.status, 404);
  assert.equal(foreign.body.error, "Không tìm thấy đề xuất");
  assert.equal((await sql("select status from offers where id = $1", [offerId]))[0].status, "pending");

  await api(USERS.huy, `/api/offers/${offerId}/decline`, { method: "POST", body: {} });
  const twice = await api(USERS.huy, `/api/offers/${offerId}/decline`, { method: "POST", body: {} });
  assert.equal(twice.status, 409);
  assert.equal(twice.body.error, "Đề xuất không còn hiệu lực");

  await offerEngine.tick();
  const namOffer = (await sql("select id from offers where patient_id = $1", [PATIENTS.nam]))[0];
  await sql("update offers set expires_at = now() - interval '1 second' where id = $1", [namOffer.id]);
  const late = await api(USERS.nam, `/api/offers/${namOffer.id}/decline`, { method: "POST", body: {} });
  assert.equal(late.status, 409);
  assert.equal(late.body.error, "Đề xuất đã hết hạn");
});

test("AC-04.1: staff see pending offers with patient, slot and deadline", async () => {
  const { slotId, offerId } = await heldOfferForHuy();
  const { status, body } = await api(USERS.staff, "/api/offers");
  assert.equal(status, 200);
  assert.equal(body.data.length, 1);
  const offer = body.data[0];
  assert.equal(offer.id, offerId);
  assert.equal(offer.slotId, slotId);
  assert.equal(offer.patientName, "Lê Quang Huy");
  assert.equal(offer.doctorName, "BS. Hoàng Anh Tuấn");
  assert.ok(Date.parse(offer.expiresAt) > Date.now());
  assert.equal((await api(USERS.huy, "/api/offers")).status, 403);
});

test("AC-04.2: staff are notified when a slot is filled, has no candidate or is too close", async () => {
  const { offerId } = await heldOfferForHuy();
  await api(USERS.huy, `/api/offers/${offerId}/accept`, { method: "POST", body: { type: "online" } });

  const lonely = await createSlot({ doctorId: DOCTORS.hung, start: "14:00", end: "14:30" });
  const lonelyAppointment = await bookDirectly(PATIENTS.linh, lonely);
  await sql("update waitlist_entries set doctor_id = $1 where patient_id = $2", [DOCTORS.tuan, PATIENTS.nam]);
  await api(USERS.linh, `/api/appointments/${lonelyAppointment}/cancel`, { method: "POST", body: {} });

  const soon = await createSlotInMinutes({ doctorId: DOCTORS.tuan, minutes: 60 });
  const soonAppointment = await bookDirectly(PATIENTS.linh, soon);
  await api(USERS.linh, `/api/appointments/${soonAppointment}/cancel`, { method: "POST", body: {} });

  await offerEngine.tick();

  const { body } = await api(USERS.staff, "/api/notifications");
  const types = new Set(body.data.map((note) => note.type));
  for (const type of ["slot_filled", "no_candidate", "insufficient_time"]) {
    assert.ok(types.has(type), `thiếu thông báo ${type}`);
  }
  for (const note of body.data) {
    assert.ok(!note.message.includes("Lê Quang Huy") && !note.message.includes("Đỗ Hoàng Nam"));
  }
  assert.equal(await slotStatus(lonely), "available");
  assert.equal(await slotStatus(soon), "available");
});

/* ───────────── Batch 3 — sweeper, thời gian, chế độ xả ───────────── */

test("AC-03.2: an unanswered offer expires and the next patient receives it in the same tick", async () => {
  const { slotId, offerId } = await heldOfferForHuy();
  await sql("update offers set expires_at = now() - interval '1 second' where id = $1", [offerId]);
  const stats = await offerEngine.tick();
  assert.equal(stats.expired, 1);
  assert.deepEqual((await offersOfSlot(slotId)).map((o) => [o.patientId, o.status]), [
    [PATIENTS.huy, "expired"],
    [PATIENTS.nam, "pending"],
  ]);
  const notes = await api(USERS.huy, "/api/notifications");
  assert.equal(notes.body.data[0].type, "offer_expired");
});

test("AC-03.3: declining one slot does not exclude the patient from a later round for another slot", async () => {
  const { offerId } = await heldOfferForHuy();
  await api(USERS.huy, `/api/offers/${offerId}/decline`, { method: "POST", body: {} });
  const second = await createSlot({ doctorId: DOCTORS.hung, start: "14:00", end: "14:30" });
  await freeSlotEvent(second);
  await offerEngine.tick();
  assert.equal((await offersOfSlot(second))[0].patientId, PATIENTS.huy);
});

test("AC-03.4: after every candidate declined, round ends and slot reopens", async () => {
  const { slotId, offerId } = await heldOfferForHuy();
  await api(USERS.huy, `/api/offers/${offerId}/decline`, { method: "POST", body: {} });
  await offerEngine.tick();
  const namOffer = (await offersOfSlot(slotId))[1];
  await api(USERS.nam, `/api/offers/${namOffer.id}/decline`, { method: "POST", body: {} });
  await offerEngine.tick();
  assert.equal(await slotStatus(slotId), "available");
  assert.equal((await staffNotifications("no_candidate")).length, 1);
  assert.equal((await sql("select status from offer_rounds where slot_id = $1", [slotId]))[0].status, "no_candidate");
});

test("AC-03.5: when lead time runs out between offers, no new patient is invited", async () => {
  const { slotId, offerId } = await heldOfferForHuy();
  await api(USERS.huy, `/api/offers/${offerId}/decline`, { method: "POST", body: {} });
  await sql(
    `update slots set
       date = (now() at time zone 'Asia/Ho_Chi_Minh' + interval '90 minutes')::date,
       start_time = (now() at time zone 'Asia/Ho_Chi_Minh' + interval '90 minutes')::time,
       end_time = (now() at time zone 'Asia/Ho_Chi_Minh' + interval '120 minutes')::time
     where id = $1`, [slotId],
  );
  await offerEngine.tick();
  assert.equal((await offersOfSlot(slotId)).length, 1);
  assert.equal(await slotStatus(slotId), "available");
  assert.equal((await staffNotifications("insufficient_time")).length, 1);
});

test("AC-03.6: a newly overlapping appointment excludes the next candidate", async () => {
  const { slotId, offerId } = await heldOfferForHuy();
  await addEntry({ patientId: PATIENTS.nhi, priority: 3 });
  await api(USERS.huy, `/api/offers/${offerId}/decline`, { method: "POST", body: {} });
  const other = await createSlot({ doctorId: DOCTORS.mai, start: "10:15", end: "10:45" });
  await bookDirectly(PATIENTS.nam, other);
  await offerEngine.tick();
  assert.equal((await offersOfSlot(slotId))[1].patientId, PATIENTS.nhi);
});

test("BR-08 / BR-25: expired date closes entry and cancels its pending offer, then invites next", async () => {
  const { slotId, offerId } = await heldOfferForHuy();
  await sql(
    `update waitlist_entries set preferred_to =
       (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1
     where patient_id = $1`, [PATIENTS.huy],
  );
  await offerEngine.tick();
  assert.deepEqual((await offersOfSlot(slotId)).map((o) => [o.patientId, o.status]), [
    [PATIENTS.huy, "cancelled"],
    [PATIENTS.nam, "pending"],
  ]);
  assert.equal((await sql("select status from waitlist_entries where patient_id = $1", [PATIENTS.huy]))[0].status, "expired");
  assert.equal((await sql("select end_reason from offers where id = $1", [offerId]))[0].end_reason, "entry_closed");
  const notes = await api(USERS.huy, "/api/notifications");
  assert.equal(notes.body.data[0].type, "offer_cancelled");
});

test("BR-33: urgent alert occurs once at half the actual offer window", async () => {
  const { offerId } = await heldOfferForHuy();
  // Window thực = 20 phút, chưa đến mốc 10 phút.
  await sql("update offers set sent_at = now() - interval '9 minutes', expires_at = now() + interval '11 minutes' where id = $1", [offerId]);
  await offerEngine.tick();
  assert.equal((await staffNotifications("urgent_offer_pending")).length, 0);
  await sql("update offers set sent_at = now() - interval '11 minutes', expires_at = now() + interval '9 minutes' where id = $1", [offerId]);
  await offerEngine.tick();
  await offerEngine.tick();
  assert.equal((await staffNotifications("urgent_offer_pending")).length, 1);
  assert.ok((await sql("select staff_alerted_at from offers where id = $1", [offerId]))[0].staff_alerted_at);
});

test("RD-05: drain mode makes no new offers, expires old ones and releases empty rounds", async () => {
  const { slotId, offerId } = await heldOfferForHuy();
  const second = await createSlot({ doctorId: DOCTORS.hung, start: "14:00", end: "14:30" });
  await freeSlotEvent(second);
  const before = process.env.WAITLIST_ENGINE_ENABLED;
  process.env.WAITLIST_ENGINE_ENABLED = "false";
  try {
    await offerEngine.tick();
    assert.equal((await offersOfSlot(second)).length, 0);
    assert.equal(await slotStatus(second), "available");
    assert.equal((await offersOfSlot(slotId))[0].status, "pending");
    await sql("update offers set expires_at = now() - interval '1 second' where id = $1", [offerId]);
    await offerEngine.tick();
    assert.equal((await offersOfSlot(slotId))[0].status, "expired");
    assert.equal(await slotStatus(slotId), "available");
    assert.equal((await sql("select status from offer_rounds where slot_id = $1", [slotId]))[0].status, "stopped");
    assert.equal((await offersOfSlot(slotId)).length, 1);
  } finally {
    if (before === undefined) delete process.env.WAITLIST_ENGINE_ENABLED;
    else process.env.WAITLIST_ENGINE_ENABLED = before;
  }
});

test("SC-003: invalid or excessive sweeper intervals fall back to 15 seconds", () => {
  const config = require("../src/config");
  const before = process.env.WAITLIST_SWEEP_INTERVAL_MS;
  try {
    for (const value of ["0", "-1", "60001", "not-a-number"]) {
      process.env.WAITLIST_SWEEP_INTERVAL_MS = value;
      assert.equal(config.sweepIntervalMs, 15000);
    }
    process.env.WAITLIST_SWEEP_INTERVAL_MS = "60000";
    assert.equal(config.sweepIntervalMs, 60000);
  } finally {
    if (before === undefined) delete process.env.WAITLIST_SWEEP_INTERVAL_MS;
    else process.env.WAITLIST_SWEEP_INTERVAL_MS = before;
  }
});

test("T007: waitlist history retains priority reason and excludes other patients", async () => {
  const waitlist = require("../src/repositories/waitlistRepository");
  const nam = await addEntry({ patientId: PATIENTS.nam, priority: 3 });
  await addEntry({ patientId: PATIENTS.nhi, priority: 1 });
  await api(USERS.staff, `/api/waitlist/${nam.id}/priority`, {
    method: "PATCH", body: { priority: 2, reason: "Bác sĩ đánh giá lại" },
  });
  const mine = await waitlist.listByPatient(PATIENTS.nam);
  assert.deepEqual(mine.map((e) => e.id), [nam.id]);
  const history = await waitlist.history(nam.id);
  assert.equal(history.priorityChanges.length, 1);
  assert.equal(history.priorityChanges[0].reason, "Bác sĩ đánh giá lại");
  assert.deepEqual(history.offers, []);
});

test("T011 / BR-03: settings audit changes atomically, repeated seed leaves edited settings intact", async () => {
  const settings = require("../src/repositories/settingsRepository");
  const { withTransaction } = require("../src/db/pool");
  const { seed } = require("../src/db/seed");
  const updated = await withTransaction((client) =>
    settings.update(client, { responseMinutes: 20, minLeadMinutes: 150, changedBy: USERS.admin }));
  assert.equal(updated.responseMinutes, 20);
  assert.equal(updated.minLeadMinutes, 150);
  const changes = await settings.history();
  assert.deepEqual(changes.map((c) => [c.field, c.oldValue, c.newValue]).sort(), [
    ["min_lead_minutes", 120, 150],
    ["response_minutes", 15, 20],
  ]);
  await seed();
  const afterSeed = await settings.get();
  assert.equal(afterSeed.responseMinutes, 20);
  assert.equal(afterSeed.minLeadMinutes, 150);
});

/* ───────────── Fixes from review (Bước 5.2) ───────────── */

test("CR-01: a cancellation with nobody waiting stays bookable and does not notify staff after the engine runs", async () => {
  const slotId = await createSlot({ doctorId: DOCTORS.tuan });
  const appointmentId = await bookDirectly(PATIENTS.linh, slotId);
  await api(USERS.linh, `/api/appointments/${appointmentId}/cancel`, { method: "POST", body: {} });

  await offerEngine.tick();

  assert.equal(await slotStatus(slotId), "available");
  assert.equal((await sql("select 1 from offer_rounds where slot_id = $1", [slotId])).length, 0);
  assert.equal((await staffNotifications("no_candidate")).length, 0);
  assert.ok((await sql("select processed_at from slot_events where slot_id = $1", [slotId]))[0].processed_at);
  const booking = await api(USERS.nam, "/api/appointments", { method: "POST", body: { slotId, type: "in_person" } });
  assert.equal(booking.status, 201);
});

test("CR-02: unexpected database errors on legacy endpoints return a generic message and roll back", async () => {
  const waitlistRepository = require("../src/repositories/waitlistRepository");
  const original = waitlistRepository.hasWaitingInSpecialization;
  const originalError = console.error;
  waitlistRepository.hasWaitingInSpecialization = async () => {
    throw new Error('relation "waitlist_entries" does not exist');
  };
  console.error = () => {};
  try {
    const { status, body } = await api(USERS.an, "/api/appointments/1/cancel", { method: "POST", body: {} });
    assert.equal(status, 500);
    assert.deepEqual(body, { error: "Lỗi máy chủ" });
  } finally {
    waitlistRepository.hasWaitingInSpecialization = original;
    console.error = originalError;
  }
  assert.equal((await sql("select status from appointments where id = 1"))[0].status, "booked");
});

test("CR-07: an idle engine tick writes no log line", async () => {
  const originalInfo = console.info;
  const lines = [];
  console.info = (...args) => lines.push(args);
  try {
    await offerEngine.tick();
  } finally {
    console.info = originalInfo;
  }
  assert.deepEqual(lines, []);
});
