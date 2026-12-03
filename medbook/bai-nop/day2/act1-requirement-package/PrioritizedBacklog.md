# PrioritizedBacklog.md — Prioritized Backlog (MoSCoW)

> **Activity 1 · Bước 6 — Prioritization.** AI **chỉ đề xuất** mức ưu tiên; cột **Human quyết định** là quyết định cuối cùng.
> **Tiêu chí AI dùng:** Business Value · mức cần thiết cho luồng chính (thêm vào danh sách chờ → mời → phản hồi → xếp lịch) · phụ thuộc giữa story · rủi ro nếu không làm · khả năng tận dụng API / service hiện có · độ phức tạp ước tính (S / M / L).
> **Nguồn:** [`UserStories.md`](./UserStories.md), [`BusinessRules.md`](./BusinessRules.md), [`RequirementReview.md`](./RequirementReview.md).

## 1. Prioritized Backlog

| User Story | AI đề xuất | Human quyết định | Lý do (AI) | Phụ thuộc | Tận dụng hiện có | Độ phức tạp |
| --- | :---: | :---: | --- | --- | --- | :---: |
| US-01 Staff thêm bệnh nhân vào danh sách chờ | **Must** | **Must** | Không có mục chờ thì không có gì để mời | — | Bác sĩ, chuyên khoa (HT-API-05, 06) | M |
| US-02 Tự động mời người phù hợp nhất | **Must** | **Must** | Giá trị cốt lõi của chức năng | US-01 | Hủy lịch (HT-API-16), mở lại slot (HT-API-11) làm điểm kích hoạt | L |
| US-03 Chuyển người tiếp theo khi từ chối / hết hạn | **Must** | **Must** | YC bắt buộc; thiếu thì slot kẹt ở một người | US-02 | — (cần cơ chế hết hạn mới, R-02) | L |
| US-04 Staff theo dõi đề xuất, được báo khi cần xử lý | **Must** | **Must** | BR-12, BR-19 yêu cầu staff được ghi nhận "không có ứng viên / không đủ thời gian"; thiếu thì slot rơi vào khoảng trống điều phối | US-02 | Màn hình staff hiện có | M |
| US-05 Staff đổi ưu tiên có lý do | Should | **Must** ⬆ | Quan trọng cho công bằng nhưng luồng chính vẫn chạy với ưu tiên gán lúc tạo · **Human:** ưu tiên y tế thay đổi theo bệnh trạng → yếu tố an toàn người bệnh, cần có ngay trong MVP | US-01 | — | S |
| US-06 Staff gỡ mục chờ | Should | Should | Giữ danh sách sạch; tạm thời bệnh nhân có thể tự rời (US-14) hoặc từ chối | US-01 | — | S |
| US-07 Staff rút đề xuất | Should | Should | "Phanh" của con người; MVP vẫn chạy nhờ hết hạn tự động | US-02 | — | S |
| US-08 Staff xem lịch sử đề xuất / đổi ưu tiên | Could | Could | Dữ liệu lịch sử vẫn được lưu (BR-22); màn hình xem có thể làm sau | US-02, US-05 | — | M |
| US-09 Staff xem danh sách chờ theo thứ tự xét | Should | Should | Giúp staff kiểm tra kết quả tự động; không chặn luồng chính | US-01 | — | S |
| US-10 Bệnh nhân thấy đề xuất dành cho mình | **Must** | **Must** | Không thấy đề xuất thì không phản hồi được (kênh in-app duy nhất — D-18) | US-02 | Khu vực "Lịch của tôi" | M |
| US-11 Bệnh nhân chấp nhận đề xuất | **Must** | **Must** | Kết thúc luồng chính bằng một lịch hẹn | US-10 | Luồng đặt lịch + giao dịch (HT-BR-06, 07) | M |
| US-12 Bệnh nhân từ chối đề xuất | **Must** | **Must** | YC bắt buộc; nhường slot nhanh hơn chờ hết hạn | US-10 | — | S |
| US-13 Bệnh nhân xem mục chờ và kết quả | Should | Should | Minh bạch cho bệnh nhân; thông báo kết quả cốt lõi đã có ở US-10/11 | US-01 | — | S |
| US-14 Bệnh nhân tự rời danh sách chờ | Should | Should | Giảm đề xuất vô ích; không chặn luồng chính | US-13 | — | S |
| US-15 Bác sĩ xem lịch của mình | Should | Should | Actor mới theo D-01 = C; cần đăng nhập + vai trò mới; không nằm trên luồng chính | BR-30 | Danh sách lịch hẹn, slot (HT-API-09, 14) | M |
| US-16 Bác sĩ nhận thông báo slot được lấp | Could | Could | Phụ thuộc US-15; giá trị bổ sung | US-15 | — | S |
| US-17 Admin cấu hình X, T | Should | Should | X, T đã có giá trị mặc định (15 phút, 2 giờ) nên MVP chạy được không cần màn hình | BR-29, BR-30 | — | M |
| US-18 Admin xem lịch sử cấu hình | Could | Could | Lịch sử vẫn được lưu (BR-03); màn hình xem có thể làm sau | US-17 | — | S |

