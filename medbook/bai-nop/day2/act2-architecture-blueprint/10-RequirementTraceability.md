# 10 — Requirement Traceability Review

> **WB-2 · Activity 2 · Bước 5.2.** AI đóng vai Software Architecture Reviewer, kiểm tra thiết kế (03–09) có đáp ứng và truy vết được tới Requirement Package (`wb2/act1-requirement-packages/`: US-01…18, AC, BR-01…34) hay không.
> **Status:** Có = thiết kế có thành phần, luồng, dữ liệu đủ để hiện thực · Một phần = có nhưng còn điểm cần làm rõ · Chưa có.

## 1. Requirement Traceability Matrix — User Story

| Requirement | Component | Status | Notes |
| --- | --- | :---: | --- |
| US-01 Staff thêm vào danh sách chờ | `waitlistService`, API-01, API-02, `views/staff.js` | Có | Kịch bản chấp nhận trong `spec.md` US 1 |
| US-02 Tự động mời người phù hợp nhất | `appointmentService` (EV-01), `slotService` (EV-02), `offerEngine` | Có | AC-02.1…02.11 → 05 Main, ALT-4, EXC-1, 2, 6, 7 |
| US-03 Chuyển người tiếp theo | `offerEngine`, `offerService`, `offerSweeper` | Có | AC-03.1…03.8 → 05 ALT-1, 2, 3, EXC-1, 2 |
| US-04 Staff theo dõi, được báo | `offerService` (API-07), `notificationRepository`, API-14 | Có | + `urgent_offer_pending` (BR-33) |
| US-05 Đổi ưu tiên kèm lý do | `waitlistService` (API-04), `priority_changes` | Có | BR-24 giữ `joined_at` |
| US-06 Staff gỡ mục chờ | `waitlistService` (API-05) | Có | BR-25 hủy đề xuất đang giữ |
| US-07 Staff rút đề xuất | `offerService` (API-08) | Có | Lý do bắt buộc (BR-34) |
| US-08 Lịch sử | `waitlistService` (API-06) | Có | Đọc `offers` + `priority_changes` |
| US-09 Danh sách theo thứ tự xét | `waitlistService` (API-03) | Có | Cùng `order by` với bộ chọn (BR-11) — phải dùng chung một hàm SQL |
| US-10 Bệnh nhân thấy đề xuất | `offerService` (API-11), API-14, `views/patient.js` | Có | Không lộ ưu tiên (BR-21) |
| US-11 Chấp nhận | `offerService.accept` | Có | AC-11.1…11.10 → 05 Step 9–11, EXC-3, 4, 5, 9 |
| US-12 Từ chối | `offerService.decline` | Có | ALT-1 |
| US-13 Xem mục chờ, kết quả | `waitlistService` (API-09), `offerService` (API-11) | Có | |
| US-14 Tự rời | `waitlistService` (API-10) | Có | BR-25 |
| US-15 Bác sĩ xem lịch | `doctorScheduleService` (API-15, 16), `views/doctor.js` | Có | Không số điện thoại (BR-31) |
| US-16 Bác sĩ được báo | `notificationRepository` (`slot_filled`) | Có | |
| US-17 Admin cấu hình X, T | `settingsService` (API-17, 18) | Có | Khoảng hợp lệ ở cả service và CHECK DB |
| US-18 Admin xem lịch sử cấu hình | `settingsService` (API-19) | Có | |

## 2. Business Rule → thành phần chịu trách nhiệm (Constitution VI)

