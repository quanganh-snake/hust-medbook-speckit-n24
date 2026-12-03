# quality-gate.md — Development Quality Gate

> **Day 3 · Activity 1 · Bước 6.3.** AI tổng hợp bằng chứng và **đề xuất**; Tech Lead quyết định. Bằng chứng chạy mới ngày 2026-12-03 trên commit `9891286` + tài liệu bàn giao. Nguyên tắc: không kết luận "Đạt" khi chưa có bằng chứng.

## 1. Bằng chứng chạy mới

```text
$ DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook_test npm test
# tests 69   # pass 69   # fail 0
$ node --test --test-concurrency=1 tests/api.test.js          # riêng 14 test gốc
# tests 14   # pass 14   # fail 0
$ npm run lint                                                # exit 0
$ git diff main -- package.json
-    "test": "node --test tests/*.test.js"
+    "test": "node --test --test-concurrency=1 tests/*.test.js"    # không thêm dependency
$ git diff main --stat -- tests/api.test.js                   # (rỗng — không sửa)
$ npm run db:migrate ×2 && npm run db:seed ×2                 # exit 0 (Bước 3, Batch 3)
```

## 2. Checklist (7 tiêu chí)

| # | Tiêu chí | Kết quả | Bằng chứng |
| --- | --- | --- | --- |
| 1 | Coding task thực hiện **đúng phạm vi** đã chọn | **Đạt** | Phạm vi MVP T001–T042 + T056 (`task-plan.md` Team decision). `tasks.md`: T001–T042, T056, T057–T058 `[X]`; T043–T055 (P2/P3/polish) chưa đánh dấu, không có code tương ứng (API-05, 06, 08–10, 15–20 trả 404). Phần ngoài kế hoạch đều có lý do ghi ở coding-log (B1-7, B2-6, B3-5) |
| 2 | **BR & AC** liên quan đã hiện thực | **Đạt** | `unit-test-report.md` §3: 37 AC MVP → test, 0 AC MVP thiếu. BR-04…17, 19…24, 27, 28 (lúc chọn ứng viên), 32, 33 có test. Converge (`analyze-report.md` lần 3): không gap HIGH/CRITICAL trong phạm vi |
| 3 | **Unit test** đã chạy và đạt | **Đạt** | 69/69 pass (§1); coverage 93.65 % dòng / 86.73 % nhánh; test đồng thời AC-01.2, 11.8, 11.9; Human Accept kết quả (`unit-test-report.md` §6) |
| 4 | **Code review** đã hoàn thành | **Đạt** | `review-report.md`: 9 vấn đề, Decision điền đủ (Accept ×9); 3 FIX NOW đã sửa + test (CR-01, 02, 07); 6 TECH DEBT chuyển handoff |
| 5 | **Không còn Critical / High** chưa xử lý | **Đạt** | Mục High duy nhất CR-01 đã sửa (test `CR-01: …`). analyze lần 3: CRITICAL 0, HIGH 0 |
| 6 | **Hạn chế, giả định, rủi ro** đã ghi nhận | **Đạt** | `dev-handoff.md` §5 (7 khu vực rủi ro), §6 (TD-1…6, KI-1…2); `unit-test-report.md` §5 (L-1…4); giả định G-1…G-5 trong `dev-context.md` |
| 7 | **Không phá hệ thống hiện có**, tuân thủ ràng buộc kỹ thuật (Constitution I–VIII) | **Đạt — có 1 ngoại lệ cần Human chấp nhận** | 14 test gốc pass, file không đổi; lint 0 lỗi; không dependency mới; SQL tham số; đối chiếu I–VIII ở `review-report.md` §1. **Ngoại lệ E-1:** error handler chung nay trả `Lỗi máy chủ` cho lỗi 5xx của cả 13 endpoint cũ (CR-02) — thay đổi hành vi cũ có chủ đích, chỉ trong tình huống lỗi; đã Human Accept ở Bước 5.1 và ghi trong `contracts/api.md`, `api-specification.md` §5 |

## 3. Tóm tắt đã hoàn thành