**Won't Have (Current Release)** — đã loại ở Clarification, không viết thành story: đổi lịch cho bệnh nhân đã có lịch (D-17) · email / SMS (D-18) · staff chọn tay ứng viên (D-20) · bác sĩ sửa ưu tiên / tự quản slot (D-25) · admin quản lý tài khoản, báo cáo KPI (D-26) · chặn trùng giờ ở luồng đặt thường (D-16).

**Tổng AI đề xuất:** Must 7 (US-01, 02, 03, 04, 10, 11, 12) · Should 8 · Could 3 · Won't 0 story (6 hạng mục phạm vi).
**Tổng Human quyết định:** Must 8 (US-01, 02, 03, 04, 05, 10, 11, 12) · Should 7 (US-06, 07, 09, 13, 14, 15, 17) · Could 3 (US-08, 16, 18) · Won't: 6 hạng mục phạm vi ở trên.

### Danh sách Must Have cho MVP

Thứ tự triển khai đề xuất:

1. US-01 Staff thêm bệnh nhân vào danh sách chờ
2. US-05 Staff đổi ưu tiên có lý do
3. US-02 Tự động mời người phù hợp nhất
4. US-10 Bệnh nhân thấy đề xuất dành cho mình
5. US-11 Bệnh nhân chấp nhận đề xuất
6. US-12 Bệnh nhân từ chối đề xuất
7. US-03 Chuyển người tiếp theo khi từ chối / hết hạn
8. US-04 Staff theo dõi đề xuất, được báo khi cần xử lý

## 2. Trường hợp Human cần xem xét

| Story | Vì sao AI không chắc |
| --- | --- |
| US-04 | Must vì BR-12 / BR-19 yêu cầu staff được báo; nếu nhóm chấp nhận staff tự xem danh sách slot thì có thể hạ xuống Should |
| US-15, US-16 | Human đã chọn thêm actor Doctor (D-01 = C) — giá trị với tổ chức có thể cao hơn AI đánh giá |
| US-17 | Nếu bệnh viện muốn đổi X ngay khi vận hành, Should có thể lên Must |
| US-05 | Ưu tiên y tế thay đổi theo bệnh trạng; nếu nhóm coi đây là yếu tố an toàn người bệnh thì nên là Must |

## 3. Human Checkpoint & câu hỏi thảo luận

| Câu hỏi | Trả lời |
| --- | --- |
| AI và Human có chọn mức ưu tiên khác nhau không? | Có — 1 khác biệt: US-05 Should (AI) → Must (Human). |
| Nếu có, nguyên nhân khác biệt là gì? | AI xếp theo mức cần thiết cho luồng chính (ưu tiên gán lúc tạo vẫn đủ để vòng mời chạy); Human xếp theo an toàn người bệnh: bệnh trạng xấu đi mà không nâng được ưu tiên thì người cần khám gấp bị xếp sau. |
| Quyết định nào phụ thuộc giá trị nghiệp vụ mà AI khó tự xác định? | US-05 (an toàn người bệnh), US-15/US-16 (giá trị của actor Doctor với bệnh viện — Human đã chọn thêm actor này ở D-01), US-17 (nhu cầu đổi X khi vận hành thật), ngưỡng ≥ 60% slot được lấp (D-23). |
| Có story nào AI đánh giá cao nhưng nhóm cho rằng chưa nên làm? | Không — nhóm giữ đủ 7 story Must AI đề xuất. |
