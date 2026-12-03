# 03 — Architecture Evaluation & Decision

> **WB-2 · Activity 2 · Bước 3.** AI đánh giá 3 phương án của [`02`](./02-ArchitectureAlternatives.md), phản biện chính kết quả của mình, rồi khuyến nghị. **Quyết định cuối cùng thuộc Software Architect của nhóm** (§5).
> Spec Kit: kết quả bước này được ghi vào `medbook/specs/001-waiting-list/research.md` và `plan.md`.

## 1. Tiêu chí thực sự quan trọng trong bối cảnh này

| Tiêu chí | Vì sao quan trọng ở MedBook | Căn cứ |
| --- | --- | --- |
| Phù hợp kiến trúc hiện tại | Phải giữ phân lớp, không để service gọi service | C-03, ADR-006 |
| Độ tin cậy | Hết hạn ≤ 1 phút không cần người dùng; không mất sự kiện; không đặt trùng | BR-32, BR-16, AC-11.8/11.9 |
| Không hồi quy (rollback) | 16 endpoint, 14 test phải giữ nguyên | C-01 |
| Chi phí vận hành | Demo chạy bằng một lệnh `docker compose up` | C-02 |
| Thời gian & độ đơn giản | Day 3 có một buổi để hiện thực | HUONG-DAN-ACTIVITY-1 |
| Khả năng mở rộng | Quy mô demo nhỏ → trọng số thấp | Assumption spec |

Tiêu chí "Security & Privacy" có mặt nhưng trọng số thấp vì **cả ba phương án như nhau**: kiểm sở hữu nằm ở service mới trong mọi phương án (BR-21).

## 2. Trade-off Matrix (điểm 1–5, tổng = Σ trọng số × điểm, tối đa 500)

| Tiêu chí | Trọng số | Phương án A | Phương án B | Phương án C |
| --- | ---: | ---: | ---: | ---: |
| Phù hợp kiến trúc hiện tại | 15 | 2 | 4 | 3 |
| Độ đơn giản triển khai | 10 | 4 | 3 | 2 |
| Khả năng bảo trì | 10 | 2 | 4 | 4 |
| Khả năng mở rộng | 5 | 2 | 3 | 5 |
| Độ tin cậy | 20 | 2 | 4 | 4 |
| Security & Privacy | 5 | 3 | 3 | 3 |
| Chi phí vận hành | 10 | 5 | 4 | 2 |
| Khả năng rollback | 10 | 2 | 4 | 4 |
| Mức độ phù hợp với đội ngũ | 5 | 4 | 4 | 3 |
| Thời gian triển khai | 10 | 4 | 3 | 2 |
| **Tổng điểm** | **100** | **285** | **370** | **320** |

## 3. Phân tích từng phương án

| | Điểm mạnh | Hạn chế | Trade-off quan trọng | Risk / thông tin còn thiếu |
| --- | --- | --- | --- | --- |
| **A** | Nguyên tử tuyệt đối, ít thành phần | Lỗi danh sách chờ làm hủy lịch thất bại (C-01); giao dịch hủy giữ khóa lâu hơn; service cũ phụ thuộc module mới | Đơn giản ↔ hồi quy | Rollback phải gỡ code khỏi giao dịch cũ |
| **B** | Giao dịch cũ chỉ thêm 1 lệnh ghi; engine lỗi không ảnh hưởng hủy lịch; outbox chống mất sự kiện; sweeper đáp ứng BR-32 và tự phục hồi sau khởi động lại; tắt được bằng cờ | Thêm bảng sự kiện + tác vụ nền; khe I-6 | Tách rời ↔ thêm một tầng gián tiếp | AD-06 (khe I-6); nhiều bản chạy cùng lúc phải dùng `skip locked` + update có điều kiện |
| **C** | Cô lập lỗi, mở rộng độc lập | Hai tiến trình, CI phải chạy worker, độ trễ polling | Cô lập ↔ chi phí vận hành | Vượt nhu cầu quy mô demo (Assumption) |

