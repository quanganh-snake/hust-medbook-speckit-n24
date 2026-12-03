# 06 — API & Event Catalogue

> Danh mục và truy vết. Request / response, mã lỗi, hình dạng đối tượng chi tiết: `medbook/specs/001-waiting-list/contracts/api.md`; sự kiện: `contracts/events.md`. Quy ước phản hồi giữ nguyên HT-API (`{data}` / `{error}` tiếng Việt).

## 1. API mới

| ID | Method | Path | Vai trò | Component | US | BR | AC |
| --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | GET | `/api/patients` | staff | `waitlistService` | US-01 | — | — |
| API-02 | POST | `/api/waitlist` | staff | `waitlistService` | US-01 | BR-04, 06, 07 | — |
| API-03 | GET | `/api/waitlist` | staff | `waitlistService` | US-09 | BR-11, 24 | — |
| API-04 | PATCH | `/api/waitlist/:id/priority` | staff | `waitlistService` | US-05 | BR-05, 22, 24 | — |
| API-05 | POST | `/api/waitlist/:id/remove` | staff | `waitlistService` | US-06 | BR-08, 25 | — |
| API-06 | GET | `/api/waitlist/:id/history` | staff | `waitlistService` | US-08 | BR-22 | — |
| API-07 | GET | `/api/offers` | staff | `offerService` | US-04 | BR-20 | — |
| API-08 | POST | `/api/offers/:id/withdraw` | staff | `offerService` | US-07 | BR-18, 26, 34 | AC-03.7, 11.5 |
| API-09 | GET | `/api/my-waitlist` | patient | `waitlistService` | US-13 | BR-21 | — |
| API-10 | POST | `/api/my-waitlist/:id/leave` | patient | `waitlistService` | US-14 | BR-08, 21, 25 | — |
| API-11 | GET | `/api/my-offers` | patient | `offerService` | US-10, 13 | BR-20, 21 | AC-02.1 |
| API-12 | POST | `/api/offers/:id/accept` | patient | `offerService` | US-11 | BR-14, 16, 21 | AC-11.1…11.10 |
| API-13 | POST | `/api/offers/:id/decline` | patient | `offerService` | US-12 | BR-17, 21 | AC-03.1, 03.8, 11.6 |
| API-14 | GET | `/api/notifications` | mọi vai trò | `notificationService` | US-04, 10, 16 | BR-20, 21 | AC-02.1, 11.1 |
| API-15 | GET | `/api/doctor/appointments` | doctor | `doctorScheduleService` | US-15 | BR-02, 31 | — |
| API-16 | GET | `/api/doctor/slots` | doctor | `doctorScheduleService` | US-15 | BR-02 | — |
| API-17 | GET | `/api/admin/waitlist-settings` | admin | `settingsService` | US-17 | BR-03 | — |
| API-18 | PUT | `/api/admin/waitlist-settings` | admin | `settingsService` | US-17 | BR-03, 29 | — |
| API-19 | GET | `/api/admin/waitlist-settings/history` | admin | `settingsService` | US-18 | BR-03 | — |
| API-20 | GET | `/api/admin/waitlist-health` | admin | `settingsService` | — (RD-04) | — | — |

## 2. API hiện có

| ID | Endpoint | Thay đổi | Điều kiện kích hoạt hành vi mới | BR / AC |
| --- | --- | --- | --- | --- |
| HT-API-16 | `POST /api/appointments/:id/cancel` | Extend — response không đổi | Có mục chờ `waiting` cùng chuyên khoa ⇒ slot giữ `booked` | BR-09 a, AD-06; AC-02.1 |
| HT-API-11 | `PUT /api/slots/:id` | Modify — thêm giao dịch; 409 mới chỉ cho slot đang giữ | Slot đang giữ, hoặc mở lại slot chặn | BR-09 b, 27; AC-02.4, 02.11 |
| HT-API-12 | `POST /api/appointments` | Reuse | Slot đang giữ ⇒ 409 cũ "Khung giờ đã được đặt" | BR-15; AC-02.9 |
| HT-API-07, 08 | Danh sách slot trống | Reuse | Slot đang giữ không hiện (lọc `available`) | BR-15 |
| HT-API-15 | Xác nhận lịch | Reuse | Lịch tạo từ đề xuất đi qua luồng cũ | BR-16; AC-11.2 |
| HT-API-02 | `GET /api/demo-users` | Dữ liệu — thêm 7 tài khoản, hình dạng không đổi | Seed mới | BR-30 |
| 10 endpoint còn lại | | Không đổi | — | C-01 |

## 3. Event

| ID | Loại | Tên | Producer | Consumer | BR |
| --- | --- | --- | --- | --- | --- |
| EV-01 | Outbox (`slot_events`) | `slot_freed` / `appointment_cancelled` | `appointmentService` | `offerEngine` | BR-09 a |
| EV-02 | Outbox (`slot_events`) | `slot_freed` / `slot_reopened` | `slotService` | `offerEngine` | BR-09 b |
| EV-03 | Tín hiệu trong tiến trình | `waitlist:work` | `appointmentService`, `slotService`, `offerService`, `waitlistService` | `offerEngine` | AD-01 |
| EV-04 | Tác vụ định kỳ | `offerSweeper` 15 s | `jobs/offerSweeper` | `offerEngine.tick()` | BR-08, 17, 32, 33 |
| NT-* | Thông báo (`notifications`) | 9 loại: `offer_created`, `offer_accepted`, `offer_expired`, `offer_withdrawn`, `offer_cancelled`, `slot_filled`, `no_candidate`, `insufficient_time`, `urgent_offer_pending` | Service gây ra thay đổi trạng thái | API-14 | BR-20, 33 |
