# /speckit-analyze — Specification Analysis Report (lượt 1)

> **Bước 1.2 (HUONG-DAN-ACTIVITY-1).** Chỉ đọc: `spec.md`, `plan.md`, `tasks.md`, `.specify/memory/constitution.md` + `research.md`, `data-model.md`, `contracts/`. Không sửa file nào ở bước này. Ngày 2026-12-03.
> Lệnh Spec Kit chỉ in báo cáo ra hội thoại; file này lưu lại để làm bằng chứng cho `coding-log.md` / `quality-gate.md`.

## Specification Analysis Report

| ID | Category | Severity | Location(s) | Summary | Recommendation |
| --- | --- | :---: | --- | --- | --- |
| A1 | Constitution alignment / Coverage | **HIGH** | tasks.md T004, T015…T051; package.json `test` | `npm test` = `node --test tests/*.test.js` chạy **song song theo file** (mặc định của Node 22). Thêm `tests/waitlist.test.js` và `tests/legacy-rules.test.js` ⇒ 3 file cùng `truncate … restart identity cascade` trên một DB ⇒ dữ liệu của file này bị file kia xóa giữa chừng, có thể deadlock. Vi phạm Constitution I (14 test cũ phải luôn xanh) theo cách không tất định | Thêm task Setup: chạy test tuần tự theo file (`node --test --test-concurrency=1`) — sửa nguyên nhân, không làm yếu test; ghi vào plan.md Technical Context / Testing |
| A2 | Underspecification | **HIGH** | spec.md FR-025 / BR-33; data-model.md `offers.staff_alerted_at`; tasks T036 | "Chờ từ một nửa thời gian phản hồi X" chưa xác định X nào: X hiện tại trong cấu hình (có thể đã đổi — BR-29) hay khoảng trả lời thực của đề xuất (`expires_at − sent_at`, có thể ngắn hơn X khi slot sát giờ — BR-14) | Cần Human chốt trước khi hiện thực T036 (đưa vào Bước 2.2) |
| A3 | Coverage gap | MEDIUM | spec.md FR-022 (BR-23); tasks.md | Không có task test nào khẳng định quy ước múi giờ UTC+7 (HT-GAP-23 là rủi ro đã nêu trong hướng dẫn) | Thêm ca test vào T020: slot tạo theo giờ Việt Nam, kiểm `expires_at` và ngưỡng T tính theo UTC+7 |
| A4 | Underspecification | MEDIUM | quickstart.md §3; tasks T020, T035 | Ngưỡng T phụ thuộc `now()` của DB (không giả lập được). Test cần dữ liệu slot tạo **tương đối với giờ hiện tại theo UTC+7**; dữ liệu mẫu cũ (`current_date`) theo ngày UTC sẽ lệch trong 00:00–07:00 | Ghi vào dev-context: helper test tạo slot bằng `now() at time zone 'Asia/Ho_Chi_Minh' + interval` |
| A5 | Inconsistency | MEDIUM | plan.md Project Structure; tasks T014, T004 | `src/routes/_wrap.js` và `tests/legacy-rules.test.js` xuất hiện trong tasks nhưng không có trong cây thư mục của plan | Bổ sung vào plan.md |
| A6 | Coverage gap | MEDIUM | spec.md SC-003 (≤ 1 phút); tasks | Không có kiểm tra nào ràng buộc `WAITLIST_SWEEP_INTERVAL_MS` < 60 000 | `config.js` từ chối / kẹp giá trị > 60 000; thêm assert trong test cấu hình |
| A7 | Inconsistency | LOW | spec.md User Story 1–8 vs Requirement Package | Đánh số "User Story n" của spec khác mã US-xx của Requirement Package (ví dụ US3 = US-02) | Đã ghi mã gốc trong tiêu đề mỗi story; giữ nguyên, nêu trong dev-context |
| A8 | Underspecification | LOW | contracts/api.md API-14 | Thông báo staff gửi theo vai trò — mọi staff thấy cùng một danh sách (DOQ-02) — đã chốt, chỉ cần đảm bảo truy vấn gộp `recipient_user_id = $1 or recipient_role = $2` | Không cần sửa |
| A9 | Duplication | LOW | tasks T033 vs T029 (AC-11.6) | AC-11.6 xuất hiện ở cả hai task test | Giữ ở T033 (từ chối rồi đổi ý), bỏ khỏi T029 |

**Không có CRITICAL.**

## Coverage Summary (rút gọn)

| Requirement | Có task? | Task IDs |
| --- | :---: | --- |
| FR-001 vai trò | ✅ | T005, T006, T048–T050 |
| FR-002 bác sĩ | ✅ | T048, T050 |
| FR-003 cấu hình | ✅ | T011, T049 |
| FR-004, 005, 006 mục chờ | ✅ | T016, T019, T044 |
| FR-007 kích hoạt | ✅ | T023, T024 |
| FR-008…012, 017 chọn & mời | ✅ | T008, T022 |
| FR-013 giữ slot | ✅ | T023, T024, test T021 |
| FR-014 chấp nhận | ✅ | T031, T032 |
| FR-015 từ chối / hết hạn ≤ 1' | ✅ | T034, T036, T037 |
| FR-016, 026 rút + lý do | ✅ | T045 |
| FR-018 slot đang giữ | ✅ | T024 |
| FR-019 thông báo | ✅ | T010, T027, T028 |
| FR-020 sở hữu | ✅ | T027, T031, T034, T044 |
| FR-021 lịch sử | ✅ | T007, T052 |
| FR-022 múi giờ | ⚠️ | T012 (chưa có test — A3) |
| FR-023 seed | ✅ | T006 |
| FR-024 không phá hợp đồng | ✅ | T004, `tests/api.test.js` (A1) |
| FR-025 báo Khẩn | ⚠️ | T036 (định nghĩa chưa rõ — A2) |

