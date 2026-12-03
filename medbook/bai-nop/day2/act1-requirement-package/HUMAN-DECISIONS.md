# HUMAN-DECISIONS.md — Các quyết định Human cần chốt

> **Activity 1 · Bước 2 — Requirement Clarification** (nguồn gốc của Clarification Log trong [`BusinessRules.md`](./BusinessRules.md) §1)
> Mỗi mục `D-xx` ứng với đúng một câu hỏi `Q-xx` cùng số. AI **chỉ đề xuất**; cột "Quyết định" do Human điền.
> **Cấu trúc mỗi mục:** cần chốt gì · vì sao quan trọng · ai xác nhận · căn cứ hiện có · **3 phương án khuyến nghị (A/B/C, ⭐ = AI khuyến nghị)** · **phương án D — Khác (Human tự nhập)** · ảnh hưởng.
> Căn cứ dùng mã của bộ hiện trạng `medbook/context/boi-canh-chung/` (`HT-BR`, `HT-GAP`, `HT-ENT`, `HT-API`) và nguyên tắc `NT-I…VIII` (`10-nguyen-tac-va-rang-buoc.md`).

**Bảng tổng hợp** — cập nhật đến hết Bước 6 (2026-12-02): 26 mục D (Bước 2) + 9 mục OQ (Bước 5) + 1 quyết định MoSCoW (Bước 6), tất cả **Answered**. Khác khuyến nghị AI: **D-01** (C thay vì A) và **US-05** (Must thay vì Should).


| ID   | Chủ đề                                           | AI khuyến nghị | Quyết định Human | Status |
| ---- | ------------------------------------------------ | :--------------: | ---------------- | ------ |
| D-01 | Phạm vi actor Doctor / System Administrator      | A              | **C** — thêm vai trò `doctor` và `admin` (đủ 4 actor) | Answered |
| D-02 | Sự kiện kích hoạt "slot trở nên khả dụng"        | B              | B                | Answered |
| D-03 | Ai đưa bệnh nhân vào danh sách chờ               | A              | A                | Answered |
| D-04 | Mức ưu tiên y tế                                 | A              | A                | Answered |
| D-05 | Thứ tự chọn ứng viên & phân xử bằng nhau         | A              | A                | Answered |
| D-06 | Thế nào là "phù hợp chuyên khoa / bác sĩ"        | A              | A                | Answered |
| D-07 | Khoảng thời gian mong muốn & hiệu lực mục chờ    | B              | B                | Answered |
| D-08 | Số mục chờ đang hoạt động của một bệnh nhân      | A              | A                | Answered |
| D-09 | Cách gửi đề xuất (tuần tự / song song)           | A              | A                | Answered |
| D-10 | Thời gian phản hồi X                             | A              | A                | Answered |
| D-11 | Thời gian tối thiểu trước giờ khám               | A              | A                | Answered |
| D-12 | Slot có được giữ trong lúc chờ phản hồi          | A              | A                | Answered |
| D-13 | Kết quả khi bệnh nhân chấp nhận                  | A              | A                | Answered |
| D-14 | Mục chờ sau khi từ chối / không phản hồi         | A              | A                | Answered |
| D-15 | Không còn ứng viên phù hợp                       | A              | A                | Answered |
| D-16 | Xung đột lịch của ứng viên                       | A              | A                | Answered |
| D-17 | Đổi lịch (rescheduling) cho bệnh nhân đã có lịch | A              | A                | Answered |
| D-18 | Kênh thông báo                                   | A              | A                | Answered |
| D-19 | Ai nhận thông báo, khi nào *(đã sửa phương án theo D-01 = C)* | A | A          | Answered |
| D-20 | Quyền của Staff đối với đề xuất                  | A              | A                | Answered |
| D-21 | Quyền riêng tư: bệnh nhân thấy gì                | A              | A                | Answered |
| D-22 | Lưu vết (audit)                                  | A              | A                | Answered |
| D-23 | Tiêu chí thành công định lượng                   | A              | A                | Answered |
| D-24 | Múi giờ cho mọi phép tính thời gian              | A              | A                | Answered |
| D-25 | Quyền của Doctor *(phát sinh từ D-01 = C)*       | A              | A                | Answered |
| D-26 | Quyền của System Administrator *(phát sinh từ D-01 = C)* | A      | A                | Answered |
| OQ-01 | Đổi ưu tiên và thời điểm vào danh sách *(Bước 5)* | A | A → BR-24 | Answered |
| OQ-02 | Mục chờ đóng trong lúc đang giữ đề xuất *(Bước 5)* | A | A → BR-25 | Answered |
| OQ-03 | Mời lại sau khi bị rút đề xuất *(Bước 5)* | A | A → BR-26 | Answered |
| OQ-04 | Staff thao tác slot đang được giữ *(Bước 5)* | A | A → BR-27 | Answered |
| OQ-05 | Bệnh nhân trong danh sách chờ tự đặt thường cùng chuyên khoa *(Bước 5)* | A | A → BR-28 | Answered |
| OQ-06 | Khoảng giá trị X, T và hiệu lực khi đổi *(Bước 5)* | A | A → BR-29 | Answered |
| OQ-07 | Cấp tài khoản `doctor` / `admin` *(Bước 5)* | A | A → BR-30 | Answered |
| OQ-08 | `doctor` thấy thông tin bệnh nhân nào *(Bước 5)* | A | A → BR-31 | Answered |
| OQ-09 | Độ trễ xử lý hết hạn *(Bước 5)* | A | A → BR-32 | Answered |
| MoSCoW | Mức ưu tiên US *(Bước 6)* | xem PrioritizedBacklog | **Như AI, trừ US-05 → Must** | Answered |


---

## Nhóm 1 — Phạm vi & kích hoạt

### D-01 — Phạm vi actor Doctor và System Administrator

- **Cần chốt:** WB-2 yêu cầu nhóm User Story theo 4 actor (Patient, Doctor, Medical Staff, System Administrator), nhưng MedBook chỉ có 2 vai trò đăng nhập `patient`, `staff`; bác sĩ chỉ là dữ liệu; không có Admin. Phiên bản này có thêm vai trò mới không, và ai cấu hình tham số (X, ngưỡng thời gian)?
- **Vì sao quan trọng:** Thêm vai trò = đổi CHECK `role in ('patient','staff')` (HT-ENT-02), thêm luồng đăng nhập, phân quyền mới; đề bài WB-2 từng mô tả sai hiện trạng có Admin (HT-GAP-21).
- **Ai xác nhận:** Ban quản lý bệnh viện, Product Owner.
- **Căn cứ:** CTX-HT-01 §2, §4; HT-BR-03.


