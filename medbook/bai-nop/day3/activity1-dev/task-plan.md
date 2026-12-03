# task-plan.md — Coding Plan & Selected Task

> **Day 3 · Activity 1 · Bước 1.4.** Đầu vào: `specs/001-waiting-list/tasks.md` (56 task, sau `/speckit-analyze` lượt 2), `plan.md`, `spec.md`, `bai-nop/day2/act2-architecture-blueprint/`. Không thêm task ngoài `tasks.md`; không sửa hợp đồng của endpoint hiện có ngoài hai thay đổi đã chốt (HT-API-11, HT-API-16 — contracts/api.md §2).

## 1. Phân rã công việc (Task Breakdown)

| Nhóm | Task | Story / AC | File chính | Phụ thuộc | [P] | Ước lượng |
| --- | --- | --- | --- | --- | :---: | :---: |
| Setup | T001 ESLint config | Cổng lint | `.eslintrc.json` | — | | S |
| Setup | T002 config, T003 bus | R-01, EV-03 | `src/config.js`, `src/events/waitlistBus.js` | — | ✓ | S |
| Setup | T004 test quy tắc cũ | HT-BR-09, 15 | `tests/legacy-rules.test.js` | — | ✓ | S |
| Setup | T056 test tuần tự | A1 | `package.json` | — | | S |
| Foundational | T005 migration | data-model ENT-01…08 | `src/db/migrate.js` | — | | M |
| Foundational | T006 seed | BR-30 | `src/db/seed.js` | T005 | | S |
| Foundational | T007–T011 repository mới | — | `src/repositories/*` | T005 | ✓ | L |
| Foundational | T012, T013 mở rộng repository cũ | BR-23, 16, 28 | `slotRepository.js`, `appointmentRepository.js` | T005 | | M |
| Foundational | T014 bọc lỗi | S-05 | `src/routes/_wrap.js` | — | | S |
| US-01 | T015–T017 | AC-01.1…01.5 | `waitlistService.js`, `waitlist.routes.js` | T007 | | M |
| US-05 | T018–T019 | AC-05.x, 09.2 | như trên | T016 | | S |
| US-02 | T020–T025 | AC-02.1…02.11 | `offerEngine.js`, `appointmentService.js`, `slotService.js`, `server.js` | T007–T013 | | L |
| US-10 | T026–T028 | AC-10.x | `offerService.js`, `notificationService.js`, routes | T022 | | M |
| US-11 | T029–T032 | AC-11.1…11.10 | `offerService.js`, `offers.routes.js` | T027 | | L |
| US-12 | T033–T034 | AC-12.x, 11.6 | `offerService.js` | T027 | | S |
| US-03 | T035–T037 | AC-03.x, BR-32, 33 | `offerEngine.js`, `src/jobs/offerSweeper.js` | T022 | | M |
| US-04 | T038–T039 | AC-04.x | `offerService.js`, `offers.routes.js` | T027 | | S |
| UI MVP | T040–T042 | US-01, 10, 11, 12 | `public/js/views/{staff,patient}.js`, `main.js`, `index.html` | API | | L |
| P2 US-06/07/09/13/14 | T043–T046 | AC-06…14 | waitlist / offer service + UI | MVP | | M |
| P2 US-15/17 | T047–T050 | AC-15, 17 | `doctorScheduleService.js`, `settingsService.js`, views mới | MVP | | L |
| P3 US-08/16/18 | T051–T052 | BR-22, 20, 03 | routes + UI lịch sử | P2 | | M |
| Polish | T053–T055 | — | — | tất cả | | S |

## 2. Mô-đun bị ảnh hưởng

| Mô-đun | Loại | Ghi chú |
| --- | --- | --- |
| `src/db/migrate.js`, `seed.js` | Extend | Idempotent, seed không ghi đè |
| `src/services/appointmentService.js` | Extend | Chỉ `cancelAppointment` |
| `src/services/slotService.js` | **Modify** | `updateSlot` chuyển sang giao dịch |
| `src/repositories/slotRepository.js`, `appointmentRepository.js` | Extend | Thêm hàm, không sửa hàm cũ |
| `server.js` | Extend | Gắn router, sweeper |
| Service / repository / route mới | New | 6 service, 6 repository, 5 router |
| `public/` | Extend + New | |

## 3. Thay đổi API / UI / CSDL

- **API mới:** API-01…API-20 (contracts/api.md). **API cũ đổi hành vi có điều kiện:** HT-API-16, HT-API-11. **Dữ liệu demo:** HT-API-02 trả thêm 7 tài khoản.
- **CSDL:** 8 bảng mới, `users.role` CHECK 4 giá trị, `users.doctor_id`; 2 chỉ mục hiệu năng mới.
- **UI:** staff (danh sách chờ, đề xuất đang chờ, thông báo), patient (thẻ đề xuất + đếm ngược, danh sách chờ của tôi), doctor, admin.

