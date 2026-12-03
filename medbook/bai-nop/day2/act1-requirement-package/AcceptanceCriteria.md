# AcceptanceCriteria.md — Acceptance Criteria (Given – When – Then)

> **Activity 1 · Bước 4 — Xây dựng Acceptance Criteria** cho 03 User Story do Human chọn: **US-02, US-03, US-11** ([`UserStories.md`](./UserStories.md) §3).
> **Chỉ dùng BR đã xác nhận** ([`BusinessRules.md`](./BusinessRules.md) §3). Chỗ nào phụ thuộc câu hỏi chưa chốt thì ghi **Open Question `OQ-xx`**, không tự suy diễn.
> **Then** chỉ ghi kết quả **quan sát được** (trạng thái đề xuất / mục chờ / lịch hẹn / slot, nội dung người dùng thấy, thông báo). Mã HTTP và câu chữ thông báo lỗi để Activity 2 quyết định, trừ khi đã là luật hiện có (`HT-BR`).

## 0. Dữ liệu dùng chung cho mọi AC

Giờ là **giờ Việt Nam** (BR-23). Tham số mặc định: **X = 15 phút**, **T = 2 giờ** (BR-12, BR-14).

| Ký hiệu | Dữ liệu |
| --- | --- |
| **S** | Slot của **BS Tuấn (Tim mạch)**, ngày **D**, **10:00–10:30**, đang có lịch hẹn của Linh |
| **S2** | Slot khác của **BS Tuấn**, ngày **D**, 14:00–14:30 |
| **E-Huy** | Mục chờ của Huy · Tim mạch · không chỉ định bác sĩ · **Khẩn** · vào danh sách 01/12 09:00 |
| **E-An** | Mục chờ của An · Tim mạch · không chỉ định bác sĩ · **Cao** · vào danh sách 01/12 08:00 |
| **E-Nhi** | Mục chờ của Nhi · Tim mạch · không chỉ định bác sĩ · **Cao** · vào danh sách 01/12 10:00 |
| Mặc định | Không ai trong Huy, An, Nhi có lịch hẹn hoạt động ngày D; không ai đang giữ đề xuất khác. Thời điểm hiện tại **D 07:00** trừ khi AC ghi khác |

Thứ tự xét theo BR-11 cho S: **Huy (Khẩn) → An (Cao, 08:00) → Nhi (Cao, 10:00)**.

---

## 1. US-02 — Tự động mời bệnh nhân phù hợp nhất khi slot trống

> **Là** nhân viên điều phối, **tôi muốn** khi một slot trở nên trống thì hệ thống tự động mời bệnh nhân phù hợp nhất trong danh sách chờ, **để** slot được lấp đúng người mà tôi không phải gọi điện từng bệnh nhân.

