# Event Contracts — 001-waiting-list

Hai loại "sự kiện", không loại nào mang trạng thái nghiệp vụ ngoài cơ sở dữ liệu (Constitution — không trạng thái trong bộ nhớ).

## 1. Sự kiện bền vững (outbox) — bảng `slot_events`

| ID | Sự kiện | Ghi bởi (cùng giao dịch) | Payload (cột) | Tiêu thụ bởi | BR |
| --- | --- | --- | --- | --- | --- |
| EV-01 | `slot_freed` / `source = appointment_cancelled` | `appointmentService.cancelAppointment` | `slot_id`, `hold_applied` | `offerEngine.processEvents` | BR-09 a, AD-06 |
| EV-02 | `slot_freed` / `source = slot_reopened` | `slotService.updateSlot` | `slot_id`, `hold_applied` | `offerEngine.processEvents` | BR-09 b, AD-06 |

Giao ước tiêu thụ: lấy `where processed_at is null order by id for update skip locked limit 20`; xử lý mỗi sự kiện trong giao dịch riêng; đặt `processed_at = now()` trong cùng giao dịch xử lý (chính xác một lần nhờ khóa + commit).

## 2. Tín hiệu đánh thức trong tiến trình — `src/events/waitlistBus.js` (`EventEmitter` của Node)

| ID | Tên | Phát bởi (sau commit) | Nghe bởi | Ý nghĩa |
| --- | --- | --- | --- | --- |
| EV-03 | `waitlist:work` | `appointmentService.cancelAppointment`, `slotService.updateSlot`, `offerService` (decline, withdraw, accept bị xung đột), `waitlistService` (remove, leave) | `offerEngine` (đăng ký trong `server.js` khi engine bật) | "Có việc mới" → chạy `offerEngine.tick()` ngay. Mất tín hiệu không mất việc: sweeper EV-04 sẽ làm |

## 3. Tác vụ định kỳ

| ID | Tên | Chu kỳ | Việc (theo thứ tự, mỗi việc một giao dịch) | BR |
| --- | --- | --- | --- | --- |
| EV-04 | `offerSweeper` | `WAITLIST_SWEEP_INTERVAL_MS` (15 000) + chạy ngay khi khởi động | 1) Hết hạn đề xuất `pending` có `expires_at <= now()` · 2) Hết hiệu lực mục chờ có `preferred_to < hôm nay (UTC+7)` · 3) Xử lý `slot_events` chưa xử lý · 4) Với mỗi vòng `open` không có đề xuất `pending`: chọn ứng viên tiếp theo · 5) Đề xuất `pending` của mục chờ **Khẩn** đã chờ ≥ X/2 và `staff_alerted_at is null` ⇒ thông báo staff, đặt `staff_alerted_at` | BR-08, 09, 17, 19, 25, 32, 33 |

`tick()` không chạy chồng: nếu lần trước chưa xong thì lần sau bỏ qua (cờ trong bộ nhớ chỉ là khóa chống chạy chồng, không phải trạng thái nghiệp vụ). Mỗi việc chạy trong try/catch riêng: một việc lỗi được ghi log và thử lại ở chu kỳ sau, không chặn việc khác (F-02). Cuối mỗi `tick` ghi một dòng log số việc đã xử lý theo loại (RD-04).

**Chế độ xả** (`WAITLIST_ENGINE_ENABLED=false`, RD-05): HT-API-16 / HT-API-11 không giữ slot và không ghi `slot_events` (hành vi cũ); EV-03 không phát; sweeper vẫn chạy nhưng **chỉ** việc 1 (hết hạn) và thay việc 4 bằng: đóng mọi vòng `open` không có đề xuất `pending` thành `stopped` và nhả slot về `available`. Không tạo đề xuất mới.

## 4. Thông báo (ghi vào `notifications`, cùng giao dịch)

| Type | Người nhận | Phát khi | BR |
| --- | --- | --- | --- |
| `offer_created` | Bệnh nhân được mời | Engine tạo đề xuất | BR-20 |
| `offer_accepted` | Bệnh nhân | Chấp nhận thành công | BR-20 |
| `offer_expired` | Bệnh nhân | Hết hạn | BR-20 |
| `offer_withdrawn` | Bệnh nhân | Staff rút | BR-20 |
| `offer_cancelled` | Bệnh nhân | Slot bị chặn (BR-27), mục chờ đóng (BR-25), trùng lịch khi chấp nhận (BR-16) | BR-20, 25, 27 |
| `slot_filled` | Staff (vai trò) + bác sĩ của slot | Chấp nhận thành công | BR-20 |
| `no_candidate` | Staff | Vòng kết thúc không có ứng viên | BR-19, 20 |
| `insufficient_time` | Staff | Vòng kết thúc vì không đạt T | BR-12, 20 |
| `urgent_offer_pending` | Staff | Đề xuất của mục chờ Khẩn còn chờ ≥ X/2 (một lần / đề xuất) | BR-33 |

## 5. Nội dung thông báo (tiếng Việt, cố định theo type — bổ sung ở Bước 2.1)

Không chứa tên / số điện thoại / mức ưu tiên của bệnh nhân khác (BR-21). `{…}` lấy từ slot của chính thông báo.

| Type | Nội dung |
| --- | --- |
| `offer_created` | `Có khung giờ trống cho bạn: {doctorName}, {date} {startTime}. Vui lòng phản hồi trước {deadline}.` |
| `offer_accepted` | `Bạn đã nhận lịch {doctorName}, {date} {startTime}. Lịch đang chờ nhân viên xác nhận.` |
| `offer_expired` | `Đề xuất khung giờ {date} {startTime} đã hết hạn. Bạn vẫn ở trong danh sách chờ.` |
| `offer_withdrawn` | `Đề xuất khung giờ {date} {startTime} đã được nhân viên thu hồi. Bạn vẫn ở trong danh sách chờ.` |
| `offer_cancelled` | `Đề xuất khung giờ {date} {startTime} không còn hiệu lực.` |
| `slot_filled` | `Khung giờ {doctorName}, {date} {startTime} đã được lấp từ danh sách chờ.` |
| `no_candidate` | `Khung giờ {doctorName}, {date} {startTime} không có bệnh nhân phù hợp trong danh sách chờ — đã mở cho đặt thường.` |
| `insufficient_time` | `Khung giờ {doctorName}, {date} {startTime} quá sát giờ khám để mời từ danh sách chờ — đã mở cho đặt thường.` |
| `urgent_offer_pending` | `Đề xuất cho bệnh nhân mức Khẩn ({doctorName}, {date} {startTime}) chưa được phản hồi — cân nhắc gọi nhắc.` |
