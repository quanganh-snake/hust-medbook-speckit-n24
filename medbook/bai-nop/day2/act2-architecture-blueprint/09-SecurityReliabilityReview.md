# 09 — Security & Reliability Review

> **WB-2 · Activity 2 · Bước 5.1.** AI review thiết kế (03–08) theo 4 góc nhìn. AI phát hiện rủi ro và đề xuất mitigation; **Human xác nhận mức độ, chấp nhận / từ chối rủi ro và chọn biện pháp** (§3). Không đổi Business Rule.

## 1. Top Risk Review — ba tình huống bắt buộc

| Tình huống rủi ro | Tác động | Mitigation đề xuất (đã có trong thiết kế) | Human cần quyết định? |
| --- | --- | --- | :---: |
| **T-1 Hai bệnh nhân chấp nhận cùng một slot gần như đồng thời** | Đặt trùng slot; hai bệnh nhân cùng đến | (1) Chỉ **một** đề xuất `pending` / slot (`one_pending_offer_per_slot`, BR-13) ⇒ người thứ hai không có đề xuất hợp lệ → 404/409. (2) Cùng bệnh nhân gửi hai lần: khóa slot → khóa đề xuất → update có điều kiện `pending → accepted`; request sau thấy `accepted` → 409. (3) Lớp cuối `one_active_appointment_per_slot`. Test đồng thời AC-11.8 | Không |
| **T-2 Thông báo gửi thất bại nhưng offer vẫn đang đếm thời gian** | Bệnh nhân mất cơ hội; slot bị giữ vô ích X phút; chuỗi hết hạn (R-15) | (1) Thông báo in-app ghi **cùng giao dịch** với đề xuất (AD-05) ⇒ không thể có đề xuất mà không có thông báo. (2) Thẻ đề xuất đọc thẳng từ `offers` (API-11), không phụ thuộc thông báo. (3) Rủi ro còn lại — bệnh nhân **không mở ứng dụng**: với mục chờ Khẩn, sweeper báo staff khi đề xuất chờ ≥ X/2 để gọi nhắc (RD-03 = B → BR-33) | **Có — RD-03 = B** |
| **T-3 Bệnh nhân chấp nhận offer sau khi offer đã hết hạn** | Lịch tạo cho đề xuất đã chuyển cho người khác → đặt trùng hoặc bất công | (1) `offerService.accept` kiểm `now() < expires_at` bằng đồng hồ DB, **không** dựa vào việc sweeper đã chạy (AC-11.4). (2) Nếu quá hạn mà còn `pending`: update có điều kiện sang `expired`, commit, 409, phát tín hiệu mời tiếp. (3) Đúng hạn biên với sweeper (AC-11.9): cả hai khóa slot trước, update có điều kiện ⇒ đúng một kết quả | Không |

## 2. Review theo 4 góc nhìn

