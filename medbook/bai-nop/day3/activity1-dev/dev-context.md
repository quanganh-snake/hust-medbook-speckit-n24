# dev-context.md — Development Context (AI-Ready)

> **Day 3 · Activity 1 · Bước 2.3.** Phạm vi theo *Team decision* trong [`task-plan.md`](./task-plan.md): **MVP — T001–T042 + T056**. Mọi mục dẫn nguồn; dòng code đọc từ `medbook/` tại commit `7822387`. Đây là "bộ nhớ làm việc" cho 3 lần `/speckit-implement`.

## 1. Mục tiêu & phạm vi

| Trong phạm vi | Ngoài phạm vi (task) |
| --- | --- |
| US-01, 05, 02, 10, 11, 12, 03, 04 + UI tối thiểu staff / patient | US-06, 07, 09, 13, 14, 15, 17 (T043–T050) · US-08, 16, 18 (T051–T052) · T053–T055 |
| API-01…04, 07, 11…14; thay đổi HT-API-11, 16 | API-05, 06, 08, 09, 10, 15…20 |
| Schema + seed đầy đủ (gồm tài khoản doctor / admin, cấu hình) để P2 làm tiếp không phải migrate lại | Màn hình doctor / admin |

## 2. Mô-đun bị ảnh hưởng & tệp liên quan

| Tệp | Điểm cần biết (đọc từ code) | Dùng thế nào |
| --- | --- | --- |
| `server.js:26-42` | 3 router dưới `/api`; 404 JSON; error handler trả `error.message` cho mọi lỗi (lộ lỗi PG — HT-GAP-06) | Gắn router mới **trước** dòng 30; không sửa handler (C-01) |
| `server.js:44-55` | `migrateAndSeed`, `start()`; test import `app` và **không** gọi `start()` | Sweeper + đăng ký bus chỉ trong `start()` |
| `src/db/pool.js` | `query(sql, params)` → rows; `getClient()` cho giao dịch | Mẫu giao dịch |
| `src/db/migrate.js:3-57` | Một `pool.query` nhiều lệnh, `if not exists`; CHECK `role in ('patient','staff')` dòng 16 | Thêm lệnh vào cuối chuỗi; CHECK đổi bằng `drop constraint if exists users_role_check` + `add constraint` |
| `src/db/seed.js:3-14` | `resetData` truncate 6 bảng `restart identity cascade` | Thêm 8 bảng mới vào truncate |
| `src/db/seed.js:15-110` | Seed dùng `on conflict … do update` (ghi đè — HT-GAP-01) | Dữ liệu **mới** dùng `on conflict do nothing`; không sửa phần cũ |
| `src/services/appointmentService.js:56-82` | `cancelAppointment`: begin → `findForUpdate` lịch → kiểm quyền / trạng thái → lịch `cancelled` → slot `available` → commit | Chèn logic giữ slot + ghi sự kiện **trước** commit; emit **sau** `finally` thành công |
| `src/services/appointmentService.js:7-35` | `bookAppointment`: khóa slot, `status !== 'available'` ⇒ 409 "Khung giờ đã được đặt" | Reuse nguyên — đáp ứng BR-15 |
| `src/services/slotService.js:28-49` | `updateSlot`: đếm lịch hoạt động rồi `update` — hai lệnh, không giao dịch | Viết lại trong giao dịch, giữ nguyên mọi thông báo / mã lỗi cũ |
| `src/repositories/slotRepository.js:64-74` | `findForUpdate(client,id)` → `{id,status}`; `updateStatus(client,id,status)` | Reuse; thêm `findForUpdateWithContext` |
| `src/repositories/slotRepository.js:76-89` | `updateSlot` dùng `coalesce` — chạy ngoài giao dịch qua `query` | Thêm biến thể nhận `client` |
| `src/repositories/appointmentRepository.js:51-59` | `create(client,{patientId,slotId,type})` → `{id}` trạng thái `booked` | Reuse khi chấp nhận |
| `src/middleware/requireRole.js` | Trả `403 {error:"Không đủ quyền"}` trực tiếp | Reuse cho route mới |
| `src/utils/validate.js` | `toInt`, `required(value,name)` ⇒ 400 "Thiếu <name>" | Reuse |
| `tests/api.test.js:28-36, 178-189` | `migrateAndSeed({reset:true})` trước mỗi test; mẫu đồng thời `Promise.all` | Khuôn cho `tests/waitlist.test.js` |
| `public/js/api.js` | `api(path, options)` tự gắn header, ném `Error(payload.error)` | Reuse |
| `public/js/ui.js` | `renderRail`, `onClick`, `slotChip`, `appointmentChip`, `empty` | Reuse cho danh sách mới |
| `public/js/main.js:40-52, 79-88, 125` | `NAV` theo vai trò; `loadAll`; sự kiện `medbook:reload` | Thêm mục nav, nạp đề xuất / danh sách chờ |
| `public/index.html:151-260` | `#patientView`, `#staffView` gồm các `section.panel` | Thêm panel mới cùng cấu trúc |

