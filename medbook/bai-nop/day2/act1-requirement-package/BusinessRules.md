# BusinessRules.md — Requirement Clarification Log & Business Rules

> **Activity 1 · Bước 2 — Requirement Clarification** (§1) và **bộ Business Rules đã được Human xác nhận** (§3), làm đầu vào cho User Stories / Acceptance Criteria.
> **Nguyên tắc:** mỗi BR có mã ổn định, nguồn quyết định (D-xx, Human, 2026-12-02) và không mâu thuẫn với luật hiện có `HT-BR-01…16` (NT-VI). BR không có quyết định Human đứng sau thì **không** được ghi ở đây — nó nằm ở §4 Open Questions.
> Chi tiết phương án và lý do của từng quyết định: [`HUMAN-DECISIONS.md`](./HUMAN-DECISIONS.md).

---

## 1. Requirement Clarification Log

| ID | Thông tin còn thiếu | Câu hỏi cần làm rõ | Stakeholder | Câu trả lời / Quyết định | Status |
| --- | --- | --- | --- | --- | --- |
| Q-01 | Actor Doctor, Admin không tồn tại trong hệ thống (HT-BR-03) | Có thêm vai trò `doctor`, `admin` không; ai cấu hình tham số? | Ban quản lý, PO | **D-01 = C:** thêm `doctor` và `admin` | Answered |
| Q-02 | Sự kiện "slot trở nên khả dụng" chưa định nghĩa | Thao tác nào kích hoạt việc tìm ứng viên? | Medical Staff, PO | **D-02 = B:** hủy lịch (booked/confirmed) + staff mở lại slot đã chặn; thêm slot mới không kích hoạt | Answered |
| Q-03 | Chưa rõ ai đưa bệnh nhân vào danh sách chờ | Ai tạo mục chờ; bệnh nhân được làm gì với mục chờ? | Medical Staff, PO | **D-03 = A:** staff tạo và gán ưu tiên; bệnh nhân xem và tự rời | Answered |
| Q-04 | Không có dữ liệu ưu tiên y tế (HT-ENT-01) | Bao nhiêu mức ưu tiên, ai gán, đổi thế nào? | Trưởng khoa, Medical Staff | **D-04 = A:** Khẩn (1) · Cao (2) · Thường (3); staff gán; đổi phải có lý do | Answered |
| Q-05 | Chưa rõ quy tắc chọn bệnh nhân | Nếu nhiều bệnh nhân cùng mức ưu tiên thì ưu tiên theo tiêu chí nào? | Medical Staff, Ban quản lý | **D-05 = A:** lọc phù hợp → ưu tiên cao trước → vào danh sách sớm trước → mã mục chờ nhỏ trước | Answered |
| Q-06 | "Phù hợp chuyên khoa / bác sĩ" chưa định nghĩa | Mục chờ ghi chuyên khoa, bác sĩ hay cả hai? | Medical Staff | **D-06 = A:** chuyên khoa bắt buộc, bác sĩ tùy chọn | Answered |
| Q-07 | Bệnh nhân có thể không đi khám được mọi ngày | Mục chờ có khoảng ngày mong muốn và thời hạn không? | Medical Staff, Patient | **D-07 = B:** khoảng ngày tùy chọn; mục chờ hết hiệu lực khi qua "đến ngày" | Answered |
| Q-08 | Có thể trùng mục chờ | Một bệnh nhân được có bao nhiêu mục chờ đang hoạt động? | Medical Staff | **D-08 = A:** tối đa 1 / bệnh nhân / chuyên khoa | Answered |
| Q-09 | Chưa rõ mời tuần tự hay song song | Một slot mời một hay nhiều người cùng lúc? | Medical Staff, PO | **D-09 = A:** tuần tự; 1 đề xuất đang chờ / slot và / bệnh nhân | Answered |
| Q-10 | YC để trống "X phút" | Thời gian chờ phản hồi bao lâu, ai cấu hình? | Medical Staff, Ban quản lý | **D-10 = A:** 15 phút, admin cấu hình, không vượt quá giờ bắt đầu slot | Answered |
| Q-11 | Slot quá sát giờ khám | Slot còn bao lâu nữa thì không đề xuất? | Medical Staff | **D-11 = A:** chỉ mời khi giờ bắt đầu ≥ hiện tại + 2 giờ (admin cấu hình) | Answered |
| Q-12 | Slot trong lúc chờ phản hồi | Người khác có đặt thường được slot đang mời không? | PO, Medical Staff | **D-12 = A:** giữ slot cho người được mời | Answered |
| Q-13 | Kết quả chấp nhận chưa rõ | Lịch tạo ra ở trạng thái nào, hình thức khám lấy từ đâu? | Medical Staff | **D-13 = A:** lịch `booked` chờ staff xác nhận; bệnh nhân chọn hình thức khi chấp nhận | Answered |
| Q-14 | Phản hồi từ chối / không phản hồi | Người từ chối / hết hạn có còn trong danh sách chờ? | Medical Staff | **D-14 = A:** giữ nguyên vị trí, không mời lại cho chính slot đó | Answered |
| Q-15 | Ngoại lệ: không có ứng viên | Khi không ai phù hợp, slot xử lý thế nào? | Medical Staff | **D-15 = A:** nhả slot cho đặt thường, ghi nhận cho staff | Answered |
| Q-16 | "Xung đột lịch" chưa định nghĩa; không có luật chặn trùng giờ (HT-GAP-03) | Ứng viên có lịch trùng giờ thì sao? | Medical Staff, PO | **D-16 = A:** bỏ qua ứng viên trùng giờ; kiểm tra lại lúc chấp nhận | Answered |
| Q-17 | Tên chức năng có "Rescheduling", YC không nói | Bệnh nhân đã có lịch có được dời sang slot sớm hơn? | PO, Ban quản lý | **D-17 = A:** không trong bản này; chỉ bệnh nhân chưa có lịch hoạt động ở chuyên khoa đó | Answered |
| Q-18 | Hệ thống không có thông báo; PRD loại SMS/email | Thông báo qua kênh nào? | PO, IT vận hành | **D-18 = A:** chỉ in-app | Answered |
| Q-19 | "Thông báo đầy đủ cho tất cả các bên" | Ai nhận thông báo, cho sự kiện nào? | Medical Staff, PO | **D-19 = A:** Patient được mời, Staff, Doctor (slot của mình được lấp) | Answered |
| Q-20 | Quyền và trách nhiệm của staff | Staff can thiệp vòng mời đến đâu? | Medical Staff, Ban quản lý | **D-20 = A:** quản lý mục chờ, xem & rút đề xuất; không chọn tay | Answered |
| Q-21 | Quyền riêng tư | Bệnh nhân thấy gì về danh sách chờ? | Ban quản lý, Medical Staff | **D-21 = A:** chỉ của mình; không vị trí, không mức ưu tiên, không thông tin người khác | Answered |
| Q-22 | Không có audit (CTX-HT-01 §4) | Cần lưu vết gì để giải trình? | Ban quản lý | **D-22 = A:** lịch sử đề xuất + lịch sử đổi ưu tiên | Answered |
| Q-23 | Không có số liệu nền | Tiêu chí thành công định lượng? | Ban quản lý | **D-23 = A:** tiêu chí chất lượng kiểm thử được + ≥ 60% slot trống được lấp | Answered |
| Q-24 | Máy chủ UTC, giờ slot không kèm múi giờ (HT-GAP-23) | Giờ slot hiểu theo múi giờ nào? | IT vận hành, PO | **D-24 = A:** giờ Việt Nam (UTC+7) | Answered |
| Q-25 | Phát sinh từ Q-01 | Doctor được làm gì? | Trưởng khoa, Ban quản lý | **D-25 = A:** chỉ xem lịch của mình + nhận thông báo | Answered |
| Q-26 | Phát sinh từ Q-01 | Admin được làm gì? | Ban quản lý, IT vận hành | **D-26 = A:** chỉ cấu hình X, ngưỡng tối thiểu, có lịch sử | Answered |

