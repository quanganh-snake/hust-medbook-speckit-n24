# review-report.md — Rà soát mã nguồn (AI-assisted)

> **Day 3 · Activity 1 · Bước 5.1.** Phạm vi: `git diff main...feature/waitlist` (commit `8897eb0`…`e024df9`, ~3 000 dòng thêm). Đầu vào: `unit-test-report.md` (66/66 pass, coverage 93.65 %), constitution v1.0.0 (I–VIII), `dev-context.md`, BR trong `spec.md`. **Không sửa mã ở bước này.** Dòng tham chiếu theo commit `e024df9`.

## 1. Code Quality Report — tóm tắt

| Khía cạnh | Đánh giá | Ghi chú |
| --- | --- | --- |
| Đúng nghiệp vụ (AC) | Tốt | 37 AC MVP có test; 1 lỗi hành vi phát hiện bằng đọc code, test không bắt được (CR-01) |
| Bảo mật | Khá | Không SQL injection, không lộ dữ liệu bệnh nhân khác; còn lộ thông báo lỗi PostgreSQL qua 2 endpoint cũ (CR-02) |
| Đồng thời | Tốt | Thứ tự khóa slot → vòng → đề xuất → mục chờ nhất quán; chỉ mục duy nhất cho BR-06, BR-13, INV-1/2 |
| Bảo trì | Khá | Lặp logic giữ slot (CR-04); hai nguồn đồng hồ (CR-06) |
| Hiệu năng | Tốt | Mọi truy vấn của engine có chỉ mục; batch 20; log mỗi chu kỳ gây nhiễu (CR-07) |
| Quy ước | Tốt | CommonJS, SQL chữ thường, `{data}/{error}`, tiếng Việt; lint 0 lỗi |

### Đối chiếu Constitution I–VIII

| # | Nguyên tắc | Kết quả | Bằng chứng |
| --- | --- | --- | --- |
| I | Không phá 16 endpoint / 14 test | Đạt | `tests/api.test.js` không đổi, 14/14 pass; HT-API-11/16 giữ thông báo cũ (legacy-rules 5/5) — nhưng xem CR-01 |
| II | Chỉ `express` + `pg` | Đạt | `package.json` chỉ đổi script `test` |
| III | route → service → repository; service không gọi service | Đạt | Phối hợp qua `waitlistBus` + bảng `slot_events`; cái giá là CR-04 |
| IV | SQL tham số, không ORM | Đạt | Mọi giá trị qua `$n`; `where` động chỉ ghép hằng (`waitlistRepository.js:36-43`, `appointmentRepository.js:118-136`) |
| V | `slots.status` đổi trong giao dịch có khóa + update có điều kiện + chỉ mục duy nhất | Đạt | `findForUpdateWithContext`, `endOffer … where status='pending'`, `one_pending_offer_*`, `one_open_round_per_slot` |
| VI | BR có ID / nguồn | Đạt | Chú thích BR ở service/repository; ngoại lệ ghi ở coding-log B1-7, B2-6 |
| VII | Tài liệu trước code | Đạt | `data-model.md` sửa trước khi code `slot_events.round_id` (B1-1) |
| VIII | Test từ AC, có test đồng thời | Đạt | AC-01.2, AC-11.8, AC-11.9 đồng thời |

### Câu hỏi bảo mật trọng tâm

| Câu hỏi | Trả lời | Bằng chứng |
| --- | --- | --- |
| SQL injection? | Không phát hiện | Toàn bộ repository dùng `$n`; không ghép input người dùng vào SQL |
| Bệnh nhân A chấp nhận đề xuất của B? | Không được — 404 giống không tồn tại | `offerService.js` `findOwnRef`; test `AC-11.10` |
| Nhiều bệnh nhân cùng nhận một slot? | Không — khóa slot + `one_active_appointment_per_slot` + `one_pending_offer_per_slot` | test `AC-11.8`, `AC-11.9`, `AC-02.9` |
| Sweeper chạy chồng? | Không trong một tiến trình (`running`/`rerun`); nhiều tiến trình an toàn nhờ `skip locked` + khóa dòng + update có điều kiện | `offerEngine.js` `tick()`; `slotEventRepository.claimById` — **chưa test đa tiến trình** `[KHÔNG XÁC MINH ĐƯỢC]` |
| XSS trên UI mới? | Không phát hiện | Mọi giá trị qua `escapeHtml` (`staff.js`, `patient.js`, `main.js` `loadNotifications`) |

## 2. Danh sách vấn đề

