---

description: "Tasks for 001-waiting-list — Dynamic Appointment Rescheduling & Waiting List Management"
---

# Tasks: Dynamic Appointment Rescheduling & Waiting List Management

**Input**: `specs/001-waiting-list/` — plan.md, spec.md, research.md, data-model.md, contracts/api.md, contracts/events.md, quickstart.md

**Tests**: REQUESTED — Constitution VIII (mỗi AC ≥ 1 test, luồng chạm chỉ mục duy nhất phải có test đồng thời). Test viết vào `tests/waitlist.test.js` (+ `tests/legacy-rules.test.js` cho quy tắc cũ); `tests/api.test.js` KHÔNG sửa.

**Organization**: theo user story của spec.md. Nhãn `[USn]` = User Story n của spec.md (mã Requirement Package trong ngoặc).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: chạy song song được (khác file, không phụ thuộc task chưa xong)
- Đường dẫn tính từ `medbook/`

---

## Phase 1: Setup (Shared Infrastructure)

- [X] T001 Khôi phục `.eslintrc.json` theo cấu hình đã mô tả ở CTX-HT-07 §8 (eslint:recommended, no-unused-vars bỏ qua `_`, no-undef, semi) để `npm run lint` chạy được
- [X] T002 [P] Tạo `src/config.js`: `WAITLIST_ENGINE_ENABLED` (mặc định true), `WAITLIST_SWEEP_INTERVAL_MS` (mặc định 15000; giá trị ≤ 0 hoặc > 60000 bị thay bằng 15000 để giữ SC-003 — analyze A6) — research R-01, RD-05
- [X] T003 [P] Tạo `src/events/waitlistBus.js`: `EventEmitter` một tín hiệu `waitlist:work` không mang dữ liệu — contracts/events.md EV-03
- [X] T004 [P] Viết `tests/legacy-rules.test.js` bảo vệ quy tắc cũ chưa có test trước khi sửa `cancelAppointment` / `updateSlot`: hủy lịch người khác 403, hủy hai lần 409, hủy lịch không tồn tại 404 (HT-BR-09); trạng thái slot sai 400 (HT-BR-15) — 10-RequirementTraceability §4 (1)
- [X] T056 Sửa script `test` trong `package.json` thành `node --test --test-concurrency=1 tests/*.test.js`: các file test dùng chung DB và `truncate` trước mỗi test, chạy song song làm dữ liệu bị xóa chéo (analyze A1) — không đổi nội dung test nào

---

## Phase 2: Foundational (Blocking Prerequisites)

**⚠️ Không story nào bắt đầu trước khi phase này xong**