| Option   | Nội dung                                                                                                                                                                                         | Ưu                                                               | Nhược                                             |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------- | ------------------------------------------------- |
| **A ⭐**  | Không thêm vai trò. Doctor là **stakeholder gián tiếp** (không đăng nhập); "System Administrator" là **người vận hành** đặt tham số qua cấu hình triển khai (biến môi trường), không có màn hình | Không đụng phân quyền, không đổi schema `users`; đúng hiện trạng | Đổi X cần khởi động lại; bác sĩ không tự xem được |
| B        | Thêm vai trò `admin` có màn hình cấu hình tham số danh sách chờ; Doctor vẫn không đăng nhập                                                                                                      | Đổi tham số không cần triển khai lại                             | Đổi schema + phân quyền; phạm vi tăng             |
| C        | Thêm cả `doctor` (xem lịch & đề xuất liên quan đến mình) và `admin`                                                                                                                              | Đủ 4 actor như đề bài                                            | Phạm vi lớn nhất, nhiều rủi ro với 14 test cũ     |
| D — Khác | *Human nhập: thêm đủ 4 actor như đề bài (chọn ý C)*                                                                                                                                              |                                                                  |                                                   |


- **Ảnh hưởng:** nhóm User Story theo actor, BR phân quyền, D-19.
- **Quyết định Human (2026-12-02):** ✅ **C** — thêm vai trò `doctor` và `admin`, đủ 4 actor như đề bài. Phạm vi quyền chi tiết chốt ở D-25, D-26. **Lý do khác AI:** đề bài WB-2 yêu cầu đủ 4 actor; Human chấp nhận phạm vi lớn hơn. Status: **Answered**.

### D-02 — Sự kiện kích hoạt "slot trở nên khả dụng"

- **Cần chốt:** Những thao tác nào làm hệ thống bắt đầu tìm ứng viên trong danh sách chờ?
- **Vì sao quan trọng:** Quyết định phạm vi tích hợp với luồng hiện có (hủy lịch HT-API-16, mở lại slot HT-API-11, thêm slot HT-API-10). Hủy lịch **đã xác nhận** cũng đưa slot về trống (HT-GAP-19) — phạm vi kích hoạt rộng hơn nếu không chốt.
- **Ai xác nhận:** Medical Staff, Product Owner.
- **Căn cứ:** YC "ví dụ bệnh nhân hủy lịch"; HT-BR-09, 15, 16.


| Option   | Nội dung                                                                                 | Ưu                                                                       | Nhược                                                                                                              |
| -------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| A        | Chỉ khi một lịch hẹn bị **hủy** (bệnh nhân hoặc staff; cả lịch `booked` lẫn `confirmed`) | Đúng ví dụ của YC; ít điểm tích hợp                                      | Slot staff "Mở lại" không được lấp tự động                                                                         |
| **B ⭐**  | A **+** khi staff **mở lại** một slot đã chặn (`booked → available`)                     | Phủ mọi chuyển `booked → available` — đúng nghĩa "slot trở nên khả dụng" | Thêm một điểm tích hợp vào luồng sửa slot (vốn có khe hở đồng thời HT-GAP-10)                                      |
| C        | B **+** khi staff **thêm slot mới**                                                      | Lấp cả công suất mới                                                     | Slot mới không phải "trống đột ngột"; mọi slot mới đều bị giữ cho danh sách chờ → thay đổi hành vi đặt lịch thường |
| D — Khác | *Human nhập:*                                                                            |                                                                          |                                                                                                                    |


- **Ảnh hưởng:** BR kích hoạt, US Staff, Impact Analysis (Activity 2).
- **Quyết định Human (2026-12-02):** ✅ **B** — hủy lịch (booked/confirmed, bởi bệnh nhân hoặc staff) + staff mở lại slot đã chặn. Thêm slot mới **không** kích hoạt. Status: **Answered**.

### D-03 — Ai đưa bệnh nhân vào danh sách chờ

- **Cần chốt:** Ai tạo mục chờ (waitlist entry), ai được xem / rời danh sách?
- **Vì sao quan trọng:** Mức ưu tiên y tế cần đánh giá chuyên môn; nếu bệnh nhân tự đăng ký thì ai gán ưu tiên? Kéo theo kiểm quyền sở hữu (HT-GAP-12).
- **Ai xác nhận:** Medical Staff, Product Owner.
- **Căn cứ:** YC nói "danh sách chờ" nhưng không nói ai tạo; hệ thống chưa có danh sách chờ (CTX-HT-01 §4).


| Option   | Nội dung                                                                                                                                           | Ưu                                                                                                   | Nhược                                            |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| **A ⭐**  | **Staff** tạo mục chờ thay bệnh nhân (theo yêu cầu qua điện thoại / tại quầy) và gán mức ưu tiên. Bệnh nhân **xem** và **tự rời** mục chờ của mình | Ưu tiên y tế do người có chuyên môn gán; phù hợp quy trình hiện tại (danh sách chờ do nhân viên giữ) | Bệnh nhân không tự đăng ký được                  |
| B        | **Bệnh nhân** tự đăng ký; ưu tiên mặc định thấp nhất, staff duyệt / nâng ưu tiên                                                                   | Giảm việc cho staff                                                                                  | Cần bước duyệt; mục chờ chưa duyệt xử lý thế nào |
| C        | Cả hai cùng tạo được; staff là người duy nhất đổi ưu tiên                                                                                          | Linh hoạt nhất                                                                                       | Nhiều luồng nhất, nhiều AC nhất                  |
| D — Khác | *Human nhập:*                                                                                                                                      |                                                                                                      |                                                  |


- **Ảnh hưởng:** US Patient / Staff, BR quyền, D-04.
- **Quyết định Human (2026-12-02):** ✅ **A** — staff tạo mục chờ và gán ưu tiên; bệnh nhân xem và tự rời. Status: **Answered**.

### D-04 — Mức ưu tiên y tế

- **Cần chốt:** Có bao nhiêu mức, tên gọi, ai gán / đổi, có cần lý do khi đổi?
- **Vì sao quan trọng:** Là tiêu chí chọn số 1 (YC); bảng `patients` không có bất kỳ dữ liệu y tế nào (HT-ENT-01). Đổi ưu tiên ảnh hưởng tính công bằng.
- **Ai xác nhận:** Bác sĩ / trưởng khoa (chính sách), Medical Staff (thao tác).
- **Căn cứ:** YC "mức độ ưu tiên y tế".


| Option   | Nội dung                                                                                                | Ưu                                   | Nhược                                           |
| -------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------ | ----------------------------------------------- |
| **A ⭐**  | **3 mức:** Khẩn (1) · Cao (2) · Thường (3). Staff gán khi tạo, đổi được, **bắt buộc ghi lý do** khi đổi | Đơn giản, dễ kiểm thử, có giải trình | Thô hơn thang phân loại lâm sàng                |
| B        | 5 mức theo thang phân loại (1 = cấp cứu … 5 = không gấp)                                                | Gần thực hành lâm sàng               | Staff khó phân biệt; nhiều mức hơn cần cho demo |
| C        | 2 mức: Ưu tiên · Thường                                                                                 | Đơn giản nhất                        | Không phân biệt khẩn và cao                     |
| D — Khác | *Human nhập:*                                                                                           |                                      |                                                 |


