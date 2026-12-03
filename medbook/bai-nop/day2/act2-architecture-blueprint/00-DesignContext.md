# 00 — Design Context (Task-specific Context)

> **WB-2 · Activity 2 · Bước 1 (phần 1).** AI chọn từ **Requirement Context** (`wb2/act1-requirement-packages/`) và **Current System Context** (`hust-medbook-speckit-n24/medbook/`) đúng những thông tin cần cho thiết kế tính năng *Dynamic Appointment Rescheduling & Waiting List Management*.
> **Spec Kit:** context này cũng là đầu vào của `/speckit-plan` — spec ở `medbook/specs/001-waiting-list/spec.md` (FR-001…FR-024), constitution ở `medbook/.specify/memory/constitution.md` (v1.0.0, nguyên tắc I–VIII).

## 1. Requirement liên quan

| Nhóm | Mục | Dùng cho |
| --- | --- | --- |
| User Story Must (MVP) | US-01, US-05, US-02, US-10, US-11, US-12, US-03, US-04 | Phạm vi thiết kế bắt buộc |
| User Story Should / Could | US-06, 07, 09, 13, 14, 15, 17 / US-08, 16, 18 | Thiết kế phải chứa được, hiện thực sau |
| Acceptance Criteria | AC-02.1…02.11, AC-03.1…03.8, AC-11.1…11.10 | Luồng chính + ngoại lệ, kiểm thử đồng thời |
| Business Rules | BR-01…BR-32 (+ BR-33, 34 phát sinh ở Bước 5.1) | Ràng buộc nghiệp vụ; mỗi BR phải có một thành phần chịu trách nhiệm |
| Ràng buộc chuyển từ Review | R-04, R-05, R-12, R-13, R-17, R-19, R-20, R-22 | Kiểm tra trong Bước 5 |
| Rủi ro đã chấp nhận | R-14, R-15, R-16, R-18 | Không thiết kế để "sửa", chỉ ghi nhận |

**Business Rules then chốt cho kiến trúc:** BR-09 (kích hoạt), BR-11 (thứ tự), BR-13 (tuần tự, 1 đề xuất / slot / bệnh nhân), BR-14 (hạn), BR-15 (giữ slot), BR-16 (chấp nhận nguyên tử), BR-17 + BR-32 (hết hạn ≤ 1 phút không cần người dùng), BR-21 (sở hữu), BR-27 (staff thao tác slot đang giữ).

## 2. Module / service hiện có liên quan

| Mã | Thành phần | Vai trò hiện tại | Liên quan |
| --- | --- | --- | --- |
| HT-CMP-03 | `src/db/migrate.js` | Tạo bảng, CHECK `role in ('patient','staff')`, chỉ mục `one_active_appointment_per_slot` | Bảng mới, mở rộng vai trò |
| HT-CMP-04 | `src/db/seed.js` | Nạp dữ liệu mẫu, `on conflict do update` (ghi đè — HT-GAP-01, 02) | Tài khoản doctor/admin, cấu hình mặc định (BR-30) |
| HT-CMP-07, 08 | `demoAuth`, `requireRole` | Xác thực header, chặn vai trò | Tái sử dụng cho 4 vai trò |
| HT-CMP-12 | `authService` | Đăng nhập, `authenticateByHeader` | Vai trò mới đăng nhập được |
| HT-CMP-13 | `slotService.updateSlot` | Chặn / mở lại slot, **không giao dịch** (HT-GAP-10) | Điểm kích hoạt (b), BR-27 |
| HT-CMP-14 | `appointmentService` | `bookAppointment` (khóa slot), `cancelAppointment` (khóa lịch → slot `available`) | Điểm kích hoạt (a); đặt thường bị chặn khi slot đang giữ |
| HT-CMP-17, 18 | `slotRepository`, `appointmentRepository` | SQL slot / lịch hẹn; `findForUpdate`, `updateStatus`, `create` | Tái sử dụng trong giao dịch chấp nhận |
| HT-CMP-01 | `server.js` | Express, error handler, `start()` | Gắn router mới, tác vụ nền |
| HT-CMP-20…26 | `public/js/*` | SPA vanilla, `medbook:reload` sau mỗi thao tác | Màn hình mới cho 4 vai trò |
| HT-CMP-27 | `tests/api.test.js` | 14 test, mẫu test đồng thời :178 | Không được đỏ; mẫu cho test mới |

## 3. API và dữ liệu hiện có liên quan

