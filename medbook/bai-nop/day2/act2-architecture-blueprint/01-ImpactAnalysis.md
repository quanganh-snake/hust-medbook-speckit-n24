# 01 — Impact Analysis

> **WB-2 · Activity 2 · Bước 1 (phần 2).** Phân tích tác động của tính năng lên MedBook hiện tại. **Không** đề xuất phương án kiến trúc ở bước này; mỗi tác động trỏ về US / AC / BR. Đầu vào: [`00-DesignContext.md`](./00-DesignContext.md).
> **Loại thay đổi:** Reuse (dùng nguyên) · Extend (thêm hành vi, không đổi hành vi cũ) · Modify (đổi hành vi hiện có) · New.

## 1. Impact Analysis Matrix

| Requirement | Module / Component | Loại thay đổi | API / Data liên quan | Mức độ |
| --- | --- | :---: | --- | :---: |
| US-02 / AC-02.1, 02.4 / BR-09 (a) | `appointmentService.cancelAppointment` | Extend | HT-API-16; `appointments`, `slots` | High |
| US-02 / AC-02.4, 02.11 / BR-09 (b), BR-27 | `slotService.updateSlot` | **Modify** | HT-API-11; `slots` | High |
| US-02 / AC-02.9 / BR-15 | `appointmentService.bookAppointment`, `slotRepository.listAvailable*` | Reuse *(nếu slot giữ ở `booked`)* | HT-API-07, 08, 12 | Medium |
| US-01, 05, 06, 09, 14 / BR-04…08, 24, 25 | Danh sách chờ (mục chờ, ưu tiên) | New | Endpoint mới; bảng mục chờ, lịch sử ưu tiên | High |
| US-02, 03 / AC-02.x, 03.x / BR-10…14, 17, 19, 26, 28, 32 | Bộ chọn ứng viên + vòng mời + hết hạn | New | Bảng đề xuất, vòng mời | High |
| US-11, 12 / AC-11.x / BR-16, 17 | Chấp nhận / từ chối đề xuất | New *(tái dùng `appointmentRepository.create`, `slotRepository.findForUpdate`)* | Endpoint mới; `appointments` | High |
| US-07 / AC-03.7 / BR-18, 26 | Rút đề xuất (staff) | New | Endpoint mới | Medium |
| US-03 / AC-03.2 / BR-17, BR-32 | Tác vụ nền xử lý hết hạn | New *(hệ thống chưa có — C-11)* | — | High |
| US-04, 10, 16 / BR-20 | Thông báo in-app | New | Bảng thông báo, endpoint đọc | Medium |
| US-08 / BR-22 | Lịch sử đề xuất, lịch sử ưu tiên | New | Bảng lịch sử | Low |
| US-15 / BR-01, 02, 31 | Vai trò `doctor`, xem lịch của mình | New + Extend `users` | `users.role` CHECK; liên kết bác sĩ; endpoint mới | Medium |
| US-17, 18 / BR-03, 29 | Vai trò `admin`, cấu hình X, T | New | Bảng cấu hình + lịch sử | Low |
| BR-01 / R-04 | `migrate.js` — CHECK vai trò | Modify (schema) | HT-ENT-02 | Medium |
| BR-30 / C-09 | `seed.js` | Extend *(chèn không ghi đè)* | `users`, cấu hình | Medium |
| BR-01 / R-04 | `authService`, `userRepository`, HT-API-02 | Reuse *(danh sách demo trả thêm tài khoản)* | HT-API-02, 03, 04 | Low |
| BR-21 / C-07 | Kiểm tra sở hữu đề xuất / mục chờ | New (trong service mới) | — | High |
| US-01…18 | `public/js/views/*`, `main.js`, `state.js`, `index.html` | Extend + New (màn hình doctor, admin) | — | Medium |
| FR-024 / C-01 | `tests/api.test.js` | Reuse (không sửa) + test mới `tests/waitlist.test.js` | — | High |
| BR-23 / C-10 | Phép so sánh thời gian | New *(quy ước múi giờ trong SQL)* | `slots.date`, `start_time` | Medium |
| C-08 | `server.js` error handler | Reuse; endpoint mới tự trả thông báo tiếng Việt | — | Low |

