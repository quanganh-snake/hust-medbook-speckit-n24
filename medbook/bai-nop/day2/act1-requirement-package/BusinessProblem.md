# BusinessProblem.md — Business Context & Business Problem Canvas

> **Activity 1 · Bước 1 — Build Business Context** · WB-2 (Day 2)
>
>
> **Chức năng:** Dynamic Appointment Rescheduling & Waiting List Management (Quản lý linh hoạt danh sách chờ)
>
>
> **Vai trò AI:** Senior Business Analyst — chỉ tổng hợp bối cảnh, **không** sinh User Story hay giải pháp ở bước này.
>
>
> **Nguồn duy nhất:** `medbook/context/yeu-cau-chuc-nang-moi.md` (YC), `medbook/context/boi-canh-chung/01…10` (mã `HT-…`), `medbook/doc/prod.md` (PRD), `medbook/MEDBOOK.md`.
>
>
> **Quy ước:** `[CẦN XÁC NHẬN → D-xx]` = chưa đủ căn cứ trong case study, đã chuyển thành quyết định của Human trong [`HUMAN-DECISIONS.md`](./HUMAN-DECISIONS.md).

---

## 1. Business Context

### 1.1 Mục tiêu nghiệp vụ


| #   | Mục tiêu                                                                                                        | Căn cứ                   |
| --- | --------------------------------------------------------------------------------------------------------------- | ------------------------ |
| G-1 | Khi một khung giờ khám bị trống đột ngột, lấp lại khung giờ đó bằng bệnh nhân đang chờ thay vì để trống         | YC §Vấn đề, §Yêu cầu mới |
| G-2 | Thay thế việc nhân viên gọi điện / nhắn tin thủ công cho từng bệnh nhân trong danh sách chờ bằng cơ chế tự động | YC §Vấn đề               |
| G-3 | Chọn **bệnh nhân phù hợp nhất** theo mức ưu tiên y tế, thời gian chờ và sự phù hợp chuyên khoa / bác sĩ         | YC §Yêu cầu mới          |
| G-4 | Mọi bên liên quan được thông báo đầy đủ; không phát sinh xung đột lịch                                          | YC §Yêu cầu mới          |


### 1.2 Quy trình hiện tại liên quan

```mermaid
flowchart LR
    A[Bệnh nhân / Staff hủy lịch] --> B[Lịch → cancelled<br/>Slot → available<br/>cùng 1 giao dịch]
    B --> C{Staff có để ý?}
    C -- Có --> D[Staff gọi điện / nhắn tin<br/>từng bệnh nhân trong DS chờ<br/>ngoài hệ thống]
    D --> E[Bệnh nhân đồng ý → staff/bệnh nhân<br/>đặt lại như đặt thường]
    C -- Không --> F[Slot nằm trong danh sách<br/>còn trống, ai đặt trước được trước]
```


| Bước               | Hiện trạng trong hệ thống                                                                                                                       | Căn cứ             |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| Slot trở nên trống | Hủy lịch (bệnh nhân hủy lịch của mình / staff hủy bất kỳ) đưa slot về `available` trong cùng giao dịch. Staff cũng có thể "Mở lại" slot bị chặn | HT-BR-09, HT-BR-15 |
| Danh sách chờ      | **Không tồn tại** trong hệ thống — không bảng, không endpoint, không màn hình. Danh sách chờ (nếu có) nằm ngoài MedBook                         | CTX-HT-01 §4       |
| Liên hệ bệnh nhân  | Thủ công (gọi điện / nhắn tin). Hệ thống **không có** thông báo dưới mọi hình thức                                                              | YC, CTX-HT-01 §4   |
| Đặt lại            | Chỉ có đặt mới; **không có đổi lịch** (dời lịch sang slot khác)                                                                                 | CTX-HT-01 §4       |
| Ai chiếm slot      | Bất kỳ bệnh nhân nào đặt trước (first-come-first-served); không có khái niệm ưu tiên                                                            | HT-BR-05, 08       |


### 1.3 Pain points