**Khuyến nghị AI: Option B.** Lý do: điểm cao nhất (370), là phương án duy nhất vừa giữ ranh giới giao dịch cũ (C-01) vừa tôn trọng C-03, đáp ứng BR-32 mà không thêm dependency (C-02), và có đường rollback rõ (tắt engine bằng cờ cấu hình, giao dịch cũ chỉ còn ghi sự kiện).

## 4. Phản biện (Software Architecture Reviewer độc lập)

| # | Phản biện | Phản hồi / hệ quả |
| --- | --- | --- |
| P-1 | Giả định "một tiến trình" (A-01) che giấu rủi ro: nếu chạy 2 bản, hai sweeper xử lý cùng đề xuất | B vẫn đúng nếu mọi chuyển trạng thái dùng update có điều kiện và lấy việc bằng `for update skip locked` — đưa vào 09 như ràng buộc bắt buộc |
| P-2 | Khe I-6 làm B kém A về công bằng ưu tiên | Đúng — nếu Human chọn AD-06 = B (giữ chỗ trong giao dịch hủy khi có mục chờ) thì B đạt tính nguyên tử như A ở điểm quan trọng nhất |
| P-3 | Trọng số "Độ tin cậy" 20 có thể quá cao cho demo | Nếu hạ xuống 10 và tăng "Thời gian triển khai" lên 20: A = 305, B = 360, C = 300 → B vẫn dẫn |
| P-4 | Khi nào phương án khác tốt hơn | **A** nếu bỏ yêu cầu hết hạn tự động (BR-32) và chấp nhận rủi ro hồi quy; **C** nếu triển khai nhiều bản API, tải lớn hoặc cần cô lập lỗi engine khỏi API |
| P-5 | Câu hỏi cho Architect | Chấp nhận thêm bảng sự kiện? Chu kỳ sweeper bao nhiêu (≤ 15 giây để còn biên cho 1 phút)? Có cần cờ tắt engine cho test cũ? Khe I-6 xử lý thế nào (AD-06)? |

## 5. Architecture Decision

| Nội dung | Quyết định của nhóm |
| --- | --- |
| Phương án AI đề xuất cao nhất | B — Outbox + Offer Engine trong tiến trình (370/500) |
| Phương án nhóm lựa chọn | **B — Outbox + Offer Engine trong tiến trình + sweeper** (AD-01 = B, Human 2026-12-03) |
| Lý do lựa chọn | Giữ nguyên ranh giới giao dịch và hành vi của 16 endpoint cũ (C-01); tôn trọng "service không gọi service" (C-03); đáp ứng hết hạn ≤ 1 phút không cần dependency mới (BR-32, C-02); rollback bằng cờ cấu hình |
| Trade-off chấp nhận | Thêm bảng sự kiện `slot_events` và một tác vụ nền trong tiến trình; vòng mời là "nhất quán sau commit" (tối đa một chu kỳ sweeper 15 giây nếu tín hiệu đánh thức bị mất); hủy lịch thêm một truy vấn đếm mục chờ (AD-06 = B) |
| Rủi ro còn lại | Nhiều bản chạy cùng lúc (P-1) — bắt buộc `skip locked` + update có điều kiện; tiến trình sập làm slot bị giữ cho đến khi khởi động lại (xử lý tồn đọng khi khởi động); bệnh nhân không mở ứng dụng (R-15) — xem [`09`](./09-SecurityReliabilityReview.md) |

**Quyết định đi kèm** (Human 2026-12-03, đều trùng khuyến nghị AI): AD-02 = A (slot giữ ở `booked` + vòng mời mở) · AD-03 = A (sweeper 15 giây) · AD-04 = A (`users.doctor_id`) · AD-05 = A (bảng `notifications` ghi cùng giao dịch) · AD-06 = B (giữ slot ngay trong giao dịch hủy / mở lại khi có mục chờ cùng chuyên khoa).

Các quyết định thiết kế đi kèm (AD-02…AD-06): [`HUMAN-DECISIONS.md`](./HUMAN-DECISIONS.md).
