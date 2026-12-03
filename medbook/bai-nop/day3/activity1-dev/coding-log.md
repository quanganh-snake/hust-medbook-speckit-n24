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

## Batch 2 — Hook sau commit, chấp nhận / từ chối, xung đột, đồng thời

**Ngày:** 2026-12-03 · **Lệnh:** `/speckit-implement` (Batch 2 theo `task-plan.md` §6)

### Task hoàn thành

| Task | Kết quả |
| --- | --- |
| T023 | `appointmentService.cancelAppointment`: trong giao dịch cũ, có người chờ cùng chuyên khoa ⇒ slot giữ `booked` + vòng `open` + `slot_events(hold=true)`; không có ⇒ slot `available` + `slot_events(hold=false)`; chế độ xả ⇒ hành vi cũ; sau commit phát `waitlist:work`. Response không đổi |
| T024 | `slotService.updateSlot` viết lại trong giao dịch + khóa slot (đóng HT-GAP-10). Slot đang giữ: chặn ⇒ hủy đề xuất (`slot_unavailable`) + vòng `stopped` + báo bệnh nhân; mở lại / đổi giờ ⇒ 409. Mở lại slot bị chặn ⇒ như T023 (`slot_reopened`). Thông báo lỗi cũ giữ nguyên |
| T025 | `server.js start()`: đăng ký `waitlist:work → offerEngine.tick()` khi engine bật |
| T026–T028 | `offerService.listMine`, `notificationService.listMine`; API-11 (`offers.routes.js`), API-14 (`notifications.routes.js`) |
| T029–T032 | `offerService.accept` (khóa slot → đề xuất, đồng hồ CSDL, trùng giờ ⇒ `cancelled/conflict`, quá hạn ⇒ `expired`, hợp lệ ⇒ lịch `booked` + đề xuất `accepted` + mục chờ `scheduled` + vòng `filled` + thông báo bệnh nhân / staff / bác sĩ); API-12 |
| T033, T034 | `offerService.decline` + API-13 |
| T038, T039 | `offerService.listForStaff` + API-07 |

**Dọn dẹp:** xóa `slotRepository.updateSlot` (bản cũ không giao dịch) — không còn nơi gọi sau T024.

### Quyết định AI đã đưa ra khi code (cần Human xem)

| # | Quyết định | Lý do / nguồn |
| --- | --- | --- |
| B2-1 | Logic "giữ slot hay trả slot" (≈ 10 dòng) **lặp lại** trong `appointmentService.releaseToWaitlist` và `slotService.updateSlot` | Constitution III cấm service gọi service; chưa có tầng dùng chung. Ứng viên TECH DEBT cho review |
| B2-2 | Chấp nhận / từ chối một đề xuất đã quá hạn mà sweeper chưa đánh dấu: đánh dấu `expired` + báo bệnh nhân, **commit**, rồi trả 409 "Đề xuất đã hết hạn" và đánh thức engine | T031; AC-11.4 — người tiếp theo được mời ngay, không chờ sweeper |
| B2-3 | `accept` kiểm tra hình thức khám (400) **trước** quyền sở hữu (404) | Không lộ thông tin: 400 không cho biết đề xuất có tồn tại hay không |
| B2-4 | `PUT /api/slots/:id` với slot đang giữ: `{status:"booked"}` ⇒ dừng vòng; có đổi giờ (kể cả kèm `booked`) hoặc `available` ⇒ 409; body rỗng ⇒ không đổi gì, 200 | BR-27, AC-02.11 không nói tới body rỗng — chọn hành vi an toàn |
| B2-5 | Kiểm tra quá hạn dùng `now()` của giao dịch (đồng hồ CSDL), cùng nguồn với engine | Khóa slot → đề xuất bảo đảm chỉ một bên thắng; sai lệch tối đa = thời gian chờ khóa (mili giây) |
| B2-6 | API-07 nhận `?status=` (mặc định `pending`), trạng thái lạ ⇒ 400 "Trạng thái đề xuất không hợp lệ"; API-11 tương tự (mặc định: mọi trạng thái) | contracts/api.md chỉ ghi `status=pending`; ghi vào `api-specification.md` Bước 6.2 |
| B2-7 | Thông báo `slot_filled` cho bác sĩ / staff không chứa tên bệnh nhân | contracts/events.md §5 + BR-21 |