| ID | Mức | Loại | `file:line` | Vấn đề | Đề xuất | Phân loại + lý do | Decision |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CR-01 | **High** | Correctness / Constitution I | `src/services/offerEngine.js:74-77` | Hủy lịch **khi không có ai chờ** ghi `slot_events(hold=false)`; engine sau đó vẫn **giữ slot (`booked`) và mở vòng**, rồi kết thúc `no_candidate`. Hệ quả: (a) mỗi lần hủy lịch thường sinh thông báo staff "không có bệnh nhân phù hợp" — nhiễu; (b) trong khoảng engine chạy, bệnh nhân đặt thường slot vừa trống nhận 409 "Khung giờ đã được đặt" — sai lệch HT-API-16 hiện có. Test không bắt được vì `HT-API-16: …keeps the old behaviour` kiểm trước khi `tick()` | Trước khi mở vòng cho sự kiện `hold=false`, kiểm `waitlistRepository.hasWaitingInSpecialization`; không có ⇒ đánh dấu xử lý, không giữ slot, không thông báo. Thêm test: hủy không có người chờ → `tick()` → slot `available`, 0 thông báo `no_candidate` | **FIX NOW** — thay đổi hành vi cũ (I), sinh thông báo sai cho staff | Accept — Tống Bá Quang Anh — 2026-12-03 |
| CR-02 | Medium | Security (C-08) | `server.js:48-52` | Error handler chung trả `error.message` cho lỗi 500. HT-API-11 / HT-API-16 nay chạy thêm code mới (`releaseToWaitlist`, `stopRound`), lỗi CSDL bất ngờ ở đó sẽ lộ thông báo PostgreSQL ra client. (Lỗi gốc HT-GAP-06 có sẵn, nhưng diện tích bị ảnh hưởng tăng) | Ở error handler: `status >= 500` ⇒ trả `"Lỗi máy chủ"`, chỉ log chi tiết. Không ảnh hưởng 4xx. Test: ép lỗi trong repository (stub) ⇒ body không chứa chữ PostgreSQL | **FIX NOW** — constitution "không lộ SQL"; sửa 1 dòng, rủi ro thấp | Accept — Tống Bá Quang Anh — 2026-12-03 |
| CR-03 | Medium | Correctness `[CẦN XÁC NHẬN]` | `src/services/offerService.js:73-84` | `accept` chỉ kiểm trùng giờ (BR-16). Nếu sau khi nhận đề xuất bệnh nhân **tự đặt thường** một lịch khác cùng chuyên khoa, chấp nhận vẫn tạo lịch thứ hai cùng chuyên khoa (BR-07/BR-28 chỉ kiểm khi chọn ứng viên) | Hỏi BA: BR-28 có áp dụng tại thời điểm chấp nhận? Nếu có: kiểm `countActiveInSpecialization` ⇒ `cancelled/entry_closed` + 409 | **TECH DEBT** — spec chưa nói rõ; cần quyết định nghiệp vụ | Accept — Tống Bá Quang Anh — 2026-12-03 |
| CR-04 | Medium | Maintainability | `src/services/appointmentService.js:100-110`, `src/services/slotService.js:79-92` | Logic "có người chờ ⇒ giữ slot + mở vòng + ghi sự kiện" lặp ở 2 service (B2-1, do nguyên tắc III) | Tách `src/domain/slotRelease.js` (chỉ gọi repository) và ghi ngoại lệ trong `plan.md` | **TECH DEBT** — hành vi đúng, có test; refactor không đổi hành vi | Accept — Tống Bá Quang Anh — 2026-12-03 |
| CR-05 | Low | UX | `public/js/views/staff.js:97-103` | Nhãn "Đang giữ cho danh sách chờ" dựa vào đề xuất `pending`; slot có vòng `open` nhưng chưa có đề xuất (≤ 15 s giữa hai lượt) hiển thị "Đã đặt" + nút "Mở lại" (bấm ⇒ 409) | Trả cờ `held` từ `GET /api/slots` hoặc API-07 trả cả vòng mở | **TECH DEBT** — thoáng qua, server từ chối đúng | Accept — Tống Bá Quang Anh — 2026-12-03 |
| CR-06 | Low | Maintainability | `src/services/waitlistService.js:31-33` | "Hôm nay" khi kiểm `preferredTo` dùng đồng hồ Node, engine dùng `now()` CSDL (B1-4) — hai nguồn thời gian | Lấy ngày Việt Nam từ CSDL (`(now() at time zone 'Asia/Ho_Chi_Minh')::date`) | **TECH DEBT** — chỉ lệch khi đồng hồ máy app ≠ DB | Accept — Tống Bá Quang Anh — 2026-12-03 |
| CR-07 | Low | Performance / vận hành | `src/services/offerEngine.js:224` | `console.info` mỗi lượt (15 s) kể cả khi không có việc ⇒ ~5 760 dòng log/ngày | Chỉ log khi có ít nhất một số đếm > 0 | **FIX NOW** — 1 dòng, giảm nhiễu khi demo / QA đọc log | Accept — Tống Bá Quang Anh — 2026-12-03 |
| CR-08 | Low | Test gap | `src/jobs/offerSweeper.js:1-23`, `server.js:59-66` | Sweeper và listener `waitlist:work` không có test tự động (coverage 43 % / 68 %) | Test `start()` → `tick` được gọi, `stop()` xóa interval (dùng `WAITLIST_SWEEP_INTERVAL_MS` nhỏ) | **TECH DEBT** — đã kiểm thủ công (unit-test-report L-2) | Accept — Tống Bá Quang Anh — 2026-12-03 |
| CR-09 | Low | Security / vận hành `[KHÔNG XÁC MINH ĐƯỢC]` | `src/services/offerEngine.js:182-224` | Chưa chạy thử nhiều tiến trình engine song song; tính đúng dựa trên lý luận khóa | Test tích hợp 2 tiến trình hoặc ghi rõ giả định 1 tiến trình (Blueprint A-01) | **TECH DEBT** — triển khai hiện tại 1 tiến trình | Accept — Tống Bá Quang Anh — 2026-12-03 |