- **Ảnh hưởng:** D-05, dữ liệu mục chờ, AC chọn ứng viên.
- **Quyết định Human (2026-12-02):** ✅ **A** — 3 mức Khẩn (1) · Cao (2) · Thường (3); staff gán; đổi phải ghi lý do. Status: **Answered**.

### D-05 — Thứ tự chọn ứng viên & phân xử khi bằng nhau

- **Cần chốt:** Kết hợp 3 tiêu chí (ưu tiên y tế, thời gian chờ, phù hợp chuyên khoa/bác sĩ) như thế nào; nếu vẫn bằng nhau thì sao.
- **Vì sao quan trọng:** Đây là luật dễ bị AI tự bịa nhất (NT-VI); quyết định ai được khám trước → công bằng.
- **Ai xác nhận:** Medical Staff, Ban quản lý.
- **Căn cứ:** YC liệt kê 3 tiêu chí, không nêu thứ tự.


| Option   | Nội dung                                                                                                                                                  | Ưu                                       | Nhược                                                 |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ----------------------------------------------------- |
| **A ⭐**  | "Phù hợp" là **điều kiện lọc** (D-06); trong số phù hợp, xếp **ưu tiên y tế cao trước → thời điểm vào danh sách sớm trước (FIFO) → mã mục chờ nhỏ trước** | Tất định, giải thích được, kiểm thử được | Người ưu tiên thấp có thể chờ lâu (starvation)        |
| B        | Như A nhưng có **"lão hóa"**: cứ chờ quá N ngày thì được nâng một mức ưu tiên khi xếp                                                                     | Giảm starvation                          | Thêm tham số N; khó giải thích hơn                    |
| C        | **Điểm có trọng số** (vd. ưu tiên × w1 + số ngày chờ × w2 + bác sĩ đúng ý × w3)                                                                           | Linh hoạt                                | Trọng số cần chốt riêng; khó kiểm thử, khó giải trình |
| D — Khác | *Human nhập:*                                                                                                                                             |                                          |                                                       |


- **Ảnh hưởng:** BR chọn ứng viên, AC Happy Path / tie-break.
- **Quyết định Human (2026-12-02):** ✅ **A** — lọc phù hợp → ưu tiên cao trước → vào danh sách sớm trước → mã mục chờ nhỏ trước. Status: **Answered**.

### D-06 — Thế nào là "phù hợp chuyên khoa / bác sĩ"

- **Cần chốt:** Mục chờ ghi nhận chuyên khoa, bác sĩ hay cả hai; slot nào được coi là phù hợp.
- **Vì sao quan trọng:** Quyết định tập ứng viên cho mỗi slot. Có 2 bác sĩ cùng chuyên khoa Tim mạch trong dữ liệu mẫu (HT-ENT-04).
- **Ai xác nhận:** Medical Staff.
- **Căn cứ:** YC "sự phù hợp chuyên khoa / bác sĩ"; slot gắn bác sĩ, bác sĩ gắn chuyên khoa.


| Option   | Nội dung                                                                                                                                                | Ưu                                                          | Nhược                                             |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------------------------------- |
| **A ⭐**  | Mục chờ **bắt buộc chuyên khoa**, **tùy chọn bác sĩ**. Slot phù hợp khi cùng chuyên khoa **và** (mục chờ không chỉ định bác sĩ **hoặc** đúng bác sĩ đó) | Bao cả hai nhu cầu "bác sĩ nào cũng được" và "chỉ bác sĩ X" | Hai kiểu mục chờ cần hai nhóm AC                  |
| B        | Mục chờ **bắt buộc bác sĩ** cụ thể                                                                                                                      | Đơn giản, chính xác                                         | Giảm số slot phù hợp → tỉ lệ lấp thấp             |
| C        | Chỉ theo **chuyên khoa**, bác sĩ nào cũng được                                                                                                          | Tối đa số slot phù hợp                                      | Không đáp ứng người cần đúng bác sĩ đang theo dõi |
| D — Khác | *Human nhập:*                                                                                                                                           |                                                             |                                                   |


- **Ảnh hưởng:** BR lọc ứng viên, dữ liệu mục chờ.
- **Quyết định Human (2026-12-02):** ✅ **A** — chuyên khoa bắt buộc, bác sĩ tùy chọn. Status: **Answered**.

### D-07 — Khoảng thời gian mong muốn & hiệu lực mục chờ

- **Cần chốt:** Mục chờ có giới hạn khoảng ngày bệnh nhân đi khám được không; mục chờ tồn tại đến khi nào.
- **Vì sao quan trọng:** Đề xuất slot mà bệnh nhân không thể đến → lãng phí X phút, slot bị giữ vô ích (D-12).
- **Ai xác nhận:** Medical Staff, Patient đại diện.
- **Căn cứ:** Không có trong YC.


| Option   | Nội dung                                                                                                                                              | Ưu                                  | Nhược                                                  |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------------ |
| A        | Không có khoảng ngày; mục chờ tồn tại đến khi được xếp lịch, bệnh nhân rời hoặc staff gỡ                                                              | Đơn giản nhất                       | Đề xuất slot không phù hợp → từ chối nhiều             |
| **B ⭐**  | Mục chờ có **khoảng ngày mong muốn tùy chọn (từ ngày – đến ngày)**; chỉ đề xuất slot nằm trong khoảng; mục chờ **tự hết hiệu lực** khi qua "đến ngày" | Ít đề xuất vô ích; danh sách tự dọn | Thêm một điều kiện lọc và một trạng thái hết hiệu lực  |
| C        | B **+** buổi mong muốn (sáng / chiều)                                                                                                                 | Chính xác hơn                       | Thêm điều kiện; dữ liệu slot không có khái niệm "buổi" |
| D — Khác | *Human nhập:*                                                                                                                                         |                                     |                                                        |


- **Ảnh hưởng:** BR lọc, trạng thái mục chờ.
- **Quyết định Human (2026-12-02):** ✅ **B** — khoảng ngày mong muốn tùy chọn; mục chờ tự hết hiệu lực khi qua "đến ngày". Status: **Answered**.

### D-08 — Số mục chờ đang hoạt động của một bệnh nhân

- **Cần chốt:** Một bệnh nhân có được nằm nhiều lần trong danh sách chờ không.
- **Vì sao quan trọng:** Trùng mục chờ → nhận nhiều đề xuất, chiếm chỗ người khác (công bằng).
- **Ai xác nhận:** Medical Staff.
- **Căn cứ:** Không có.


