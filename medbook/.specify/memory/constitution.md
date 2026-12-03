<!--
Sync Impact Report
- Version change: (template) → 1.0.0
- Modified principles: template placeholders → I…VIII (8 nguyên tắc từ context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md)
- Added sections: Ràng buộc kỹ thuật bổ sung; Quy trình phát triển & cổng chất lượng; Governance
- Removed sections: none
- Templates: plan/spec/tasks templates đọc constitution lúc chạy — không cần sửa
- Deferred TODOs: none
-->

# MedBook Constitution

## Core Principles

### I. Không phá hợp đồng đang chạy

16 endpoint hiện có (HT-API-01…16) PHẢI giữ nguyên request, response và mã lỗi đối với mọi trạng thái
dữ liệu đã tồn tại trước khi thay đổi. Thay đổi chỉ được **thêm** endpoint mới. 14 test tích hợp trong
`tests/api.test.js` PHẢI luôn xanh; một phần việc làm đỏ 14 test này coi như chưa xong.
*Lý do:* bản demo dạy học không có môi trường thử riêng; hỏng hệ thống đang chạy là hỏng buổi học.

### II. Không thêm dependency runtime

Chỉ dùng `express` và `pg`. Thêm bất kỳ thư viện runtime hay dịch vụ hạ tầng mới nào (message broker,
cache, scheduler bên ngoài) là thay đổi quyết định kiến trúc, PHẢI có ADR và phê duyệt của con người.
*Lý do:* dự án cam kết chạy bằng một lệnh `docker compose up`, không có bước build.

### III. Kiến trúc phân lớp, không nhảy tầng

Route chỉ nhận/trả HTTP và gọi service; route KHÔNG viết SQL hay chứa luật nghiệp vụ. Service chứa luật
nghiệp vụ và giao dịch; service KHÔNG đụng request/response. Repository chỉ chứa SQL tham số hóa;
repository KHÔNG quyết định mã HTTP. Service KHÔNG gọi service khác — chỉ gọi xuống repository.
*Lý do:* bốn endpoint gọi thẳng repository (HT-GAP-20) là sai lệch đã biết, không phải mẫu.

### IV. SQL thuần, tham số hóa, không ORM

Mọi câu lệnh SQL PHẢI dùng tham số (`$1, $2, …`); nối chuỗi giá trị người dùng vào SQL bị từ chối.
Không ORM, không query builder. *Lý do:* minh bạch cho giảng dạy, tránh tiêm SQL.

### V. Đổi trạng thái đồng thời phải an toàn

Mọi thao tác đổi `slots.status` PHẢI nằm trong một giao dịch, khóa dòng trước khi đọc và ghi. Mọi phép
chuyển trạng thái đơn lẻ khác PHẢI dùng câu lệnh cập nhật có điều kiện (`update … where status = … returning`).
Ràng buộc nghiệp vụ sống còn PHẢI có chỉ mục duy nhất ở cơ sở dữ liệu làm lớp phòng thủ cuối.
*Lý do:* `updateSlot` hiện kiểm tra rồi ghi ở hai lệnh riêng (HT-GAP-10); không lặp lại ở phần mới.

### VI. Không quy tắc nghiệp vụ nào thiếu mã và nguồn quyết định

Mọi quy tắc nghiệp vụ PHẢI có mã ổn định, nguồn quyết định (ai, khi nào) và một thành phần chịu trách
nhiệm duy nhất. Mã chỉ cấp một lần. Thiếu thông tin thì dừng, gắn nhãn "cần xác nhận" và nêu thiếu gì,
vì sao, ai trả lời — không tự đặt ra quy tắc. *Lý do:* thứ tự ưu tiên chọn bệnh nhân là điểm dễ bịa nhất.

### VII. Tài liệu trước, code sau

Phát hiện tài liệu (yêu cầu hoặc thiết kế) sai/thiếu trong lúc viết code PHẢI dừng lại, sửa tài liệu và
qua đúng cổng xác nhận trước, rồi mới sửa code. *Lý do:* tài liệu lệch code làm rà soát tốn gấp đôi.

### VIII. Kiểm thử từ tiêu chí chấp nhận, không từ code

Mỗi tiêu chí chấp nhận PHẢI có ít nhất một ca kiểm thử trỏ về nó. Luồng nào chạm ràng buộc duy nhất ở
cơ sở dữ liệu PHẢI có kiểm thử đồng thời. *Lý do:* 3/16 quy tắc hiện có không có test bảo vệ.

## Ràng buộc kỹ thuật bổ sung

- Ngăn xếp cố định: Node.js 20, Express 4, PostgreSQL 16, HTML/CSS/JS thuần (ES module, không build).
- Xác thực demo cố ý yếu (header `X-Demo-User-Id`) — không thay trong phạm vi bài tập; mọi kiểm tra
  **quyền sở hữu dữ liệu** PHẢI nằm ở tầng service, không dựa vào vai trò hay header.
- Thông báo lỗi PHẢI bằng tiếng Việt, ngắn, không lộ SQL, tên bảng hay dấu vết kỹ thuật (HT-GAP-06).
- Migration và seed PHẢI chạy lại được nhiều lần và KHÔNG ghi đè dữ liệu do người dùng tạo (HT-GAP-01, 02).
- Không giữ trạng thái nghiệp vụ trong bộ nhớ tiến trình; cơ sở dữ liệu là nguồn sự thật duy nhất.

## Quy trình phát triển & cổng chất lượng

- Một phần việc chỉ xong khi: không thêm dependency, 14 test cũ xanh, `npm run lint` sạch, mọi quy tắc
  được giao có vị trí hiện thực và kiểm thử, kiểm tra quyền sở hữu ở service có kiểm thử.
- Mọi quyết định kiến trúc mới được ghi thành ADR trong `doc/adr/` hoặc trong Architecture Blueprint.
- Mọi giả định phát sinh PHẢI được xác nhận hoặc ghi thành câu hỏi mở — không ngầm định.

## Governance

Constitution này có hiệu lực cao hơn mọi tài liệu khác của repo khi có mâu thuẫn về ràng buộc bất biến.
Sửa đổi cần: đề xuất bằng văn bản, lý do, phê duyệt của Tech Lead nhóm, và tăng phiên bản theo semver
(MAJOR: bỏ/định nghĩa lại nguyên tắc; MINOR: thêm nguyên tắc/mục; PATCH: diễn đạt). Mọi plan PHẢI có
mục Constitution Check; vi phạm phải ghi ở Complexity Tracking kèm phương án đơn giản hơn đã bị loại vì sao.

**Version**: 1.0.0 | **Ratified**: 2026-12-03 | **Last Amended**: 2026-12-03
