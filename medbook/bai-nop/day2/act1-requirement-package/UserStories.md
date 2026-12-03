# UserStories.md — User Story Backlog

> **Activity 1 · Bước 3 — Xây dựng User Stories**
> **Đầu vào:** [`BusinessProblem.md`](./BusinessProblem.md) (Canvas đã xác nhận) · [`BusinessRules.md`](./BusinessRules.md) (Clarification Log + BR-01…BR-23 đã xác nhận).
> **Quy tắc viết:** mỗi story có một actor, một mục tiêu nghiệp vụ, không mô tả giải pháp kỹ thuật, không thêm BR mới; story nào phụ thuộc câu hỏi chưa chốt thì ghi `OQ-xx` (xem [`BusinessRules.md`](./BusinessRules.md) §4).
> Nhóm theo 4 actor của WB-2: **Medical Staff · Patient · Doctor · System Administrator** (D-01 = C).

---

## 1. User Story Backlog

| ID | Actor | User Story | Business Value | BR | Assumption / Open Question (đã chốt) |
| --- | --- | --- | --- | --- | --- |
| **US-01** | Medical Staff | **Là** nhân viên điều phối, **tôi muốn** thêm một bệnh nhân vào danh sách chờ với chuyên khoa, bác sĩ mong muốn (nếu có), mức ưu tiên y tế và khoảng ngày có thể đi khám, **để** bệnh nhân đó được hệ thống xét khi có slot trống thay vì tôi phải nhớ và gọi thủ công | Đưa danh sách chờ từ ngoài vào hệ thống — tiền đề của mọi story khác (P-1) | BR-04, 05, 06, 07, 28 | OQ-05 → BR-28 |
| **US-02** | Medical Staff | **Là** nhân viên điều phối, **tôi muốn** khi một slot trở nên trống thì hệ thống tự động mời bệnh nhân phù hợp nhất trong danh sách chờ, **để** slot được lấp đúng người mà tôi không phải gọi điện từng bệnh nhân | Giá trị cốt lõi: lấp slot tự động, đúng thứ tự ưu tiên (G-1, G-2, G-3; P-1, P-2, P-4) | BR-09…15, 19, 23, 27, 28 | OQ-04 → BR-27; OQ-05 → BR-28 |
| **US-03** | Medical Staff | **Là** nhân viên điều phối, **tôi muốn** khi bệnh nhân được mời từ chối hoặc không phản hồi đúng hạn thì hệ thống tự chuyển sang bệnh nhân phù hợp tiếp theo, **để** slot không bị kẹt chờ một người | Vòng mời tự chạy đến khi slot được lấp hoặc hết ứng viên (YC, G-2) | BR-12, 14, 17, 19, 32 | OQ-09 → BR-32 |
| **US-04** | Medical Staff | **Là** nhân viên điều phối, **tôi muốn** thấy các đề xuất đang chờ và được báo khi slot đã được lấp, không có ứng viên hoặc không đủ thời gian, **để** tôi biết ca nào cần xử lý tay | Staff giữ quyền kiểm soát, xử lý ngoại lệ kịp thời (G-4, P-6) | BR-20 | — |
| **US-05** | Medical Staff | **Là** nhân viên điều phối, **tôi muốn** đổi mức ưu tiên y tế của một mục chờ kèm lý do, **để** thứ tự xét phản ánh tình trạng hiện tại của bệnh nhân | Ưu tiên y tế đúng → người cần khám gấp được khám trước (P-4) | BR-05, 22, 24 | OQ-01 → BR-24 |
| **US-06** | Medical Staff | **Là** nhân viên điều phối, **tôi muốn** gỡ một mục chờ khỏi danh sách, **để** bệnh nhân không còn nhu cầu không được mời nữa | Danh sách chờ chính xác, không mời vô ích | BR-08, 25 | OQ-02 → BR-25 |
| **US-07** | Medical Staff | **Là** nhân viên điều phối, **tôi muốn** rút một đề xuất đang chờ, **để** xử lý tình huống ngoài luật (ví dụ bệnh nhân báo qua điện thoại không đến được) mà vòng mời vẫn tiếp tục | "Phanh" của con người, không phá thứ tự công bằng | BR-18, 26 | OQ-03 → BR-26 |
| **US-08** | Medical Staff | **Là** nhân viên điều phối, **tôi muốn** xem lịch sử đề xuất và lịch sử đổi ưu tiên của một mục chờ, **để** giải trình vì sao bệnh nhân được hoặc chưa được mời | Minh bạch, giải trình công bằng (P-5) | BR-22 | — |
| **US-09** | Medical Staff | **Là** nhân viên điều phối, **tôi muốn** xem danh sách chờ theo chuyên khoa / bác sĩ đúng thứ tự hệ thống sẽ xét, **để** tôi nắm được ai sẽ được mời tiếp | Staff hiểu và kiểm tra được kết quả tự động | BR-11 | — |
| **US-10** | Patient | **Là** bệnh nhân trong danh sách chờ, **tôi muốn** thấy đề xuất slot dành cho tôi kèm bác sĩ, phòng, ngày giờ và hạn trả lời, **để** tôi quyết định kịp trong thời gian cho phép | Bệnh nhân biết khi có chỗ, không phụ thuộc cuộc gọi (P-3) | BR-14, 20, 21 | — |
| **US-11** | Patient | **Là** bệnh nhân được mời, **tôi muốn** chấp nhận đề xuất và chọn hình thức khám, **để** có lịch hẹn ở slot đó | Bệnh nhân được khám sớm hơn; slot được lấp (G-1) | BR-16 | — |
| **US-12** | Patient | **Là** bệnh nhân được mời, **tôi muốn** từ chối đề xuất không phù hợp mà vẫn giữ chỗ trong danh sách chờ, **để** slot sớm được chuyển cho người khác và tôi vẫn được xét lần sau | Slot không bị giữ vô ích; bệnh nhân không bị phạt khi từ chối | BR-17 | — |
| **US-13** | Patient | **Là** bệnh nhân, **tôi muốn** xem các mục chờ của mình và kết quả các đề xuất (đã xếp lịch, hết hạn, bị rút), **để** tôi biết tình trạng chờ của mình | Bệnh nhân được thông tin đầy đủ mà không lộ dữ liệu người khác (P-3, P-6) | BR-08, 20, 21 | — |
| **US-14** | Patient | **Là** bệnh nhân, **tôi muốn** tự rời danh sách chờ, **để** không nhận đề xuất khi tôi không còn nhu cầu | Giảm đề xuất vô ích, giữ danh sách sạch | BR-08, 25 | OQ-02 → BR-25 |
| **US-15** | Doctor | **Là** bác sĩ, **tôi muốn** đăng nhập và xem lịch hẹn và slot của chính mình, **để** nắm lịch khám mà không phải hỏi nhân viên | Bác sĩ chủ động theo dõi lịch (actor mới — D-01) | BR-01, 02, 30, 31 | OQ-07 → BR-30; OQ-08 → BR-31 |
| **US-16** | Doctor | **Là** bác sĩ, **tôi muốn** được thông báo khi slot của tôi được lấp qua danh sách chờ, **để** biết lịch khám của mình vừa thay đổi | "Thông báo đầy đủ cho các bên" (G-4) | BR-20, 30 | OQ-07 → BR-30 |
| **US-17** | System Administrator | **Là** quản trị hệ thống, **tôi muốn** cấu hình thời gian phản hồi X và ngưỡng tối thiểu trước giờ khám T, **để** điều chỉnh chính sách mà không cần sửa hệ thống | Tham số có chủ sở hữu, đổi được theo vận hành thực tế | BR-03, 12, 14, 29, 30 | OQ-06 → BR-29; OQ-07 → BR-30 |
| **US-18** | System Administrator | **Là** quản trị hệ thống, **tôi muốn** xem lịch sử thay đổi cấu hình, **để** biết ai đổi tham số nào, khi nào | Giải trình thay đổi chính sách | BR-03 | — |

