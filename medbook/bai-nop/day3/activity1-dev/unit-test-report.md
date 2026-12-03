# unit-test-report.md — Báo cáo kiểm thử

> **Day 3 · Activity 1 · Bước 4.1.** Phạm vi: MVP T001–T042 + T056 (`task-plan.md`). Test sinh từ Acceptance Criteria (Constitution VIII); mỗi test ghi mã AC / BR trong tên.

## 1. Môi trường & lệnh

| Mục | Giá trị |
| --- | --- |
| CSDL | PostgreSQL 16 (Docker `medbook-db-1`), database `medbook_test` — không dùng `medbook` dev |
| Node | v22.19.0, `node:test`, `--test-concurrency=1` (T056 — các file dùng chung CSDL) |
| Lệnh | `DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook_test npm test` |
| Coverage | `node --test --test-concurrency=1 --experimental-test-coverage tests/*.test.js` |
| Thời gian | ~4 giây cho 66 test |
| Commit | `e024df9` (`feat(waitlist): batch 3`), nhánh `feature/waitlist` |

## 2. Kết quả tổng

| File | Số test | Pass | Fail | Mục đích |
| --- | --- | --- | --- | --- |
| `tests/api.test.js` | 14 | 14 | 0 | 14 test gốc — **không sửa** (Constitution I) |
| `tests/legacy-rules.test.js` | 5 | 5 | 0 | Khóa HT-BR-09, HT-BR-15 trước khi sửa `cancelAppointment` / `updateSlot` (T004) |
| `tests/waitlist.test.js` | 47 | 47 | 0 | AC của US-01, 05, 02, 10, 11, 12, 03, 04 + BR-08/25/33, RD-05, SC-003 |
| **Tổng** | **66** | **66** | **0** | Chạy lại 3 lần liên tiếp sau Batch 2 → 55/55 cả 3 lần (không flaky) |

`npm run lint` → 0 lỗi. `db:migrate` ×2 + `db:seed` ×2 → không lỗi (idempotent, FR-023).

## 3. Ma trận AC → test

| AC | Nội dung rút gọn | Test (`tests/waitlist.test.js`) | Kết quả |
| --- | --- | --- | --- |
| AC-01.1 | Tạo mục chờ, joined_at = lúc tạo | `AC-01.1: staff creates a waiting entry…` | PASS |
| AC-01.2 | Trùng mục chờ cùng chuyên khoa ⇒ 409 (+ 3 request đồng thời ⇒ đúng 1 thành công) | `AC-01.2: a second waiting entry…`, `AC-01.2: concurrent duplicate entries…` | PASS |
| AC-01.3 | Đang có lịch cùng chuyên khoa ⇒ 409 | `AC-01.3` | PASS |
| AC-01.4 | Bác sĩ sai chuyên khoa / khoảng ngày sai / ngày quá khứ / ngày không tồn tại / ưu tiên sai / bệnh nhân không tồn tại | `AC-01.4` | PASS |
| AC-01.5 | Patient / doctor / admin ⇒ 403 | `AC-01.5` | PASS |
| AC-05.1 | Đổi ưu tiên giữ joined_at, ghi lịch sử | `AC-05.1` | PASS |
| AC-05.2 | Thiếu lý do / lý do rỗng / toàn khoảng trắng ⇒ 400 | `AC-05.2` | PASS |
| AC-09.2 | Thứ tự xét = ưu tiên rồi joined_at | `AC-09.2` | PASS |
| AC-02.1 | Mời người Khẩn, hạn 15 phút, slot ẩn khỏi danh sách trống, có thông báo | `AC-02.1`, `HT-API-16 / AC-02.1` | PASS |
| AC-02.2 | Cùng mức ⇒ vào sớm hơn | `AC-02.2` | PASS |
| AC-02.3 | Lọc bác sĩ chỉ định + khoảng ngày | `AC-02.3` | PASS |
| AC-02.4 | Mở lại slot bị chặn ⇒ mời; thêm slot mới ⇒ không | `AC-02.4` | PASS |
| AC-02.5 | Không ứng viên ⇒ slot trống + báo staff | `AC-02.5` | PASS |
| AC-02.6 | Không đủ T (tính theo UTC+7, FR-022) | `AC-02.6 / FR-022` | PASS |
| AC-02.7 | Bỏ qua người trùng giờ; chạm mép không tính (CHK004) | `AC-02.7` | PASS |
| AC-02.8 | Bỏ qua người đang giữ đề xuất khác | `AC-02.8` | PASS |
| AC-02.9 | Đặt thường slot đang giữ ⇒ 409 (cả trước khi engine chạy) | `AC-02.9`, `HT-API-16 / AC-02.1` | PASS |
| AC-02.10 | Đã từ chối trong vòng ⇒ không mời lại | `AC-02.10` | PASS |
| AC-02.11 | Chặn slot đang giữ ⇒ hủy đề xuất; mở lại / đổi giờ ⇒ 409 | `AC-02.11` | PASS |
| AC-10.1, 10.2 | Chỉ thấy đề xuất của mình, không có ưu tiên / vị trí | `AC-10.1 / AC-10.2` | PASS |
| AC-11.1 | Chấp nhận online ⇒ lịch booked, mục chờ scheduled, thông báo 3 bên | `AC-11.1` | PASS |
| AC-11.2 | Lịch từ đề xuất xác nhận qua luồng cũ | `AC-11.2` | PASS |
| AC-11.3 | Hình thức sai ⇒ 400, đề xuất vẫn pending | `AC-11.3` | PASS |
| AC-11.4 | Quá hạn (chưa bị sweeper đánh dấu) ⇒ 409 | `AC-11.4` | PASS |
| AC-11.5, 11.6 | Đề xuất đã rút / đã từ chối ⇒ 409 | `AC-11.5 / AC-11.6` | PASS |
| AC-11.7 | Trùng giờ khi chấp nhận ⇒ hủy `conflict`, mời người kế | `AC-11.7` | PASS |
| AC-11.8 | 3 request chấp nhận đồng thời ⇒ đúng 1 lịch | `AC-11.8` | PASS |
| AC-11.9 | Chấp nhận sát hạn song song `tick()` ⇒ đúng 1 kết quả (lặp 5 lần) | `AC-11.9` | PASS |
| AC-11.10 | Chấp nhận đề xuất người khác ⇒ 404 giống không tồn tại | `AC-11.10` | PASS |
| AC-12.1 / AC-03.1 | Từ chối giữ vị trí, mời người kế | `AC-12.1 / AC-03.1` | PASS |
| AC-12.2 / AC-03.8 | Từ chối của người khác / quá hạn / lần hai ⇒ không đổi | `AC-12.2 / AC-03.8` | PASS |
| AC-03.2 | Hết hạn không cần thao tác, người kế được mời cùng lượt | `AC-03.2` | PASS |
| AC-03.3 | Từ chối S vẫn được mời cho S2 | `AC-03.3` | PASS |
| AC-03.4 | Hết ứng viên ⇒ slot trống + báo staff | `AC-03.4` | PASS |
| AC-03.5 | Hết T giữa hai lượt mời ⇒ dừng | `AC-03.5` | PASS |
| AC-03.6 | Người kế vừa trùng lịch ⇒ bỏ qua | `AC-03.6` | PASS |
| AC-04.1 | Staff thấy đề xuất đang chờ | `AC-04.1` | PASS |
| AC-04.2 | Thông báo `slot_filled`, `no_candidate`, `insufficient_time`, không chứa tên bệnh nhân | `AC-04.2` | PASS |