**Constitution Alignment Issues:** A1 (nguyên tắc I — 14 test phải luôn xanh, hiện có nguy cơ không tất định).
**Unmapped Tasks:** không có (T001 phục vụ cổng chất lượng lint; T055 tài liệu).

## Metrics

| Chỉ số | Giá trị |
| --- | ---: |
| Functional Requirements | 26 |
| Tasks | 55 |
| FR có ≥ 1 task | 26 / 26 (100%) |
| Ambiguity | 1 (A2) |
| Duplication | 1 (A9) |
| CRITICAL / HIGH / MEDIUM / LOW | 0 / 2 / 4 / 3 |

## Next Actions

- Không có CRITICAL ⇒ được phép tiếp tục sau khi xử lý HIGH.
- A1: sửa ở Bước 1.3 (tài liệu: plan + tasks).
- A2: cần quyết định của Human ⇒ đưa vào Bước 2.2; T036 không được hiện thực trước khi chốt.
- A3–A6, A9: sửa tài liệu ở Bước 1.3. A7, A8: chỉ ghi nhận.

---

## Lượt 2 — sau Bước 1.3 (chỉ sửa tài liệu)

| Finding | Xử lý | File · mục |
| --- | --- | --- |
| A1 HIGH | Thêm T056 (chạy test tuần tự theo file); plan.md Technical Context → Testing | `tasks.md` Phase 1; `plan.md` Testing |
| A2 HIGH | **Chưa xử lý** — cần quyết định Human ở Bước 2.2; T036 gắn cờ chờ | `tasks.md` T036 |
| A3 MEDIUM | T020 thêm ca FR-022 (UTC+7) | `tasks.md` T020 |
| A4 MEDIUM | plan.md Testing: dữ liệu thời gian tạo tương đối với `now()` theo `Asia/Ho_Chi_Minh` | `plan.md` Testing |
| A5 MEDIUM | Cây thư mục plan thêm `_wrap.js`, `legacy-rules.test.js` | `plan.md` Project Structure |
| A6 MEDIUM | T002: giá trị chu kỳ ngoài (0, 60000] ⇒ 15000 | `tasks.md` T002 |
| A9 LOW | AC-11.6 chỉ còn ở T033 | `tasks.md` T029 |
| A7, A8 LOW | Chỉ ghi nhận | — |

Kết quả lượt 2: CRITICAL 0 · HIGH 1 (A2, chờ Human) · MEDIUM 0 · LOW 2 (ghi nhận). Không thêm quy tắc nghiệp vụ ngoài Clarifications. Không sửa mã nguồn.

**Bước 2.2:** A2 đã được Human chốt (nửa khoảng trả lời thực của đề xuất) → `spec.md` FR-025 + Clarifications Day 3; T036 bỏ cờ chờ. Kết quả cuối: CRITICAL 0 · HIGH 0 · MEDIUM 0 · LOW 2 (ghi nhận).

## Lần 3 — sau `/speckit-converge` (Bước 6.1, 2026-12-03)

**Converge** (đối chiếu `spec.md`, `plan.md`, `tasks.md`, constitution với code tại `f7c6040`): kiểm 26 FR, 5 SC (SC-005 là chỉ số sau triển khai — bỏ qua), 37 AC MVP + AC P2/P3, 8 nguyên tắc. Thêm **Phase 16: Convergence** (T057–T061) vào `tasks.md`:

| ID | Loại | Mức | Nguồn | Xử lý |
| --- | --- | --- | --- | --- |
| T057 | contradicts | MEDIUM | US1/AC3 · `quickstart.md` §2 thêm An vào danh sách chờ, nhưng seed An có lịch Tim mạch ⇒ BR-07 từ chối | **Đã làm** — đổi sang Nam; bước bác sĩ / admin ghi rõ P2/P3 |
| T058 | partial | LOW | `contracts/api.md` lệch code (404 chuyên khoa, 400 status, 5xx chung, HT-API-11 body rỗng) | **Đã làm** |
| T059 | partial | LOW | FR-022 — review CR-06 | TECH DEBT (Human Accept ở Bước 5.1) |
| T060 | partial | LOW | T040 / FR-013 — review CR-05 | TECH DEBT |
| T061 | partial | MEDIUM | FR-014 / BR-28 — review CR-03, cần BA | TECH DEBT |

Ngoài phạm vi MVP (đã có task, không thêm mới): FR-002, 003, 016, 021, 026, FR-006 (Đã rời / Đã gỡ) → T043–T052; T053–T055 polish. Constitution I–VIII: không vi phạm (không có finding CRITICAL).

**Analyze lại** sau T057–T058 (chỉ sửa tài liệu): CRITICAL 0 · HIGH 0 · MEDIUM 0 mở (T061 đã ghi nhận TECH DEBT) · LOW 2 (T059, T060 TECH DEBT). spec ↔ contracts ↔ code nhất quán cho phạm vi MVP.