- [X] T005 Mở rộng `src/db/migrate.js`: CHECK vai trò 4 giá trị (drop/add constraint idempotent), `users.doctor_id` + chỉ mục duy nhất từng phần; tạo ENT-01…ENT-08 với mọi CHECK và chỉ mục của data-model.md (gồm `one_open_round_per_slot`, `one_pending_offer_per_slot`, `one_pending_offer_per_patient`, `one_waiting_entry_per_patient_specialization`); chỉ mục `slots(doctor_id, date)`, `appointments(patient_id)` (R-19)
- [X] T006 Mở rộng `src/db/seed.js`: 6 tài khoản `doctor` (id 9–14, `doctor_id` 1–6), 1 `admin` (id 15), `waitlist_settings` (15, 120) — `on conflict do nothing`; `resetData` truncate thêm 8 bảng mới; đặt lại sequence `users_id_seq` (BR-30, FR-023)
- [X] T007 [P] `src/repositories/waitlistRepository.js`: create, findDetailedById, findForUpdate, listQueue (`QUEUE_ORDER` dùng chung với bộ chọn), hasWaitingInSpecialization, updatePriority + priority_changes, close có điều kiện, listByPatient, history
- [X] T008 [P] `src/repositories/offerRepository.js`: openRound, findOpenRoundForUpdate, endRound có điều kiện, createOffer, findOfferForUpdate, endOffer (`where status='pending' returning`), findCandidate theo BR-10 a–g + BR-26/28, thứ tự BR-11; listForStaff, listByPatient, listOverdue, listUrgentToAlert, listSlotsNeedingOffer
- [X] T009 [P] `src/repositories/slotEventRepository.js`: insert(client, {slotId, source, roundId}) — `hold_applied` suy ra từ `roundId` (CHECK ENT-03); listPendingIds + claimById (`for update skip locked`, mỗi event giao dịch riêng, lỗi một event không chặn event khác), markProcessed
- [X] T010 [P] `src/repositories/notificationRepository.js`: notifyPatient / notifyDoctor / notifyStaff (cùng giao dịch), nội dung tiếng Việt ở `utils/notificationTemplates.js`, listForUser(user) 50 mới nhất
- [X] T011 [P] `src/repositories/settingsRepository.js` (get, update + settings_changes, history) và `src/repositories/patientRepository.js` (list)
- [X] T012 Mở rộng `src/repositories/slotRepository.js`: `findForUpdateWithContext(client, id)` trả doctor, specialization, `slot_start_at = (date + start_time) at time zone 'Asia/Ho_Chi_Minh'` (BR-23, R-08); `updateTimesAndStatus(client, …)` cho `updateSlot` trong giao dịch
- [X] T013 Mở rộng `src/repositories/appointmentRepository.js`: `countOverlapping(client, patientId, slotId)` (lịch hoạt động chồng giờ, cùng ngày), `countActiveInSpecialization(client, patientId, specializationId)`, `listByDoctor(doctorId, date)` không `patientPhone`
- [X] T014 Tạo `src/routes/_wrap.js`: bọc lỗi không có `statusCode` thành `httpError(500, "Lỗi máy chủ")` cho router mới, không đụng error handler cũ (S-05, C-08)

**Checkpoint**: `npm run db:migrate && npm run db:seed` chạy 2 lần liên tiếp không lỗi; 14 test cũ xanh.

---

## Phase 3: User Story 1 — US-01 Staff thêm bệnh nhân vào danh sách chờ (P1) 🎯 MVP

**Goal**: staff tạo mục chờ hợp lệ. **Independent Test**: AC-01.1…01.5.

- [X] T015 [P] [US1] Test AC-01.1…01.5 trong `tests/waitlist.test.js`
- [X] T016 [US1] `src/services/waitlistService.js`: `createEntry` (BR-04, 06, 07 — kiểm bác sĩ thuộc chuyên khoa, khoảng ngày, trùng mục chờ, lịch hoạt động cùng chuyên khoa; bắt vi phạm chỉ mục duy nhất ⇒ 409), `listPatients`, `listEntries` (thứ tự xét)
- [X] T017 [US1] `src/routes/waitlist.routes.js`: API-01 `GET /api/patients`, API-02 `POST /api/waitlist`, API-03 `GET /api/waitlist` (staff); gắn trong `server.js`

---

## Phase 4: User Story 2 — US-05 Đổi mức ưu tiên kèm lý do (P1)

- [X] T018 [P] [US2] Test AC-05.1, AC-05.2, AC-09.2 (thời điểm vào danh sách không đổi) trong `tests/waitlist.test.js`
- [X] T019 [US2] `waitlistService.changePriority` (BR-05, 22, 24) + API-04 `PATCH /api/waitlist/:id/priority` trong `src/routes/waitlist.routes.js`

---

## Phase 5: User Story 3 — US-02 Tự động mời bệnh nhân phù hợp nhất (P1)

**Goal**: slot trống ⇒ đúng 1 đề xuất cho ứng viên ưu tiên nhất. **Independent Test**: AC-02.1…02.11.