**Phạm vi đã loại** (không viết story, ghi nhận để Prioritization đánh dấu Won't): đổi lịch cho bệnh nhân đã có lịch (D-17) · email / SMS (D-18) · staff chọn tay ứng viên (D-20) · bác sĩ sửa ưu tiên / tự quản slot (D-25) · admin quản lý tài khoản, báo cáo KPI (D-26).

---

## 2. Kiểm tra chất lượng story

| Tiêu chí (Human checkpoint) | Kết quả AI tự kiểm | Ghi chú |
| --- | --- | --- |
| Actor rõ ràng | ✅ | 4 actor theo D-01 = C; "hệ thống" không đứng làm actor — hành vi tự động gắn với người hưởng lợi (Staff, US-02, US-03) |
| Không trộn nhu cầu với giải pháp kỹ thuật | ✅ | Không nhắc bảng, endpoint, cơ chế hết hạn |
| Có giá trị nghiệp vụ | ✅ | Mỗi story trỏ về G-x / P-x của Canvas |
| Không chứa BR chưa xác nhận | ✅ | Chỉ tham chiếu BR-01…BR-23; điểm chưa chốt đánh dấu OQ |
| Phát triển và kiểm thử độc lập | ⚠️ | US-02 là tiền đề của US-03, US-10, US-11, US-12 (vòng mời phải tồn tại); vẫn kiểm thử độc lập được bằng dữ liệu đề xuất có sẵn |
| Không trùng lặp | ✅ | US-04 (đề xuất **hiện tại**) ≠ US-08 (**lịch sử** của một mục chờ) ≠ US-09 (**thứ tự** danh sách chờ); US-10 (xem đề xuất đang chờ) ≠ US-13 (kết quả và mục chờ) |
| Phù hợp phạm vi phiên bản | ✅ | Bám In Scope của Canvas |

---

## 3. Human Checkpoint — Bước 3

| Mục | Kết quả |
| --- | --- |
| Phê duyệt User Story Backlog | ✅ Human phê duyệt nguyên trạng 18 story (2026-12-02) |
| 03 User Stories được chọn để viết Acceptance Criteria | ✅ Human chọn **US-02, US-03, US-11** (trùng đề xuất AI) → [`AcceptanceCriteria.md`](./AcceptanceCriteria.md) |