| ID | Góc nhìn | Rủi ro | Thành phần / luồng | Mức | Mitigation | Human? |
| --- | --- | --- | --- | :---: | --- | :---: |
| S-01 | Security | Xác thực demo giả mạo được: đổi header thành mã người dùng của bệnh nhân khác để chấp nhận / từ chối / xem đề xuất của họ (HT-GAP-12) | API-09…13 | High *(nếu lên thật)* | Kiểm sở hữu ở service không chặn được giả mạo danh tính; chỉ xác thực thật mới chặn | **RD-01** |
| S-02 | Security | Dò mã đề xuất / mục chờ của người khác (IDOR) | API-10, 12, 13 | Medium | Không phải chủ ⇒ 404 giống "không tồn tại"; không trả dữ liệu người khác (AC-11.10) | Không |
| S-03 | Privacy | Lộ mức ưu tiên y tế / vị trí hàng chờ | API-09, 11, 14 | Medium | `MyWaitlistEntry`, `MyOffer` không có `priority`; nội dung thông báo cố định không chứa dữ liệu bệnh nhân khác (BR-21) | Không |
| S-04 | Privacy | Bác sĩ thấy số điện thoại bệnh nhân | API-15 | Low | Bỏ `patientPhone` (BR-31) | Không |
| S-05 | Security | Endpoint mới lộ lỗi PostgreSQL (HT-GAP-06) | Router mới | Medium | Router mới bọc lỗi không có `statusCode` thành `500 "Lỗi máy chủ"`; error handler cũ **không** sửa (C-01) | Không |
| S-06 | Fairness | Staff rút đề xuất liên tục để "nhảy" người được ưu tiên | API-08 | Medium | `withdrawn_by` + **lý do bắt buộc** lưu trong lịch sử (RD-02 = B → BR-34) | **RD-02 = B** |
| C-01 | Concurrency | Deadlock giữa hủy lịch (lịch → slot), chấp nhận (slot → đề xuất), engine (sự kiện → slot), chặn slot (slot → vòng) | Mọi luồng ghi | High | Thứ tự khóa R-07; `slotService` không khóa `slot_events`; hủy lịch chỉ **chèn** dòng mới. Test đồng thời hủy + chấp nhận | Không |
| C-02 | Concurrency | Hai bản ứng dụng chạy hai sweeper | `offerEngine` | Medium | `for update skip locked` + update có điều kiện (DC-06…08) | Không |
| C-03 | Consistency | `updateSlot` kiểm tra rồi ghi không giao dịch (HT-GAP-10) | HT-API-11 | Medium | Chuyển sang giao dịch + khóa slot (Modify) | Không |
| C-04 | Consistency | Slot `booked` có vòng `open` mà không có đề xuất quá lâu (engine chưa chạy) | Vòng mời | Low | Sweeper xử lý mọi vòng `open` không có đề xuất mỗi 15 s | Không |
| F-01 | Failure | Tiến trình sập: slot bị giữ cho tới khi chạy lại; đề xuất quá hạn chưa xử lý | `offerSweeper` | Medium | `tick()` ngay khi khởi động; trạng thái nằm trong DB; log số việc mỗi `tick`; admin xem tồn đọng qua API-20 (RD-04 = B) | **RD-04 = B** |
| F-02 | Failure | Một vòng / sự kiện lỗi lặp (dữ liệu xấu) làm sweeper lỗi mỗi chu kỳ | `offerEngine.tick` | Medium | Mỗi việc một giao dịch + try/catch riêng, ghi log, việc khác vẫn chạy; việc lỗi thử lại chu kỳ sau | Không |
| F-03 | Failure | Tắt engine (`WAITLIST_ENGINE_ENABLED=false`) khi đang có vòng `open` ⇒ slot bị giữ vĩnh viễn | `config`, `offerEngine` | High | Chế độ xả: không giữ / không mời mới; sweeper vẫn hết hạn đề xuất, đóng vòng `stopped`, nhả slot (RD-05 = A) | **RD-05 = A** |
| F-04 | Failure | Giờ bắt đầu slot đã qua trong lúc sập | Vòng mời | Low | Khi chạy lại: hết hạn đề xuất trước, rồi kiểm T ⇒ vòng `insufficient_time`, nhả slot | Không |
| B-01 | Business | Mức Thường chờ rất lâu (R-14) | BR-11 | Medium | Đã chấp nhận ở Activity 1; đo thời gian chờ theo mức sau triển khai | Không |
| B-02 | Business | Chuỗi hết hạn vì bệnh nhân không mở ứng dụng (R-15) | BR-14, 20 | Medium | Xem T-2 / RD-03 | **RD-03** |
| B-03 | Business | Luồng đặt thường vẫn cho trùng giờ, danh sách chờ thì chặn (R-16) | HT-API-12 | Low | Đã chấp nhận; ghi vào bàn giao QA | Không |

## 3. Quyết định Human cho rủi ro

Chi tiết phương án: [`HUMAN-DECISIONS.md`](./HUMAN-DECISIONS.md) §RD.

| ID | Rủi ro | AI khuyến nghị | Quyết định Human |
| --- | --- | :---: | --- |
| RD-01 | S-01 giả mạo danh tính | A | **A** — chấp nhận như hạn chế đã biết của demo; vẫn kiểm sở hữu ở service; ghi vào bàn giao QA |
| RD-02 | S-06 staff rút đề xuất thiếu kiểm soát | B | **B** — bắt buộc lý do khi rút, lưu lịch sử → **BR-34** |
| RD-03 | T-2 / B-02 bệnh nhân không thấy đề xuất | A | **B** *(khác AI)* — đề xuất Khẩn chờ ≥ X/2 ⇒ báo staff một lần để gọi nhắc → **BR-33** |
| RD-04 | F-01 theo dõi tồn đọng khi sập | A | **B** *(khác AI)* — thêm endpoint admin `GET /api/admin/waitlist-health` (API-20) |
| RD-05 | F-03 hành vi khi tắt engine | A | **A** — chế độ xả |

**Hệ quả của hai lựa chọn khác AI** (AI ghi nhận, Human bổ sung lý do nếu cần): RD-03 = B thêm BR-33, một loại thông báo `urgent_offer_pending`, cột `offers.staff_alerted_at` và một việc trong `tick()`; RD-04 = B thêm API-20 cho admin, không đụng hợp đồng `GET /health`.

**Tác động lên requirement (tài liệu trước — Constitution VII):** BR-33, BR-34 được bổ sung vào `wb2/act1-requirement-packages/BusinessRules.md` (Nhóm G) và `spec.md` (FR-025, FR-026, Clarifications 2026-12-03) trước khi đưa vào thiết kế.
