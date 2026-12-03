# RequirementReview.md — Requirement Review & Gap Analysis

> **Activity 1 · Bước 5.** AI đóng vai Senior BA + Software Architect và review toàn bộ Requirement Package: [`BusinessProblem.md`](./BusinessProblem.md), [`BusinessRules.md`](./BusinessRules.md) (Clarification Log + BR), [`UserStories.md`](./UserStories.md), [`AcceptanceCriteria.md`](./AcceptanceCriteria.md), đối chiếu với hệ thống hiện tại (`medbook/context/boi-canh-chung/` — 16 endpoint `HT-API`, 16 luật `HT-BR`, 23 khoảng trống `HT-GAP`, nguyên tắc `NT-I…VIII`).
> **Ràng buộc:** AI **không** tự sửa BR hoặc Requirement. AI chỉ nêu vấn đề, tác động và đề xuất; mục nào cần Human quyết định có **3 phương án + phương án Khác** ở §2.

## 1. Requirement Review Report

| ID | Loại vấn đề | Mô tả | Mức độ ảnh hưởng | Đề xuất xử lý | Human cần quyết định |
| --- | --- | --- | :---: | --- | :---: |
| **R-01** | Missing | **Chưa rõ tài khoản `doctor` / `admin` được tạo thế nào.** D-26 loại quản lý tài khoản, hệ thống không có đăng ký (PRD §3). Không có tài khoản thì US-15…US-18 không kiểm thử được | High | Chốt cách cấp tài khoản (OQ-07) | ☑ OQ-07 → A (BR-30) |
| **R-02** | Missing (NFR — Reliability) | **Chưa có cam kết thời gian xử lý hết hạn.** Hệ thống không có tác vụ nền (CTX-HT-01 §4); "không phản hồi → chuyển người tiếp theo" (BR-17) cần xảy ra cả khi không ai thao tác. AC-03.2 chưa có ngưỡng để đo | High | Chốt độ trễ tối đa (OQ-09); AC-11.4 đã bảo đảm chấp nhận sau hạn luôn bị từ chối, bất kể đã xử lý hết hạn hay chưa | ☑ OQ-09 → A (BR-32) |
| **R-03** | Ambiguous | **Staff thao tác trên slot đang được giữ** (chặn giờ, mở lại, sửa giờ — HT-API-11) chưa được định nghĩa. Bác sĩ báo nghỉ trong lúc đang mời là tình huống thực tế; "mở lại" slot đang giữ có thể làm mất hiệu lực BR-15 | High | Chốt hành vi (OQ-04). Đây cũng là vùng có khe hở đồng thời sẵn có (HT-GAP-10) | ☑ OQ-04 → A (BR-27) |
| **R-04** | Conflict (với NT-I) | **D-01 = C đụng vào hợp đồng hiện có:** ràng buộc vai trò `users.role in ('patient','staff')` (HT-ENT-02) phải mở rộng; `GET /api/demo-users` (HT-API-02) sẽ trả thêm tài khoản `doctor`/`admin`; màn hình đăng nhập nhóm theo vai trò | High | Không cần quyết định mới (D-01 đã chốt). Activity 2 phải chứng minh: hình dạng request/response của 16 endpoint không đổi, quyền `patient`/`staff` không đổi (BR-01), `doctor`/`admin` gọi endpoint cũ bị từ chối như vai trò sai hiện nay; 14 test cũ xanh | ☐ |
| **R-05** | Conflict (với NT-I) | **Slot đang giữ (BR-15) phải "trông như đã đặt" với 16 endpoint cũ** (không hiện ở HT-API-07/08, đặt qua HT-API-12 bị từ chối) mà không đổi hành vi với các trạng thái đã có | Medium | Không cần quyết định nghiệp vụ; Activity 2 chọn cách biểu diễn trạng thái giữ. Ghi nhận AC-02.9 là kiểm thử bắt buộc | ☐ |
| **R-06** | Missing | **Mục chờ đóng (rời / gỡ / hết hiệu lực) trong lúc đang giữ đề xuất** — BR-08 và BR-13 không nói đề xuất đang chờ xử lý ra sao; US-06, US-14 phụ thuộc | Medium | Chốt OQ-02 | ☑ OQ-02 → A (BR-25) |
| **R-07** | Ambiguous (Fairness) | **Đổi mức ưu tiên có reset "thời điểm vào danh sách" không** — ảnh hưởng tie-break BR-11; nếu không chốt, hai cách hiện thực sẽ cho thứ tự khác nhau | Medium | Chốt OQ-01 | ☑ OQ-01 → A (BR-24) |
| **R-08** | Missing | **Bệnh nhân đang trong danh sách chờ tự đặt thường được lịch cùng chuyên khoa.** BR-07 chỉ kiểm tra **lúc tạo** mục chờ; sau đó bệnh nhân vẫn có thể được mời và có 2 lịch cùng chuyên khoa | Medium | Chốt OQ-05 | ☑ OQ-05 → A (BR-28) |
| **R-09** | Missing | **Chưa có khoảng giá trị hợp lệ cho X, T** và chưa rõ đổi tham số có áp dụng cho đề xuất đang chờ. Admin đặt X = 0 hoặc T < X sẽ làm BR-12/BR-14 vô nghĩa | Medium | Chốt OQ-06 | ☑ OQ-06 → A (BR-29) |
| **R-10** | Privacy | **`doctor` thấy thông tin bệnh nhân nào** trong lịch của mình chưa được định nghĩa (staff đang thấy tên + số điện thoại — HT-BR-11); không có luật thì mặc định dễ là "giống staff" | Medium | Chốt OQ-08 theo nguyên tắc tối thiểu hóa dữ liệu | ☑ OQ-08 → A (BR-31) |
| **R-11** | Ambiguous | **Bệnh nhân bị rút đề xuất có được mời lại cho chính slot đó** — BR-10 (f) chỉ nói từ chối / hết hạn | Low | Chốt OQ-03 | ☑ OQ-03 → A (BR-26) |
| **R-12** | Security | Xác thực demo giả mạo được bằng header (HT-GAP-12, ADR-002) → ai cũng có thể giả làm bệnh nhân khác để chấp nhận / từ chối / xem đề xuất | High | Đã có BR-21 (kiểm sở hữu ở tầng nghiệp vụ) và AC-03.8, AC-11.10. Activity 2 đưa vào Security Review; giữ ràng buộc "không lộ thông tin" | ☐ |
| **R-13** | Reliability / Concurrency | Các tình huống đồng thời: hai yêu cầu chấp nhận; chấp nhận đúng lúc hết hạn; hủy lịch kích hoạt vòng mời trong lúc đặt thường; staff sửa slot không giao dịch (HT-GAP-10) | High | Đã có AC-11.8, AC-11.9, AC-02.9. Activity 2 phải xử lý 3 tình huống bắt buộc của WB-2 (chấp nhận đồng thời, thông báo lỗi khi offer đang đếm giờ, chấp nhận sau hết hạn) theo NT-V | ☐ |
| **R-14** | Fairness / Business risk | Thứ tự ưu tiên cứng (D-05 = A) có thể khiến mục chờ mức **Thường** chờ rất lâu (starvation) | Medium | Rủi ro **đã được chấp nhận** khi chọn D-05 = A. Đề xuất theo dõi thời gian chờ theo mức ưu tiên sau triển khai; xem lại D-05 = B ("lão hóa") ở phiên bản sau | ☐ |
| **R-15** | Business risk | Chỉ in-app (D-18) + X = 15 phút (D-10): bệnh nhân không mở ứng dụng sẽ để hết hạn → chuỗi hết hạn, mục tiêu ≥ 60% slot được lấp (D-23) có thể không đạt | Medium | Rủi ro **đã được chấp nhận**. Đề xuất đo tỉ lệ hết hạn; nếu cao thì xem lại D-10 / D-18 | ☐ |
| **R-16** | Conflict (đã chấp nhận) | Luồng đặt thường **vẫn cho đặt hai lịch trùng giờ** (HT-GAP-03); chỉ luồng danh sách chờ chặn (D-16 = A). Hai luồng có luật khác nhau | Medium | Đã chấp nhận để giữ NT-I. Ghi vào tài liệu bàn giao cho QA để không báo nhầm là lỗi | ☐ |
| **R-17** | Missing (NFR — Security) | Endpoint mới có thể **lộ nguyên văn lỗi PostgreSQL** như hiện tại (HT-GAP-06) | Medium | Ràng buộc kế thừa từ CTX-NT: thông báo tiếng Việt, không lộ SQL. Đưa vào checklist của Activity 2 | ☐ |
| **R-18** | Assumption | **Múi giờ:** BR-23 dùng giờ VN, nhưng các danh sách "từ hôm nay" cũ dùng ngày UTC (HT-GAP-23) → từ 00:00 đến 07:00 hai cách tính lệch nhau một ngày | Low | Hạn chế đã biết, không sửa hành vi cũ (NT-I). Kiểm thử BR-12/BR-14 với giờ biên quanh 00:00–07:00 | ☐ |
| **R-19** | Missing (NFR — Performance) | Không có chỉ tiêu hiệu năng; thiếu chỉ mục cho `slots.doctor_id`, `slots.date`, `appointments.patient_id` (HT-GAP-15), trong khi chọn ứng viên cần kiểm tra trùng lịch của từng ứng viên | Low | Không cần quyết định nghiệp vụ ở MVP (dữ liệu demo nhỏ). Activity 2 cân nhắc chỉ mục cho truy vấn chọn ứng viên | ☐ |
| **R-20** | Ambiguous | **Thông báo in-app:** chưa định nghĩa trạng thái đã đọc / chưa đọc và thời gian lưu | Low | Đề xuất MVP: hiển thị theo thời gian, không đánh dấu đã đọc; Activity 2 định nghĩa tối thiểu | ☐ |
| **R-21** | Missing | Chỉ 3 / 18 User Story có AC (đúng yêu cầu WB-2); 15 story còn lại chưa có AC | Low | Bổ sung AC cho các story **Must** ở bước Specify (Day 3) trước khi lập trình | ☐ |
| **R-22** | Risk (dữ liệu mẫu, kiểm thử) | Tài khoản / dữ liệu mẫu mới (doctor, admin, mục chờ) có thể lặp lại lỗi seed ghi đè (HT-GAP-01, 02) và `npm test` xóa sạch CSDL (HT-GAP-14) | Medium | Ràng buộc kế thừa CTX-NT: seed chạy lại được, không ghi đè dữ liệu người dùng | ☐ |
| **R-23** | Duplicate / Overlap check | US-04 / US-08 / US-09 (staff xem) và US-10 / US-13 (bệnh nhân xem) có vẻ trùng | Low | Đã kiểm: khác mục tiêu (hiện tại / lịch sử / thứ tự; đang chờ / kết quả). Không gộp | ☐ |