## 4. Rủi ro và giả định

| Rủi ro | Biện pháp trong kế hoạch |
| --- | --- |
| **Đồng thời** — hai yêu cầu chấp nhận; chấp nhận đúng lúc hết hạn; deadlock hủy lịch ↔ engine ↔ chặn slot | Thứ tự khóa slot → vòng → đề xuất (R-07); update có điều kiện; 4 chỉ mục duy nhất; test T030 |
| **Múi giờ (HT-GAP-23)** — DB chạy UTC, giờ slot là UTC+7 | `slot_start_at` tính bằng `at time zone 'Asia/Ho_Chi_Minh'` (T012); test T020 |
| **Đặt trùng lịch (HT-GAP-03)** — luồng đặt thường vẫn cho trùng giờ | Chỉ luồng danh sách chờ chặn (BR-10 e, BR-16); không sửa HT-API-12 (R-16 đã chấp nhận) |
| Test chạy song song xóa dữ liệu của nhau | T056 |
| `updateSlot` không giao dịch (HT-GAP-10) | T024 |
| Seed ghi đè (HT-GAP-01) | Dữ liệu mới `on conflict do nothing` (T006); không sửa seed cũ |
| **Giả định:** chạy một tiến trình ứng dụng; thiết kế vẫn đúng khi nhiều bản (skip locked) | — |
| **Chưa chốt:** ngưỡng BR-33 (analyze A2) | Bước 2.2 |

## 5. Chiến lược kiểm thử đơn vị

- Test tích hợp theo khuôn `tests/api.test.js` (HTTP thật + PostgreSQL thật, `migrateAndSeed({reset:true})` trước mỗi test). Mỗi test có chú thích `// AC-xx.y`.
- Thời gian: không chờ thật — đẩy `expires_at` / tạo slot tương đối với `now()` theo UTC+7, gọi `offerEngine.tick()` trực tiếp (R-09).
- Đồng thời: `Promise.all` theo mẫu test :178 — kỳ vọng **đúng 1** thành công.
- Quy tắc cũ chưa có test: viết **trước** khi sửa service cũ (T004).
- Chạy tuần tự theo file (T056). Đo coverage bằng `--experimental-test-coverage`.

## 6. Selected Task — AI đề xuất

**Phạm vi đề xuất: MVP = toàn bộ user story P1 (US-01, 05, 02, 10, 11, 12, 03, 04) chạy từ đầu đến cuối, gồm UI tối thiểu** — Phase 1–11, T001–T042 + T056 (43 task). P2 / P3 (T043–T052) để buổi sau. Lý do: đúng yêu cầu tối thiểu của HUONG-DAN §1.4 và đúng danh sách Must đã chốt ở WB-2 (gồm US-05 Human nâng lên Must); P2/P3 không nằm trên luồng "slot trống → mời → chấp nhận".

| Đợt | Task | Nội dung | Lý do tách |
| --- | --- | --- | --- |
| **Batch 1** | T001–T014, T056, T015–T019, T020, T022 | Setup, migration, repository, mục chờ (US-01, 05), Offer Engine chọn ứng viên + tạo đề xuất | Nền dữ liệu + lõi chọn ứng viên kiểm thử được độc lập bằng `tick()` trước khi chạm luồng cũ |
| **Batch 2** | T021, T023–T034, T038–T039 | Hook sau commit ở hủy lịch / mở lại slot, chấp nhận / từ chối, xung đột lịch, đồng thời | Đây là chỗ sửa service cũ — tách riêng để review `git diff` của `appointmentService` / `slotService` |
| **Batch 3** | T035–T037, T040–T042 | Hết hạn + sweeper + báo Khẩn, UI tối thiểu | Phụ thuộc quyết định A2; UI cần API đã ổn định |

## 7. Team decision (Human)

| Mục | Quyết định |
| --- | --- |
| Phạm vi đã thống nhất | **MVP** — toàn bộ story P1 (US-01, 05, 02, 10, 11, 12, 03, 04) chạy từ đầu đến cuối kèm UI tối thiểu: T001–T042 + T056 (43 task). P2 / P3 (T043–T055) ngoài phạm vi buổi này |
| Mức độ ưu tiên / thứ tự đợt | Theo §6: Batch 1 → Batch 2 → Batch 3; dừng review + test + commit sau mỗi đợt |
| Người phê duyệt | Tống Bá Quang Anh — 2026-12-03 |