**Human checkpoint (Bước 2):** ✅ Log đã được Human review qua 3 vòng; bổ sung Q-25, Q-26; mọi câu hỏi có câu trả lời và người quyết định. Các câu hỏi phát sinh sau khi viết User Story / AC nằm ở §4 và được xử lý ở [`RequirementReview.md`](./RequirementReview.md).

---

## 2. Luật hiện có được kế thừa (không thay đổi)

| Mã | Nội dung tóm tắt | Liên quan đến chức năng mới |
| --- | --- | --- |
| HT-BR-03 | Phân quyền patient / staff trên 16 endpoint | Vai trò mới không làm thay đổi quyền cũ (BR-01) |
| HT-BR-05, 06 | Chỉ đặt slot còn trống; đặt thành công ⇒ lịch `booked`, slot `booked` trong một giao dịch | Kết quả chấp nhận đề xuất giống đặt thường (BR-16) |
| HT-BR-07, 08 | Một slot chỉ có một lịch hoạt động; đặt đồng thời ⇒ đúng một thành công | Áp dụng cho chấp nhận đề xuất |
| HT-BR-09 | Hủy lịch ⇒ lịch `cancelled`, slot `available` | Điểm kích hoạt (a) của BR-09 |
| HT-BR-10 | Chỉ staff xác nhận `booked → confirmed` | Lịch tạo từ đề xuất đi qua đúng luồng này |
| HT-BR-15, 16 | Staff chặn / mở lại slot; không mở lại slot đang có lịch | Điểm kích hoạt (b) của BR-09 |