| AC ID | Loại tình huống | Given | When | Then | BR / OQ |
| --- | --- | --- | --- | --- | --- |
| **AC-02.1** | Happy Path | Dữ liệu chung; lúc D 07:00 | Lịch hẹn của Linh ở S bị hủy | Có **đúng 1** đề xuất đang chờ cho S, dành cho **Huy**, hạn trả lời **07:15**. S **không** xuất hiện trong danh sách khung giờ còn trống. Huy thấy thông báo "đề xuất mới" với bác sĩ, chuyên khoa, phòng, ngày giờ, hạn trả lời. Staff thấy đề xuất đang chờ của S. An và Nhi **không** nhận gì | BR-09 (a), 11, 13, 14, 15, 20 |
| **AC-02.2** | Alternative — phân xử khi bằng mức | Như AC-02.1 nhưng **không có E-Huy** | Lịch của Linh ở S bị hủy | Đề xuất dành cho **An** (Cao, vào sớm hơn Nhi). Nếu An và Nhi vào danh sách **cùng thời điểm**, mục chờ có **mã nhỏ hơn** được mời | BR-11 |
| **AC-02.3** | Alternative — lọc bác sĩ / khoảng ngày | E-Huy chỉ định **BS Hùng** (cũng Tim mạch); E-An có khoảng ngày mong muốn **kết thúc trước D** | Lịch của Linh ở S bị hủy | Huy và An **bị bỏ qua** (không có đề xuất, mục chờ vẫn Đang chờ); đề xuất dành cho **Nhi** | BR-10 (c), (d) |
| **AC-02.4** | Alternative — nguồn kích hoạt | S đang bị staff chặn (không có lịch hẹn); E-Huy như dữ liệu chung | (a) Staff **mở lại** S · (b) Staff **thêm một slot mới** cùng bác sĩ, ngày D | (a) Đề xuất cho Huy được tạo như AC-02.1. (b) **Không** có đề xuất nào; slot mới còn trống cho đặt thường | BR-09 (b), BR-09 |
| **AC-02.5** | Exception — không có ứng viên | Không có mục chờ Đang chờ nào thuộc Tim mạch | Lịch của Linh ở S bị hủy | Không có đề xuất; S **còn trống** và đặt thường được; staff thấy ghi nhận "không có ứng viên" cho S | BR-19, 20 |
| **AC-02.6** | Slot không còn khả dụng — quá sát giờ | Dữ liệu chung; thời điểm hiện tại **D 08:30** (S bắt đầu sau 1 giờ 30 phút < T) | Lịch của Linh ở S bị hủy | **Không** có đề xuất; S còn trống cho đặt thường; staff thấy ghi nhận "không đủ thời gian" cho S | BR-12, 20, 23 |
| **AC-02.7** | Conflict — ứng viên trùng lịch | Huy có lịch hẹn **hoạt động** ngày D **10:15–10:45** ở BS Bảo | Lịch của Linh ở S bị hủy | Huy **bị bỏ qua**, E-Huy vẫn Đang chờ, giữ nguyên vị trí; đề xuất dành cho **An** | BR-10 (e) |
| **AC-02.8** | Conflict — ứng viên đang giữ đề xuất khác | Huy đang giữ một đề xuất **đang chờ** cho S2 | Lịch của Linh ở S bị hủy | Huy **bị bỏ qua** cho S; đề xuất cho S dành cho **An**; đề xuất S2 của Huy không đổi | BR-10 (g), 13 |
| **AC-02.9** | Conflict — đặt thường chen vào slot đang giữ | AC-02.1 đã xảy ra (S đang giữ cho Huy) | Nam đặt thường S | Nam **bị từ chối**, không có lịch hẹn mới; S vẫn chỉ có đề xuất của Huy | BR-15, HT-BR-05 |
| **AC-02.10** | Từ chối / hết hạn trước đó | Huy đã **từ chối** một đề xuất cho S trong vòng mời này | Hệ thống chọn ứng viên tiếp theo cho S | Huy **không** được mời lại cho S dù mức ưu tiên cao nhất; đề xuất dành cho **An**. (Tương tự nếu Huy đã để **hết hạn** đề xuất cho S) | BR-10 (f), 17 |
| **AC-02.11** | Slot không còn khả dụng — staff chặn slot đang giữ | AC-02.1 đã xảy ra (S đang giữ cho Huy, hạn 07:15) | (a) Staff **chặn giờ** S lúc 07:05 · (b) Staff **sửa giờ** hoặc **mở lại** S lúc 07:05 | (a) Đề xuất của Huy → **Đã hủy**; Huy thấy thông báo slot không còn khả dụng; **không** có đề xuất cho An; S bị chặn; E-Huy vẫn Đang chờ, giữ vị trí. (b) **Bị từ chối**; đề xuất của Huy vẫn đang chờ, hạn 07:15 | BR-27, 15 |

---

## 2. US-03 — Chuyển sang bệnh nhân tiếp theo khi từ chối hoặc hết hạn

> **Là** nhân viên điều phối, **tôi muốn** khi bệnh nhân được mời từ chối hoặc không phản hồi đúng hạn thì hệ thống tự chuyển sang bệnh nhân phù hợp tiếp theo, **để** slot không bị kẹt chờ một người.

Bối cảnh chung: AC-02.1 đã xảy ra — đề xuất cho **Huy**, gửi **07:00**, hạn **07:15**.

