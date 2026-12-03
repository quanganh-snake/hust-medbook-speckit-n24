# 07 — Data Model (Data View)

> **WB-2 · Activity 2 · Bước 4 — View 3 (phần dữ liệu).** Chỉ tập trung vào phần thay đổi. Cột, kiểu, ràng buộc đầy đủ: `medbook/specs/001-waiting-list/data-model.md`.

## 1. Entity

| Entity | Reuse / Extend / New | Purpose | Requirement / Rule |
| --- | :---: | --- | --- |
| `patients` (HT-ENT-01) | Reuse | Bệnh nhân của mục chờ / đề xuất | — |
| `specializations`, `doctors` (HT-ENT-03, 04) | Reuse | Lọc phù hợp chuyên khoa / bác sĩ | BR-10 b, c |
| `slots` (HT-ENT-05) | Reuse | Slot giữ ở `booked` khi đang mời — **không đổi schema** | BR-15, AD-02 |
| `appointments` (HT-ENT-06) | Reuse | Lịch tạo khi chấp nhận; kiểm chồng giờ; chỉ mục 1 lịch hoạt động / slot | BR-16, 10 e, 28 |
| `users` (HT-ENT-02) | **Extend** | CHECK 4 vai trò; `doctor_id` | BR-01, AD-04 |
| ENT-01 `waitlist_entries` | New | Mục chờ: ưu tiên, khoảng ngày, thời điểm vào danh sách, trạng thái | BR-04…08, 11, 24 |
| ENT-02 `priority_changes` | New | Lịch sử đổi ưu tiên | BR-05, 22 |
| ENT-03 `slot_events` | New | Outbox "slot trống" | BR-09, AD-01, AD-06 |
| ENT-04 `offer_rounds` | New | Vòng mời; vòng `open` = slot đang giữ | BR-12, 19, 26, 27, AD-02 |
| ENT-05 `offers` | New | Đề xuất + lịch sử đề xuất | BR-13, 14, 16…18, 22 |
| ENT-06 `notifications` | New | Thông báo in-app | BR-20, AD-05 |
| ENT-07 `waitlist_settings` | New | X, T | BR-03, 29 |
| ENT-08 `settings_changes` | New | Lịch sử cấu hình | BR-03 |

## 2. Quan hệ

```mermaid
erDiagram
  PATIENTS ||--o{ WAITLIST_ENTRIES : "chờ"
  SPECIALIZATIONS ||--o{ WAITLIST_ENTRIES : "chuyên khoa"
  DOCTORS |o--o{ WAITLIST_ENTRIES : "bác sĩ mong muốn"
  WAITLIST_ENTRIES ||--o{ PRIORITY_CHANGES : "lịch sử"
  SLOTS ||--o{ SLOT_EVENTS : "trống"
  SLOTS ||--o{ OFFER_ROUNDS : "vòng mời (tối đa 1 open)"
  SLOT_EVENTS |o--o| OFFER_ROUNDS : "mở"
  OFFER_ROUNDS ||--o{ OFFERS : "tuần tự"
  WAITLIST_ENTRIES ||--o{ OFFERS : "được mời"
  OFFERS |o--o| APPOINTMENTS : "chấp nhận tạo"
  USERS |o--o| DOCTORS : "doctor_id"
  USERS ||--o{ NOTIFICATIONS : "nhận"
  USERS ||--o{ SETTINGS_CHANGES : "đổi"
```

## 3. Ràng buộc nhất quán, đồng thời, idempotency

| # | Ràng buộc | Cơ chế | BR / AC |
| --- | --- | --- | --- |
| DC-01 | 1 lịch hoạt động / slot | `one_active_appointment_per_slot` (có sẵn) | AC-11.8 |
| DC-02 | 1 vòng `open` / slot; 1 đề xuất `pending` / slot | `one_open_round_per_slot`, `one_pending_offer_per_slot` | BR-13 |
| DC-03 | 1 đề xuất `pending` / bệnh nhân | `one_pending_offer_per_patient` | BR-13, AC-02.8 |
| DC-04 | 1 mục chờ `waiting` / bệnh nhân / chuyên khoa | `one_waiting_entry_per_patient_specialization` | BR-06 |
| DC-05 | Slot có vòng `open` ⇒ `booked`, không lịch hoạt động | Mọi luồng đổi vòng / slot trong một giao dịch, khóa slot trước | INV-5 |
| DC-06 | Mọi chuyển trạng thái đề xuất / vòng / mục chờ là **update có điều kiện** (`where status = <nguồn> returning`) — không đọc rồi ghi | Repository | AC-11.9, C-05 |
| DC-07 | Xử lý sự kiện đúng một lần | `for update skip locked` + `processed_at` trong cùng giao dịch | EV-01, 02 |
| DC-08 | Sweeper chạy lại / nhiều bản an toàn (idempotent) | DC-06 + DC-07: lần chạy thứ hai không còn dòng thỏa điều kiện | P-1 |
| DC-09 | Thời gian so sánh theo UTC+7 | `(date + start_time) at time zone 'Asia/Ho_Chi_Minh'`; `now()` của DB, không dùng đồng hồ Node | BR-23 |
| DC-10 | Seed mới không ghi đè | `on conflict do nothing` | BR-30, C-09 |
