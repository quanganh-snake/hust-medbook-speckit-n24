# HUMAN-DECISIONS.md — Quyết định kiến trúc cần Human chốt (Activity 2)

> Mỗi mục: cần chốt gì · vì sao · căn cứ · **3 phương án (⭐ = AI khuyến nghị)** · **D — Khác (Human nhập)**. AI chỉ phân tích và đề xuất; Software Architect của nhóm quyết định.

## Bảng tổng hợp

| ID | Chủ đề | AI khuyến nghị | Quyết định Human | Status |
| --- | --- | :---: | --- | --- |
| AD-01 | Phương án kiến trúc | B | B (2026-12-03) | Answered |
| AD-02 | Biểu diễn slot đang giữ | A | A | Answered |
| AD-03 | Cơ chế xử lý hết hạn | A | A | Answered |
| AD-04 | Liên kết tài khoản bác sĩ | A | A | Answered |
| AD-05 | Lưu thông báo in-app | A | A | Answered |
| AD-06 | Khe thời gian giữa hủy lịch và bắt đầu mời | B | B | Answered |

---

### AD-01 — Phương án kiến trúc
- **Cần chốt:** Chọn A (Inline), B (Outbox + Engine in-process) hay C (Outbox + Worker riêng). Phân tích: [`02`](./02-ArchitectureAlternatives.md), [`03`](./03-ArchitectureDecision.md) §2–3.

| Option | Nội dung |
| --- | --- |
| A | Inline Transactional — 285/500 |
| **B ⭐** | Outbox + Offer Engine trong tiến trình + sweeper — 370/500 |
| C | Outbox + Worker tiến trình riêng — 320/500 |
| D — Khác | _Human nhập:_ |

### AD-02 — Biểu diễn "slot đang giữ" (BR-15)
- **Cần chốt:** Trong lúc có đề xuất đang chờ, `slots.status` là gì.
- **Vì sao:** Quyết định có phải sửa endpoint cũ hay không (C-01, R-05).
- **Căn cứ:** ADR-003 (slot `booked` không lịch = bị chặn); `listAvailable*` lọc `status = 'available'`; `bookAppointment` trả 409 khi khác `available`.

| Option | Nội dung | Ưu | Nhược |
| --- | --- | --- | --- |
| **A ⭐** | Giữ ở `slots.status = 'booked'`; "đang giữ" = có vòng mời mở (bảng vòng mời) | **0 thay đổi** cho HT-API-07, 08, 12; schema `slots` không đổi | Staff phải nhìn bảng vòng mời mới biết slot "đã đặt" là đang giữ; `PUT /api/slots` phải kiểm tra vòng mời (BR-27) |
| B | Thêm trạng thái `held` vào CHECK của `slots` | Ý nghĩa rõ trong dữ liệu | `GET /api/slots` trả giá trị mới → đổi hợp đồng; giao diện staff cũ không hiểu |
| C | Không đổi `slots.status`; mọi truy vấn "còn trống" loại slot có vòng mở bằng join | Trạng thái slot "thật" | Phải sửa SQL của endpoint cũ → rủi ro C-01 |
| D — Khác | _Human nhập:_ | | |

### AD-03 — Cơ chế xử lý hết hạn ≤ 1 phút (BR-32)
- **Căn cứ:** Hệ thống chưa có tác vụ nền (C-11); không được thêm dependency (C-02); không giữ trạng thái trong bộ nhớ (C-06).

| Option | Nội dung | Ưu | Nhược |
| --- | --- | --- | --- |
| **A ⭐** | Sweeper `setInterval` 15 giây trong tiến trình, truy vấn đề xuất quá hạn + sự kiện tồn đọng bằng `for update skip locked`, chuyển trạng thái bằng update có điều kiện; chạy ngay khi khởi động | Không dependency; an toàn khi nhiều bản; tự phục hồi sau khởi động lại | Độ trễ tối đa ~15 giây + thời gian xử lý |
| B | `setTimeout` riêng cho mỗi đề xuất + nạp lại khi khởi động | Đúng giờ hơn | Bộ hẹn giờ là trạng thái trong bộ nhớ; mất khi sập; khó kiểm thử |
| C | Tiện ích `pg_cron` trong PostgreSQL | Không cần tiến trình Node | Đổi image CSDL, logic nghiệp vụ nằm trong SQL — trái C-02, C-03 |
| D — Khác | _Human nhập:_ | | |

### AD-04 — Liên kết tài khoản bác sĩ (BR-01)

