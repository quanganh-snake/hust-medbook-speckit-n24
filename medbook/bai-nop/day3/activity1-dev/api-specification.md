# api-specification.md — Đặc tả API tính năng Danh sách chờ

> **Day 3 · Activity 1 · Bước 6.2 (A).** **Nguồn sự thật: mã nguồn** (`src/routes/*.routes.js`, `src/services/*.js`) tại commit `9891286`. Ví dụ phản hồi là **đầu ra thật**, lấy bằng cách chạy luồng trên CSDL `medbook_test` ngày 2026-12-03 (`id`, thời điểm sẽ khác ở mỗi lần chạy). Đối chiếu với `specs/001-waiting-list/contracts/api.md` ở §6.

## 1. Quy ước chung

| Mục | Giá trị |
| --- | --- |
| Base URL | `http://localhost:4300/api` |
| Xác thực | Header `X-Demo-User-Id: <users.id>` (lấy từ `POST /api/demo-login`). Thiếu ⇒ `401 {"error":"Thiếu tài khoản demo"}` |
| Định dạng | JSON. Thành công `{ "data": … }`; tạo mới `201`. Lỗi `{ "error": "<tiếng Việt>" }` |
| Sai vai trò | `403 {"error":"Không đủ quyền"}` (`requireRole`) |
| Lỗi không lường trước | `500 {"error":"Lỗi máy chủ"}` cho **mọi** endpoint (từ review CR-02) — không lộ thông báo PostgreSQL |
| Thời gian | `expiresAt`, `sentAt`, `joinedAt`, `createdAt` (đề xuất / thông báo / mục chờ): ISO 8601 UTC. Ngày giờ slot: `YYYY-MM-DD` / `HH:MM`, **hiểu theo giờ Việt Nam (UTC+7)** |
| Router | `src/routes/waitlist.routes.js`, `offers.routes.js`, `notifications.routes.js` — bọc bởi `_wrap.js` |

### Tài khoản demo (mật khẩu `demo123`)

| id | Email | Vai trò | Ghi chú |
| --- | --- | --- | --- |
| 2, 7, 8 | `mai.staff@`, `khanh.staff@`, `lan.staff@medbook.local` | staff | |
| 1 | `an@medbook.local` | patient (bệnh nhân 1) | Có lịch `booked` Tim mạch trong seed ⇒ **không** vào được danh sách chờ Tim mạch (BR-07) |
| 3, 4, 5, 6 | `linh@`, `huy@`, `nhi@`, `nam@medbook.local` | patient (bệnh nhân 2, 3, 4, 5) | |
| 9–14 | `bs.hung@`, `bs.mai@`, `bs.quan@`, `bs.tuan@`, `bs.ha@`, `bs.bao@medbook.local` | doctor (bác sĩ 1–6) | **Mới.** Chỉ có API-14; chưa có màn hình (P2) |
| 15 | `admin@medbook.local` | admin | **Mới.** Chỉ có API-14; chưa có màn hình (P3) |

## 2. Endpoint mới — Staff

### API-01 `GET /api/patients`
Vai trò: `staff`. Trả danh sách bệnh nhân để chọn khi thêm mục chờ, sắp theo tên.

```json
200 { "data": [ { "id": 3, "name": "Lê Quang Huy", "phone": "0901 000 003" }, … ] }
```

### API-02 `POST /api/waitlist`
Vai trò: `staff`. `src/services/waitlistService.js` `createEntry`.

| Trường | Kiểu | Bắt buộc | Ràng buộc |
| --- | --- | --- | --- |
| `patientId` | int | có | bệnh nhân tồn tại |
| `specializationId` | int | có | chuyên khoa tồn tại |
| `doctorId` | int | không | bác sĩ thuộc `specializationId` |
| `priority` | int | có | `1` Khẩn · `2` Cao · `3` Thường |
| `preferredFrom`, `preferredTo` | `YYYY-MM-DD` | không | ngày hợp lệ; `from ≤ to`; `to ≥ hôm nay (UTC+7)` |