| Mã | Endpoint | Liên quan |
| --- | --- | --- |
| HT-API-02, 03, 04 | `/api/demo-users`, `/api/demo-login`, `/api/me` | Trả thêm tài khoản doctor/admin (R-04) |
| HT-API-07, 08 | `GET /api/doctors/:id/slots`, `GET /api/slots/available` | Lọc `status = 'available'` → slot đang giữ phải không hiện (BR-15) |
| HT-API-09, 11 | `GET /api/slots`, `PUT /api/slots/:id` | Staff thấy slot đang giữ; mở lại = kích hoạt; BR-27 |
| HT-API-12 | `POST /api/appointments` | Từ chối 409 khi slot không `available` → đáp ứng BR-15 nếu slot giữ ở `booked` |
| HT-API-14 | `GET /api/appointments` | Lịch tạo từ đề xuất xuất hiện như lịch thường |
| HT-API-15 | `POST /api/appointments/:id/confirm` | Lịch từ đề xuất đi qua luồng xác nhận cũ (BR-16) |
| HT-API-16 | `POST /api/appointments/:id/cancel` | Điểm kích hoạt (a) |

| Mã | Bảng | Liên quan |
| --- | --- | --- |
| HT-ENT-01 | `patients` | Không có dữ liệu y tế → ưu tiên lưu ở mục chờ |
| HT-ENT-02 | `users` | CHECK vai trò; liên kết bệnh nhân qua `patient_id` |
| HT-ENT-04 | `doctors` | Cần liên kết tài khoản bác sĩ (BR-01) |
| HT-ENT-05 | `slots` | `status in ('available','booked')`; `booked` không lịch = bị chặn (ADR-003) |
| HT-ENT-06 | `appointments` | Chỉ mục duy nhất 1 lịch hoạt động / slot (ADR-004) |

## 4. Ràng buộc kỹ thuật, bảo mật, riêng tư

| Mã | Ràng buộc | Nguồn |
| --- | --- | --- |
| C-01 | Không đổi request/response/mã lỗi của 16 endpoint với dữ liệu đã có; 14 test xanh | Constitution I |
| C-02 | Chỉ `express`, `pg`; không broker, không scheduler ngoài | Constitution II |
| C-03 | Route → service → repository; service không gọi service khác | Constitution III, ADR-006 |
| C-04 | SQL tham số hóa, không ORM | Constitution IV, ADR-001 |
| C-05 | Đổi `slots.status` trong giao dịch có khóa dòng; chuyển trạng thái bằng update có điều kiện; chỉ mục duy nhất làm lớp cuối | Constitution V, ADR-004 |
| C-06 | Không giữ trạng thái nghiệp vụ trong bộ nhớ; DB là nguồn sự thật | Constitution — Ràng buộc bổ sung |
| C-07 | Kiểm tra sở hữu ở service (header giả mạo được) | HT-GAP-12, BR-21 |
| C-08 | Lỗi tiếng Việt, không lộ SQL (endpoint mới tự bọc) | HT-GAP-06, R-17 |
| C-09 | Seed chạy lại được, không ghi đè dữ liệu người dùng | HT-GAP-01, 02, BR-30 |
| C-10 | Giờ slot hiểu là UTC+7; máy chủ chạy UTC | BR-23, HT-GAP-23 |
| C-11 | Hệ thống hiện **không có** tác vụ nền / lập lịch | CTX-HT-01 §4 |

## 5. Open Questions / Assumptions cho thiết kế

| ID | Nội dung | Xử lý |
| --- | --- | --- |
| DQ-01 | Chọn phương án kiến trúc | Human quyết định ở Bước 3 (AD-01) |
| DQ-02 | Biểu diễn "slot đang giữ" mà không phá endpoint cũ | Human quyết định (AD-02) |
| DQ-03 | Cơ chế hết hạn ≤ 1 phút khi hệ thống không có tác vụ nền | Human quyết định (AD-03) |
| DQ-04 | Liên kết tài khoản bác sĩ | Human quyết định (AD-04) |
| DQ-05 | Lưu thông báo in-app | Human quyết định (AD-05) |
| DQ-06 | Khe thời gian giữa lúc hủy lịch và lúc bắt đầu mời (đặt thường có thể chen vào) | Human quyết định (AD-06) |
| A-01 | Chạy một tiến trình ứng dụng (demo); thiết kế vẫn phải đúng nếu chạy nhiều bản | Giả định, kiểm ở Bước 5 |