| #   | Bên chịu                   | Pain point                                                                                                  | Căn cứ                                                                          |
| --- | -------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| P-1 | Medical Staff              | Phải gọi / nhắn **từng** bệnh nhân trong danh sách chờ, hoàn toàn thủ công, tốn thời gian điều phối         | YC §Vấn đề                                                                      |
| P-2 | Bệnh viện / Bác sĩ         | Slot trống đột ngột dễ bị bỏ phí (không ai lấp kịp) → lãng phí công suất khám                               | Suy ra từ YC — `[CẦN XÁC NHẬN → D-23]` (chưa có số liệu tỉ lệ slot bị bỏ trống) |
| P-3 | Bệnh nhân đang chờ         | Không biết khi nào có chỗ, phụ thuộc việc được nhân viên gọi; người không bắt máy bị bỏ qua                 | Suy ra từ YC                                                                    |
| P-4 | Bệnh nhân ưu tiên y tế cao | Không có cơ chế bảo đảm người cần khám gấp được ưu tiên — hiện tại slot trống thuộc về người đặt nhanh nhất | HT-BR-05, 08; YC (tiêu chí "mức độ ưu tiên y tế")                               |
| P-5 | Staff / Quản lý            | Không có dấu vết ai được gọi, ai từ chối, vì sao chọn người này — khó giải trình tính công bằng             | CTX-HT-01 §4 (không có audit)                                                   |
| P-6 | Mọi bên                    | Không có thông báo trong hệ thống → các bên dễ thiếu thông tin khi lịch thay đổi                            | CTX-HT-01 §4                                                                    |


### 1.4 Stakeholders


| Stakeholder                                | Vai trò với chức năng mới                               | Trong hệ thống hiện tại                                       |
| ------------------------------------------ | ------------------------------------------------------- | ------------------------------------------------------------- |
| **Patient — người đang chờ**               | Nhận đề xuất slot, chấp nhận / từ chối                  | `role = patient`                                              |
| **Patient — người hủy lịch**               | Gián tiếp tạo ra slot trống                             | `role = patient`                                              |
| **Medical Staff** (điều phối viên)         | Quản lý danh sách chờ, theo dõi đề xuất, xử lý ngoại lệ | `role = staff`                                                |
| **Doctor**                                 | Lịch khám được lấp đầy; cần biết khi slot của mình được lấp | Hiện chỉ là dữ liệu. **D-01 = C:** thêm vai trò `doctor` — chỉ xem lịch của mình + nhận thông báo (D-25) |
| **System Administrator / IT vận hành**     | Cấu hình tham số (thời gian phản hồi X, ngưỡng tối thiểu) | Hiện không có Admin. **D-01 = C:** thêm vai trò `admin` — chỉ cấu hình tham số danh sách chờ (D-26) |
| **Ban quản lý bệnh viện** (business owner) | Đặt mục tiêu, tiêu chí thành công, chính sách ưu tiên   | Ngoài hệ thống                                                |
| Đội phát triển / QA                        | Hiện thực và kiểm thử (Day 3)                           | —                                                             |


### 1.5 Phạm vi thay đổi (sơ bộ)

Chỉ **thêm** năng lực mới quanh sự kiện "slot trở nên khả dụng"; 16 endpoint và 16 luật hiện có (HT-BR-01…16) giữ nguyên hành vi (CTX-NT nguyên tắc I). Sau Clarification: kích hoạt khi hủy lịch hoặc staff mở lại slot (D-02); không có đổi lịch (D-17); thông báo in-app (D-18); thêm 2 vai trò `doctor`, `admin` (D-01 = C).

### 1.6 Giả định và thông tin còn thiếu