**Thống kê:** 23 vấn đề — High 6 · Medium 11 · Low 6. **9 mục cần Human quyết định** (OQ-01…OQ-09). Cả 9 mục đã được Human chốt (phương án A, 2026-12-02).

---

## 2. Các mục Human cần quyết định

Mỗi mục: ⭐ = AI khuyến nghị; **D — Khác** = Human tự nhập.

### OQ-01 (R-07) — Đổi ưu tiên và thời điểm vào danh sách
- **Cần chốt:** Khi staff đổi mức ưu tiên (BR-05), "thời điểm vào danh sách" dùng để phân xử (BR-11) giữ nguyên hay đặt lại?
- **Vì sao:** Quyết định ai được mời trước trong cùng mức ưu tiên → công bằng.

| Option | Nội dung |
| --- | --- |
| **A ⭐** | **Giữ nguyên** thời điểm vào danh sách ban đầu; đổi ưu tiên chỉ đổi mức |
| B | **Đặt lại** thời điểm = lúc đổi ưu tiên (coi như vào lại hàng ở mức mới) |
| C | Giữ nguyên khi **nâng** mức; đặt lại khi **hạ** mức |
| D — Khác | _Human nhập:_ |
- **Quyết định Human (2026-12-02):** ✅ **A** → BR-24. Status: **Answered**.