- 8 user story P1 (US-01, 05, 02, 10, 11, 12, 03, 04) chạy end-to-end: backend (8 bảng mới, Offer Engine + outbox + sweeper), 6 endpoint mới, 2 endpoint cũ đổi hành vi có kiểm soát, UI staff + bệnh nhân.
- Development Package đủ 8 tệp: `task-plan`, `dev-context`, `coding-log`, `unit-test-report`, `review-report`, `api-specification`, `dev-handoff`, `quality-gate` (+ `analyze-report`).

## 4. Rủi ro còn tồn tại (QA cần biết)

| Rủi ro | Mức | Xử lý |
| --- | --- | --- |
| TD-1 BR-28 lúc chấp nhận chưa được BA xác nhận | Medium | T061 — hỏi BA trước khi phát hành |
| Không có test UI / test sweeper tự động | Low | QA kiểm tay theo `dev-handoff.md` §3, §5 |
| Đa tiến trình chưa kiểm chứng | Low | Triển khai 1 tiến trình (giả định G-5) |
| Tên tệp WB-3 (`development-context.md`, `development-handoff.md`) khác tên theo HUONG-DAN (`dev-context.md`, `dev-handoff.md`) | Low | Nhóm QA dùng bảng liên kết ở `dev-handoff.md` §10 |

## 5. Đề xuất của AI

**PASS — Ready for QA**, kèm ngoại lệ E-1 (5xx chung cho endpoint cũ) và 6 TECH DEBT đã ghi nhận. Không có tiêu chí "Chưa đạt"; không có Critical / High mở.

Nếu Human chọn FAIL, việc cần làm tối thiểu: (1) BA chốt TD-1 và hiện thực T061; (2) thêm test tự động cho sweeper (CR-08); sau đó chạy lại Bước 6.3.

## 6. Final decision (Human)

| Mục | Giá trị |
| --- | --- |
| Quyết định | **PASS — Ready for QA** |
| Người quyết định | Tống Bá Quang Anh — Tech Lead — 2026-12-03 |
| Lý do | Đủ 7 tiêu chí; rủi ro còn lại đã ghi nhận và chuyển QA. |
| Ngoại lệ chấp nhận | E-1 (lỗi 5xx của endpoint cũ trả "Lỗi máy chủ" — CR-02); TECH DEBT TD-1…TD-6 (`dev-handoff.md` §6) |

## 7. Tổng kết Activity 1 (slide "Activity 1 – Summary")

> Câu 1–5: AI soạn từ bằng chứng trong package; câu 6 do nhóm trả lời.

1. **Development Context còn thiếu gì khiến AI ra kết quả sai?** — Context không nói rõ dữ liệu seed: An đã có lịch Tim mạch, nên `quickstart.md` và kịch bản nghiệm thu dùng An làm người chờ, mâu thuẫn BR-07 (converge T057). Context cũng không nói rõ sự kiện "không giữ slot" có được mở vòng khi không có ai chờ hay không. AI tự chọn mở vòng (B1-6), sinh ra CR-01.
2. **Coding Plan ngăn sinh code thừa ở đâu?** — Team decision MVP T001–T042 làm AI không sinh API doctor / admin / withdraw (T043–T052). T056 (`--test-concurrency=1`) được lập trước nên không gặp deadlock giữa các file test như kinh nghiệm §8 của hướng dẫn cảnh báo.
3. **Review phát hiện lỗi mà test không phát hiện?** — CR-01: hủy lịch khi không có người chờ vẫn bị engine giữ slot và gửi thông báo "không có ứng viên". 66 test xanh vì test HT-API-16 chỉ kiểm **trước** `tick()`. CR-02: lộ thông báo PostgreSQL qua endpoint cũ.
4. **Test nào bắt lỗi sớm trước tích hợp?** — `RD-05: drain mode…` bắt `listOpenRoundsForDrain` trả object thay vì id (Batch 3). `AC-02.6 / FR-022` khóa phép tính T theo UTC+7 ngay Batch 1. `AC-11.9` chạy chấp nhận song song engine để giữ bất biến 1 lịch / slot.
5. **Quality Gate có ngăn việc gì không?** — _Human điền sau quyết định ở §6._
6. **Prompt nào phải viết lại nhiều nhất; khung prompt 1.4 còn thiếu mục nào?** — _Nhóm trả lời._
