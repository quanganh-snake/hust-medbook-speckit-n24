# Quickstart — 001-waiting-list

Kịch bản kiểm chứng sau khi hiện thực (Day 3). Dữ liệu và thời gian theo `AcceptanceCriteria.md` §0 của Requirement Package.

## 1. Chạy

```bash
docker compose up db -d
export DATABASE_URL="postgres://medbook:medbook@localhost:55432/medbook"
npm ci && npm run db:migrate && npm run db:seed
npm test && npm run lint     # 14 test cũ + tests/waitlist.test.js
npm start                    # http://localhost:4300, mật khẩu demo123
```

Biến môi trường mới: `WAITLIST_ENGINE_ENABLED` (mặc định `true`; `false` = **chế độ xả**: không giữ slot, không mời mới, sweeper vẫn hết hạn đề xuất và nhả slot đang giữ — RD-05), `WAITLIST_SWEEP_INTERVAL_MS` (mặc định `15000`). Admin xem tồn đọng ở `GET /api/admin/waitlist-health` (RD-04).

## 2. Kịch bản thủ công (luồng chính)

1. `mai.staff@medbook.local` → Danh sách chờ → thêm **Lê Quang Huy**, Tim mạch, mức **Khẩn**; thêm **Đỗ Hoàng Nam**, Tim mạch, mức **Cao**. (Không dùng Nguyễn Minh An: seed có lịch `booked` Tim mạch của An ⇒ BR-07 từ chối — T057.)
2. `linh@medbook.local` đặt một slot của BS Tuấn (Tim mạch) **sau hiện tại ≥ 2 giờ**, rồi hủy.
3. `huy@medbook.local` thấy thẻ đề xuất (bác sĩ, phòng, ngày giờ, hạn 15 phút) và thông báo "đề xuất mới". `nhi@medbook.local` **không** thấy slot đó trong danh sách trống.
4. Huy bấm **Từ chối** → `nam@medbook.local` có đề xuất mới ngay.
5. Nam bấm **Chấp nhận** (online) → "Lịch của tôi" có lịch Chờ xác nhận; Mai thấy thông báo "slot đã được lấp". *(P2 — T050:* `bs.tuan@medbook.local` *thấy thông báo và lịch trong màn hình bác sĩ, không có số điện thoại.)*
6. *(P3 — T049:* `admin@medbook.local` *đổi thời gian phản hồi thành 70 → bị từ chối; đổi thành 10 → thành công, lịch sử ghi nhận.)*

## 3. Kịch bản tự động bắt buộc (`tests/waitlist.test.js`)

| Ca | AC | Cách |
| --- | --- | --- |
| Hủy lịch → đúng 1 đề xuất cho ứng viên ưu tiên nhất | AC-02.1, 02.2, 02.3 | gọi HTTP hủy, `offerEngine.tick()`, kiểm `offers` |
| Không ứng viên / không đủ thời gian | AC-02.5, 02.6, 03.4, 03.5 | slot gần giờ hiện tại, kiểm vòng + thông báo staff |
| Đặt thường slot đang giữ ⇒ 409 | AC-02.9 | HT-API-12 |
| Staff chặn / mở lại / sửa giờ slot đang giữ | AC-02.11 | HT-API-11 |
| Hết hạn không cần thao tác | AC-03.2 | `update offers set expires_at = now() - interval '1 second'`, `tick()` |
| Chấp nhận sau hạn chưa quét | AC-11.4 | như trên nhưng **không** gọi `tick()` trước khi chấp nhận |
| Hai yêu cầu chấp nhận đồng thời | AC-11.8 | `Promise.all` hai request (khuôn test :178) |
| Chấp nhận đồng thời với `tick()` hết hạn | AC-11.9 | `Promise.all([accept, tick])` với `expires_at = now()` |
| Người khác chấp nhận / từ chối | AC-11.10, 03.8 | header bệnh nhân khác ⇒ 404 |
| 14 test cũ | FR-024 | không sửa `tests/api.test.js` |