| BR | Thành phần chịu trách nhiệm | Status | Notes |
| --- | --- | :---: | --- |
| BR-01 | `authService` + `requireRole` (schema ở `migrate.js`) | Có | |
| BR-02, 31 | `doctorScheduleService` | Có | |
| BR-03, 29 | `settingsService` | Có | |
| BR-04, 05, 06, 07, 24 | `waitlistService` | Có | BR-06 có thêm chỉ mục duy nhất |
| BR-08 | `waitlistService` (rời / gỡ / xếp lịch qua `offerService`) + `offerEngine` (hết hiệu lực) | Một phần | Trách nhiệm chia theo **hành động**; chấp nhận được vì mỗi chuyển trạng thái chỉ có một chủ |
| BR-09 | `offerEngine` (bắt đầu vòng); nguồn sự kiện: `appointmentService` (a), `slotService` (b) | Có | |
| BR-10…14, 19, 23, 26, 28, 32, 33 | `offerEngine` | Có | |
| BR-15 | `offerEngine` (giữ slot) + `bookAppointment` (Reuse — từ chối) | Có | |
| BR-16, 18, 34 | `offerService` | Có | |
| BR-17 | `offerService` (từ chối) + `offerEngine` (hết hạn) | Một phần | Như BR-08 — chia theo hành động |
| BR-20 | `notificationRepository` (loại + nội dung cố định) | Có | Ghi bởi service gây ra sự kiện, cùng giao dịch |
| BR-21 | `offerService`, `waitlistService`, `notificationService` — mỗi service kiểm cho dữ liệu nó trả về | Một phần | Không có một "cổng" kiểm sở hữu chung; cần test 404 cho từng endpoint của bệnh nhân |
| BR-22 | `waitlistService` (đọc) — dữ liệu ghi bởi chủ của từng chuyển trạng thái | Có | |
| BR-25 | `waitlistService` (rời / gỡ) + `offerEngine` (hết hiệu lực) | Một phần | Như BR-08 |
| BR-27 | `slotService` | Có | |
| BR-30 | `seed.js` | Có | `on conflict do nothing` |

## 3. Acceptance Criteria → thiết kế

| AC | Hỗ trợ bởi | Status |
| --- | --- | :---: |
| AC-02.1…02.11 | 05 Main Step 1–7, ALT-4, EXC-1, 2, 6, 7; 08 §2 | Có |
| AC-03.1…03.8 | 05 ALT-1, 2, 3, EXC-1, 2, 9; EV-04 | Có |
| AC-11.1…11.10 | 05 Step 9–11, EXC-3, 4, 5, 9; DC-01…06 | Có |

## 4. Kết luận review

| Hạng mục | Kết quả |
| --- | --- |
| **Missing Requirements** | Không có US / BR nào thiếu thành phần |
| **Missing Acceptance Criteria** | 15 / 18 US chưa có AC chính thức trong `AcceptanceCriteria.md` (R-21). `spec.md` đã có kịch bản chấp nhận cho US-01, 04, 05, 10, 12; US-06…09, 13…18 chỉ có mô tả — cần bổ sung trước `/speckit-tasks` |
| **Missing Business Rules** | Không. BR-33, 34 phát sinh ở Bước 5.1 đã được ghi vào Requirement Package |
| **Unused Components** | Không. `patientRepository` phục vụ API-01 (US-01); `config.js` phục vụ rollback (RD-05); `waitlistBus` phục vụ AD-01 |
| **Open Questions** | Đã chốt (Human 2026-12-03, đều trùng khuyến nghị AI): **DOQ-01 = A** — không có "đã đọc", trả 50 thông báo mới nhất, không xóa · **DOQ-02 = A** — thông báo staff gửi theo vai trò · **DOQ-03 = A** — không dọn `slot_events` ở bản demo, ghi nợ kỹ thuật |
| **Improvement Suggestions** | (1) Trước khi sửa `cancelAppointment` và `updateSlot`, thêm test cho quy tắc cũ đang chưa được bảo vệ: hủy lịch người khác 403, hủy hai lần 409 (HT-BR-09), trạng thái slot sai 400 (HT-BR-15) — theo `09-truy-vet.md` §4. (2) Một hàm SQL dùng chung cho thứ tự xét (US-09) và bộ chọn (BR-11) để hai nơi không lệch. (3) Chỉ mục `slots(doctor_id, date)`, `appointments(patient_id)` cho truy vấn chồng giờ (R-19). (4) Test 404 cho mọi endpoint bệnh nhân (BR-21) |

## 5. Human Checkpoint — Bước 5.2

| Câu hỏi | Kết quả |
| --- | --- |
| Mọi Requirement có ít nhất một component hỗ trợ? | ✅ 18/18 US, 34/34 BR |
| Mọi AC truy vết được tới thiết kế? | ✅ 29/29 |
| Không BR quan trọng bị bỏ sót? | ✅ |
| Không component / API dư thừa? | ✅ |
| Khoảng trống đã xác nhận hoặc có kế hoạch? | ✅ DOQ-01…03 đã chốt; AC còn thiếu: bổ sung AC cho US Must / Should vào `spec.md` trước `/speckit-tasks` ở Day 3 (Human chọn A) |
