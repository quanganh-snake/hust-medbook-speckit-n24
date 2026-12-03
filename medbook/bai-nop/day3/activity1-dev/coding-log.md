# coding-log.md — Nhật ký lập trình

> **Day 3 · Activity 1 · Bước 3.** Mỗi đợt: AI sinh code theo `specs/001-waiting-list/tasks.md` + [`dev-context.md`](./dev-context.md) → đọc `git diff` → `npm test && npm run lint` (CSDL `medbook_test`) → ghi nhật ký → commit `feat(waitlist): batch N`. Mục *Developer decisions* do Human điền.

## Batch 1 — Nền tảng, US-01, US-05, Offer Engine chọn & mời

**Ngày:** 2026-12-03 · **Lệnh:** `/speckit-implement` (Batch 1 theo `task-plan.md` §6) · **Nhánh:** `feature/waitlist`

### Task hoàn thành

| Task | Kết quả |
| --- | --- |
| T001 | `.eslintrc.json` (đã tạo ở Bước 0) |
| T002, T003 | `src/config.js` (engine bật/tắt, chu kỳ sweeper ≤ 60 s), `src/events/waitlistBus.js` |
| T004 | `tests/legacy-rules.test.js` — 5 test khóa HT-BR-09, HT-BR-15 trước khi sửa luồng cũ |
| T056 | Script `test` thêm `--test-concurrency=1` |
| T005, T006 | `migrate.js`: vai trò 4 giá trị, `users.doctor_id`, ENT-01…08 với mọi CHECK / chỉ mục duy nhất; `seed.js`: 6 bác sĩ + 1 admin + cấu hình 15 / 120, `on conflict do nothing`, truncate 8 bảng mới |
| T009, T010, T012, T013, T014 | Repository sự kiện, thông báo; mở rộng slot / appointment repository; `src/routes/_wrap.js` |
| T015–T017 | US-01: `waitlistService.createEntry/listEntries/listPatients`, API-01…03 |
| T018, T019 | US-05: `changePriority` (giao dịch, khóa mục chờ, ghi `priority_changes`), API-04 |
| T020, T022 | `offerEngine`: `tick` → sự kiện → vòng cần mời → `offerNext` (T, bộ lọc BR-10, thứ tự BR-11, hạn BR-14, `no_candidate` / `insufficient_time`) |

**Làm một phần, hoàn tất ở đợt sau (chưa đánh dấu `[X]`):** T007 (`listByPatient`, `history` — US-13/US-08, P2), T008 (`findOfferForUpdate`, `transitionOffer`, các hàm liệt kê — Batch 2/3), T011 (`settingsRepository.update/history` — US-18, P3).

### Tệp mới / sửa

- Mới: `src/config.js`, `src/events/waitlistBus.js`, `src/utils/notificationTemplates.js`, `src/repositories/{waitlist,offer,slotEvent,notification,settings,patient}Repository.js`, `src/services/{waitlistService,offerEngine}.js`, `src/routes/{_wrap,waitlist.routes}.js`, `tests/{helpers.js,legacy-rules.test.js,waitlist.test.js}`.
- Sửa: `server.js` (+2 dòng gắn router), `src/db/{migrate,seed,pool}.js`, `src/repositories/{slot,appointment,doctor}Repository.js` (chỉ thêm hàm; `countActiveBySlot` thêm tham số `client` tùy chọn — lời gọi cũ không đổi), `package.json` (script `test`).
- Không sửa: `tests/api.test.js`, error handler chung, `bookAppointment`, `cancelAppointment`, `updateSlot` (Batch 2).

### Quyết định AI đã đưa ra khi code (cần Human xem)

| # | Quyết định | Lý do / nguồn |
| --- | --- | --- |
| B1-1 | **Sửa tài liệu trước code** (Constitution VII): `data-model.md` đặt `offer_rounds.event_id` nhưng `research.md` R-06 và T009 mô tả sự kiện trỏ tới vòng. Chọn `slot_events.round_id` + CHECK `hold_applied = (round_id is not null)`; tạo `offer_rounds` trước `slot_events` | Vòng được tạo trước sự kiện trong giao dịch hủy (AD-06). Đã ghi chú trong `data-model.md` ENT-03 |
| B1-2 | Thêm `withTransaction(fn)` và `queryWith(client, …)` vào `src/db/pool.js` | Bỏ lặp khối begin/commit/rollback trong service mới; service cũ giữ nguyên |
| B1-3 | Bộ chọn ứng viên là **một câu SQL** (`offerRepository.findCandidate`) khóa dòng mục chờ được chọn (`for update of e`) | Gom BR-10 a–g, BR-11, BR-13, BR-26, BR-28 vào một chỗ; thứ tự `QUEUE_ORDER` dùng chung với API-03 (10-Traceability §4 (2)) |
| B1-4 | So sánh ngưỡng T dùng `now()` của CSDL (`slotRepository.hasLeadTime`), không dùng đồng hồ Node | Một nguồn thời gian cho hạn và ngưỡng; tránh lệch giờ giữa app và DB |
| B1-5 | `tick()` đang chạy mà có tín hiệu mới ⇒ chạy thêm một lượt ngay sau (`rerun`), không chạy chồng | contracts/events.md EV-03 yêu cầu "chạy ngay"; bỏ qua tín hiệu sẽ dồn việc tới 15 s |
| B1-6 | Sự kiện `hold_applied = false` mà slot vẫn trống ⇒ engine giữ slot, mở vòng; không có ai ⇒ `no_candidate` + báo staff | research R-06; AC-02.5 |
| B1-7 | API-02 thêm lỗi `404 "Không tìm thấy chuyên khoa"` (contracts/api.md chưa liệt kê) | Tránh lỗi khóa ngoại thành 500. Sẽ ghi vào `api-specification.md` ở Bước 6.2 |
| B1-8 | Test Batch 1 tạo sự kiện "slot trống" bằng cách chèn `slot_events` trực tiếp (`freeSlotEvent`) | Hook hủy lịch / mở lại thuộc Batch 2 (T023, T024); Batch 2 bổ sung test qua API thật |

### Kết quả kiểm tra

```text
DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook_test npm test
# tests 36  # pass 36  # fail 0   (14 cũ + 5 legacy-rules + 17 waitlist)
npm run lint   → không lỗi
```

AC có test sau Batch 1: AC-01.1–01.5, AC-05.1, 05.2, AC-09.2, AC-02.1, 02.2, 02.3, 02.5, 02.6 (+ FR-022 múi giờ), 02.7 (+ CHK004 chạm mép), 02.8, 02.10.

### Vấn đề gặp & xử lý

- Seed có An (bệnh nhân 1) đang có lịch `booked` Tim mạch ⇒ BR-07 chặn An vào danh sách chờ Tim mạch. Test dùng Nam trong vai "An" của Acceptance Criteria; AC-01.3 dùng chính An. Không đổi seed (C-09).
- Không có lỗi test nào cần sửa nguyên nhân gốc ở đợt này.

### Developer decisions

Chấp nhận cả 8 quyết định B1-1…B1-8; cho phép commit Batch 1 và làm tiếp Batch 2. — Tống Bá Quang Anh — 2026-12-03