**Bổ sung ngoài AC:** BR-08/25 (mục chờ hết hạn hủy đề xuất), BR-33 (cảnh báo Khẩn một lần tại nửa khoảng thực — CHK009), RD-05 (chế độ xả), SC-003 (chu kỳ sweeper), T007, T011/BR-03 (audit cấu hình, seed không ghi đè), HT-API-16 khi không có danh sách chờ (hành vi cũ).

**AC không có test trong phạm vi này (ngoài MVP):** AC-03.7 (staff rút đề xuất — API-08, US-07), AC-06.x, 07.1, 09.1, 13.1, 14.x, 15.x, 17.x (P2/P3, T043–T052). AC-02.x…04.x của MVP: **không thiếu mục nào**.

## 4. Coverage (dòng / nhánh / hàm)

| Nhóm | Dòng | Nhánh | Hàm | Ghi chú |
| --- | --- | --- | --- | --- |
| **Toàn bộ** | **93.65 %** | **86.73 %** | **88.47 %** | |
| `services/offerService.js` | 100 | 94.87 | 100 | |
| `services/offerEngine.js` | 97.20 | 77.92 | 100 | Chưa phủ: `tick()` gọi chồng (`rerun`) dòng 176–179, nhánh log lỗi 234–236 |
| `services/waitlistService.js` | 92.97 | 84.78 | 87.50 | Chưa phủ: `listPatients` qua service (đã phủ qua route 403), lọc `status` sai |
| `services/slotService.js` | 97.35 | 88.24 | 83.33 | |
| `services/appointmentService.js` | 90.68 | 89.29 | 66.67 | Phần chưa phủ là code cũ (list) |
| `repositories/offerRepository.js` | 99.01 | 84.38 | 100 | |
| `repositories/waitlistRepository.js`, `notificationRepository.js`, `slotEventRepository.js`, `settingsRepository.js` | 100 | 62.5–100 | 100 | |
| `jobs/offerSweeper.js` | 43.48 | 100 | 0 | Chỉ chạy trong `server.js start()` — test gọi `tick()` trực tiếp (R-09) |
| `events/waitlistBus.js` | 68.42 | 100 | 33.33 | `onWork/offWork` chỉ đăng ký trong `start()` |

Coverage thấp nằm ở **code khởi động** (`start()`, sweeper, bus listener) và code cũ (`doctors.routes.js`, `authService.js`) — không thuộc logic nghiệp vụ mới.

## 5. Rủi ro & hạn chế

| # | Hạn chế | Ảnh hưởng | Đề xuất |
| --- | --- | --- | --- |
| L-1 | AC-11.9 không tất định (ai thắng tùy thời điểm); test kiểm bất biến của cả hai nhánh, lặp 5 lần | Có thể không chạm cả hai nhánh mỗi lần chạy | Chấp nhận — bất biến SC-001 luôn được kiểm |
| L-2 | `offerSweeper.start/stop` và listener `waitlist:work` không có test tự động | Lỗi gắn sweeper chỉ lộ khi chạy server | Đã kiểm thủ công: `node server.js` in log `[offerEngine]` ngay khi khởi động; luồng UI nhận đề xuất ngay sau khi mở lại slot (tín hiệu bus) |
| L-3 | Không có test UI tự động (không thêm dependency — Constitution II) | Hồi quy giao diện | Smoke thủ công bằng trình duyệt ghi ở `coding-log.md` Batch 3 |
| L-4 | Thời gian giả lập bằng cách sửa `expires_at` / `sent_at` trong CSDL | Không kiểm đồng hồ thật 15 phút | Hợp lệ theo R-09; ngưỡng dùng `now()` CSDL ở cả code và test |

## 6. Accept results

**Accept** — chấp nhận kết quả kiểm thử, chuyển sang Bước 5. — Tống Bá Quang Anh — 2026-12-03