### Kết quả kiểm tra

```text
DATABASE_URL=…/medbook_test npm test   → # tests 55  # pass 55  # fail 0   (chạy lại 3 lần: 55/55 cả 3 lần)
npm run lint                           → không lỗi
```

Test mới (19): HT-API-16 giữ / không giữ slot, AC-02.4, 02.9, 02.11, AC-10.1/10.2, AC-11.1–11.10 (AC-11.8 ba request đồng thời; AC-11.9 lặp 5 lần chấp nhận sát hạn song song với `tick()`), AC-12.1 (= AC-03.1), AC-12.2 (= AC-03.8), AC-04.1, AC-04.2. 14 test cũ và 5 test legacy-rules vẫn xanh ⇒ HT-API-11 / 16 không đổi hành vi khi không có danh sách chờ.

### Vấn đề gặp & xử lý

- Không có test đỏ ở đợt này. Rủi ro còn lại: AC-11.9 là test không tất định (thắng thua tùy thời điểm) — test kiểm cả hai nhánh, chỉ khẳng định bất biến "đúng một kết quả, ≤ 1 lịch hoạt động".

### Developer decisions

Chấp nhận B2-1…B2-7, commit Batch 2 và tiếp tục Batch 3. — Tống Bá Quang Anh — 2026-12-03

## Batch 3 — Sweeper, hết hạn, cảnh báo Khẩn, chế độ xả, UI

**Ngày:** 2026-12-03 · **Lệnh:** `/speckit-implement` (Batch 3 theo `task-plan.md` §6)

### Task hoàn thành

| Task | Kết quả |
| --- | --- |
| T007, T008, T011 | Hoàn thành phần repository còn lại: lịch sử mục chờ/ưu tiên, truy vấn theo bệnh nhân, danh sách đề xuất quá hạn/Khẩn/vòng cần xử lý, cập nhật cấu hình + audit trong giao dịch |
| T035, T036 | `offerEngine.tick()` tự hết hạn đề xuất; đóng mục chờ quá ngày theo giờ Việt Nam, hủy đề xuất tương ứng; báo staff một lần sau nửa *khoảng trả lời thực* của đề xuất Khẩn; drain mode không mời mới, chỉ hết hạn và đóng vòng rỗng |
| T037 | `offerSweeper.start/stop`: chạy ngay khi khởi động và mỗi 15 giây; `server.js start()` gắn sweeper, test import `app` không chạy timer |
| T040–T042 | UI staff: biểu mẫu danh sách chờ, đổi ưu tiên có lý do, danh sách đề xuất/ thông báo/ trạng thái slot giữ. UI patient: thẻ đề xuất, hạn đếm ngược, chấp nhận/từ chối, thông báo; tải lại dữ liệu sau thao tác. Doctor/admin có giao diện đọc-only để không lỗi đăng nhập |
| T005, T009 | Bổ sung chỉ mục `slots(doctor_id,date)`, `appointments(patient_id)`; sự kiện được chọn theo ID và claim riêng từng giao dịch `skip locked`, để lỗi một sự kiện không chặn sự kiện tiếp theo (F-02) |

### Quyết định AI đã đưa ra khi code (cần Human xem)