| Option   | Nội dung                                                      | Ưu                                               | Nhược                                    |
| -------- | ------------------------------------------------------------- | ------------------------------------------------ | ---------------------------------------- |
| **A ⭐**  | Tối đa **1 mục chờ đang hoạt động / bệnh nhân / chuyên khoa** | Chặn trùng nhưng vẫn cho chờ ở nhiều chuyên khoa | Cần ràng buộc duy nhất                   |
| B        | Tối đa 1 mục chờ đang hoạt động / bệnh nhân (mọi chuyên khoa) | Công bằng nhất                                   | Bệnh nhân cần khám 2 chuyên khoa bị chặn |
| C        | Không giới hạn                                                | Linh hoạt                                        | Dễ trùng, khó kiểm soát                  |
| D — Khác | *Human nhập:*                                                 |                                                  |                                          |


- **Ảnh hưởng:** BR tạo mục chờ, AC dữ liệu không hợp lệ.
- **Quyết định Human (2026-12-02):** ✅ **A** — tối đa 1 mục chờ đang hoạt động / bệnh nhân / chuyên khoa. Status: **Answered**.

## Nhóm 2 — Đề xuất & phản hồi

### D-09 — Cách gửi đề xuất

- **Cần chốt:** Mỗi lần chỉ mời một người cho một slot, hay mời nhiều người cùng lúc.
- **Vì sao quan trọng:** Quyết định độ phức tạp đồng thời (nhiều người chấp nhận cùng slot) và trải nghiệm (bị "hụt" sau khi đã chấp nhận).
- **Ai xác nhận:** Medical Staff, Product Owner.
- **Căn cứ:** YC "từ chối hoặc không phản hồi → chuyển sang bệnh nhân tiếp theo" (ngầm định tuần tự).


| Option   | Nội dung                                                                                                                              | Ưu                                          | Nhược                                           |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- | ----------------------------------------------- |
| **A ⭐**  | **Tuần tự:** mỗi slot tại một thời điểm chỉ có **1 đề xuất đang chờ**; mỗi bệnh nhân tại một thời điểm chỉ giữ **1 đề xuất đang chờ** | Đúng YC; công bằng theo thứ tự; dễ kiểm thử | Lấp chậm khi nhiều người không phản hồi         |
| B        | **Song song theo lô:** mời top N cùng lúc, ai chấp nhận trước được slot                                                               | Lấp nhanh                                   | Trái thứ tự ưu tiên; người chấp nhận sau bị hụt |
| C        | Tuần tự, nhưng một bệnh nhân được giữ nhiều đề xuất cho các slot khác nhau                                                            | Bệnh nhân có lựa chọn                       | Một người có thể "khóa" nhiều slot cùng lúc     |
| D — Khác | *Human nhập:*                                                                                                                         |                                             |                                                 |


- **Ảnh hưởng:** BR đề xuất, AC Conflict, thiết kế đồng thời (Activity 2).
- **Quyết định Human (2026-12-02):** ✅ **A** — tuần tự; 1 đề xuất đang chờ / slot; 1 đề xuất đang chờ / bệnh nhân. Status: **Answered**.

### D-10 — Thời gian phản hồi X

- **Cần chốt:** Giá trị X, có cấu hình được không, ai cấu hình.
- **Vì sao quan trọng:** YC để trống "X phút"; ảnh hưởng tốc độ lấp slot và trải nghiệm bệnh nhân. Hệ thống không có tác vụ nền (CTX-HT-01 §4) → hết hạn cần cơ chế mới.
- **Ai xác nhận:** Medical Staff, Ban quản lý.
- **Căn cứ:** YC "bệnh nhân phản hồi trong X phút".


| Option   | Nội dung                                                                                              | Ưu                                   | Nhược                       |
| -------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------ | --------------------------- |
| **A ⭐**  | **X = 15 phút**, cấu hình được ở cấp hệ thống (D-01); hạn trả lời **không vượt quá giờ bắt đầu slot** | Lấp nhanh, kịp nhiều vòng trong ngày | Bệnh nhân bận có thể lỡ     |
| B        | X = 30 phút, cấu hình được                                                                            | Thoải mái hơn cho bệnh nhân          | Mỗi vòng chậm gấp đôi       |
| C        | X **động:** 60 phút nếu slot còn > 24 giờ, 15 phút nếu ≤ 24 giờ                                       | Cân bằng                             | Thêm luật, khó kiểm thử hơn |
| D — Khác | *Human nhập:*                                                                                         |                                      |                             |


- **Ảnh hưởng:** BR hết hạn, AC Timeout, D-11, D-24.
- **Quyết định Human (2026-12-02):** ✅ **A** — X = 15 phút, **admin** cấu hình (D-01 = C, D-26); hạn không vượt quá giờ bắt đầu slot. Status: **Answered**.

### D-11 — Thời gian tối thiểu trước giờ khám

- **Cần chốt:** Slot bắt đầu quá sát hiện tại có còn được đề xuất không.
- **Vì sao quan trọng:** Bệnh nhân cần thời gian phản hồi và di chuyển; hệ thống hiện còn cho đặt slot quá khứ (HT-GAP-04), không có khái niệm "quá sát giờ".
- **Ai xác nhận:** Medical Staff.
- **Căn cứ:** Không có.


| Option   | Nội dung                                                                                                                              | Ưu                                | Nhược                                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- | ------------------------------------------------------- |
| **A ⭐**  | Chỉ đề xuất nếu giờ bắt đầu slot **≥ hiện tại + 2 giờ** (cấu hình được); dưới ngưỡng → không đề xuất, slot để đặt thường và báo staff | Đủ thời gian phản hồi + di chuyển | Slot sát giờ không được lấp tự động                     |
| B        | Ngưỡng = X (chỉ cần đủ thời gian phản hồi)                                                                                            | Lấp được nhiều slot hơn           | Bệnh nhân có thể không kịp đến (nhất là khám trực tiếp) |
| C        | Không đề xuất slot **trong ngày**; chỉ từ ngày hôm sau                                                                                | Đơn giản                          | Bỏ mất phần lớn slot hủy sát ngày                       |
| D — Khác | *Human nhập:*                                                                                                                         |                                   |                                                         |


- **Ảnh hưởng:** BR điều kiện đề xuất, AC slot không còn khả dụng, D-24.
- **Quyết định Human (2026-12-02):** ✅ **A** — chỉ mời nếu giờ bắt đầu ≥ hiện tại + 2 giờ (admin cấu hình); dưới ngưỡng → không mời, slot để đặt thường, báo staff. Status: **Answered**.

### D-12 — Slot có được giữ trong lúc chờ phản hồi

- **Cần chốt:** Trong X phút, bệnh nhân khác có đặt thường được slot đó không.
- **Vì sao quan trọng:** Nếu không giữ, người được mời có thể chấp nhận nhưng slot đã mất → trải nghiệm xấu; nếu giữ, phải đổi trạng thái slot mà không đổi 16 endpoint cũ.
- **Ai xác nhận:** Product Owner, Medical Staff.
- **Căn cứ:** HT-BR-05 (chỉ đặt slot `available`); HT-BR-16 (slot `booked` không có lịch hẹn = bị chặn).