## 3. Security Findings

CR-02 (lộ thông báo lỗi CSDL), CR-09 (chưa xác minh đa tiến trình). Không phát hiện: SQL injection, IDOR trên đề xuất, XSS, lộ tên / ưu tiên bệnh nhân khác qua thông báo (test `AC-04.2`, `AC-11.1`).

## 4. Maintainability Issues

CR-04 (lặp logic giữ slot), CR-06 (hai nguồn đồng hồ), CR-08 (thiếu test khởi động).

## 5. Refactoring Suggestions

1. `src/domain/slotRelease.js` dùng chung cho hủy lịch / mở lại slot (CR-04).
2. Một hàm `vietnamToday(client)` ở repository thay cho phép tính trong service (CR-06).
3. Trả cờ `held` trong `slotSelect` (`exists (select 1 from offer_rounds r where r.slot_id = s.id and r.status='open')`) cho UI (CR-05).

## 6. Recommended Actions

| Ưu tiên | Việc | Vấn đề |
| --- | --- | --- |
| 1 | Sửa engine không giữ slot khi không có người chờ + test | CR-01 |
| 2 | Error handler 5xx trả "Lỗi máy chủ" + test | CR-02 |
| 3 | Log engine chỉ khi có việc | CR-07 |
| 4 | Đưa CR-03…CR-06, CR-08, CR-09 vào `dev-handoff.md` mục TECH DEBT | — |

## 7. Điều chưa chắc chắn

- CR-03 phụ thuộc cách hiểu BR-28 — cần BA xác nhận.
- CR-09 chưa có bằng chứng chạy thực tế đa tiến trình.
- Không rà soát CSS (`public/styles.css`) về tương phản màu.

## 8. Trạng thái xử lý

| ID | Decision | Trạng thái | Bằng chứng |
| --- | --- | --- | --- |
| CR-01 | Accept · FIX NOW | **Đã sửa** — `offerEngine.processNextEvent` chỉ mở vòng cho sự kiện `hold=false` khi chuyên khoa có người chờ | Test `CR-01: a cancellation with nobody waiting…` (trước khi sửa: có vòng `no_candidate` + thông báo staff) |
| CR-02 | Accept · FIX NOW | **Đã sửa** — `server.js` error handler: 5xx trả `"Lỗi máy chủ"`, 4xx giữ nguyên | Test `CR-02: unexpected database errors…` (ép lỗi CSDL khi hủy lịch ⇒ 500 chung, lịch không đổi) |
| CR-07 | Accept · FIX NOW | **Đã sửa** — log engine chỉ khi lượt có việc | Test `CR-07: an idle engine tick writes no log line` |
| CR-03, 04, 05, 06, 08, 09 | Accept · TECH DEBT | Chuyển sang `dev-handoff.md` §Known issues | — |

Sau khi sửa: `npm test` **69/69 pass** (14 test gốc không đổi), `npm run lint` 0 lỗi. Không còn vấn đề Critical / High mở.