```http
POST /api/waitlist
X-Demo-User-Id: 2
{ "patientId": 3, "specializationId": 1, "priority": 1 }
```
```json
201 { "data": { "id": 1, "patientId": 3, "patientName": "Lê Quang Huy", "specializationId": 1,
  "specialization": "Tim mạch", "doctorId": null, "doctorName": null, "priority": 1,
  "preferredFrom": null, "preferredTo": null, "status": "waiting", "joinedAt": "2026-12-03T08:28:03.278Z" } }
```

Lỗi theo thứ tự kiểm tra:

| HTTP | `error` | Khi |
| --- | --- | --- |
| 400 | `Thiếu bệnh nhân` / `Thiếu chuyên khoa` / `Thiếu mức ưu tiên` | thiếu trường |
| 400 | `Mức ưu tiên không hợp lệ` | `priority ∉ {1,2,3}` |
| 400 | `Khoảng ngày không hợp lệ` | sai định dạng, ngày không tồn tại, `from > to`, `to` ở quá khứ |
| 404 | `Không tìm thấy bệnh nhân` / `Không tìm thấy chuyên khoa` | |
| 400 | `Bác sĩ không thuộc chuyên khoa` | |
| 409 | `Bệnh nhân đã có mục chờ ở chuyên khoa này` | BR-06 (kể cả hai request đồng thời — chỉ mục duy nhất) |
| 409 | `Bệnh nhân đang có lịch hẹn ở chuyên khoa này` | BR-07 |

### API-03 `GET /api/waitlist?specializationId=&status=`
Vai trò: `staff`. Mặc định `status=waiting`. Sắp theo **thứ tự xét**: `priority`, `joinedAt`, `id` (BR-11). `status` khác 5 giá trị (`waiting|scheduled|left|removed|expired`) ⇒ `400 Trạng thái mục chờ không hợp lệ`. Phần tử: `WaitlistEntry` như API-02.

### API-04 `PATCH /api/waitlist/:id/priority`
Vai trò: `staff`. Body `{ "priority": 1|2|3, "reason": "<bắt buộc>" }`. Giao dịch: khóa mục chờ, đổi mức, ghi `priority_changes` (người đổi, cũ → mới, lý do). **`joinedAt` không đổi** (BR-24).

```json
200 { "data": { "id": 1, …, "priority": 2, "joinedAt": "2026-12-03T08:28:03.278Z" } }
```

| HTTP | `error` |
| --- | --- |
| 400 | `Thiếu mức ưu tiên` · `Mức ưu tiên không hợp lệ` · `Thiếu lý do` (rỗng / toàn khoảng trắng) |
| 404 | `Không tìm thấy mục chờ` |
| 409 | `Mục chờ không còn ở trạng thái chờ` |

### API-07 `GET /api/offers?status=`
Vai trò: `staff`. Mặc định `pending`, hạn gần nhất trước. `status` lạ ⇒ `400 Trạng thái đề xuất không hợp lệ`.

```json
200 { "data": [ { "id": 1, "slotId": 13, "date": "2026-12-04", "startTime": "10:00", "endTime": "10:30",
  "doctorName": "BS. Hoàng Anh Tuấn", "room": "A-204", "specialization": "Tim mạch",
  "patientId": 3, "patientName": "Lê Quang Huy", "entryId": 1, "status": "pending",
  "sentAt": "2026-12-03T08:28:03.304Z", "expiresAt": "2026-12-03T08:43:03.304Z",
  "endedAt": null, "endReason": null } ] }
```

`status`: `pending | accepted | declined | expired | withdrawn | cancelled`. `endReason` (khi `cancelled`): `conflict` (trùng giờ lúc chấp nhận), `slot_unavailable` (staff chặn slot), `entry_closed` (mục chờ hết hiệu lực).

## 3. Endpoint mới — Bệnh nhân

### API-11 `GET /api/my-offers?status=`
Vai trò: `patient`. Chỉ đề xuất **của chính mình** (BR-21); không có tên bệnh nhân, mức ưu tiên, vị trí hàng chờ. Không truyền `status` ⇒ mọi trạng thái, mới nhất trước.