## 3. Phụ thuộc

- Không dependency mới (Constitution II). Dùng `events.EventEmitter`, `setInterval` của Node.
- PostgreSQL 16 qua `DATABASE_URL`. **CSDL thực hành:** `postgres://medbook:medbook@localhost:55432/medbook_test` (đã tạo; không dùng `medbook` dev).
- Thứ tự task: T005 → T006/T007–T013 → service → route → UI (tasks.md Dependencies).

## 4. Quy tắc nghiệp vụ áp dụng

**Mới (spec.md FR, Requirement Package BR):**

| ID | Nội dung rút gọn | Nơi hiện thực |
| --- | --- | --- |
| BR-04, 06, 07 | Staff tạo mục chờ; 1 mục `waiting` / bệnh nhân / chuyên khoa; không khi có lịch hoạt động cùng chuyên khoa | `waitlistService.createEntry` |
| BR-05, 22, 24 | Đổi ưu tiên bắt buộc lý do, ghi lịch sử, `joined_at` không đổi | `waitlistService.changePriority` |
| BR-09 a, AD-06 | Hủy lịch có mục chờ cùng chuyên khoa ⇒ giữ slot + vòng `open` + sự kiện | `appointmentService.cancelAppointment` |
| BR-09 b, BR-27 | Mở lại slot chặn = kích hoạt; slot đang giữ: chặn ⇒ hủy đề xuất; sửa / mở lại ⇒ 409 | `slotService.updateSlot` |
| BR-10 a–g, 26, 28 | Lọc ứng viên; **chồng giờ ⇔ cùng ngày và `a.start < b.end and b.start < a.end`**; loại người đã từ chối / hết hạn / bị rút **trong vòng hiện tại** | `offerRepository.findCandidate` |
| BR-11 | `order by priority, joined_at, id` | như trên |
| BR-12 | `slot_start_at >= now() + T` khi cần mời | `offerEngine.offerNext` |
| BR-13 | 1 `pending` / slot, / bệnh nhân (chỉ mục duy nhất) | DB + engine |
| BR-14 | `expires_at = least(now() + X, slot_start_at)` | engine |
| BR-16 | Chấp nhận: đúng chủ, chưa hạn, `type ∈ {in_person, online}`, không chồng giờ; nguyên tử | `offerService.accept` |
| BR-17, 32 | Từ chối / hết hạn ⇒ người tiếp theo; hết hạn ≤ 1 phút không cần thao tác | `offerService.decline`, `offerEngine.expireOffers` + sweeper |
| BR-19 | Hết ứng viên ⇒ vòng `no_candidate`, slot `available`, báo staff | engine |
| BR-20, 21 | Thông báo in-app (contracts/events.md §4–5); bệnh nhân chỉ thấy của mình | `notificationRepository`, các service |
| BR-23 | Giờ slot là `Asia/Ho_Chi_Minh` | SQL `(date + start_time) at time zone 'Asia/Ho_Chi_Minh'` |
| BR-33 | Khẩn chờ `now ≥ sent_at + (expires_at − sent_at)/2` ⇒ báo staff 1 lần | `offerEngine.alertUrgent` |

**Hiện có không được làm sai lệch** (`context/boi-canh-chung/02-quy-tac-nghiep-vu.md`):

| ID | Ràng buộc với thay đổi |
| --- | --- |
| HT-BR-03 | Quyền 16 endpoint cũ giữ nguyên; vai trò mới bị `requireRole` chặn như vai trò sai |
| HT-BR-05, 06, 07, 08 | `bookAppointment` không sửa |
| HT-BR-09 | Thông báo lỗi 404 / 403 / 409 và response của hủy lịch giữ nguyên; khi **không** có mục chờ, slot vẫn về `available` |
| HT-BR-10 | Lịch tạo từ đề xuất đi qua `confirmBooked` cũ |
| HT-BR-15 | 400 "Trạng thái slot không hợp lệ", 409 "Không thể mở lại khung giờ đang có lịch hẹn", 404 "Không tìm thấy khung giờ" giữ nguyên |
| HT-BR-16 | Staff chặn slot trống: hành vi cũ |

## 5. Chiến lược lập trình