- [X] T020 [P] [US3] Test AC-02.1, 02.2, 02.3, 02.5, 02.6, 02.7, 02.8, 02.10 + FR-022 (giờ slot hiểu theo UTC+7: hạn trả lời và ngưỡng T tính đúng với slot tạo theo giờ Việt Nam — analyze A3) (gọi `offerEngine.tick()` trực tiếp — R-09) trong `tests/waitlist.test.js`
- [X] T021 [P] [US3] Test AC-02.4 (mở lại slot chặn kích hoạt; thêm slot mới không), AC-02.9 (đặt thường slot đang giữ ⇒ 409), AC-02.11 (chặn / sửa giờ / mở lại slot đang giữ) trong `tests/waitlist.test.js`
- [X] T022 [US3] `src/services/offerEngine.js`: `processEvents`, `offerNext(roundId)` (khóa slot → vòng; T, BR-12; tạo đề xuất hạn `least(now()+X, slot_start_at)`; kết thúc `no_candidate` / `insufficient_time` + nhả slot + thông báo staff), `tick()` không chạy chồng, mỗi việc một giao dịch + try/catch (F-02) — BR-09…14, 19, 23, 26, 28
- [X] T023 [US3] Mở rộng `appointmentService.cancelAppointment` trong `src/services/appointmentService.js`: trong giao dịch cũ — nếu engine bật và có mục chờ `waiting` cùng chuyên khoa ⇒ slot giữ `booked` + mở vòng + `slot_events(hold=true)`; ngược lại slot `available` + `slot_events(hold=false)` (khi engine bật); sau commit phát `waitlist:work` — BR-09 a, AD-06
- [X] T024 [US3] Sửa `slotService.updateSlot` trong `src/services/slotService.js`: giao dịch + khóa slot (đóng HT-GAP-10); slot có vòng `open`: `booked` ⇒ hủy đề xuất pending (`slot_unavailable`) + vòng `stopped` + thông báo; `available` / đổi giờ ⇒ 409 "Khung giờ đang được giữ cho danh sách chờ"; mở lại slot chặn ⇒ như T023 với `source='slot_reopened'` — BR-09 b, BR-27; giữ nguyên mọi phản hồi cũ
- [X] T025 [US3] `server.js`: khi engine bật, đăng ký `waitlistBus.on('waitlist:work', offerEngine.tick)`

---

## Phase 6: User Story 4 — US-10 Bệnh nhân thấy đề xuất (P1)

- [X] T026 [P] [US4] Test AC-10.1, AC-10.2 (API-11 chỉ đề xuất của mình, không `priority`; API-14 thông báo `offer_created`)
- [X] T027 [US4] `src/services/offerService.js`: `listMyOffers` (BR-21); `src/services/notificationService.js`: `listMine` — dùng `notificationRepository.listForUser`
- [X] T028 [US4] `src/routes/offers.routes.js` API-11 `GET /api/my-offers`; `src/routes/notifications.routes.js` API-14 `GET /api/notifications`; gắn trong `server.js`

---

## Phase 7: User Story 5 — US-11 Bệnh nhân chấp nhận đề xuất (P1)

- [X] T029 [P] [US5] Test AC-11.1…11.5, 11.7, AC-11.10 trong `tests/waitlist.test.js` (AC-11.6 ở T033 — analyze A9)
- [X] T030 [P] [US5] Test đồng thời AC-11.8 (2 request chấp nhận `Promise.all` ⇒ đúng 1 thành công, 1 lịch hoạt động) và AC-11.9 (chấp nhận đồng thời với `tick()` khi `expires_at = now()` ⇒ đúng một kết quả)
- [X] T031 [US5] `offerService.accept` (đọc slot_id → khóa slot → khóa đề xuất; sở hữu; `now() < expires_at` bằng đồng hồ DB; hình thức hợp lệ; chồng giờ ⇒ `cancelled conflict` + commit + 409 + tín hiệu; quá hạn ⇒ `expired` + commit + 409 + tín hiệu; hợp lệ ⇒ `appointmentRepository.create` + đề xuất `accepted` + mục chờ `scheduled` + vòng `filled` + thông báo bệnh nhân, staff, bác sĩ) — BR-14, 16, 20, 21
- [X] T032 [US5] API-12 `POST /api/offers/:id/accept` trong `src/routes/offers.routes.js`

---

## Phase 8: User Story 6 — US-12 Bệnh nhân từ chối (P1)

- [X] T033 [P] [US6] Test AC-12.1 (= AC-03.1), AC-12.2 (= AC-03.8 a, b, c), AC-11.6
- [X] T034 [US6] `offerService.decline` + API-13 `POST /api/offers/:id/decline` — BR-17, 21

---

## Phase 9: User Story 7 — US-03 Chuyển người tiếp theo khi từ chối / hết hạn (P1)

