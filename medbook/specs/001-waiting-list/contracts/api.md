# API Contracts — 001-waiting-list

Quy ước giữ nguyên HT-API: JSON hai chiều, thành công `{ "data": … }` (tạo mới `201`), lỗi `{ "error": "<tiếng Việt>" }`, header `X-Demo-User-Id`. Lỗi không lường trước (5xx) của **mọi** endpoint — mới và cũ — trả `500 { "error": "Lỗi máy chủ" }`, **không** lộ thông báo PostgreSQL (C-08; endpoint cũ áp dụng từ review CR-02). Mã `API-xx` dùng trong `06-ApiEventCatalogue.md`.

## 1. Endpoint mới

### Staff

| ID | Method / Path | Body / Query | Thành công | Lỗi | BR |
| --- | --- | --- | --- | --- | --- |
| API-01 | `GET /api/patients` | — | `[{ id, name, phone }]` | 403 | US-01 (chọn bệnh nhân) |
| API-02 | `POST /api/waitlist` | `{ patientId, specializationId, doctorId?, priority, preferredFrom?, preferredTo? }` | 201 `WaitlistEntry` | 400 `Thiếu <trường>` / `Mức ưu tiên không hợp lệ` / `Bác sĩ không thuộc chuyên khoa` / `Khoảng ngày không hợp lệ`; 404 `Không tìm thấy bệnh nhân` / `Không tìm thấy chuyên khoa`; 409 `Bệnh nhân đã có mục chờ ở chuyên khoa này` / `Bệnh nhân đang có lịch hẹn ở chuyên khoa này` | BR-04, 06, 07 |
| API-03 | `GET /api/waitlist?specializationId=&status=` | — | `[WaitlistEntry]` sắp theo BR-11 (mặc định `status=waiting`) | 400 `Trạng thái mục chờ không hợp lệ`; 403 | BR-11, 24 (US-09) |
| API-04 | `PATCH /api/waitlist/:id/priority` | `{ priority, reason }` | `WaitlistEntry` | 400 `Thiếu lý do`; 404; 409 `Mục chờ không còn ở trạng thái chờ` | BR-05, 22, 24 |
| API-05 | `POST /api/waitlist/:id/remove` | — | `WaitlistEntry` (`removed`) | 404; 409 | BR-08, 25 |
| API-06 | `GET /api/waitlist/:id/history` | — | `{ offers: [Offer], priorityChanges: [...] }` | 404 | BR-22 (US-08) |
| API-07 | `GET /api/offers?status=` | — | `[Offer]` kèm tên bệnh nhân, mặc định `status=pending`, hạn gần nhất trước | 400 `Trạng thái đề xuất không hợp lệ`; 403 | US-04 |
| API-08 | `POST /api/offers/:id/withdraw` | `{ reason }` | `Offer` (`withdrawn`) | 400 `Thiếu lý do`; 404; 409 `Đề xuất không còn hiệu lực` | BR-18, 26, 34 |

### Patient

| ID | Method / Path | Body | Thành công | Lỗi | BR |
| --- | --- | --- | --- | --- | --- |
| API-09 | `GET /api/my-waitlist` | — | `[MyWaitlistEntry]` (không có `priority`) | 403 | BR-21 (US-13) |
| API-10 | `POST /api/my-waitlist/:id/leave` | — | `MyWaitlistEntry` (`left`) | 404 (cả khi không phải của mình); 409 | BR-08, 21, 25 |
| API-11 | `GET /api/my-offers?status=` | — | `[MyOffer]` (không truyền `status` ⇒ mọi trạng thái, mới nhất trước) | 400 `Trạng thái đề xuất không hợp lệ`; 403 | BR-20, 21 (US-10, 13) |
| API-12 | `POST /api/offers/:id/accept` | `{ type: "in_person" \| "online" }` | `{ offer: MyOffer, appointment: Appointment }` | 400 `Hình thức khám không hợp lệ` (kiểm **trước** sở hữu — không lộ đề xuất có tồn tại); 404 `Không tìm thấy đề xuất` (cả khi không phải của mình); 409 `Đề xuất đã hết hạn` / `Đề xuất không còn hiệu lực` / `Bạn đã có lịch hẹn trùng giờ` | BR-14, 16, 21 |
| API-13 | `POST /api/offers/:id/decline` | — | `MyOffer` (`declined`) | 404; 409 `Đề xuất đã hết hạn` / `Đề xuất không còn hiệu lực` | BR-17, 21 |

### Mọi vai trò đã đăng nhập

