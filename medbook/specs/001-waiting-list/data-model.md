# Data Model — 001-waiting-list (Phase 1)

Nguồn sự thật cấu trúc: `src/db/migrate.js` (mọi lệnh dưới đây là `if not exists` / idempotent, ADR-005). Bảng hiện có giữ nguyên trừ hai thay đổi ở §1. Mã `ENT-xx` dùng trong Architecture Blueprint (`07-DataModel.md`).

## 1. Thay đổi bảng hiện có

| Bảng | Thay đổi | Lý do |
| --- | --- | --- |
| `users` (HT-ENT-02) | CHECK vai trò → `role in ('patient','staff','doctor','admin')` (drop + add constraint, idempotent) | BR-01 |
| `users` | Thêm `doctor_id integer null references doctors(id)`; `create unique index users_doctor_id_key on users(doctor_id) where doctor_id is not null` | BR-01, AD-04 |
| `slots`, `appointments`, `patients`, `doctors`, `specializations` | **Không đổi** | AD-02 |

## 2. Bảng mới

### ENT-01 `waitlist_entries` — mục chờ
| Cột | Kiểu | Ràng buộc |
| --- | --- | --- |
| `id` | serial | PK |
| `patient_id` | integer | not null, FK `patients` |
| `specialization_id` | integer | not null, FK `specializations` |
| `doctor_id` | integer | null, FK `doctors` (phải thuộc `specialization_id` — kiểm ở service) |
| `priority` | smallint | not null, CHECK `in (1,2,3)` — 1 Khẩn, 2 Cao, 3 Thường |
| `preferred_from`, `preferred_to` | date | null; CHECK `preferred_from is null or preferred_to is null or preferred_from <= preferred_to` |
| `status` | varchar(20) | not null default `'waiting'`, CHECK `in ('waiting','scheduled','left','removed','expired')` |
| `joined_at` | timestamptz | not null default `now()` — **không đổi khi đổi ưu tiên** (BR-24) |
| `created_by` | integer | not null, FK `users` |
| `closed_at` | timestamptz | null |

Chỉ mục: `create unique index one_waiting_entry_per_patient_specialization on waitlist_entries(patient_id, specialization_id) where status = 'waiting'` (BR-06) · `waitlist_entries(specialization_id, status, priority, joined_at, id)` (BR-11).

### ENT-02 `priority_changes` — lịch sử đổi ưu tiên
`id` serial PK · `entry_id` FK not null · `old_priority`, `new_priority` smallint not null · `reason` text not null CHECK `length(trim(reason)) > 0` · `changed_by` FK `users` · `changed_at` timestamptz default `now()` (BR-05, BR-22).

### ENT-04 `offer_rounds` — vòng mời
| Cột | Kiểu | Ràng buộc |
| --- | --- | --- |
| `id` | serial | PK |
| `slot_id` | integer | not null, FK `slots` |
| `status` | varchar(20) | CHECK `in ('open','filled','no_candidate','insufficient_time','stopped')` |
| `started_at` / `ended_at` | timestamptz | `started_at` default `now()` |

Chỉ mục: `create unique index one_open_round_per_slot on offer_rounds(slot_id) where status = 'open'` (AD-02 — định nghĩa "slot đang giữ").

### ENT-03 `slot_events` — outbox
| Cột | Kiểu | Ràng buộc |
| --- | --- | --- |
| `id` | serial | PK |
| `slot_id` | integer | not null, FK `slots` |
| `source` | varchar(30) | CHECK `in ('appointment_cancelled','slot_reopened')` (BR-09) |
| `hold_applied` | boolean | not null — slot được giữ ngay trong giao dịch nguồn (AD-06) |
| `round_id` | integer | null, FK `offer_rounds` — vòng tạo cùng giao dịch khi giữ slot; CHECK `hold_applied = (round_id is not null)` (research R-06) |
| `created_at` | timestamptz | default `now()` |
| `processed_at` | timestamptz | null |

Chỉ mục: `slot_events(id) where processed_at is null` (engine lấy theo `order by id`).

> Sửa ở Day 3 Bước 3 (Constitution VII): bản Day 2 đặt `offer_rounds.event_id`, mâu thuẫn với research R-06 và T009 (sự kiện trỏ tới vòng). Chọn sự kiện → vòng vì vòng được tạo trước sự kiện trong giao dịch hủy; vì vậy `offer_rounds` được tạo trước `slot_events` (mã ENT giữ nguyên).