| Option | Nội dung | Ưu | Nhược |
| --- | --- | --- | --- |
| **A ⭐** | Cột `users.doctor_id` (FK `doctors`, duy nhất), giống mẫu `patient_id` | Nhất quán với thiết kế hiện có; một truy vấn | Đổi bảng `users` (thêm cột nullable) |
| B | Cột `doctors.user_id` | Không đụng `users` | Ngược mẫu hiện có |
| C | Bảng riêng `doctor_accounts(user_id, doctor_id)` | Không đụng hai bảng cũ | Thêm bảng cho quan hệ 1–1 |
| D — Khác | _Human nhập:_ | | |

### AD-05 — Lưu thông báo in-app (BR-20)

| Option | Nội dung | Ưu | Nhược |
| --- | --- | --- | --- |
| **A ⭐** | Bảng `notifications`, ghi **cùng giao dịch** với thay đổi trạng thái; giao diện đọc khi tải trang và khi có `medbook:reload` | Không mất thông báo; kiểm thử được; đáp ứng tình huống "thông báo lỗi khi offer đang đếm giờ" | Thêm bảng |
| B | Không lưu; suy ra từ lịch sử đề xuất / vòng mời lúc đọc | Ít dữ liệu | Truy vấn phức tạp theo từng vai trò; khó mở rộng |
| C | Đẩy thời gian thực (SSE) kèm lưu bảng | Bệnh nhân thấy ngay | Quản lý kết nối mở; vượt phạm vi demo |
| D — Khác | _Human nhập:_ | | |

### AD-06 — Khe thời gian giữa hủy lịch và bắt đầu mời (I-6)
- **Cần chốt:** Ngay sau khi hủy lịch commit, slot ở trạng thái nào cho đến khi engine chạy.
- **Vì sao:** Nếu slot về `available`, bệnh nhân đặt thường có thể chiếm trước người ưu tiên y tế (P-4).

| Option | Nội dung | Ưu | Nhược |
| --- | --- | --- | --- |
| A | Chấp nhận khe: slot về `available`, engine thấy slot đã bị đặt thì không mở vòng | Không đổi hành vi hủy | Người đặt nhanh thắng người ưu tiên (trái mục tiêu P-4) |
| **B ⭐** | Trong giao dịch hủy / mở lại: nếu **có mục chờ Đang chờ cùng chuyên khoa**, slot giữ `booked` (giữ chỗ chờ engine) và ghi sự kiện; không có thì về `available` như cũ | Không có khe; hành vi cũ không đổi khi không có danh sách chờ (14 test xanh) | Hủy lịch có thêm một truy vấn đếm; engine phải nhả slot nếu cuối cùng không có ứng viên |
| C | Engine chạy đồng bộ ngay sau commit trong cùng request trước khi trả về | Khe chỉ vài mili giây | Vẫn còn khe; request hủy chậm hơn |
| D — Khác | _Human nhập:_ | | |

---

## RD — Quyết định rủi ro (Bước 5.1, [`09`](./09-SecurityReliabilityReview.md))

| ID | Chủ đề | AI khuyến nghị | Quyết định Human | Status |
| --- | --- | :---: | --- | --- |
| RD-01 | Giả mạo danh tính qua header | A | A (2026-12-03) | Answered |
| RD-02 | Kiểm soát việc staff rút đề xuất | B | B | Answered |
| RD-03 | Bệnh nhân không thấy đề xuất kịp | A | **B** *(khác AI)* | Answered |
| RD-04 | Theo dõi tồn đọng khi tiến trình sập | A | **B** *(khác AI)* | Answered |
| RD-05 | Hành vi khi tắt engine | A | A | Answered |

### RD-01 — Giả mạo danh tính (S-01)

| Option | Nội dung | Ưu | Nhược |
| --- | --- | --- | --- |
| **A ⭐** | Chấp nhận như hạn chế đã biết của bản demo (ADR-002); kiểm sở hữu ở service vẫn bắt buộc; ghi vào bàn giao | Không đổi cơ chế xác thực (ngoài phạm vi) | Ai đổi header được đều thao tác thay bệnh nhân |
| B | Thêm mã bí mật ngẫu nhiên cho mỗi đề xuất, chỉ hiển thị cho bệnh nhân, bắt buộc khi chấp nhận / từ chối | Giảm giả mạo cho thao tác quan trọng nhất | Mã vẫn lấy được qua API-11 nếu giả header; thêm phức tạp |
| C | Thay xác thực demo bằng phiên phía máy chủ | Chặn tận gốc | Ngoài phạm vi bài tập (Constitution — ràng buộc bổ sung) |
| D — Khác | _Human nhập:_ | | |

### RD-02 — Staff rút đề xuất (S-06)