| Option   | Nội dung                                                                                                                                              | Ưu                                                          | Nhược                                         |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------------- |
| **A ⭐**  | **Giữ slot** cho người được mời suốt thời hạn đề xuất; bệnh nhân khác **không** thấy / không đặt được; hết đề xuất mà không ai nhận → nhả slot (D-15) | Người chấp nhận chắc chắn có slot; tôn trọng thứ tự ưu tiên | Slot "biến mất" khỏi đặt thường trong lúc mời |
| B        | **Không giữ**: slot vẫn đặt thường được; ai đặt trước thắng, đề xuất tự hủy khi slot mất                                                              | Không đổi hành vi đặt thường                                | Ưu tiên y tế bị vô hiệu bởi người đặt nhanh   |
| C        | Giữ slot chỉ khi người được mời có ưu tiên **Khẩn**; còn lại không giữ                                                                                | Cân bằng                                                    | Luật phức tạp, khó giải thích                 |
| D — Khác | *Human nhập:*                                                                                                                                         |                                                             |                                               |


- **Ảnh hưởng:** BR giữ slot, AC Conflict, dữ liệu trạng thái slot.
- **Quyết định Human (2026-12-02):** ✅ **A** — giữ slot cho người được mời suốt thời hạn đề xuất. Status: **Answered**.

### D-13 — Kết quả khi bệnh nhân chấp nhận

- **Cần chốt:** Lịch hẹn tạo ra ở trạng thái nào, hình thức khám (trực tiếp / online) lấy từ đâu, mục chờ ra sao.
- **Vì sao quan trọng:** Quyết định tái sử dụng luồng xác nhận hiện có (HT-BR-10) hay tạo đường tắt; `type` không hợp lệ hiện bị đổi âm thầm (HT-GAP-09) — không được lặp lại.
- **Ai xác nhận:** Medical Staff.
- **Căn cứ:** HT-BR-06, HT-BR-10.


| Option   | Nội dung                                                                                                                                                                                                 | Ưu                                               | Nhược                                        |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | -------------------------------------------- |
| **A ⭐**  | Tạo lịch hẹn `booked` (**chờ staff xác nhận như lịch thường**); hình thức khám **bệnh nhân chọn khi chấp nhận** (chỉ nhận `in_person`/`online`, giá trị khác bị từ chối); mục chờ → **đã được xếp lịch** | Giữ nguyên quy trình xác nhận; không đổi luật cũ | Thêm một bước xác nhận của staff             |
| B        | Tạo lịch `confirmed` ngay (đề xuất đã do hệ thống chọn)                                                                                                                                                  | Nhanh hơn                                        | Tạo đường vào `confirmed` mới, khác HT-BR-10 |
| C        | Như A nhưng hình thức khám lấy từ **mục chờ** (ghi khi tạo)                                                                                                                                              | Chấp nhận 1 chạm                                 | Bệnh nhân không đổi được khi chấp nhận       |
| D — Khác | *Human nhập:*                                                                                                                                                                                            |                                                  |                                              |


- **Ảnh hưởng:** BR chấp nhận, AC Happy Path, US Patient.
- **Quyết định Human (2026-12-02):** ✅ **A** — lịch `booked` chờ staff xác nhận; bệnh nhân chọn hình thức khám khi chấp nhận; mục chờ → đã xếp lịch. Status: **Answered**.

### D-14 — Mục chờ sau khi từ chối / không phản hồi

- **Cần chốt:** Người từ chối hoặc để hết hạn có còn trong danh sách chờ; có giới hạn số lần không.
- **Vì sao quan trọng:** Ảnh hưởng công bằng và chất lượng danh sách (người không bao giờ phản hồi làm chậm mọi vòng).
- **Ai xác nhận:** Medical Staff.
- **Căn cứ:** YC chỉ nói "chuyển sang bệnh nhân tiếp theo".


| Option   | Nội dung                                                                                          | Ưu                             | Nhược                                                |
| -------- | ------------------------------------------------------------------------------------------------- | ------------------------------ | ---------------------------------------------------- |
| **A ⭐**  | Từ chối hoặc hết hạn: mục chờ **giữ nguyên vị trí**, chỉ **không được mời lại cho chính slot đó** | Không phạt bệnh nhân; đơn giản | Người hay không phản hồi vẫn làm chậm vòng           |
| B        | Như A, nhưng **2 lần hết hạn liên tiếp** → mục chờ **tạm dừng**, staff được báo để liên hệ        | Lọc người không phản hồi       | Thêm trạng thái tạm dừng + luồng staff kích hoạt lại |
| C        | Từ chối hoặc hết hạn → **rời danh sách chờ**                                                      | Danh sách gọn                  | Phạt nặng; người từ chối vì giờ không hợp bị loại    |
| D — Khác | *Human nhập:*                                                                                     |                                |                                                      |


- **Ảnh hưởng:** BR phản hồi, AC Từ chối / Timeout.
- **Quyết định Human (2026-12-02):** ✅ **A** — giữ nguyên vị trí, không mời lại cho chính slot đó. Status: **Answered**.

### D-15 — Không còn ứng viên phù hợp

- **Cần chốt:** Khi danh sách chờ không có ai phù hợp (ngay từ đầu hoặc sau khi mọi người đã từ chối / hết hạn), slot xử lý thế nào.
- **Vì sao quan trọng:** Tránh slot bị giữ vô thời hạn; staff cần biết để xử lý tay.
- **Ai xác nhận:** Medical Staff.
- **Căn cứ:** Không có.


| Option   | Nội dung                                                                              | Ưu                                      | Nhược                                     |
| -------- | ------------------------------------------------------------------------------------- | --------------------------------------- | ----------------------------------------- |
| **A ⭐**  | Nhả slot về **còn trống cho đặt thường**; ghi nhận "không có ứng viên" để staff thấy  | Không lãng phí slot; không cần thao tác | Slot có thể bị người ưu tiên thấp đặt mất |
| B        | Giữ slot chờ staff quyết định thủ công                                                | Staff kiểm soát                         | Slot có thể bị bỏ trống                   |
| C        | Nhả slot, và **tự chạy lại** vòng mời khi có mục chờ mới phù hợp được thêm vào sau đó | Lấp tối đa                              | Thêm một sự kiện kích hoạt (mục chờ mới)  |
| D — Khác | *Human nhập:*                                                                         |                                         |                                           |


- **Ảnh hưởng:** BR kết thúc vòng, AC Alternative.
- **Quyết định Human (2026-12-02):** ✅ **A** — nhả slot cho đặt thường, ghi nhận "không có ứng viên" cho staff. Status: **Answered**.

### D-16 — Xung đột lịch của ứng viên