### OQ-02 (R-06) — Mục chờ đóng trong lúc đang giữ đề xuất
- **Cần chốt:** Bệnh nhân rời / staff gỡ / mục chờ hết hiệu lực trong khi bệnh nhân đang giữ một đề xuất đang chờ.

| Option | Nội dung |
| --- | --- |
| **A ⭐** | Đề xuất đang chờ **kết thúc ngay** (lý do "mục chờ đã đóng"), vòng mời chuyển sang người tiếp theo |
| B | **Không cho** rời / gỡ khi đang có đề xuất đang chờ (phải từ chối hoặc rút trước); hết hiệu lực được hoãn đến khi đề xuất kết thúc |
| C | Đề xuất vẫn hiệu lực đến khi được phản hồi hoặc hết hạn; mục chờ đóng sau đó |
| D — Khác | _Human nhập:_ |
- **Quyết định Human (2026-12-02):** ✅ **A** → BR-25. Status: **Answered**.

### OQ-03 (R-11) — Mời lại sau khi bị rút đề xuất
| Option | Nội dung |
| --- | --- |
| **A ⭐** | **Không** mời lại cho chính slot đó (như từ chối); mục chờ giữ nguyên vị trí |
| B | Được mời lại cho slot đó nếu vẫn là ứng viên hợp lệ |
| C | Staff chọn khi rút: "cho phép mời lại" hoặc không |
| D — Khác | _Human nhập:_ |
- **Quyết định Human (2026-12-02):** ✅ **A** → BR-26. Status: **Answered**.