### ENT-05 `offers` — đề xuất
| Cột | Kiểu | Ràng buộc |
| --- | --- | --- |
| `id` | serial | PK |
| `round_id` | integer | not null, FK `offer_rounds` |
| `slot_id` | integer | not null, FK `slots` |
| `entry_id` | integer | not null, FK `waitlist_entries` |
| `patient_id` | integer | not null, FK `patients` |
| `status` | varchar(20) | CHECK `in ('pending','accepted','declined','expired','withdrawn','cancelled')` |
| `sent_at` | timestamptz | default `now()` |
| `expires_at` | timestamptz | not null = `least(sent_at + X, slot_start_at)` (BR-14) |
| `ended_at` | timestamptz | null |
| `end_reason` | varchar(30) | null — `conflict`, `slot_unavailable`, `entry_closed` cho `cancelled` |
| `withdrawn_by` | integer | null, FK `users` |
| `withdraw_reason` | text | null; bắt buộc khi `status = 'withdrawn'` (CHECK) — BR-34, RD-02 |
| `staff_alerted_at` | timestamptz | null — đã báo staff về đề xuất Khẩn chờ quá nửa X (BR-33, RD-03); đặt một lần |
| `appointment_id` | integer | null, FK `appointments` |

Chỉ mục: `one_pending_offer_per_slot on offers(slot_id) where status = 'pending'` · `one_pending_offer_per_patient on offers(patient_id) where status = 'pending'` (BR-13) · `offers(expires_at) where status = 'pending'` (sweeper) · `offers(round_id, patient_id)` (BR-10 f, BR-26).

### ENT-06 `notifications`
`id` serial PK · `recipient_user_id` FK `users` null · `recipient_role` varchar(20) null (`'staff'` = mọi staff) · CHECK đúng một trong hai có giá trị · `type` varchar(30) CHECK `in ('offer_created','offer_accepted','offer_expired','offer_withdrawn','offer_cancelled','slot_filled','no_candidate','insufficient_time','urgent_offer_pending')` · `message` text not null (tiếng Việt, không chứa dữ liệu bệnh nhân khác — BR-21) · `offer_id`, `slot_id` FK null · `created_at` default `now()`. Chỉ mục: `(recipient_user_id, created_at desc)`, `(recipient_role, created_at desc)`.

### ENT-07 `waitlist_settings` (một dòng)
`id` smallint PK CHECK `id = 1` · `response_minutes` int not null default 15 CHECK `between 5 and 60` · `min_lead_minutes` int not null default 120 CHECK `min_lead_minutes <= 1440` · CHECK `min_lead_minutes >= response_minutes` · `updated_by` FK `users` null · `updated_at` timestamptz (BR-29).

### ENT-08 `settings_changes`
`id` serial PK · `field` varchar(30) CHECK `in ('response_minutes','min_lead_minutes')` · `old_value`, `new_value` int · `changed_by` FK `users` · `changed_at` default `now()` (BR-03).

## 3. Trạng thái

| Thực thể | Trạng thái | Cuối |
| --- | --- | --- |
| Mục chờ | `waiting` → `scheduled` / `left` / `removed` / `expired` | 4 trạng thái cuối |
| Vòng mời | `open` → `filled` / `no_candidate` / `insufficient_time` / `stopped` | 4 trạng thái cuối |
| Đề xuất | `pending` → `accepted` / `declined` / `expired` / `withdrawn` / `cancelled` | 5 trạng thái cuối |
| Slot | `available` ⇄ `booked` (không đổi); "đang giữ" ≡ `booked` + vòng `open` | — |

Chi tiết sơ đồ: `wb2/act2-architecture-blueprint/08-StateTransition.md`.

## 4. Bất biến

| # | Bất biến | Cơ chế |
| --- | --- | --- |
| INV-1 | Slot có tối đa 1 lịch hoạt động | `one_active_appointment_per_slot` (có sẵn) |
| INV-2 | Slot có tối đa 1 vòng `open`, 1 đề xuất `pending` | `one_open_round_per_slot`, `one_pending_offer_per_slot` |
| INV-3 | Bệnh nhân giữ tối đa 1 đề xuất `pending` | `one_pending_offer_per_patient` |
| INV-4 | Bệnh nhân có tối đa 1 mục chờ `waiting` / chuyên khoa | `one_waiting_entry_per_patient_specialization` |
| INV-5 | Slot có vòng `open` ⇒ `slots.status = 'booked'` và không có lịch hoạt động | Code: mọi luồng đổi cả hai trong một giao dịch có khóa slot |
| INV-6 | Đề xuất `accepted` ⇔ có `appointment_id` | Code: cùng giao dịch chấp nhận |

## 5. Dữ liệu mẫu (BR-30)

`insert … on conflict do nothing` (không ghi đè — C-09):
- `users` id 9–14: `bs.hung@medbook.local` … `bs.bao@medbook.local`, `role = 'doctor'`, `doctor_id` 1–6, mật khẩu `demo123`.
- `users` id 15: `admin@medbook.local`, `role = 'admin'`.
- `waitlist_settings` id 1: 15 / 120.
- Không seed mục chờ (để 14 test cũ không đổi hành vi — R-06 AD-06).
- Đặt lại sequence `users_id_seq` về `max(id)` như seed hiện có.