---

## 3. Business Rules mới (đã được Human xác nhận)

**Trạng thái:** tất cả `Confirmed` · **Người quyết định:** Human (Product Owner của nhóm) · **Ngày:** 2026-12-02. Thành phần chịu trách nhiệm duy nhất cho từng BR sẽ được gán ở Activity 2 (Architecture Blueprint).

### Nhóm A — Vai trò và quyền

| Mã | Quy tắc | Nguồn |
| --- | --- | --- |
| **BR-01** | Hệ thống có 4 vai trò: `patient`, `staff`, `doctor`, `admin`. Mỗi tài khoản `doctor` gắn với **đúng một** bác sĩ; tài khoản `admin` không gắn hồ sơ bệnh nhân hay bác sĩ. Quyền của `patient` và `staff` trên các chức năng hiện có giữ nguyên (HT-BR-03); `doctor` và `admin` không có quyền ở các chức năng dành cho `patient` / `staff`. | D-01 |
| **BR-02** | `doctor` chỉ **xem** lịch hẹn và slot của bác sĩ gắn với tài khoản mình; không thao tác danh sách chờ, đề xuất, lịch hẹn hay slot. | D-25 |
| **BR-03** | `admin` chỉ cấu hình **tham số danh sách chờ**: thời gian phản hồi X (BR-14) và ngưỡng tối thiểu T (BR-12). Mỗi thay đổi được lưu lịch sử (người đổi, thời điểm, giá trị cũ → mới). `admin` không thao tác lịch hẹn, slot, danh sách chờ. | D-26 |

### Nhóm B — Mục chờ (waitlist entry)

| Mã | Quy tắc | Nguồn |
| --- | --- | --- |
| **BR-04** | Chỉ `staff` tạo mục chờ thay bệnh nhân. Mục chờ gồm: bệnh nhân *(bắt buộc)*, chuyên khoa *(bắt buộc)*, bác sĩ *(tùy chọn — phải thuộc chuyên khoa đã chọn)*, mức ưu tiên *(bắt buộc)*, khoảng ngày mong muốn *(tùy chọn — "từ ngày" ≤ "đến ngày", "đến ngày" không ở quá khứ)*. Thời điểm vào danh sách là thời điểm tạo mục chờ. | D-03, D-06, D-07 |
| **BR-05** | Mức ưu tiên có 3 giá trị theo thứ tự giảm dần: **Khẩn (1) › Cao (2) › Thường (3)**. `staff` gán khi tạo và được đổi sau đó; mỗi lần đổi **bắt buộc có lý do**. | D-04 |
| **BR-06** | Mỗi bệnh nhân có tối đa **1 mục chờ đang hoạt động cho mỗi chuyên khoa**. | D-08 |
| **BR-07** | Chỉ tạo được mục chờ ở chuyên khoa K cho bệnh nhân **không có lịch hẹn hoạt động** (`booked`/`confirmed`) ở chuyên khoa K. | D-17 |
| **BR-08** | Mục chờ có các trạng thái: **Đang chờ** (khi tạo) → **Đã xếp lịch** (chấp nhận đề xuất — BR-16) · **Đã rời** (bệnh nhân tự rời mục chờ của chính mình) · **Đã gỡ** (`staff` gỡ) · **Hết hiệu lực** (đã qua hết "đến ngày" theo BR-23). | D-03, D-07, D-20 |