### OQ-04 (R-03) — Staff thao tác slot đang được giữ
| Option | Nội dung |
| --- | --- |
| **A ⭐** | Staff **chặn giờ** slot đang giữ → đề xuất đang chờ kết thúc (lý do "slot không còn khả dụng"), bệnh nhân được báo, **vòng mời dừng**, mục chờ giữ vị trí. **Sửa giờ** hoặc **mở lại** slot đang giữ bị từ chối cho đến khi vòng mời kết thúc |
| B | Mọi thay đổi slot đang giữ bị từ chối; staff phải rút đề xuất và đợi vòng mời kết thúc |
| C | Cho phép mọi thay đổi; đề xuất tiếp tục với thông tin slot mới, bệnh nhân được báo |
| D — Khác | _Human nhập:_ |
- **Quyết định Human (2026-12-02):** ✅ **A** → BR-27. Status: **Answered**.

### OQ-05 (R-08) — Bệnh nhân trong danh sách chờ tự đặt thường cùng chuyên khoa
| Option | Nội dung |
| --- | --- |
| **A ⭐** | Mục chờ **giữ nguyên** nhưng **không là ứng viên** khi bệnh nhân đang có lịch hoạt động ở chuyên khoa đó; lịch bị hủy thì lại là ứng viên |
| B | Mục chờ **tự đóng** (trạng thái mới "Đã tự đặt lịch") khi bệnh nhân có lịch hoạt động ở chuyên khoa đó |
| C | Không xử lý; bệnh nhân vẫn có thể được mời (có thể có 2 lịch cùng chuyên khoa) |
| D — Khác | _Human nhập:_ |
- **Quyết định Human (2026-12-02):** ✅ **A** → BR-28. Status: **Answered**.