| # | Quyết định | Lý do |
| --- | --- | --- |
| B3-1 | Batch event: đọc tối đa 20 ID, claim từng ID `for update skip locked`, thay vì lặp `claimNext()` | Lỗi ở sự kiện đầu không ngăn các sự kiện sau trong cùng lượt (F-02) |
| B3-2 | Khi tắt engine, sự kiện cũ được đánh dấu đã xử lý, vòng còn đề xuất `pending` chờ hết hạn; vòng rỗng dừng và nhả slot | RD-05 không tạo đề xuất mới; không để slot giữ mãi |
| B3-3 | Nếu mục chờ hết hạn ngày trong lúc có đề xuất chờ, hủy đề xuất với `entry_closed`, thông báo bệnh nhân và xét người kế tiếp cùng lượt | BR-08, BR-25; giao dịch khóa slot → đề xuất → mục chờ |
| B3-4 | UI gọi API nạp lại sau thao tác, không dùng polling; đồng hồ đếm ngược cập nhật 1 giây và dừng khi đăng xuất hoặc không còn đề xuất | Giữ JS đơn giản; sweeper tiếp tục làm việc ở server khi trang không mở |
| B3-5 | Doctor/admin chỉ thấy màn hình báo vai trò chưa có UI (không xem dữ liệu staff/patient), vì P2/P3 ngoài MVP | Không để `NAV[role]` thiếu khiến app lỗi đăng nhập |
| B3-6 | Bổ sung kiểm tra repository settings/history và seed lặp không ghi đè cấu hình mới; chưa công khai API cấu hình (P3) | T011 nằm trong phạm vi T001–T042 nhưng US-18 ngoài phạm vi |

### Kiểm tra

```text
DATABASE_URL=…/medbook_test npm test → 66/66 PASS, 14 test cũ nguyên vẹn
npm run lint → PASS
npm run db:migrate × 2; npm run db:seed × 2 trên medbook_test → PASS (idempotent)
Browser WebKit http://localhost:4300 → staff tạo mục chờ Nam, thêm/chặn/mở lại slot BS Tuấn;
  staff thấy đề xuất và nhãn slot “Đang giữ cho danh sách chờ”;
  patient Nam thấy đồng hồ đếm ngược, chấp nhận, thấy lịch booked và thông báo → PASS.
```

**Lỗi đã sửa:** test RD-05 thất bại (slot còn `booked` vì `listOpenRoundsForDrain` trả object `{slotId}` thay vì số ID). Sửa trả `rows.map(row => row.slotId)`; chạy lại 66/66 pass.

### Developer decisions

Chấp nhận B3-1…B3-6, commit Batch 3 và chuyển sang Bước 4. — Tống Bá Quang Anh — 2026-12-03

## Fixes from review (Bước 5.2)

**Ngày:** 2026-12-03 · Phạm vi: chỉ các mục Decision = Accept **và** FIX NOW trong `review-report.md`.

| ID | Sửa | Test chứng minh |
| --- | --- | --- |
| CR-01 (High) | `src/services/offerEngine.js` `processNextEvent`: sự kiện không giữ slot chỉ mở vòng khi `hasWaitingInSpecialization` — hủy lịch thường không còn bị giữ slot / thông báo "không có ứng viên" | `CR-01: a cancellation with nobody waiting stays bookable…` |
| CR-02 (Medium) | `server.js` error handler: `status >= 500` ⇒ `"Lỗi máy chủ"`; 4xx giữ thông báo cũ | `CR-02: unexpected database errors on legacy endpoints…` |
| CR-07 (Low) | `offerEngine.runOnce`: chỉ `console.info` khi có ít nhất một số đếm > 0 | `CR-07: an idle engine tick writes no log line` |

**Kiểm tra:** `npm test` 69/69 pass · `npm run lint` 0 lỗi. TECH DEBT (CR-03…06, 08, 09) giữ nguyên, ghi vào `dev-handoff.md`.

**Bài học:** CR-01 là lỗi mà 66 test không bắt được — test `HT-API-16 …keeps the old behaviour` chỉ kiểm trạng thái **trước** khi engine chạy. Review đọc code tìm ra; test mới kiểm cả sau `tick()`.