| #    | Nội dung                                                                                                                 | Loại     | Chuyển thành |
| ---- | ------------------------------------------------------------------------------------------------------------------------ | -------- | ------------ |
| A-1  | Danh sách chờ hiện được nhân viên giữ ngoài hệ thống; chức năng mới đưa nó vào MedBook                                   | Giả định | D-03         |
| M-1  | Sự kiện nào được coi là "slot trở nên khả dụng"                                                                          | Thiếu    | D-02         |
| M-2  | Mức ưu tiên y tế: bao nhiêu mức, ai xác định — bảng `patients` hiện **không có** dữ liệu y tế (HT-ENT-01)                | Thiếu    | D-04         |
| M-3  | Cách kết hợp 3 tiêu chí chọn và cách phân xử khi bằng nhau                                                               | Thiếu    | D-05         |
| M-4  | Thế nào là "phù hợp chuyên khoa / bác sĩ"                                                                                | Thiếu    | D-06         |
| M-5  | Giá trị X phút, ai cấu hình                                                                                              | Thiếu    | D-10         |
| M-6  | Slot quá sát giờ khám có còn được đề xuất không                                                                          | Thiếu    | D-11         |
| M-7  | "Xung đột lịch" cụ thể là gì — hệ thống hiện **không** chặn bệnh nhân đặt hai lịch trùng giờ (HT-GAP-03)                 | Thiếu    | D-16         |
| M-8  | "Thông báo đầy đủ cho tất cả các bên": kênh nào, ai nhận — PRD loại SMS/email khỏi phạm vi demo                          | Thiếu    | D-18, D-19   |
| M-9  | Tên chức năng có "Rescheduling" nhưng YC chỉ nói danh sách chờ — có cho bệnh nhân đã có lịch dời sang slot sớm hơn không | Mơ hồ    | D-17         |
| M-10 | Tiêu chí đo thành công                                                                                                   | Thiếu    | D-23         |
| M-11 | Giờ slot không kèm múi giờ, máy chủ chạy UTC (HT-GAP-23) — mọi luật "còn bao lâu tới giờ khám" phụ thuộc                 | Rủi ro   | D-24         |


---

## 2. Business Problem Canvas