### Nhóm C — Kích hoạt và chọn ứng viên

| Mã | Quy tắc | Nguồn |
| --- | --- | --- |
| **BR-09** | Vòng mời cho slot S bắt đầu khi S chuyển `booked → available` do: **(a)** một lịch hẹn `booked` hoặc `confirmed` của S bị hủy (bởi bệnh nhân hoặc staff); **(b)** staff mở lại S đang bị chặn. Tạo slot mới **không** bắt đầu vòng mời. | D-02 |
| **BR-10** | Mục chờ E là **ứng viên hợp lệ** cho S khi đồng thời: (a) E đang ở trạng thái Đang chờ; (b) chuyên khoa của E là chuyên khoa của bác sĩ phụ trách S; (c) E không chỉ định bác sĩ, hoặc chỉ định đúng bác sĩ của S; (d) nếu E có khoảng ngày mong muốn thì ngày của S nằm trong khoảng đó; (e) bệnh nhân của E không có lịch hẹn hoạt động **chồng giờ** với S; (f) bệnh nhân của E chưa từ chối hoặc để hết hạn một đề xuất cho chính S; (g) bệnh nhân của E không đang giữ một đề xuất khác đang chờ. | D-06, D-07, D-09, D-14, D-16 |
| **BR-11** | Trong các ứng viên hợp lệ, chọn theo thứ tự: **mức ưu tiên cao hơn trước → thời điểm vào danh sách sớm hơn trước → mã mục chờ nhỏ hơn trước**. | D-05 |
| **BR-12** | Chỉ gửi đề xuất khi giờ bắt đầu S **≥ thời điểm hiện tại + T** (T mặc định **2 giờ**, `admin` cấu hình). Nếu không đạt vào lúc cần mời (kể cả khi chuyển sang người tiếp theo): không mời, vòng mời kết thúc, S trở về còn trống cho đặt thường và staff được ghi nhận "không đủ thời gian". | D-11 |

### Nhóm D — Đề xuất (offer) và phản hồi

| Mã | Quy tắc | Nguồn |
| --- | --- | --- |
| **BR-13** | Mời **tuần tự**: tại mọi thời điểm, mỗi slot có tối đa **1** đề xuất đang chờ và mỗi bệnh nhân giữ tối đa **1** đề xuất đang chờ. | D-09 |
| **BR-14** | Hạn trả lời của đề xuất = **sớm hơn trong hai mốc**: thời điểm gửi + X, và giờ bắt đầu S. X mặc định **15 phút**, `admin` cấu hình. | D-10 |
| **BR-15** | Trong khi S có đề xuất đang chờ, S **được giữ**: không xuất hiện trong danh sách khung giờ còn trống và không đặt được qua luồng đặt thường. | D-12 |
| **BR-16** | Chấp nhận chỉ hợp lệ khi: người chấp nhận là bệnh nhân của đề xuất; đề xuất đang chờ và **chưa quá hạn**; hình thức khám là `in_person` hoặc `online` (giá trị khác bị từ chối, **không** đổi âm thầm); bệnh nhân không có lịch hẹn hoạt động chồng giờ với S. Khi hợp lệ, **tất cả hoặc không gì cả**: tạo lịch hẹn `booked` cho S với hình thức đã chọn, đề xuất → Đã chấp nhận, mục chờ → Đã xếp lịch. Lịch hẹn này sau đó đi theo luồng xác nhận / hủy hiện có (HT-BR-09, 10). Nếu chấp nhận bị từ chối vì chồng giờ: đề xuất kết thúc, mục chờ giữ nguyên vị trí, mời ứng viên tiếp theo. | D-13, D-16 |
| **BR-17** | Bệnh nhân **từ chối**, hoặc đến hạn trả lời mà không phản hồi (**hết hạn** — xảy ra cả khi không ai thao tác): đề xuất → Đã từ chối / Đã hết hạn; mục chờ **giữ nguyên vị trí**; mời ứng viên hợp lệ tiếp theo (BR-10…BR-14). | D-14, YC |
| **BR-18** | `staff` được **rút** một đề xuất đang chờ: đề xuất → Đã rút; mời ứng viên hợp lệ tiếp theo. `staff` **không** chỉ định ứng viên. | D-20 |
| **BR-19** | Không còn ứng viên hợp lệ: vòng mời kết thúc, S trở về **còn trống cho đặt thường**, staff được ghi nhận "không có ứng viên". Mục chờ được tạo sau đó **không** tự mở lại vòng mời cho S. | D-15 |