## 2. Tóm tắt theo loại

| Loại | Thành phần |
| --- | --- |
| **Reuse** | `demoAuth`, `requireRole`, `errors.httpError`, `validate`, `pool.getClient`, `slotRepository.findForUpdate/updateStatus/listAvailable*`, `appointmentRepository.create/findDetailedById`, `bookAppointment`, luồng xác nhận (HT-API-15), chỉ mục `one_active_appointment_per_slot`, khuôn test đồng thời |
| **Extend** | `cancelAppointment` (phát tín hiệu "slot trống"), `seed.js`, `users` (vai trò, liên kết bác sĩ), giao diện patient / staff / login |
| **Modify** | `slotService.updateSlot` (BR-27 + kích hoạt khi mở lại + giao dịch để đóng HT-GAP-10), CHECK vai trò trong `migrate.js` |
| **New** | Danh sách chờ, đề xuất & vòng mời, tác vụ nền hết hạn, thông báo, cấu hình, lịch sử, màn hình doctor / admin, test mới |

## 3. Business flow và integration point bị ảnh hưởng

| Luồng hiện có | Điểm tích hợp mới | BR |
| --- | --- | --- |
| F-2 Hủy lịch | Sau khi slot về trống → bắt đầu vòng mời | BR-09 (a) |
| F-4 Sửa slot | Mở lại slot chặn → bắt đầu vòng mời; chặn slot đang giữ → hủy đề xuất; sửa giờ / mở lại slot đang giữ → từ chối | BR-09 (b), BR-27 |
| F-1 Đặt lịch | Slot đang giữ phải bị từ chối như slot đã đặt | BR-15 |
| F-3 Xác nhận | Lịch tạo từ đề xuất đi qua nguyên luồng | BR-16 |
| F-5 Đăng nhập | Thêm vai trò doctor, admin; điều hướng màn hình theo vai trò | BR-01 |
| F-6 Khởi động | Thêm tác vụ nền (hết hạn, xử lý tồn đọng sau khởi động lại) | BR-32 |

## 4. Dependency, constraint, risk cần lưu ý

| # | Nội dung | Liên quan |
| --- | --- | --- |
| I-1 | Hai thứ tự khóa ngược nhau đang tồn tại (đặt lịch: slot → lịch; hủy: lịch → slot); luồng chấp nhận mới khóa thêm đề xuất → phải chốt thứ tự khóa để tránh deadlock | C-05, R-13 |
| I-2 | `updateSlot` không giao dịch (HT-GAP-10) nằm đúng trên điểm kích hoạt (b) và BR-27 | C-05 |
| I-3 | Không có tác vụ nền nào; BR-32 bắt buộc có một cơ chế chạy định kỳ | C-11, BR-32 |
| I-4 | Đổi CHECK vai trò là thay đổi schema bảng đang dùng; migrate phải idempotent | R-04, ADR-005 |
| I-5 | Seed hiện ghi đè; dữ liệu mới phải chèn kiểu "không ghi đè" | C-09, R-22 |
| I-6 | Khe thời gian giữa lúc hủy lịch commit và lúc bắt đầu mời: đặt thường có thể chiếm slot trước người ưu tiên | BR-09, P-4 — **Cần xác nhận** (AD-06) |
| I-7 | So sánh thời gian phải quy về UTC+7 trong khi CSDL chạy UTC | BR-23, R-18 |

## 5. Human Checkpoint — Bước 1

| Câu hỏi | Kết quả |
| --- | --- |
| Task-specific Context đúng và đủ? | ✅ Human đồng ý (2026-12-03) |
| Có bỏ sót Requirement / AC / BR quan trọng? | ✅ Không bổ sung |
| Module / API / data bị ảnh hưởng chính xác? | ✅ Human đồng ý |
| Phân loại Reuse / Extend / New hợp lý? | ✅ Human đồng ý |
| Open Question cần làm rõ trước khi thiết kế | DQ-01…DQ-06 → chuyển thành AD-01…AD-06 ở Bước 3 |