1. **Offer Engine gọi ở đâu:** không service nào gọi engine. Hủy lịch / sửa slot ghi `slot_events` (và vòng `open` khi giữ) trong giao dịch của chính chúng; **sau commit** `waitlistBus.emit('waitlist:work')`. `server.js start()` đăng ký `waitlistBus.on('waitlist:work', tick)` và khởi động sweeper. Trong test: gọi `offerEngine.tick()` trực tiếp (R-09).
2. **`tick()`** (một lượt, không chạy chồng bằng cờ `running`): (1) hết hạn đề xuất quá hạn → (2) hết hiệu lực mục chờ → (3) xử lý `slot_events` → (4) mỗi vòng `open` không có `pending` → `offerNext` → (5) báo Khẩn. Mỗi việc là **một giao dịch riêng** trong try/catch, lỗi ghi `console.error` và việc khác vẫn chạy.
3. **Giao dịch & khóa** — thứ tự cho mọi luồng mới: **slot → vòng → đề xuất → mục chờ** (`select … for update`). Lấy việc hàng loạt bằng `for update skip locked`. Mọi chuyển trạng thái: `update … where id = $1 and status = '<nguồn>' returning id`; không có dòng ⇒ coi như đã bị luồng khác xử lý.
4. **Chấp nhận:** đọc `slot_id` của đề xuất (không khóa) → `begin` → khóa slot → khóa đề xuất → kiểm lại `pending`, chủ sở hữu, `now() < expires_at` → kiểm chồng giờ → tạo lịch → cập nhật đề xuất / mục chờ / vòng → thông báo → `commit`. Nhánh lỗi nghiệp vụ cần **ghi trạng thái rồi trả 409** (quá hạn, trùng lịch) dùng `commit` trước khi ném lỗi.
5. **Sweeper:** `src/jobs/offerSweeper.js` — `start()` chạy `tick()` ngay rồi `setInterval(tick, config.sweepIntervalMs)`; `stop()` xóa interval. Đọc trạng thái **chỉ từ DB**.
6. **Lỗi endpoint mới:** route dùng `_wrap` — lỗi có `statusCode` giữ nguyên, lỗi khác ⇒ `500 "Lỗi máy chủ"` + `console.error`.

## 6. Ràng buộc lập trình (Constitution I–VIII áp vào task này)

| # | Áp dụng cụ thể |
| --- | --- |
| I | Không sửa `tests/api.test.js`; HT-API-11, 16 chỉ đổi hành vi khi có mục chờ / slot đang giữ; 14 test phải xanh sau mỗi đợt |
| II | `package.json` không thêm dependency (chỉ sửa script `test` — T056) |
| III | Route không SQL; service không gọi service (phối hợp qua `waitlistBus` + bảng); repository không quyết định mã HTTP |
| IV | SQL tham số `$n`; `where` động chỉ ghép chuỗi hằng của code |
| V | Mọi đổi `slots.status` trong giao dịch có khóa slot; update có điều kiện; chỉ mục duy nhất cho BR-13, BR-06 |
| VI | Mỗi hàm nghiệp vụ trỏ về BR trong chú thích ngắn chỉ khi lý do không hiển nhiên |
| VII | Phát hiện tài liệu sai khi code ⇒ dừng, sửa `spec/plan/tasks` trước |
| VIII | Mỗi AC trong phạm vi có test ghi `// AC-xx.y`; AC-11.8, 11.9 có test đồng thời |

## 7. Quy ước (rút từ code hiện có)

- CommonJS, `module.exports = { … }` cuối file; `"use strict"` không dùng; dấu `;` bắt buộc (ESLint).
- SQL chữ thường, alias camelCase trong SQL (`d.name as "doctorName"`) — mẫu `slotSelect` / `appointmentSelect`.
- Phản hồi `{ data }` / `{ error }`; tạo mới `201`; thông báo lỗi tiếng Việt, ngắn.
- Route: `router.<verb>(path, demoAuth, requireRole(...), async (req,res,next) => { try {…} catch (e) { next(e); } })`.
- Frontend: ES module, `escapeHtml` cho mọi giá trị vào HTML, `onClick` bọc lỗi thành toast, `renderRail` cho danh sách theo thời gian.

## 8. Thiếu sót / giả định

| ID | Nội dung | Trạng thái |
| --- | --- | --- |
| G-1 | Thời điểm tạo `slot_events` khi engine **tắt**: không ghi (chế độ xả RD-05) | Theo contracts/events.md — đã chốt |
| G-2 | Test tạo slot tương đối: `insert … values (doctor, (now() at time zone 'Asia/Ho_Chi_Minh')::date, …)`; giờ khám ở xa hiện tại ≥ 3 giờ để đạt T, trừ ca kiểm T | Quy ước test |
| G-3 | Slot giữ trong giao dịch hủy nhưng giờ khám đã qua / không đủ T: engine kết thúc vòng `insufficient_time` ngay ở `tick` đầu (≤ 15 s slot không đặt được) | Human chốt 2026-12-03: chấp nhận độ trễ ≤ 15 s (A) |
| G-4 | Thông báo staff ghi theo vai trò (`recipient_role='staff'`) — DOQ-02 | Đã chốt |
| G-5 | Chạy một tiến trình; nhiều bản vẫn đúng nhờ `skip locked` | Giả định đã ghi ở Blueprint A-01 |

---

**Phê duyệt chiến lược lập trình:** Approved — Tống Bá Quang Anh — 2026-12-03