### OQ-06 (R-09) — Khoảng giá trị X, T và hiệu lực khi đổi
| Option | Nội dung |
| --- | --- |
| **A ⭐** | X từ **5 đến 60 phút**; T từ **X đến 24 giờ**; giá trị mới chỉ áp dụng cho đề xuất **gửi sau** thời điểm đổi |
| B | X từ 1 đến 1440 phút; T từ 0 đến 48 giờ, không ràng buộc nhau; áp dụng cho đề xuất gửi sau |
| C | Như A, nhưng đổi X **tính lại hạn** của các đề xuất đang chờ |
| D — Khác | _Human nhập:_ |
- **Quyết định Human (2026-12-02):** ✅ **A** → BR-29. Status: **Answered**.

### OQ-07 (R-01) — Cấp tài khoản `doctor` / `admin`
| Option | Nội dung |
| --- | --- |
| **A ⭐** | Qua **dữ liệu mẫu**: 6 tài khoản `doctor` (mỗi bác sĩ một tài khoản) + 1 tài khoản `admin`, mật khẩu demo như hiện tại; nạp lại không ghi đè dữ liệu đã có |
| B | Dữ liệu mẫu tối thiểu: 2 tài khoản `doctor` (BS Hùng, BS Tuấn — cùng Tim mạch) + 1 `admin` |
| C | Staff tạo tài khoản `doctor` từ màn hình (mở rộng quyền staff) |
| D — Khác | _Human nhập:_ |
- **Quyết định Human (2026-12-02):** ✅ **A** → BR-30. Status: **Answered**.

### OQ-08 (R-10) — `doctor` thấy thông tin bệnh nhân nào
| Option | Nội dung |
| --- | --- |
| **A ⭐** | Tên bệnh nhân, ngày giờ, hình thức, trạng thái lịch; **không** số điện thoại, **không** thông tin danh sách chờ / mức ưu tiên |
| B | Như staff: tên **và** số điện thoại |
| C | Chỉ ngày giờ, trạng thái; **không** tên bệnh nhân |
| D — Khác | _Human nhập:_ |
- **Quyết định Human (2026-12-02):** ✅ **A** → BR-31. Status: **Answered**.

### OQ-09 (R-02) — Độ trễ xử lý hết hạn
| Option | Nội dung |
| --- | --- |
| **A ⭐** | Đề xuất hết hạn được xử lý và người tiếp theo được mời **≤ 1 phút** sau hạn trả lời |
| B | ≤ 5 phút |
| C | Chỉ xử lý khi có người dùng thao tác liên quan; không cam kết thời gian |
| D — Khác | _Human nhập:_ |
- **Quyết định Human (2026-12-02):** ✅ **A** → BR-32. Status: **Answered**.

---

## 3. Human Checkpoint — Bước 5

| Mục | Kết quả |
| --- | --- |
| Không còn yêu cầu mơ hồ hoặc mâu thuẫn | ✅ OQ-01…OQ-09 đã chốt thành BR-24…BR-32 |
| Assumptions và Open Questions đã được xử lý hoặc ghi nhận rõ | ✅ Đã xử lý; rủi ro chấp nhận có ghi nhận: R-14, R-15, R-16, R-18 |
| User Stories và Acceptance Criteria nhất quán | ✅ AI tự kiểm: mỗi AC trỏ về BR có trong US tương ứng |
| Các yêu cầu phi chức năng quan trọng đã được xem xét | ✅ R-02, R-12, R-13, R-17, R-19 |
| Rủi ro Security, Privacy, Fairness đã được đánh giá | ✅ R-10, R-12, R-14 |
| Requirement phù hợp với hệ thống và API hiện có | ✅ R-04, R-05, R-16, R-18 — có ràng buộc cho Activity 2 |
| Requirement Package sẵn sàng cho thiết kế kiến trúc | ✅ Sẵn sàng — ràng buộc chuyển cho Activity 2: R-04, R-05, R-12, R-13, R-17, R-19, R-20, R-22 |