| Option | Nội dung | Ưu | Nhược |
| --- | --- | --- | --- |
| A | Chỉ lưu người rút (`withdrawn_by`) | Đơn giản | Không giải trình được vì sao rút |
| **B ⭐** | Bắt buộc **lý do** khi rút; lưu `withdraw_reason`; hiện trong lịch sử (US-08) | Giải trình được, cùng mẫu đổi ưu tiên (BR-05) | Thêm một trường và một kiểm tra |
| C | B + giới hạn mỗi staff tối đa N lần rút / ngày | Chặn lạm dụng | Luật mới cần chốt N; phức tạp |
| D — Khác | _Human nhập:_ | | |

### RD-03 — Bệnh nhân không thấy đề xuất kịp (T-2, B-02)

| Option | Nội dung | Ưu | Nhược |
| --- | --- | --- | --- |
| **A ⭐** | Giữ thiết kế (in-app, X cố định); đo tỉ lệ hết hạn sau triển khai, nếu > 50% thì xem lại D-10 / D-18 | Không đổi BR đã chốt | Chuỗi hết hạn có thể làm chậm lấp slot |
| B | Đề xuất cho mục chờ mức **Khẩn** còn chờ quá nửa X ⇒ thông báo staff để gọi điện nhắc | Bảo vệ ca khẩn | Thêm loại thông báo + việc của sweeper |
| C | Hiển thị số đề xuất đang chờ trên thanh điều hướng ở mọi màn hình bệnh nhân | Tăng khả năng thấy khi đang dùng app | Không giúp khi bệnh nhân không mở app |
| D — Khác | _Human nhập:_ | | |

### RD-04 — Theo dõi tồn đọng khi sập (F-01)

| Option | Nội dung | Ưu | Nhược |
| --- | --- | --- | --- |
| **A ⭐** | Chỉ phục hồi khi khởi động (`tick()` ngay khi chạy); log mỗi lần `tick` có số việc đã xử lý | Không thêm endpoint | Không ai biết đang tồn đọng cho tới khi chạy lại |
| B | A + endpoint admin `GET /api/admin/waitlist-health` (số sự kiện chưa xử lý, đề xuất quá hạn, tuổi việc cũ nhất) | Quan sát được mà không đổi `/health` | Thêm một endpoint |
| C | Mở rộng `GET /health` trả thêm thông tin tồn đọng | Một chỗ kiểm | Đổi hợp đồng HT-API-01 (C-01) |
| D — Khác | _Human nhập:_ | | |

### RD-05 — Tắt engine khi đang có vòng mở (F-03)

| Option | Nội dung | Ưu | Nhược |
| --- | --- | --- | --- |
| **A ⭐** | `WAITLIST_ENGINE_ENABLED=false` ⇒ **chế độ xả**: không giữ slot / không ghi sự kiện mới, không mời mới; sweeper vẫn chạy để hết hạn đề xuất và đóng vòng `open` (`stopped`), nhả slot | Rollback an toàn, không slot nào bị kẹt | Sweeper vẫn chạy khi "tắt" |
| B | Tắt hẳn mọi thứ; vòng `open` giữ nguyên tới khi bật lại | Đơn giản | Slot bị giữ vô thời hạn |
| C | Không có cờ tắt | Ít cấu hình | Không có đường rollback ngoài gỡ code |
| D — Khác | _Human nhập:_ | | |

---

## DOQ — Câu hỏi mở từ Traceability Review (Bước 5.2, [`10`](./10-RequirementTraceability.md))

| ID | Chủ đề | A ⭐ | B | C | Quyết định Human | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DOQ-01 | Thông báo in-app | Không "đã đọc"; 50 mới nhất; không xóa | Cờ "đã đọc" + số chưa đọc | Như A, xóa sau 30 ngày | A (2026-12-03) | Answered |
| DOQ-02 | Người nhận thông báo staff | Theo vai trò — mọi staff | Chỉ staff tạo mục chờ | Staff tạo + mọi staff nếu Khẩn | A | Answered |
| DOQ-03 | Dọn `slot_events` | Không dọn ở demo, ghi nợ kỹ thuật | Xóa sự kiện đã xử lý > 7 ngày | Xóa ngay sau xử lý | A | Answered |
| AC-GAP | 15/18 US chưa có AC chính thức | Bổ sung AC US Must / Should vào `spec.md` trước `/speckit-tasks` | Bổ sung ngay vào `AcceptanceCriteria.md` | Chỉ dùng kịch bản trong `spec.md` | A | Answered |

Phương án D (Khác) cho mỗi mục: _Human nhập_ — không dùng.