- **Cần chốt:** "Xung đột lịch" nghĩa là gì và xử lý khi nào.
- **Vì sao quan trọng:** Hệ thống **không** có luật chặn bệnh nhân đặt hai lịch trùng giờ (HT-GAP-03) → luật này là **mới**; luồng đặt thường vẫn cho trùng.
- **Ai xác nhận:** Medical Staff, Product Owner.
- **Căn cứ:** YC "xử lý xung đột lịch".


| Option   | Nội dung                                                                                                                                                                                                       | Ưu                                             | Nhược                                               |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | --------------------------------------------------- |
| **A ⭐**  | Ứng viên đang có **lịch hẹn hoạt động chồng giờ** với slot → **bỏ qua** (không mời cho slot này, giữ mục chờ). Kiểm tra lại **lúc chấp nhận**; nếu đã phát sinh trùng → từ chối chấp nhận, mời người tiếp theo | Không bao giờ tạo trùng lịch qua danh sách chờ | Chỉ áp dụng cho luồng mới; đặt thường vẫn cho trùng |
| B        | Vẫn mời, hiển thị cảnh báo; bệnh nhân tự quyết, chấp nhận thì tạo cả lịch trùng                                                                                                                                | Bệnh nhân tự chủ                               | Tạo trùng lịch có chủ ý                             |
| C        | Như A, **và** thêm luật chặn trùng giờ cho cả luồng đặt thường (HT-API-12)                                                                                                                                     | Nhất quán toàn hệ thống                        | **Đổi hành vi endpoint cũ** — vi phạm NT-I          |
| D — Khác | *Human nhập:*                                                                                                                                                                                                  |                                                |                                                     |


- **Ảnh hưởng:** BR lọc + chấp nhận, AC Conflict.
- **Quyết định Human (2026-12-02):** ✅ **A** — bỏ qua ứng viên trùng giờ; kiểm tra lại lúc chấp nhận; không đổi luồng đặt thường. Status: **Answered**.

### D-17 — Đổi lịch (rescheduling) cho bệnh nhân đã có lịch

- **Cần chốt:** Bệnh nhân đã có lịch muộn có được vào danh sách chờ để lấy slot sớm hơn, và khi chấp nhận thì lịch cũ xử lý thế nào.
- **Vì sao quan trọng:** Tên chức năng có "Rescheduling" nhưng YC chỉ nói danh sách chờ; hệ thống **không có đổi lịch** (CTX-HT-01 §4). Đổi lịch = hủy lịch cũ + đặt lịch mới trong một giao dịch, và slot cũ lại kích hoạt vòng mời mới (dây chuyền).
- **Ai xác nhận:** Product Owner, Ban quản lý.
- **Căn cứ:** Tên chức năng WB-2; CTX-HT-01 §4.


| Option   | Nội dung                                                                                                                                      | Ưu                                       | Nhược                                                  |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------ |
| **A ⭐**  | **Không** trong phiên bản này. Danh sách chờ chỉ cho bệnh nhân **chưa có lịch hoạt động** ở chuyên khoa đó; đổi lịch ghi nhận Won't (bản sau) | Phạm vi MVP gọn, không đụng lịch hiện có | Chưa đáp ứng chữ "Rescheduling" trong tên chức năng    |
| B        | Cho phép: mục chờ liên kết lịch hiện có; chấp nhận = **hoán đổi nguyên tử** (hủy lịch cũ + tạo lịch mới), slot cũ kích hoạt vòng mời mới      | Đúng tinh thần "Dynamic Rescheduling"    | Giao dịch phức tạp, dây chuyền mời, nhiều AC           |
| C        | Cho phép vào danh sách chờ, nhưng khi chấp nhận **staff** tự hủy lịch cũ thủ công                                                             | Ít thay đổi kỹ thuật                     | Có giai đoạn bệnh nhân giữ 2 lịch; quên hủy → lãng phí |
| D — Khác | *Human nhập:*                                                                                                                                 |                                          |                                                        |


- **Ảnh hưởng:** phạm vi MVP, US Patient, MoSCoW.
- **Quyết định Human (2026-12-02):** ✅ **A** — không có đổi lịch trong bản này; chỉ bệnh nhân chưa có lịch hoạt động ở chuyên khoa đó. Status: **Answered**.

## Nhóm 3 — Thông báo, quyền, bảo mật, đo lường

### D-18 — Kênh thông báo

- **Cần chốt:** Thông báo đến người nhận bằng kênh nào.
- **Vì sao quan trọng:** Hệ thống **không có** thông báo (CTX-HT-01 §4); PRD loại SMS/email khỏi phạm vi demo; thêm thư viện gửi mail vi phạm NT-II.
- **Ai xác nhận:** Product Owner, IT vận hành.
- **Căn cứ:** PRD §1, §3; NT-II.


| Option   | Nội dung                                                                                      | Ưu                             | Nhược                                                              |
| -------- | --------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------ |
| **A ⭐**  | **Trong ứng dụng (in-app):** thẻ đề xuất + danh sách thông báo, bệnh nhân thấy khi mở MedBook | Không dependency mới; đúng PRD | Bệnh nhân không mở app sẽ lỡ đề xuất                               |
| B        | In-app + **email/SMS mô phỏng** (ghi vào hộp thư đi/log, không gửi thật)                      | Sẵn chỗ nối kênh thật sau này  | Thêm thành phần nhưng không mang giá trị thật trong demo           |
| C        | In-app + email/SMS **thật** qua nhà cung cấp ngoài                                            | Bệnh nhân nhận ngay            | Trái PRD, cần dependency / dịch vụ ngoài, dữ liệu cá nhân ra ngoài |
| D — Khác | *Human nhập:*                                                                                 |                                |                                                                    |


- **Ảnh hưởng:** US thông báo, NFR, D-10 (X ngắn + in-app → tăng tỉ lệ hết hạn).
- **Quyết định Human (2026-12-02):** ✅ **A** — chỉ in-app (thẻ đề xuất + danh sách thông báo). Status: **Answered**.

### D-19 — Ai nhận thông báo, khi nào

- **Cần chốt:** "Thông báo đầy đủ cho tất cả các bên" gồm những ai và sự kiện nào.
- **Vì sao quan trọng:** Thiếu định nghĩa → AC không kiểm thử được. *(Phương án đã được sửa sau khi D-01 = C: bác sĩ có tài khoản nên có thể nhận thông báo trực tiếp.)*
- **Ai xác nhận:** Medical Staff, Product Owner.
- **Căn cứ:** YC.


