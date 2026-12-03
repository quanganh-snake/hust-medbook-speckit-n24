# 08 — State Transition (State View)

> **WB-2 · Activity 2 · Bước 4 — View 3 (phần trạng thái).** Mỗi chuyển trạng thái: trigger, guard, thành phần thực hiện, BR. Mọi chuyển là update có điều kiện (DC-06) trong giao dịch có khóa slot (DC-05).

## 1. Đề xuất (Offer)

```mermaid
stateDiagram-v2
  [*] --> pending : offerEngine mời
  pending --> accepted : bệnh nhân chấp nhận
  pending --> declined : bệnh nhân từ chối
  pending --> expired : hết hạn (sweeper hoặc lúc chấp nhận/từ chối)
  pending --> withdrawn : staff rút
  pending --> cancelled : trùng lịch / slot bị chặn / mục chờ đóng
  accepted --> [*]
  declined --> [*]
  expired --> [*]
  withdrawn --> [*]
  cancelled --> [*]
```

| Từ → Đến | Trigger | Guard | Component | BR |
| --- | --- | --- | --- | --- |
| ∅ → pending | Vòng `open` không có đề xuất `pending` | Ứng viên hợp lệ; `slot_start ≥ now + T`; DC-02, DC-03 | `offerEngine` | BR-10…14 |
| pending → accepted | API-12 | Đúng bệnh nhân; `now < expires_at`; hình thức hợp lệ; không chồng giờ | `offerService` | BR-16 |
| pending → declined | API-13 | Đúng bệnh nhân; `now < expires_at` | `offerService` | BR-17 |
| pending → expired | EV-04, hoặc API-12/13 sau hạn | `expires_at ≤ now` | `offerEngine` / `offerService` | BR-14, 17, 32 |
| pending → withdrawn | API-08 | Vai trò staff; có lý do | `offerService` | BR-18, 34 |
| pending → cancelled (`conflict`) | API-12 | Chồng giờ phát sinh | `offerService` | BR-16 |
| pending → cancelled (`slot_unavailable`) | HT-API-11 chặn giờ | Slot đang giữ | `slotService` | BR-27 |
| pending → cancelled (`entry_closed`) | API-05, API-10, hết hiệu lực mục chờ | Mục chờ đóng | `waitlistService` / `offerEngine` | BR-25 |

## 2. Vòng mời (Offer Round) và Slot

```mermaid
stateDiagram-v2
  state "Slot available" as A
  state "Slot booked (lịch hẹn)" as B
  state "Slot booked (chặn)" as K
  state "Slot booked (đang giữ — vòng open)" as H
  A --> B : đặt thường (HT-API-12)
  B --> H : hủy lịch, có mục chờ cùng chuyên khoa (AD-06)
  B --> A : hủy lịch, không có mục chờ
  K --> H : mở lại, có mục chờ
  K --> A : mở lại, không có mục chờ
  A --> H : engine mở vòng khi slot vẫn trống
  H --> B : chấp nhận → vòng filled
  H --> A : không ứng viên / không đủ thời gian → vòng no_candidate / insufficient_time
  H --> K : staff chặn giờ → vòng stopped
  A --> K : staff chặn giờ
```

| Vòng | Trigger | Slot sau đó | BR |
| --- | --- | --- | --- |
| → `open` | Giao dịch hủy lịch / mở lại slot khi có mục chờ cùng chuyên khoa (AD-06); hoặc engine xử lý sự kiện không giữ mà slot vẫn trống, không lịch hoạt động | `booked` (giữ) | BR-09, 15 |
| `open` → `filled` | Chấp nhận thành công | `booked` (có lịch) | BR-16 |
| `open` → `no_candidate` | Không còn ứng viên hợp lệ | `available` | BR-19 |
| `open` → `insufficient_time` | `slot_start < now + T` khi cần mời | `available` | BR-12 |
| `open` → `stopped` | Staff chặn giờ | `booked` (chặn) | BR-27 |

Sự kiện EV-01/02 đến khi slot đã bị đặt lại (chỉ có thể nếu `hold_applied = false`) ⇒ đánh dấu đã xử lý, **không** mở vòng.

## 3. Mục chờ (Waitlist Entry)

```mermaid
stateDiagram-v2
  [*] --> waiting : staff tạo (API-02)
  waiting --> scheduled : chấp nhận đề xuất
  waiting --> left : bệnh nhân rời (API-10)
  waiting --> removed : staff gỡ (API-05)
  waiting --> expired : qua "đến ngày" (sweeper)
  scheduled --> [*]
  left --> [*]
  removed --> [*]
  expired --> [*]
```

Đổi ưu tiên (API-04) **không** đổi trạng thái và **không** đổi `joined_at` (BR-24). Từ chối / hết hạn / bị rút **không** đổi trạng thái mục chờ (BR-17, 26).

## 4. Lịch hẹn (Appointment) — không đổi

Lịch tạo từ đề xuất vào `booked` và đi tiếp `booked → confirmed → cancelled` như HT-ENT-06. Hủy lịch này lại kích hoạt vòng mời mới cho slot (BR-09 a).