- [X] T035 [P] [US7] Test AC-03.2 (hết hạn không thao tác, người tiếp theo được mời trong cùng `tick`), AC-03.3, AC-03.4, AC-03.5, AC-03.6, BR-33 (Khẩn chờ ≥ X/2 ⇒ 1 thông báo staff), chế độ xả RD-05
- [X] T036 [US7] `offerEngine.expireOffers`, `expireEntries` (BR-08, 25), `alertUrgent` (BR-33 — ngưỡng = nửa khoảng trả lời thực của đề xuất, Human chốt Bước 2.2), chế độ xả khi `WAITLIST_ENGINE_ENABLED=false` (đóng vòng không còn đề xuất, nhả slot) trong `src/services/offerEngine.js`
- [X] T037 [US7] `src/jobs/offerSweeper.js`: `start()` chạy `tick()` ngay rồi `setInterval`, `stop()`; `server.js start()` gọi sweeper (test không gọi `start()`) — BR-32, AD-03

---

## Phase 10: User Story 8 — US-04 Staff theo dõi đề xuất, được báo (P1)

- [X] T038 [P] [US8] Test AC-04.1, AC-04.2 (API-07 + thông báo staff `slot_filled`, `no_candidate`, `insufficient_time`)
- [X] T039 [US8] `offerService.listPendingForStaff` + API-07 `GET /api/offers` trong `src/routes/offers.routes.js`

---

## Phase 11: Giao diện cho luồng MVP (P1)

- [X] T040 [US1] `public/index.html`, `public/js/views/staff.js`, `public/js/state.js`: panel "Danh sách chờ" (form thêm: bệnh nhân, chuyên khoa, bác sĩ tùy chọn, ưu tiên, khoảng ngày; bảng theo thứ tự xét; đổi ưu tiên có lý do), "Đề xuất đang chờ", thông báo; slot đang giữ hiển thị "Đang giữ cho danh sách chờ"
- [X] T041 [US4] `public/index.html`, `public/js/views/patient.js`: thẻ đề xuất (bác sĩ, phòng, ngày giờ, **đồng hồ đếm ngược** tới `expiresAt`, chọn hình thức, Chấp nhận / Từ chối), thông báo
- [X] T042 `public/js/main.js`: nạp đề xuất / thông báo trong `loadAll`; làm mới sau thao tác bằng `medbook:reload`

**Checkpoint MVP**: kịch bản quickstart §2 bước 1–5 chạy được bằng giao diện.

---

## Phase 12: User Story 9 — US-06, 07, 09, 13, 14 (P2)

- [ ] T043 [P] [US9] Test AC-06.1…06.3, AC-07.1, AC-09.1, AC-13.1, AC-14.1, AC-14.2
- [ ] T044 [US9] `waitlistService.removeEntry` (BR-08, 25), `leaveEntry` (BR-21, 25), `listMyEntries`; API-05, API-09, API-10 trong `src/routes/waitlist.routes.js`
- [ ] T045 [US9] `offerService.withdraw` (bắt buộc lý do — BR-18, 26, 34) + API-08 `POST /api/offers/:id/withdraw`
- [ ] T046 [US9] UI: nút Gỡ / Rút (nhập lý do) ở `public/js/views/staff.js`; "Danh sách chờ của tôi" + Rời ở `public/js/views/patient.js`

## Phase 13: User Story 10 — US-15, US-17 (P2)

- [ ] T047 [P] [US10] Test AC-15.1, AC-15.2, AC-17.1…17.3, API-20
- [ ] T048 [US10] `src/services/doctorScheduleService.js` + `src/routes/doctor.routes.js` (API-15, 16); `userRepository.findDoctorIdByUser`
- [ ] T049 [US10] `src/services/settingsService.js` + `src/routes/admin.routes.js` (API-17, 18, 20)
- [ ] T050 [US10] UI `public/js/views/doctor.js`, `public/js/views/admin.js`; điều hướng 4 vai trò trong `public/js/main.js`, `public/index.html`

## Phase 14: User Story 11 — US-08, 16, 18 (P3)