```json
200 { "data": [ { "id": 1, "date": "2026-12-04", "startTime": "10:00", "endTime": "10:30",
  "doctorName": "BS. Hoàng Anh Tuấn", "specialization": "Tim mạch", "room": "A-204",
  "status": "pending", "expiresAt": "2026-12-03T08:43:03.304Z", "endReason": null } ] }
```

### API-12 `POST /api/offers/:id/accept`
Vai trò: `patient`. Body `{ "type": "in_person" | "online" }`. Giao dịch khóa **slot → đề xuất**; hạn so bằng `now()` của CSDL.

```json
200 { "data": {
  "offer": { "id": 2, …, "status": "accepted", "expiresAt": "2026-12-03T08:43:03.321Z", "endReason": null },
  "appointment": { "id": 4, "patientId": 5, "patientName": "Đỗ Hoàng Nam", "patientPhone": "0901 000 005",
    "slotId": 13, "status": "booked", "type": "online", "createdAt": "2026-12-03 08:28", "doctorId": 4,
    "doctorName": "BS. Hoàng Anh Tuấn", "specialization": "Tim mạch", "room": "A-204",
    "date": "2026-12-04", "startTime": "10:00", "endTime": "10:30" } } }
```

Tác dụng phụ khi thành công: lịch `booked` (xác nhận bằng luồng cũ HT-API-15), mục chờ `scheduled`, vòng `filled`, thông báo `offer_accepted` (bệnh nhân), `slot_filled` (staff + bác sĩ của slot).

| HTTP | `error` | Ghi chú |
| --- | --- | --- |
| 400 | `Hình thức khám không hợp lệ` | Kiểm **trước** sở hữu |
| 404 | `Không tìm thấy đề xuất` | Không tồn tại **hoặc** của người khác (cùng phản hồi) |
| 409 | `Đề xuất đã hết hạn` | Quá hạn — nếu chưa bị đánh dấu, đánh dấu `expired` rồi mời người kế |
| 409 | `Đề xuất không còn hiệu lực` | Đã từ chối / rút / hủy / chấp nhận (kể cả request đồng thời thua) |
| 409 | `Bạn đã có lịch hẹn trùng giờ` | Đề xuất chuyển `cancelled / conflict`, người kế được mời |

### API-13 `POST /api/offers/:id/decline`
Vai trò: `patient`. Body `{}`. Đề xuất `declined`, mục chờ **giữ nguyên vị trí**, người kế được mời ngay (tín hiệu engine).

```json
200 { "data": { "id": 1, …, "status": "declined", "endReason": null } }
```
Lỗi: `404 Không tìm thấy đề xuất` · `409 Đề xuất đã hết hạn` · `409 Đề xuất không còn hiệu lực`.

## 4. Endpoint mới — Mọi vai trò

### API-14 `GET /api/notifications`
Thông báo gửi cho `user.id` của người gọi **và** cho vai trò của người gọi (staff dùng chung), mới nhất trước, tối đa 50.

```json
200 { "data": [ { "id": 1, "type": "offer_created",
  "message": "Có khung giờ trống cho bạn: BS. Hoàng Anh Tuấn, 04/12/2026 10:00. Vui lòng phản hồi trước 15:43 03/12/2026.",
  "offerId": 1, "slotId": 13, "createdAt": "2026-12-03T08:28:03.304Z" } ] }
```

| `type` | Người nhận | Khi |
| --- | --- | --- |
| `offer_created` | bệnh nhân được mời | engine tạo đề xuất |
| `offer_accepted` | bệnh nhân | chấp nhận thành công |
| `offer_expired` | bệnh nhân | hết hạn |
| `offer_cancelled` | bệnh nhân | slot bị chặn / mục chờ hết hiệu lực / trùng giờ khi chấp nhận |
| `slot_filled` | staff + bác sĩ của slot | chấp nhận thành công |
| `no_candidate` | staff | vòng kết thúc vì hết ứng viên |
| `insufficient_time` | staff | còn < T (mặc định 120 phút) tới giờ khám |
| `urgent_offer_pending` | staff | đề xuất mức Khẩn đã chờ ≥ nửa khoảng trả lời thực — một lần |