| Option   | Nội dung                                                                                                                                                                                                                                      | Ưu                          | Nhược                                       |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ------------------------------------------- |
| **A ⭐**  | **Bệnh nhân được mời:** đề xuất mới, chấp nhận thành công, hết hạn, đề xuất bị rút. **Staff:** trạng thái từng đề xuất, slot đã được lấp, không có ứng viên / không đủ thời gian. **Doctor:** slot của mình được lấp qua danh sách chờ | Đủ cho mọi bên có tài khoản | Thêm loại người nhận thông báo |
| B        | Như A, **thêm** bệnh nhân **đã hủy** nhận xác nhận "slot của bạn đã được chuyển cho người khác" | Minh bạch hơn | Có thể lộ thông tin người khác nếu viết sai |
| C        | Chỉ Patient và Staff; Doctor tự xem lịch của mình | Tối thiểu | Bác sĩ không được báo khi lịch thay đổi |
| D — Khác | *Human nhập:*                                                                                                                                                                                                                                 |                             |                                             |


- **Ảnh hưởng:** US thông báo, AC Then.
- **Quyết định Human (2026-12-02):** ✅ **A** — Patient được mời, Staff, Doctor (slot của mình được lấp); in-app. Status: **Answered**.

### D-20 — Quyền của Staff đối với đề xuất

- **Cần chốt:** Staff được can thiệp vào vòng mời đến mức nào.
- **Vì sao quan trọng:** Cân bằng tự động hóa và kiểm soát của con người; chọn tay có thể phá thứ tự ưu tiên (công bằng).
- **Ai xác nhận:** Medical Staff, Ban quản lý.
- **Căn cứ:** HT-BR-03.


| Option   | Nội dung                                                                                                                                                   | Ưu                                       | Nhược                                   |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- | --------------------------------------- |
| **A ⭐**  | Staff: tạo / sửa ưu tiên (có lý do) / gỡ mục chờ; xem mọi đề xuất; **rút** đề xuất đang chờ (vòng mời chuyển người tiếp theo). **Không** chọn tay ứng viên | Giữ thuật toán công bằng, vẫn có "phanh" | Không xử lý được ca đặc biệt ngoài luật |
| B        | A **+** chọn tay ứng viên (bắt buộc ghi lý do, lưu vết)                                                                                                    | Xử lý được ca đặc biệt                   | Rủi ro thiên vị; cần audit chặt         |
| C        | Staff chỉ xem, không can thiệp                                                                                                                             | Tự động hoàn toàn                        | Không có cách sửa sai                   |
| D — Khác | *Human nhập:*                                                                                                                                              |                                          |                                         |


- **Ảnh hưởng:** US Staff, BR quyền, D-22.
- **Quyết định Human (2026-12-02):** ✅ **A** — tạo / sửa ưu tiên (có lý do) / gỡ mục chờ; xem và rút đề xuất; không chọn tay. Status: **Answered**.

### D-21 — Quyền riêng tư: bệnh nhân thấy gì

- **Cần chốt:** Bệnh nhân thấy thông tin gì về danh sách chờ và đề xuất.
- **Vì sao quan trọng:** Mức ưu tiên y tế là dữ liệu nhạy cảm; xác thực demo giả mạo được (HT-GAP-12) → kiểm sở hữu ở service.
- **Ai xác nhận:** Ban quản lý (chính sách dữ liệu), Medical Staff.
- **Căn cứ:** NT ràng buộc bổ sung (kiểm sở hữu ở service), HT-BR-11.


| Option   | Nội dung                                                                                                                                                                                                                              | Ưu                                         | Nhược                                                                        |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------- |
| **A ⭐**  | Bệnh nhân chỉ thấy **mục chờ và đề xuất của mình**: chuyên khoa/bác sĩ, khoảng ngày, trạng thái; đề xuất gồm bác sĩ, phòng, ngày giờ, hạn trả lời. **Không** thấy vị trí trong hàng, mức ưu tiên, hay bất kỳ thông tin bệnh nhân khác | Tối thiểu hóa dữ liệu                      | Bệnh nhân không biết còn chờ bao lâu                                         |
| B        | Như A, **thêm vị trí** trong hàng chờ                                                                                                                                                                                                 | Minh bạch                                  | Lộ gián tiếp số người ưu tiên cao hơn; vị trí thay đổi liên tục gây thắc mắc |
| C        | Như A, **thêm mức ưu tiên** của chính mình                                                                                                                                                                                            | Bệnh nhân biết mình được phân loại thế nào | Dữ liệu y tế hiển thị trên giao diện; dễ gây tranh cãi                       |
| D — Khác | *Human nhập:*                                                                                                                                                                                                                         |                                            |                                                                              |


- **Ảnh hưởng:** AC hiển thị, NFR Privacy.
- **Quyết định Human (2026-12-02):** ✅ **A** — chỉ mục chờ và đề xuất của mình; không vị trí, không mức ưu tiên, không thông tin người khác. Status: **Answered**.

### D-22 — Lưu vết (audit)

- **Cần chốt:** Cần ghi lại những gì để giải trình "vì sao người này được mời".
- **Vì sao quan trọng:** Hệ thống không có audit (CTX-HT-01 §4); PRD loại "audit log pháp lý" nhưng danh sách chờ y tế cần giải trình công bằng (P-5).
- **Ai xác nhận:** Ban quản lý.
- **Căn cứ:** PRD §3 (ngoài phạm vi: audit log pháp lý).


| Option   | Nội dung                                                                                                                                        | Ưu                                         | Nhược                                             |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------- |
| **A ⭐**  | Lưu **lịch sử đề xuất** (slot, ai được mời, lúc nào, kết quả, ai rút) **và lịch sử đổi ưu tiên** (ai, lúc nào, cũ → mới, lý do); staff xem được | Đủ giải trình mà không thành audit pháp lý | Thêm dữ liệu lịch sử                              |
| B        | Chỉ lịch sử đề xuất                                                                                                                             | Gọn                                        | Không giải trình được việc nâng ưu tiên           |
| C        | Không lưu vết riêng, chỉ trạng thái hiện tại                                                                                                    | Đơn giản nhất                              | Không giải trình được (P-5 không được giải quyết) |
| D — Khác | *Human nhập:*                                                                                                                                   |                                            |                                                   |


- **Ảnh hưởng:** NFR, US Staff, dữ liệu.
- **Quyết định Human (2026-12-02):** ✅ **A** — lịch sử đề xuất + lịch sử đổi ưu tiên. Status: **Answered**.

### D-23 — Tiêu chí thành công định lượng

- **Cần chốt:** Ngưỡng định lượng để coi chức năng thành công.
- **Vì sao quan trọng:** Canvas cần Success Criteria đo được; case study không có số liệu nền.
- **Ai xác nhận:** Ban quản lý bệnh viện.
- **Căn cứ:** Không có số liệu trong case study.