| Nội dung                                                                  | Kết quả                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Business Problem** — Vấn đề nghiệp vụ hiện tại là gì?                   | Khi một khung giờ khám bị trống đột ngột (ví dụ bệnh nhân hủy lịch), MedBook không có cơ chế nào để lấp lại khung giờ đó cho bệnh nhân đang chờ. Nhân viên phải gọi điện / nhắn tin thủ công từng người trong danh sách chờ — chậm, tốn công, không bảo đảm người cần khám gấp được ưu tiên và không để lại dấu vết.                                                                                                                                                                                                                     |
| **Pain Points** — Khó khăn chính của bệnh nhân, nhân viên y tế và bác sĩ? | **Staff:** gọi/nhắn thủ công từng người (P-1), không có dấu vết để giải trình (P-5). **Bệnh nhân chờ:** không biết khi nào có chỗ, phụ thuộc việc được gọi (P-3); người ưu tiên y tế cao không được bảo đảm ưu tiên (P-4). **Bác sĩ / bệnh viện:** slot trống dễ bị bỏ phí (P-2, `[CẦN XÁC NHẬN → D-23]` về số liệu). **Mọi bên:** không có thông báo trong hệ thống (P-6).                                                                                                                                                              |
| **Business Goal** — Bệnh viện muốn đạt được điều gì?                      | Tự động xác định bệnh nhân phù hợp nhất trong danh sách chờ khi slot trở nên khả dụng (G-1, G-3), gửi đề xuất và xử lý phản hồi trong thời hạn X, chuyển tiếp khi từ chối / không phản hồi (G-2), không gây xung đột lịch và thông báo đầy đủ cho các bên (G-4).                                                                                                                                                                                                                                                                         |
| **Stakeholders** — Những bên nào bị ảnh hưởng?                            | Patient (người chờ, người hủy) · Medical Staff · Doctor (**actor mới**, chỉ xem — D-01, D-25) · System Administrator (**actor mới**, cấu hình tham số — D-01, D-26) · Ban quản lý bệnh viện · Dev/QA. |
| **Expected Value** — Chức năng mới mang lại giá trị gì?                   | Giảm công điều phối thủ công của staff; tăng tỉ lệ slot trống được lấp lại; bệnh nhân chờ được khám sớm hơn; thứ tự ưu tiên minh bạch, có dấu vết; giảm rủi ro trùng lịch. *(Mức định lượng: D-23.)*                                                                                                                                                                                                                                                                                                                                     |
| **In Scope** — Nội dung trong phạm vi                                     | Danh sách chờ trong MedBook do staff quản lý (D-03) · kích hoạt khi hủy lịch hoặc staff mở lại slot (D-02) · chọn ứng viên: lọc phù hợp chuyên khoa/bác sĩ, khoảng ngày, không trùng lịch → xếp theo ưu tiên y tế rồi thời gian chờ (D-05…D-07, D-16) · mời tuần tự, giữ slot, hạn trả lời X = 15 phút (D-09, D-10, D-12) · chấp nhận → lịch `booked`; từ chối / hết hạn → người tiếp theo (D-13, D-14) · thông báo in-app cho Patient, Staff, Doctor (D-18, D-19) · lịch sử đề xuất và đổi ưu tiên (D-22) · vai trò `doctor` (xem) và `admin` (cấu hình) (D-01, D-25, D-26). |
| **Out of Scope** — Chưa xử lý trong phiên bản này                         | Thay đổi hành vi 16 endpoint hiện có · xác thực thật (JWT, OAuth) · thanh toán, bảo hiểm, hồ sơ bệnh án · đồng bộ lịch ngoài · thuật toán tối ưu lịch nâng cao (PRD §3) · email/SMS (D-18) · **đổi lịch** cho bệnh nhân đã có lịch (D-17) · staff chọn tay ứng viên (D-20) · bác sĩ sửa ưu tiên hoặc tự quản slot (D-25) · admin quản lý tài khoản, báo cáo KPI (D-26) · chặn trùng giờ ở luồng đặt thường (D-16). |
| **Constraints** — Ràng buộc cần tuân thủ                                  | Không phá 16 endpoint và 14 test hiện có (NT-I) · chỉ `express` + `pg`, không thêm dependency runtime (NT-II) · phân lớp route → service → repository (NT-III) · SQL thuần tham số hóa (NT-IV) · mọi đổi `slots.status` trong giao dịch có khóa dòng, có chỉ mục duy nhất làm lớp phòng thủ cuối (NT-V) · mọi luật có mã và nguồn quyết định (NT-VI) · thông báo lỗi tiếng Việt, không lộ SQL · kiểm quyền sở hữu ở tầng service vì xác thực demo giả mạo được (HT-GAP-12) · giờ slot không kèm múi giờ, máy chủ UTC (HT-GAP-23 → D-24). |
| **Success Criteria** — Làm sao biết giải pháp thành công                  | **Chất lượng (kiểm thử được — D-23):** 0 slot có hơn 1 lịch hoạt động · 0 đề xuất gửi cho ứng viên trùng lịch · 100% đề xuất kết thúc (chấp nhận / từ chối / hết hạn / rút) đúng hạn · 14 test cũ xanh. **Nghiệp vụ (đo sau triển khai — D-23):** ≥ 60% slot trống được lấp qua danh sách chờ; staff không còn gọi thủ công cho các ca có ứng viên. |


---

## 3. Human Checkpoint — Bước 1


| Câu hỏi                                                     | Kết quả                                       |
| ----------------------------------------------------------- | --------------------------------------------- |
| Business Context đã phản ánh đúng bài toán chưa?            | ✅ Human đồng ý, bổ sung qua D-01              |
| Có thông tin nghiệp vụ quan trọng nào AI bỏ sót không?      | ✅ Human bổ sung: cần đủ 4 actor (D-01 = C) → phát sinh D-25, D-26 |
| Có giả định nào cần xác nhận với stakeholder?               | Có — A-1, M-1…M-11 → D-01…D-26, **đã Answered** |
| Canvas đã đủ để chuyển sang Requirement Clarification chưa? | ✅ Đã chuyển; canvas cập nhật theo kết quả Clarification |
