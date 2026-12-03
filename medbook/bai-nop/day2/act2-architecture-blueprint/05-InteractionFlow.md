# 05 — Interaction Flow (Interaction View)

> **WB-2 · Activity 2 · Bước 4 — View 2.** Critical business flow: **Khi một slot trở nên khả dụng, hệ thống chọn bệnh nhân phù hợp, gửi đề xuất và xử lý phản hồi.** Dữ liệu ví dụ theo `AcceptanceCriteria.md` §0 (S = BS Tuấn D 10:00; Huy Khẩn, An Cao 08:00, Nhi Cao 10:00; X = 15 phút, T = 2 giờ).
> Mã API / EV: [`06-ApiEventCatalogue.md`](./06-ApiEventCatalogue.md). Thứ tự khóa trong mọi luồng mới: **slot → vòng mời → đề xuất → mục chờ** (research R-07).

## 1. Sơ đồ tuần tự — Main Flow

```mermaid
sequenceDiagram
  actor Linh as Patient (Linh)
  actor Huy as Patient (Huy)
  participant AS as appointmentService
  participant DB as PostgreSQL
  participant BUS as waitlistBus
  participant OE as offerEngine
  participant OS as offerService
  Linh->>AS: POST /api/appointments/:id/cancel (HT-API-16)
  AS->>DB: tx: khóa lịch → lịch cancelled → khóa slot → có mục chờ Tim mạch? → slot giữ booked + vòng open → insert slot_events(hold=true)
  AS-->>Linh: 200 lịch cancelled (không đổi)
  AS-)BUS: emit waitlist:work (EV-03)
  BUS-)OE: tick()
  OE->>DB: tx: lấy slot_events skip locked → khóa slot → vòng open có sẵn (sự kiện không giữ: mở vòng nếu slot vẫn trống)
  OE->>DB: chọn ứng viên (BR-10, 11, 28) → kiểm T (BR-12) → insert offer pending, hạn 07:15 → thông báo Huy → đánh dấu sự kiện đã xử lý
  Huy->>OS: GET /api/my-offers (API-11)
  Huy->>OS: POST /api/offers/:id/accept {type: online} (API-12)
  OS->>DB: tx: khóa slot → khóa offer → kiểm sở hữu, pending, now < expires_at, không chồng giờ
  OS->>DB: insert appointment booked → offer accepted → mục chờ scheduled → vòng filled → thông báo Huy, staff, BS Tuấn
  OS-->>Huy: 200 {offer, appointment}
```

## 2. Interaction View — Main Flow

| Step | Actor / Comp. | Action | API / Event | Input / Output chính | State tạo / đổi |
| ---: | --- | --- | --- | --- | --- |
| 1 | Patient Linh → `appointmentService` | Hủy lịch ở S | HT-API-16 | `appointmentId` / lịch `cancelled` | Lịch → `cancelled` |
| 2 | `appointmentService` | Đếm mục chờ `waiting` cùng chuyên khoa (engine bật) → có ⇒ slot **giữ** `booked` và tạo vòng `open`; không ⇒ `available` | — | `specialization_id` / `hold_applied` | Slot giữ `booked`; vòng → `open` |
| 3 | `appointmentService` | Ghi sự kiện cùng giao dịch, commit, phát tín hiệu | EV-01, EV-03 | `slot_id, hold_applied` | `slot_events` (chưa xử lý) |
| 4 | `offerEngine` | Lấy sự kiện (`skip locked`), khóa slot; vòng đã `open` ⇒ dùng; sự kiện không giữ và slot vẫn trống, không lịch hoạt động ⇒ mở vòng; vòng đã `stopped` ⇒ chỉ đánh dấu đã xử lý | EV-01 | sự kiện / vòng | Vòng `open` |
| 5 | `offerEngine` | Chọn ứng viên hợp lệ đầu tiên theo BR-10, 11, 26, 28 | — | slot / mục chờ E-Huy | — |
| 6 | `offerEngine` | Kiểm `slot_start_at ≥ now + T` (UTC+7) | — | — | — |
| 7 | `offerEngine` | Tạo đề xuất, hạn = min(now + X, giờ bắt đầu); thông báo bệnh nhân; đánh dấu sự kiện đã xử lý | — | đề xuất | Đề xuất → `pending`; thông báo `offer_created` |
| 8 | Patient Huy → `offerService` | Xem đề xuất | API-11 | — / `MyOffer` | — |
| 9 | Patient Huy → `offerService` | Chấp nhận, chọn hình thức | API-12 | `type` / `{offer, appointment}` | — |
| 10 | `offerService` | Khóa slot rồi đề xuất; kiểm sở hữu, `pending`, chưa quá hạn, không chồng giờ | — | — | — |
| 11 | `offerService` | Tạo lịch `booked` (dùng `appointmentRepository.create`), cập nhật có điều kiện, thông báo | — | — | Lịch `booked`; đề xuất `accepted`; mục chờ `scheduled`; vòng `filled`; thông báo `offer_accepted`, `slot_filled` |
| 12 | Staff → HT-API-15 | Xác nhận lịch như lịch thường | HT-API-15 | — | Lịch → `confirmed` |

## 3. Alternative / Exception Flows