### Nhóm E — Thông báo, quyền riêng tư, lưu vết, thời gian

| Mã | Quy tắc | Nguồn |
| --- | --- | --- |
| **BR-20** | Thông báo chỉ **trong ứng dụng** (không email / SMS). **Patient được mời:** đề xuất mới, chấp nhận thành công, đề xuất hết hạn, đề xuất bị rút. **Staff:** trạng thái từng đề xuất, slot đã được lấp, không có ứng viên, không đủ thời gian. **Doctor:** slot của mình được lấp qua danh sách chờ. | D-18, D-19 |
| **BR-21** | `patient` chỉ xem **mục chờ và đề xuất của chính mình** (kiểm tra sở hữu ở tầng nghiệp vụ, không dựa vào vai trò hay header — HT-GAP-12). Đề xuất hiển thị: bác sĩ, chuyên khoa, phòng, ngày giờ, hạn trả lời. `patient` **không** thấy vị trí trong hàng chờ, mức ưu tiên (kể cả của mình) hay bất kỳ thông tin nào về bệnh nhân khác. | D-21 |
| **BR-22** | Lưu **lịch sử đề xuất** (slot, bệnh nhân, thời điểm gửi, hạn trả lời, kết quả, thời điểm kết thúc, người rút nếu có) và **lịch sử đổi ưu tiên** (người đổi, thời điểm, mức cũ → mới, lý do). `staff` xem được. | D-22 |
| **BR-23** | Ngày và giờ của slot được hiểu là **giờ Việt Nam (UTC+7)**; mọi phép so sánh thời gian trong BR-08, BR-10, BR-12, BR-14, BR-17 dùng múi giờ này. | D-24 |

### Nhóm F — Bổ sung sau Requirement Review (Human chốt 2026-12-02)

| Mã | Quy tắc | Nguồn |
| --- | --- | --- |
| **BR-24** | Đổi mức ưu tiên (BR-05) **không** thay đổi thời điểm vào danh sách của mục chờ; phân xử BR-11 luôn dùng thời điểm tạo mục chờ ban đầu. | OQ-01 = A |
| **BR-25** | Khi mục chờ chuyển sang Đã rời / Đã gỡ / Hết hiệu lực trong lúc bệnh nhân đang giữ một đề xuất **đang chờ** của mục chờ đó, đề xuất kết thúc ngay ở trạng thái **Đã hủy** (lý do "mục chờ đã đóng") và vòng mời của slot mời ứng viên hợp lệ tiếp theo (BR-10…BR-14). | OQ-02 = A |
| **BR-26** | Bệnh nhân có đề xuất cho slot S bị staff **rút** (BR-18) không được mời lại cho S trong cùng vòng mời — bổ sung cho BR-10 (f); mục chờ giữ nguyên vị trí. | OQ-03 = A |
| **BR-27** | Khi S có đề xuất đang chờ: staff **chặn giờ** S ⇒ đề xuất kết thúc ở trạng thái **Đã hủy** (lý do "slot không còn khả dụng"), bệnh nhân được thông báo trong ứng dụng, vòng mời của S **dừng**, mục chờ giữ nguyên trạng thái Đang chờ và vị trí, và **không** bị loại theo BR-10 (f). Staff **sửa giờ** hoặc **mở lại** S khi S có đề xuất đang chờ ⇒ bị từ chối; được phép sau khi vòng mời kết thúc. | OQ-04 = A |
| **BR-28** | Mục chờ ở chuyên khoa K **không là ứng viên** (bổ sung điều kiện cho BR-10) khi bệnh nhân đang có lịch hẹn hoạt động (`booked`/`confirmed`) ở chuyên khoa K; mục chờ vẫn Đang chờ, giữ vị trí, và lại là ứng viên khi không còn lịch hoạt động nào ở K. | OQ-05 = A |
| **BR-29** | X hợp lệ trong **[5, 60] phút**; T hợp lệ trong **[X, 24 giờ]**. Giá trị ngoài khoảng bị từ chối và giá trị cũ giữ nguyên. Giá trị mới chỉ áp dụng cho đề xuất **gửi sau** thời điểm đổi (hạn của đề xuất đang chờ không đổi); T mới áp dụng cho mọi lần quyết định mời sau thời điểm đổi. | OQ-06 = A |
| **BR-30** | Tài khoản `doctor` và `admin` được cấp qua **dữ liệu mẫu**: 6 tài khoản `doctor` (mỗi bác sĩ trong dữ liệu mẫu một tài khoản) và 1 tài khoản `admin`, mật khẩu demo như các tài khoản hiện có. Nạp dữ liệu mẫu nhiều lần không lỗi và không ghi đè dữ liệu người dùng đã tạo. | OQ-07 = A |
| **BR-31** | `doctor` thấy trong lịch hẹn của mình: tên bệnh nhân, ngày giờ, hình thức khám, trạng thái lịch. `doctor` **không** thấy số điện thoại bệnh nhân, mục chờ, mức ưu tiên hay đề xuất. | OQ-08 = A |
| **BR-32** | Đề xuất đến hạn trả lời mà chưa có phản hồi được chuyển sang Đã hết hạn và ứng viên tiếp theo được mời **trong vòng 1 phút** sau hạn, không cần người dùng thao tác. | OQ-09 = A |