| Option   | Nội dung                                                                                                                                                                                                                                                                                                                                    | Ưu                                      | Nhược                                   |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | --------------------------------------- |
| **A ⭐**  | **Chất lượng (bắt buộc, kiểm thử được):** 0 slot có hơn 1 lịch hoạt động · 0 đề xuất gửi cho ứng viên bị xung đột · 100% đề xuất kết thúc (chấp nhận / từ chối / hết hạn / rút) đúng hạn · 14 test cũ xanh. **Nghiệp vụ (đo sau triển khai):** ≥ 60% slot trống được lấp qua danh sách chờ; staff không còn gọi thủ công cho ca có ứng viên | Tách rõ cái kiểm thử được và cái đo sau | Ngưỡng 60% là giả định, cần số liệu nền |
| B        | Chỉ các tiêu chí chất lượng (không đặt ngưỡng nghiệp vụ)                                                                                                                                                                                                                                                                                    | Không phụ thuộc số liệu nền             | Không chứng minh giá trị nghiệp vụ      |
| C        | Như A, thêm: thời gian trung vị từ lúc slot trống đến lúc được nhận ≤ 60 phút                                                                                                                                                                                                                                                               | Đo tốc độ                               | Phụ thuộc mạnh vào X và kênh in-app     |
| D — Khác | *Human nhập:*                                                                                                                                                                                                                                                                                                                               |                                         |                                         |


- **Ảnh hưởng:** Canvas, RequirementReview, NFR.
- **Quyết định Human (2026-12-02):** ✅ **A** — chất lượng (kiểm thử được) + nghiệp vụ ≥ 60% slot trống được lấp (đo sau triển khai). Status: **Answered**.

### D-24 — Múi giờ cho mọi phép tính thời gian

- **Cần chốt:** Giờ trong slot được hiểu theo múi giờ nào khi tính "còn bao lâu tới giờ khám" và "hạn trả lời".
- **Vì sao quan trọng:** Máy chủ và CSDL chạy UTC, giờ slot không kèm múi giờ (HT-GAP-23) → D-10, D-11 lệch 7 giờ nếu không chốt.
- **Ai xác nhận:** IT vận hành, Product Owner.
- **Căn cứ:** HT-GAP-23; CTX-HT-07 §5.


| Option   | Nội dung                                                                                                                   | Ưu                                           | Nhược                                                                        |
| -------- | -------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------------------------- |
| **A ⭐**  | Giờ slot là **giờ địa phương Việt Nam (UTC+7)**; mọi luật thời gian của chức năng mới so sánh theo múi này (cấu hình được) | Đúng ý nghĩa nghiệp vụ; không đổi dữ liệu cũ | Chức năng mới và danh sách "từ hôm nay" cũ có thể vẫn lệch trong 00:00–07:00 |
| B        | Đổi múi giờ máy chủ / CSDL sang UTC+7                                                                                      | Toàn hệ thống nhất quán                      | Thay đổi vận hành ảnh hưởng hành vi cũ                                       |
| C        | Giữ nguyên (UTC), ghi nhận là hạn chế đã biết                                                                              | Không làm gì                                 | D-10, D-11 sai 7 giờ ở thực tế                                               |
| D — Khác | *Human nhập:*                                                                                                              |                                              |                                                                              |


- **Ảnh hưởng:** BR thời gian, AC Timeout, NFR.
- **Quyết định Human (2026-12-02):** ✅ **A** — giờ slot là giờ Việt Nam (UTC+7). Status: **Answered**.

## Nhóm 4 — Phát sinh từ D-01 = C

### D-25 — Quyền của Doctor
- **Cần chốt:** Khi bác sĩ có tài khoản, bác sĩ được xem / làm gì.
- **Vì sao quan trọng:** Vai trò mới phải có ranh giới quyền rõ, kiểm ở tầng service (HT-GAP-12); bác sĩ là người có chuyên môn y tế nên dễ phát sinh nhu cầu sửa ưu tiên.
- **Ai xác nhận:** Trưởng khoa, Ban quản lý.
- **Căn cứ:** D-01 = C; HT-ENT-04 (bác sĩ hiện chỉ là dữ liệu).

| Option | Nội dung | Ưu | Nhược |
| --- | --- | --- | --- |
| **A ⭐** | Chỉ **xem** lịch hẹn và slot **của chính mình**; nhận thông báo (D-19); không thao tác danh sách chờ | Quyền tối thiểu, ít rủi ro | Bác sĩ không góp ý ưu tiên trong hệ thống |
| B | A + đề xuất / đổi mức ưu tiên y tế cho mục chờ thuộc chuyên khoa mình (ghi lý do) | Dùng chuyên môn bác sĩ | Hai vai trò cùng sửa ưu tiên → cần luật phân xử |
| C | A + tự chặn / mở lại slot của mình | Bác sĩ tự quản lịch | Thêm đường đổi `slots.status` (vùng HT-GAP-10) |
| D — Khác | _Human nhập:_ | | |

- **Ảnh hưởng:** US Doctor, BR phân quyền.
- **Quyết định Human (2026-12-02):** ✅ **A**. Status: **Answered**.

### D-26 — Quyền của System Administrator
- **Cần chốt:** Admin được làm gì trong hệ thống.
- **Vì sao quan trọng:** Tham số X (D-10) và ngưỡng tối thiểu (D-11) cần người sở hữu; admin không nên chạm dữ liệu y tế / lịch hẹn.
- **Ai xác nhận:** Ban quản lý, IT vận hành.
- **Căn cứ:** D-01 = C.

| Option | Nội dung | Ưu | Nhược |
| --- | --- | --- | --- |
| **A ⭐** | **Cấu hình tham số danh sách chờ** (X, ngưỡng tối thiểu) qua màn hình, có **lịch sử thay đổi**; không thao tác lịch hẹn, slot, danh sách chờ | Tách bạch vận hành và nghiệp vụ | Tài khoản doctor/admin vẫn phải tạo bằng dữ liệu mẫu |
| B | A + quản lý tài khoản (tạo doctor/staff, gán vai trò) | Tự chủ vận hành | Phạm vi lớn: hệ thống hiện không có quản lý tài khoản |
| C | A + xem báo cáo KPI danh sách chờ (D-23) | Theo dõi giá trị nghiệp vụ | Thêm màn hình báo cáo |
| D — Khác | _Human nhập:_ | | |

- **Ảnh hưởng:** US Admin, BR cấu hình.
- **Quyết định Human (2026-12-02):** ✅ **A**. Status: **Answered**.

## Nhóm 5 — Quyết định ở Bước 4–6

- **Bước 4 — Acceptance Criteria:** Human phê duyệt AC của US-02, US-03, US-11 (2026-12-02) — [`AcceptanceCriteria.md`](./AcceptanceCriteria.md).
- **Bước 5 — Requirement Review:** OQ-01…OQ-09 đều chọn phương án **A** — chi tiết phương án ở [`RequirementReview.md`](./RequirementReview.md) §2; các quyết định thành BR-24…BR-32 ở [`BusinessRules.md`](./BusinessRules.md) §3 Nhóm F.
- **Bước 6 — MoSCoW:** giữ đề xuất AI, trừ **US-05 Should → Must** vì ưu tiên y tế thay đổi theo bệnh trạng nên đây là yếu tố an toàn người bệnh — [`PrioritizedBacklog.md`](./PrioritizedBacklog.md).