| Flow | Điểm rẽ | Diễn biến | API / Event | State | AC / BR |
| --- | --- | --- | --- | --- | --- |
| **ALT-1 Từ chối** | Step 9 | `offerService.decline`: kiểm sở hữu + `pending` + chưa quá hạn → đề xuất `declined`, commit, phát EV-03 → engine chọn An (bỏ Huy cho S) | API-13, EV-03 | Đề xuất `declined`; mục chờ giữ vị trí; đề xuất mới cho An | AC-03.1, BR-17 |
| **ALT-2 Hết hạn** | Không ai thao tác | Sweeper (≤ 15 s) hoặc tín hiệu: `update offers set status='expired' where id=… and status='pending' and expires_at <= now()` → thông báo Huy → chọn An trong cùng `tick` | EV-04 | Đề xuất `expired` | AC-03.2, BR-17, 32 |
| **ALT-3 Staff rút** | Bất kỳ lúc đề xuất `pending` | `offerService.withdraw` (bắt buộc lý do) → `withdrawn`, lưu lý do, thông báo Huy, EV-03 → chọn An; Huy bị loại khỏi vòng | API-08 | Đề xuất `withdrawn` | AC-03.7, BR-18, 26, 34 |
| **ALT-4 Mở lại slot chặn** | Step 1 thay bằng staff | `slotService.updateSlot` trong giao dịch: slot chặn, không lịch, không vòng → như Step 2–3 với `source = slot_reopened` | HT-API-11, EV-02 | như Main | AC-02.4, BR-09 b |
| **ALT-5 Đề xuất Khẩn chờ lâu** | Đề xuất của mục chờ Khẩn chờ ≥ X/2 | Sweeper: update có điều kiện đặt `staff_alerted_at` (chỉ khi đang `null`) + thông báo staff `urgent_offer_pending`; hạn không đổi | EV-04 | Đề xuất vẫn `pending` | BR-33 |
| **EXC-1 Không ứng viên** | Step 5 rỗng | Vòng `no_candidate`, slot → `available`, thông báo staff | — | Vòng `no_candidate` | AC-02.5, 03.4, BR-19 |
| **EXC-2 Không đủ thời gian** | Step 6 sai | Vòng `insufficient_time`, slot → `available`, thông báo staff | — | Vòng `insufficient_time` | AC-02.6, 03.5, BR-12 |
| **EXC-3 Chấp nhận khi trùng lịch** | Step 10 | Đề xuất `cancelled` (`end_reason = conflict`), commit, 409, EV-03 → chọn An | API-12 | Đề xuất `cancelled` | AC-11.7, BR-16 |
| **EXC-4 Chấp nhận sau hạn** | Step 10 `now ≥ expires_at` | Cập nhật có điều kiện sang `expired` (nếu sweeper chưa làm), commit, 409 "Đề xuất đã hết hạn", EV-03 | API-12 | Đề xuất `expired` | AC-11.4, BR-14 |
| **EXC-5 Chấp nhận đồng thời** | Hai request | Request 2 chờ khóa slot; khi có khóa thấy đề xuất không còn `pending` → 409. Lớp cuối: `one_active_appointment_per_slot` | API-12 | Đúng 1 lịch | AC-11.8, 11.9 |
| **EXC-6 Staff chặn slot đang giữ** | Bất kỳ | `updateSlot {status: booked}`: đề xuất `cancelled` (`slot_unavailable`), vòng `stopped`, thông báo bệnh nhân; sửa giờ / mở lại ⇒ 409 | HT-API-11 | Vòng `stopped` | AC-02.11, BR-27 |
| **EXC-7 Đặt thường slot đang giữ** | Bất kỳ | `bookAppointment` thấy `status = booked` → 409 "Khung giờ đã được đặt" (hành vi cũ) | HT-API-12 | Không đổi | AC-02.9, BR-15 |
| **EXC-8 Mục chờ đóng khi đang giữ đề xuất** | Rời / gỡ / hết hiệu lực | Cùng giao dịch: mục chờ đóng, đề xuất `cancelled` (`entry_closed`), EV-03 | API-05, API-10, EV-04 | Đề xuất `cancelled` | BR-25 |
| **EXC-9 Người khác thao tác** | Step 9 | `patient_id` ≠ người gọi ⇒ 404 "Không tìm thấy đề xuất" (không phân biệt với không tồn tại) | API-12, 13 | Không đổi | AC-11.10, 03.8, BR-21 |
| **EXC-10 Engine tắt / sập** | Step 4 | **Sập:** sự kiện và vòng còn nguyên trong DB; `tick()` khi khởi động xử lý tồn đọng, hết hạn quá hạn trước khi mời tiếp; admin xem tồn đọng qua API-20. **Tắt (`WAITLIST_ENGINE_ENABLED=false`):** chế độ xả — không giữ / không mời mới; đề xuất đang chờ chạy tới hạn; vòng không còn đề xuất → `stopped`, nhả slot | EV-04, API-20 | Vòng `stopped` | BR-32; RD-04, RD-05 |

## 4. Human Checkpoint

| Câu hỏi | Kết quả |
| --- | --- |
| Critical flow thực hiện đúng requirement? | ✅ Human phê duyệt (2026-12-03) |
| Ưu tiên API / event hiện có? | ✅ Tái dùng HT-API-11, 12, 15, 16; chỉ thêm API cho thao tác chưa có |