| AC ID | Loại tình huống | Given | When | Then | BR / OQ |
| --- | --- | --- | --- | --- | --- |
| **AC-03.1** | Happy Path — từ chối → người tiếp theo | Bối cảnh chung | Huy **từ chối** lúc 07:05 | Đề xuất của Huy → **Đã từ chối**; E-Huy vẫn **Đang chờ**, giữ nguyên vị trí; ngay sau đó có đề xuất mới cho **An**, hạn **07:20**; S vẫn đang giữ; staff thấy cả hai đề xuất | BR-13, 14, 17 |
| **AC-03.2** | Timeout — không phản hồi | Bối cảnh chung; Huy **không** thao tác gì | Đến **07:15** | Đề xuất của Huy → **Đã hết hạn** mà **không cần ai thao tác**; Huy thấy thông báo "đề xuất đã hết hạn"; E-Huy vẫn Đang chờ; có đề xuất mới cho **An** **trước 07:16** (≤ 1 phút sau hạn) | BR-17, 20, 32 |
| **AC-03.3** | Alternative — người từ chối vẫn được xét slot khác | AC-03.1 đã xảy ra (Huy từ chối S) | Lịch hẹn ở **S2** bị hủy lúc 07:30 | Đề xuất cho S2 dành cho **Huy** (Khẩn, vị trí không đổi) | BR-10 (f), 17 |
| **AC-03.4** | Exception — hết ứng viên | Chỉ có E-Huy và E-An; Huy từ chối, rồi An để hết hạn | Đề xuất của An hết hạn | Không có đề xuất mới; S trở về **còn trống** và đặt thường được; staff thấy ghi nhận "không có ứng viên"; E-Huy, E-An vẫn Đang chờ | BR-17, 19, 20 |
| **AC-03.5** | Slot không còn khả dụng — không đủ thời gian để mời tiếp | S bắt đầu **09:00** (thay vì 10:00); đề xuất cho Huy gửi 06:45, hạn 07:00 | Đề xuất của Huy hết hạn lúc **07:00** (09:00 − 07:00 = 2 giờ, đạt T) **rồi** An từ chối lúc **07:05** | Lúc 07:00: An được mời. Lúc 07:05: **không** mời Nhi (09:00 − 07:05 < 2 giờ); S trở về còn trống; staff thấy "không đủ thời gian" | BR-12, 17 |
| **AC-03.6** | Conflict — người kế tiếp vừa phát sinh trùng lịch | Trong lúc Huy giữ đề xuất, An đặt thường được một lịch **ngày D 10:00–10:30** ở BS Hà | Huy từ chối | An **bị bỏ qua**; đề xuất mới dành cho **Nhi** | BR-10 (e) |
| **AC-03.7** | Alternative — staff rút đề xuất | Bối cảnh chung | Staff **rút** đề xuất của Huy | Đề xuất → **Đã rút**; Huy thấy thông báo "đề xuất bị rút"; có đề xuất mới cho **An**; Huy **không** được mời lại cho S | BR-18, 20, 26 |
| **AC-03.8** | Dữ liệu không hợp lệ — từ chối sai | Bối cảnh chung | (a) **An** gửi từ chối cho đề xuất của Huy · (b) Huy từ chối lúc **07:16** (đã hết hạn) · (c) Huy từ chối một đề xuất **đã từ chối** trước đó | Cả ba đều **bị từ chối**; không có trạng thái nào thay đổi; (a) không làm lộ thông tin gì về đề xuất của Huy | BR-17, 21 |

---

## 3. US-11 — Bệnh nhân chấp nhận đề xuất

> **Là** bệnh nhân được mời, **tôi muốn** chấp nhận đề xuất và chọn hình thức khám, **để** có lịch hẹn ở slot đó.

Bối cảnh chung: AC-02.1 đã xảy ra — đề xuất cho **Huy**, gửi **07:00**, hạn **07:15**.