Nội dung không chứa tên / số điện thoại / mức ưu tiên của bệnh nhân (BR-21).

## 5. Endpoint hiện có — hành vi đã thay đổi

| ID | Endpoint | Thay đổi | Ví dụ |
| --- | --- | --- | --- |
| HT-API-16 | `POST /api/appointments/:id/cancel` | Response **không đổi**. Nếu có mục chờ `waiting` cùng chuyên khoa với bác sĩ của slot: slot **vẫn `booked`** (giữ cho danh sách chờ) và Offer Engine mời ngay; nếu không: slot `available` như cũ | Linh hủy lịch slot 13 ⇒ `200` (lịch `cancelled`); ngay sau đó Nam `POST /api/appointments {slotId:13}` ⇒ `409 Khung giờ đã được đặt` |
| HT-API-11 | `PUT /api/slots/:id` | Nay chạy trong giao dịch có khóa slot. Mở lại slot bị chặn (`booked → available`) ⇒ như HT-API-16. Slot **đang giữ**: `{status:"booked"}` ⇒ 200, đề xuất bị hủy (`slot_unavailable`), vòng dừng; `{status:"available"}` hoặc đổi giờ ⇒ `409 Khung giờ đang được giữ cho danh sách chờ`; body rỗng ⇒ 200 không đổi. Thông báo lỗi cũ (400 / 404 / 409) giữ nguyên | `PUT /api/slots/13 {"status":"available"}` ⇒ `409 Khung giờ đang được giữ cho danh sách chờ` |
| HT-API-08 | `POST /api/appointments` | **Code không đổi**; slot đang giữ có `status='booked'` nên bị từ chối bằng thông báo cũ | `409 Khung giờ đã được đặt` |
| HT-API-02 | `GET /api/demo-users` | 15 tài khoản (thêm 6 doctor, 1 admin); hình dạng phần tử không đổi | |
| Mọi endpoint | error handler `server.js` | Lỗi 5xx trả `Lỗi máy chủ` thay vì thông báo nội bộ | |

## 6. Đối chiếu với `contracts/api.md`

| Mục | Code | Contract | Trạng thái |
| --- | --- | --- | --- |
| API-02 404 chuyên khoa, API-03/07/11 400 `status`, API-12 thứ tự 400/404, HT-API-11 body rỗng, 5xx chung | có | đã bổ sung ở T058 | **Khớp** |
| API-02 thông báo "Thiếu …" | `Thiếu bệnh nhân` / `Thiếu chuyên khoa` / `Thiếu mức ưu tiên` | `Thiếu <trường>` | Khớp (cụ thể hóa) |
| API-04 thiếu `priority` | `400 Thiếu mức ưu tiên` | không liệt kê | Lệch nhỏ — ghi nhận ở đây |
| API-05, 06, 08, 09, 10, 15–20 | **chưa có** | có | Ngoài phạm vi MVP (T043–T052); gọi ⇒ `404 Không tìm thấy API` |
| `MyWaitlistEntry` | chưa có endpoint | có | P2 (API-09) |

## 7. Biến môi trường mới

| Biến | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `WAITLIST_ENGINE_ENABLED` | `true` | `false` = chế độ xả (RD-05): hủy lịch / mở lại slot như cũ, không mời mới; đề xuất đang chờ chạy đến hết hạn |
| `WAITLIST_SWEEP_INTERVAL_MS` | `15000` | Chu kỳ sweeper; ≤ 0, > 60000 hoặc không phải số nguyên ⇒ 15000 |
| `DATABASE_URL` | `…/medbook` | Test dùng `postgres://medbook:medbook@localhost:55432/medbook_test` |

Cấu hình nghiệp vụ trong bảng `waitlist_settings`: X = `response_minutes` = 15, T = `min_lead_minutes` = 120 (chưa có API sửa — P3).