- [ ] T051 [P] [US11] Test API-06 lịch sử, thông báo bác sĩ `slot_filled` (US-16), API-19
- [ ] T052 [US11] API-06 `GET /api/waitlist/:id/history`, API-19 `GET /api/admin/waitlist-settings/history`; UI xem lịch sử

---

## Phase 15: Polish & Cross-Cutting

- [ ] T053 Chạy `npm test && npm run lint` trên `DATABASE_URL` thực hành; đo `node --test --experimental-test-coverage tests/*.test.js`
- [ ] T054 Chạy kịch bản thủ công `quickstart.md` §2
- [ ] T055 [P] Cập nhật `MEDBOOK.md` (API mới, biến môi trường, tài khoản doctor/admin)

---

## Dependencies & Execution Order

```mermaid
flowchart LR
  P1[Phase 1 Setup] --> P2[Phase 2 Foundational]
  P2 --> US1[US1 / US-01] --> US2[US2 / US-05]
  US1 --> US3[US3 / US-02]
  US3 --> US4[US4 / US-10] --> US5[US5 / US-11]
  US4 --> US6[US6 / US-12]
  US3 --> US7[US7 / US-03]
  US3 --> US8[US8 / US-04]
  US5 & US6 & US7 & US8 --> UI[Phase 11 UI MVP]
  UI --> US9[US9 P2] & US10[US10 P2] --> US11[US11 P3] --> POL[Polish]
```

- Trong mỗi story: test trước (phải đỏ) → repository/service → route → UI.
- `tests/waitlist.test.js` là một file: các task test `[P]` của các story khác nhau **không** chạy song song thực sự (cùng file) — đánh `[P]` chỉ trong phạm vi story.

## Parallel Example (Phase 2)

```text
T007 waitlistRepository · T008 offerRepository · T009 slotEventRepository · T010 notificationRepository · T011 settings/patient repositories
```

## Implementation Strategy

- **MVP** = Phase 1–11 (8 story Must, đúng PrioritizedBacklog). Dừng kiểm chứng sau mỗi đợt.
- **Đợt triển khai (theo HUONG-DAN §5 Bước 3)**: Batch 1 = Phase 1–2 + T016–T017, T019, T022 (migration, repository, Offer Engine) · Batch 2 = T023–T025, T027–T034 (hook sau commit, chấp nhận / từ chối, xung đột, đồng thời) · Batch 3 = T035–T042 (sweeper, API còn lại, UI). P2 / P3 (Phase 12–14) theo quyết định nhóm ở `task-plan.md`.

---

## Phase 16: Convergence

- [X] T057 Sửa `quickstart.md` §2 bước 1, 4, 5: dùng **Đỗ Hoàng Nam** thay **Nguyễn Minh An** (seed An có lịch `booked` Tim mạch ⇒ BR-07 từ chối tạo mục chờ); ghi chú bước 5 (màn hình bác sĩ) và bước 6 (admin) thuộc T050 / T049 per US1/AC3 (contradicts)
- [X] T058 Đồng bộ `contracts/api.md` với code: API-02 thêm 404 `Không tìm thấy chuyên khoa`; API-03 400 `Trạng thái mục chờ không hợp lệ`; API-07 / API-11 `?status=` + 400 `Trạng thái đề xuất không hợp lệ`; API-12 kiểm hình thức (400) trước sở hữu (404); HT-API-11 slot đang giữ + body rỗng ⇒ 200 không đổi; mọi lỗi 5xx (kể cả endpoint cũ) trả `Lỗi máy chủ` (review CR-02) per plan: contracts (partial)
- [ ] T059 [TECH DEBT — review CR-06] `waitlistService.createEntry` lấy "hôm nay (UTC+7)" từ CSDL thay vì đồng hồ Node per FR-022 (partial)
- [ ] T060 [TECH DEBT — review CR-05] UI staff hiển thị "Đang giữ cho danh sách chờ" cho mọi slot có vòng `open` (kể cả chưa có đề xuất pending) per T040 / FR-013 (partial)
- [ ] T061 [TECH DEBT — review CR-03, cần BA xác nhận] Quyết định BR-28 có áp dụng lúc chấp nhận; nếu có, `offerService.accept` từ chối khi bệnh nhân đã có lịch hoạt động cùng chuyên khoa per FR-014 (partial)