| AC ID | Loại tình huống | Given | When | Then | BR / OQ |
| --- | --- | --- | --- | --- | --- |
| **AC-11.1** | Happy Path | Bối cảnh chung | Huy **chấp nhận** lúc 07:10, hình thức **online** | Có lịch hẹn của Huy ở S, trạng thái **Chờ xác nhận** (`booked`), hình thức online; đề xuất → **Đã chấp nhận**; E-Huy → **Đã xếp lịch**; S có đúng 1 lịch hoạt động; lịch xuất hiện trong "Lịch của tôi" của Huy; Huy thấy thông báo "đã xếp lịch"; staff thấy "slot đã được lấp"; **BS Tuấn** thấy thông báo slot S được lấp qua danh sách chờ | BR-16, 20, HT-BR-07 |
| **AC-11.2** | Alternative — trực tiếp, rồi staff xác nhận | Bối cảnh chung | Huy chấp nhận với hình thức **in_person**; sau đó staff **xác nhận** lịch | Lịch hẹn in_person ở trạng thái Chờ xác nhận, sau khi staff xác nhận → **Đã xác nhận** (luồng HT-BR-10 không đổi) | BR-16, HT-BR-10 |
| **AC-11.3** | Exception — hình thức không hợp lệ | Bối cảnh chung | Huy chấp nhận với hình thức `"weird"` (hoặc bỏ trống) | **Bị từ chối**; không có lịch hẹn; đề xuất vẫn **đang chờ** với hạn 07:15 (Huy còn chấp nhận lại được) | BR-16 |
| **AC-11.4** | Timeout — chấp nhận sau khi hết hạn | Bối cảnh chung | Huy chấp nhận lúc **07:16** — kể cả khi đề xuất **chưa** được đánh dấu hết hạn | **Bị từ chối**; không có lịch hẹn; đề xuất ở trạng thái **Đã hết hạn**; vòng mời chuyển sang An như AC-03.2 | BR-14, 16, 17 |
| **AC-11.5** | Slot không còn khả dụng — đề xuất đã bị rút | Staff đã **rút** đề xuất của Huy lúc 07:05 | Huy chấp nhận lúc 07:06 | **Bị từ chối**; không có lịch hẹn cho Huy; S tiếp tục vòng mời (đề xuất của An không bị ảnh hưởng) | BR-16, 18 |
| **AC-11.6** | Từ chối rồi đổi ý | Huy đã **từ chối** lúc 07:05 | Huy chấp nhận lúc 07:06 | **Bị từ chối**; đề xuất vẫn Đã từ chối; không có lịch hẹn | BR-16, 17 |
| **AC-11.7** | Conflict — phát sinh trùng lịch trước khi chấp nhận | Sau 07:00, Huy đặt thường một lịch ngày D **10:15–10:45** ở BS Bảo | Huy chấp nhận lúc 07:10 | **Bị từ chối** (trùng giờ); không có lịch hẹn ở S; đề xuất **kết thúc**; E-Huy vẫn Đang chờ, giữ vị trí; có đề xuất mới cho **An** | BR-16 |
| **AC-11.8** | Conflict — chấp nhận trùng lặp / đồng thời | Bối cảnh chung | Hai yêu cầu chấp nhận của Huy được gửi **cùng lúc** | **Đúng một** yêu cầu thành công; S có **đúng 1** lịch hoạt động; yêu cầu còn lại bị từ chối, không tạo lịch thứ hai | BR-13, 16, HT-BR-07, 08 |
| **AC-11.9** | Conflict — chấp nhận cùng lúc với hết hạn | Bối cảnh chung | Huy chấp nhận **đúng 07:15:00** trong khi đề xuất đang được xử lý hết hạn | Kết quả **chỉ một** trong hai: hoặc (lịch hẹn được tạo, đề xuất Đã chấp nhận, **không** có đề xuất cho An) hoặc (không có lịch, đề xuất Đã hết hạn, An được mời) — không bao giờ cả hai | BR-14, 16, 17 |
| **AC-11.10** | Dữ liệu không hợp lệ — người khác chấp nhận | Bối cảnh chung | **An** gửi chấp nhận cho đề xuất của Huy (hoặc cho mã đề xuất không tồn tại) | **Bị từ chối**; không thay đổi gì; không lộ thông tin về đề xuất hay bệnh nhân khác | BR-21 |

---

## 4. Ma trận bao phủ theo yêu cầu WB-2

| Loại tình huống bắt buộc | US-02 | US-03 | US-11 |
| --- | --- | --- | --- |
| Happy Path | AC-02.1 | AC-03.1 | AC-11.1 |
| Alternative Flow | AC-02.2, 02.3, 02.4 | AC-03.3, 03.7 | AC-11.2 |
| Exception | AC-02.5 | AC-03.4 | AC-11.3 |
| Bệnh nhân từ chối | AC-02.10 | AC-03.1 | AC-11.6 |
| Không phản hồi trong thời gian quy định | AC-02.10 | AC-03.2 | AC-11.4, 11.9 |
| Khung giờ không còn khả dụng | AC-02.6, 02.11 | AC-03.5 | AC-11.5 |
| Dữ liệu không hợp lệ | — *(không có đầu vào người dùng)* | AC-03.8 | AC-11.3, 11.10 |
| Conflict | AC-02.7, 02.8, 02.9 | AC-03.6 | AC-11.7, 11.8, 11.9 |

**AC phụ thuộc Open Question:** không còn — OQ-03, OQ-04, OQ-09 đã chốt thành BR-26, BR-27, BR-32 (AC-03.7, AC-02.11, AC-03.2).

---

## 5. Human Checkpoint — Bước 4

| Mục                                                     | Kết quả                                        |
| ------------------------------------------------------- | ---------------------------------------------- |
| Mỗi AC kiểm thử và quan sát được                        | ✅ Human phê duyệt                              |
| Không còn tiêu chí mơ hồ / không đo được                | ✅ Human phê duyệt                              |
| Nhất quán với User Story, Business Rules, Business Goal | ✅ Human phê duyệt                              |
| AC phụ thuộc Open Question đã được đánh dấu             | ✅ Đã đánh dấu, sau đó chốt thành BR-26, 27, 32 |
| Phê duyệt AC trước khi sang Architecture Design         | ✅ Human phê duyệt                              |
