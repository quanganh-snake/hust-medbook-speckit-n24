# Requirement Package — Dynamic Appointment Rescheduling & Waiting List Management

> **WB-2 · Activity 1** · **Trạng thái:** Đã chốt (Human, 2026-12-02) · Đầu vào cho Activity 2 (Architecture Blueprint)

## Mục lục

| File | Bước WB-2 | Nội dung |
| --- | --- | --- |
| [`BusinessProblem.md`](./BusinessProblem.md) | Bước 1 | Business Context + Business Problem Canvas |
| [`HUMAN-DECISIONS.md`](./HUMAN-DECISIONS.md) | Bước 2–6 | Sổ quyết định Human: mỗi mục có 3 phương án khuyến nghị + phương án Khác |
| [`BusinessRules.md`](./BusinessRules.md) | Bước 2 | Requirement Clarification Log Q-01…Q-26 + Business Rules BR-01…BR-34 (BR-33, 34 bổ sung từ Activity 2) |
| [`UserStories.md`](./UserStories.md) | Bước 3 | User Story Backlog US-01…US-18 (4 actor) |
| [`AcceptanceCriteria.md`](./AcceptanceCriteria.md) | Bước 4 | 29 AC Given–When–Then cho US-02, US-03, US-11 |
| [`RequirementReview.md`](./RequirementReview.md) | Bước 5 | Requirement Review R-01…R-23, quyết định OQ-01…OQ-09 |
| [`PrioritizedBacklog.md`](./PrioritizedBacklog.md) | Bước 6 | MoSCoW: AI đề xuất và Human quyết định |

## Thứ tự đọc cho Activity 2

`PrioritizedBacklog` → `UserStories` → `AcceptanceCriteria` → `BusinessRules` → `RequirementReview` (§1 có các ràng buộc chuyển sang thiết kế: R-04, R-05, R-12, R-13, R-17, R-19, R-20, R-22).
Nguồn về hệ thống hiện tại: `hust-medbook-speckit-n24/medbook/context/boi-canh-chung/`.

## Tóm tắt cho slide Deliverables (5 phút)

### 1. Business Problem
- **Business Goal:** khi slot trống đột ngột, hệ thống tự mời bệnh nhân phù hợp nhất trong danh sách chờ, xử lý phản hồi trong thời hạn, không gây trùng lịch và báo cho các bên (G-1…G-4).
- **2 pain point quan trọng nhất:** P-1 — staff phải gọi / nhắn thủ công từng bệnh nhân; P-4 — người cần khám gấp không được ưu tiên vì slot trống thuộc về ai đặt nhanh nhất.
- **Stakeholder chính:** Patient · Medical Staff · Doctor · System Administrator · Ban quản lý bệnh viện.

### 2. Requirement Clarification
- **3 câu hỏi quan trọng nhất:** Q-05 thứ tự chọn bệnh nhân → BR-11 · Q-10 thời gian phản hồi X → BR-14 (15 phút) · Q-12 có giữ slot khi đang mời → BR-15 (có giữ).
- **Assumption / rủi ro còn lại:** ngưỡng ≥ 60% slot trống được lấp (D-23, chưa có số liệu nền) · R-14 bệnh nhân mức Thường có thể chờ rất lâu · R-15 chỉ thông báo in-app + 15 phút dễ dẫn tới nhiều đề xuất hết hạn.

### 3. Requirement Package
- **3 User Story ưu tiên nhất:** US-02 tự động mời · US-03 chuyển người tiếp theo · US-11 bệnh nhân chấp nhận.
- **AC minh họa (US-11):**

| AC | Loại | Given | When | Then |
| --- | --- | --- | --- | --- |
| AC-11.1 | Happy Path | Huy được mời cho S, hạn 07:15 | Huy chấp nhận lúc 07:10, online | Lịch `booked` của Huy ở S; đề xuất Đã chấp nhận; mục chờ Đã xếp lịch; staff và BS Tuấn được báo |
| AC-11.2 | Alternative | Như trên | Chấp nhận in_person, rồi staff xác nhận | Lịch chuyển Đã xác nhận theo luồng cũ |
| AC-11.3 | Exception | Như trên | Chấp nhận với hình thức `"weird"` | Bị từ chối; đề xuất vẫn đang chờ |
| AC-11.4 | Timeout | Như trên | Chấp nhận lúc 07:16 | Bị từ chối; đề xuất Đã hết hạn; An được mời |

### 4. Requirement Review — 3 gap quan trọng nhất
| Gap | Cách xử lý |
| --- | --- |
| R-02 Chưa có cam kết thời gian xử lý hết hạn | Human chốt BR-32: hết hạn được xử lý và người tiếp theo được mời trong ≤ 1 phút |
| R-03 Staff thao tác trên slot đang giữ chưa được định nghĩa | Human chốt BR-27: chặn giờ thì hủy đề xuất và dừng vòng mời; sửa giờ / mở lại bị từ chối |
| R-04 Thêm vai trò `doctor` / `admin` đụng vào hợp đồng hiện có | Ràng buộc cho Activity 2: 16 endpoint và 14 test cũ không đổi |

### 5. Prioritized Backlog
- **Must Have (MVP):** US-01, US-05, US-02, US-10, US-11, US-12, US-03, US-04.
- **Quyết định Human khác AI:** US-05 Should → Must, vì ưu tiên y tế thay đổi theo bệnh trạng nên đây là yếu tố an toàn người bệnh.

### Câu hỏi thảo luận
- **AI hỗ trợ tốt nhất ở bước nào?** Bước 5: đối chiếu chéo 4 file với bộ mô tả hiện trạng, tìm ra 23 vấn đề, gồm các xung đột với hợp đồng cũ (R-04, R-05). Bước 2: lập 26 câu hỏi, mỗi câu có căn cứ từ các khoảng trống `HT-GAP`.
- **Bước nào Human phải quyết định?** Bước 2 (26 mục D), Bước 5 (9 OQ), Bước 6 (MoSCoW) và mọi Human checkpoint. AI chỉ đề xuất.

## Thống kê

| Hạng mục | Số lượng |
| --- | ---: |
| Quyết định Human (D + OQ) | 35 |
| Quyết định khác khuyến nghị AI | 2 (D-01, US-05) |
| Business Rules | 34 (32 ở Activity 1 + 2 từ Activity 2) |
| User Stories | 18 |
| Acceptance Criteria | 29 |
| Vấn đề trong Requirement Review | 23 |