### Nhóm G — Bổ sung từ Activity 2 Security & Reliability Review (Human chốt 2026-12-03)

| Mã | Quy tắc | Nguồn |
| --- | --- | --- |
| **BR-33** | Khi đề xuất của một mục chờ mức **Khẩn** còn ở trạng thái chờ từ một nửa thời gian phản hồi X trở lên, staff được thông báo trong ứng dụng **một lần** cho đề xuất đó để chủ động liên hệ bệnh nhân. Hạn trả lời không đổi. | RD-03 = B (`wb2/act2-architecture-blueprint/HUMAN-DECISIONS.md`) |
| **BR-34** | Staff rút đề xuất (BR-18) **bắt buộc ghi lý do**; lý do được lưu trong lịch sử đề xuất (BR-22). | RD-02 = B |

---

## 4. Open Questions phát sinh ở Bước 3–5 (đã chốt)

Các câu hỏi dưới đây phát hiện khi viết User Story / AC, được review ở [`RequirementReview.md`](./RequirementReview.md) §2 và Human chốt ngày 2026-12-02.

| ID | Câu hỏi | Liên quan | Quyết định | BR | Status |
| --- | --- | --- | --- | --- | --- |
| OQ-01 | Đổi mức ưu tiên có làm thay đổi "thời điểm vào danh sách" (tie-break FIFO) không? | BR-05, BR-11 | A | BR-24 | Answered |
| OQ-02 | Mục chờ bị rời / gỡ / hết hiệu lực trong lúc đang giữ một đề xuất đang chờ thì đề xuất đó ra sao? | BR-08, BR-13 | A | BR-25 | Answered |
| OQ-03 | Bệnh nhân bị staff rút đề xuất có được mời lại cho chính slot đó không? | BR-10 (f), BR-18 | A | BR-26 | Answered |
| OQ-04 | Staff sửa giờ / mở lại / chặn một slot đang được giữ cho đề xuất thì sao? | BR-15, HT-BR-15 | A | BR-27 | Answered |
| OQ-05 | Bệnh nhân đang có mục chờ ở chuyên khoa K tự đặt thường được một lịch ở K thì mục chờ ra sao? | BR-07, BR-10 | A | BR-28 | Answered |
| OQ-06 | Khoảng giá trị hợp lệ của X và T; đổi X / T có áp dụng cho đề xuất đang chờ không? | BR-03, BR-12, BR-14 | A | BR-29 | Answered |
| OQ-07 | Tài khoản `doctor` / `admin` được tạo bằng cách nào (D-26 loại quản lý tài khoản)? | BR-01 | A | BR-30 | Answered |
| OQ-08 | `doctor` thấy những thông tin bệnh nhân nào trong lịch hẹn của mình? | BR-02, BR-21 | A | BR-31 | Answered |
| OQ-09 | Đề xuất hết hạn phải được xử lý trễ tối đa bao lâu sau hạn trả lời? | BR-17 | A | BR-32 | Answered |