| ID | Method / Path | Thành công | BR |
| --- | --- | --- | --- |
| API-14 | `GET /api/notifications` | `[Notification]` của người gọi (theo `user.id`, và theo vai trò `staff`), mới nhất trước, tối đa 50 | BR-20, 21 |

### Doctor

| ID | Method / Path | Query | Thành công | BR |
| --- | --- | --- | --- | --- |
| API-15 | `GET /api/doctor/appointments` | `date?` | `[{ id, patientName, date, startTime, endTime, type, status }]` — **không** `patientPhone` | BR-02, 31 |
| API-16 | `GET /api/doctor/slots` | `date?` | `[Slot]` của bác sĩ gắn tài khoản | BR-02 |

### Admin

| ID | Method / Path | Body | Thành công | Lỗi | BR |
| --- | --- | --- | --- | --- | --- |
| API-17 | `GET /api/admin/waitlist-settings` | — | `{ responseMinutes, minLeadMinutes, updatedAt }` | 403 | BR-03 |
| API-18 | `PUT /api/admin/waitlist-settings` | `{ responseMinutes?, minLeadMinutes? }` | như trên | 400 `Thời gian phản hồi phải từ 5 đến 60 phút` / `Ngưỡng tối thiểu phải từ thời gian phản hồi đến 24 giờ` | BR-03, 29 |
| API-19 | `GET /api/admin/waitlist-settings/history` | — | `[{ field, oldValue, newValue, changedBy, changedAt }]` | 403 | BR-03 (US-18) |
| API-20 | `GET /api/admin/waitlist-health` | — | `{ pendingEvents, overdueOffers, openRoundsWithoutOffer, oldestPendingWorkSeconds, engineEnabled }` — tính từ DB | 403 | RD-04 |

Sai vai trò ở mọi endpoint mới ⇒ `403 { "error": "Không đủ quyền" }` (dùng lại `requireRole`).

## 2. Endpoint hiện có — thay đổi hành vi

| ID | Endpoint | Hành vi cũ | Hành vi mới | Điều kiện |
| --- | --- | --- | --- | --- |
| HT-API-16 | `POST /api/appointments/:id/cancel` | Lịch `cancelled`, slot `available` | Như cũ **trừ khi** có mục chờ `waiting` cùng chuyên khoa và engine bật: slot giữ `booked` + tạo vòng `open`. Ghi `slot_events` mọi trường hợp (khi engine bật); sự kiện không giữ slot chỉ mở vòng nếu lúc engine xử lý đã có người chờ (review CR-01). Response **không đổi** (trả lịch hẹn) | BR-09 a, AD-06 |
| HT-API-11 | `PUT /api/slots/:id` | Kiểm tra rồi ghi, không giao dịch | Giao dịch + khóa slot. Mở lại slot chặn: như HT-API-16 (giữ + vòng `open` nếu có mục chờ) + ghi sự kiện. Slot **đang giữ** (có vòng `open`): `status: "booked"` ⇒ hủy đề xuất đang chờ, vòng `stopped` (200); `status: "available"` hoặc có `startTime` / `endTime` ⇒ `409 { "error": "Khung giờ đang được giữ cho danh sách chờ" }`; body không có trường nào ⇒ 200, không đổi | BR-09 b, BR-27 |
| HT-API-02 | `GET /api/demo-users` | 8 tài khoản | 15 tài khoản (thêm 6 doctor, 1 admin); hình dạng phần tử không đổi | BR-30 |
| Còn lại (13 endpoint) | | | **Không đổi** | C-01 |

## 3. Hình dạng đối tượng

- **WaitlistEntry** (staff): `{ id, patientId, patientName, specializationId, specialization, doctorId, doctorName, priority, preferredFrom, preferredTo, status, joinedAt }`
- **MyWaitlistEntry** (patient): như trên **bỏ** `priority`, `patientId` (BR-21).
- **Offer** (staff): `{ id, slotId, date, startTime, endTime, doctorName, room, specialization, patientId, patientName, entryId, status, sentAt, expiresAt, endedAt, endReason }`
- **MyOffer** (patient): `{ id, date, startTime, endTime, doctorName, specialization, room, status, expiresAt, endReason }` — không có thông tin bệnh nhân khác, vị trí hàng chờ, mức ưu tiên.
- **Notification**: `{ id, type, message, offerId, slotId, createdAt }`.
- Thời điểm trả về dạng ISO 8601 có múi giờ (`expiresAt`), ngày giờ slot giữ định dạng cũ `YYYY-MM-DD` / `HH:MM`.
