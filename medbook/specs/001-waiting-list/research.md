# Research — 001-waiting-list (Phase 0)

**Nguồn đầy đủ:** Architecture Blueprint `wb2/act2-architecture-blueprint/` — `02-ArchitectureAlternatives.md`, `03-ArchitectureDecision.md`, `HUMAN-DECISIONS.md` (AD-01…AD-06, Human chốt 2026-12-03). File này tóm tắt quyết định ở dạng Spec Kit (Decision · Rationale · Alternatives).

## R-01 — Phương án kiến trúc Offer Engine (AD-01)

- **Decision:** Outbox + Offer Engine trong tiến trình + sweeper. Giao dịch hủy lịch / mở lại slot ghi một dòng `slot_events` cùng giao dịch; sau commit phát tín hiệu đánh thức qua `EventEmitter` của Node (không mang dữ liệu, DB là nguồn sự thật); `offerEngine` xử lý trong giao dịch riêng.
- **Rationale:** Trade-off matrix có trọng số: A = 285, **B = 370**, C = 320 / 500. B giữ nguyên ranh giới giao dịch của 16 endpoint cũ (Constitution I), service cũ không gọi service mới (III), không thêm dependency (II), có cờ `WAITLIST_ENGINE_ENABLED` để rollback.
- **Alternatives:** A — Inline trong giao dịch hủy (lỗi danh sách chờ làm hủy lịch thất bại, rollback khó). C — Worker tiến trình riêng (thêm container, CI phải chạy worker; chỉ đáng khi nhiều bản / tải lớn). Message broker — loại vì Constitution II.
- **Khi nào đổi lựa chọn:** chạy ≥ 2 bản API thường xuyên, hoặc engine gây ảnh hưởng độ trễ API → chuyển sang C (bảng `slot_events` giữ nguyên, chỉ chuyển nơi chạy `offerEngine.tick`).

## R-02 — Biểu diễn slot đang giữ (AD-02)

- **Decision:** `slots.status` giữ `booked`; "đang giữ" ≡ slot có vòng mời `open` (`one_open_round_per_slot`). Khi giữ ngay trong giao dịch hủy / mở lại (R-06), vòng `open` được tạo **cùng giao dịch** đó nên định nghĩa chỉ có một nguồn.
- **Rationale:** HT-API-07, 08 lọc `status = 'available'` và HT-API-12 trả 409 khi khác `available` → BR-15 đạt mà không sửa endpoint cũ; schema `slots` không đổi.
- **Alternatives:** trạng thái mới `held` (đổi hợp đồng `GET /api/slots`); join loại slot đang giữ trong mọi truy vấn cũ (sửa SQL endpoint cũ).

## R-03 — Hết hạn ≤ 1 phút (AD-03)

- **Decision:** `setInterval` mỗi `WAITLIST_SWEEP_INTERVAL_MS` (mặc định 15 000 ms) gọi `offerEngine.tick()`; `tick` chạy ngay khi khởi động để xử lý tồn đọng. Mỗi việc chạy giao dịch riêng, lấy việc bằng `for update skip locked`, chuyển trạng thái bằng `update … where status = 'pending' … returning`.
- **Rationale:** Không dependency; an toàn khi nhiều bản; độ trễ tối đa ≈ 15 s + thời gian xử lý < 60 s (BR-32).
- **Alternatives:** `setTimeout` mỗi đề xuất (trạng thái trong bộ nhớ, mất khi sập); `pg_cron` (đổi image CSDL, logic nằm trong SQL).

## R-04 — Liên kết tài khoản bác sĩ (AD-04)

- **Decision:** cột `users.doctor_id integer references doctors(id)` + chỉ mục duy nhất từng phần; CHECK vai trò mở rộng thành `('patient','staff','doctor','admin')`.
- **Rationale:** cùng mẫu `users.patient_id`. Hình dạng người dùng công khai (`{ id, name, email, role, patientId }`) **không đổi** — service bác sĩ tự tra `doctor_id` (Constitution I).
- **Alternatives:** `doctors.user_id`; bảng `doctor_accounts`.

## R-05 — Thông báo in-app (AD-05)

- **Decision:** bảng `notifications` (người nhận là `users.id`), ghi **cùng giao dịch** với thay đổi trạng thái gây ra nó; đọc qua `GET /api/notifications`.
- **Rationale:** không thể có "đề xuất đã tạo mà thông báo thất bại" — cả hai cùng commit hoặc cùng rollback.
- **Alternatives:** suy ra từ lịch sử lúc đọc; SSE.

## R-06 — Khe giữa hủy lịch và bắt đầu mời (AD-06)

- **Decision:** trong giao dịch hủy lịch (HT-API-16) và mở lại slot (HT-API-11): nếu tồn tại mục chờ `waiting` cùng chuyên khoa với bác sĩ của slot và engine đang bật → slot giữ `booked`, **tạo vòng `open`** và ghi `slot_events(hold_applied = true)` trỏ tới vòng đó; ngược lại slot về `available` như cũ và ghi `slot_events(hold_applied = false)`. Engine xử lý sự kiện có vòng sẵn bằng cách chọn ứng viên; sự kiện không giữ thì mở vòng nếu slot vẫn trống.
- **Hệ quả cho khóa:** `slotService` (chặn slot đang giữ) chỉ cần khóa slot → vòng, không đụng `slot_events` ⇒ không có vòng chờ khóa với engine (engine: sự kiện → slot).
- **Rationale:** không có khe để đặt thường chiếm slot trước người ưu tiên (P-4); khi không có danh sách chờ (toàn bộ 14 test cũ), hành vi cũ giữ nguyên.
- **Alternatives:** chấp nhận khe; chạy engine đồng bộ trước khi trả response.

## R-07 — Thứ tự khóa (chống deadlock)

- **Decision:** mọi luồng **mới** khóa theo thứ tự **slot → vòng mời → đề xuất → mục chờ**. Luồng hủy cũ giữ thứ tự lịch hẹn → slot và chỉ **chèn** dòng mới (không khóa dòng của bảng mới). Chấp nhận đề xuất: đọc `slot_id` của đề xuất (không khóa) → khóa slot → khóa đề xuất → kiểm tra lại.
- **Rationale:** cùng thứ tự với `bookAppointment` (slot trước); tránh vòng chờ giữa engine và chấp nhận.

## R-08 — Múi giờ (BR-23)

- **Decision:** thời điểm bắt đầu slot = `(s.date + s.start_time) at time zone 'Asia/Ho_Chi_Minh'` (kiểu `timestamptz`); mọi so sánh với `now()` trong SQL. Không đổi múi giờ máy chủ.
- **Rationale:** đúng nghĩa giờ địa phương mà không đổi hành vi danh sách "từ hôm nay" cũ (R-18 đã chấp nhận).

## R-09 — Kiểm thử thời gian

- **Decision:** test không chờ thời gian thật: đặt `expires_at` về quá khứ bằng SQL rồi gọi `offerEngine.tick()` trực tiếp; sweeper chỉ khởi động trong `start()` (test không gọi `start()`).
- **Rationale:** test tất định, nhanh; giữ khuôn test hiện có (reset dữ liệu mỗi test).
