# dev-handoff.md — Bàn giao cho QA

> **Day 3 · Activity 1 · Bước 6.2 (B).** Tài liệu QA đọc đầu tiên. Nhánh `feature/waitlist`, commit gần nhất `9891286` (trước khi thêm tài liệu bàn giao). Tính năng: **Danh sách chờ & tự động lấp khung giờ trống** (`specs/001-waiting-list`).

## 1. Phạm vi

| Đã làm (MVP — T001–T042, T056, T057–T058) | Chưa làm |
| --- | --- |
| Staff thêm bệnh nhân vào danh sách chờ (US-01), đổi mức ưu tiên kèm lý do (US-05), xem danh sách theo thứ tự xét | Gỡ mục chờ, bệnh nhân tự rời, staff rút đề xuất kèm lý do (US-06, 07 — AC-03.7) |
| Hủy lịch / mở lại slot bị chặn ⇒ slot được giữ, hệ thống tự mời người phù hợp nhất (US-02) | Bệnh nhân xem mục chờ của mình (US-13, 14) |
| Bệnh nhân thấy đề xuất + đồng hồ đếm ngược, chấp nhận / từ chối (US-10, 11, 12) | Màn hình bác sĩ (US-15) và admin cấu hình X / T, health (US-17, 18) |
| Hết hạn tự động ≤ 1 phút, mời người kế; hết ứng viên / không đủ thời gian ⇒ trả slot (US-03) | Lịch sử mục chờ qua API (US-08) |
| Staff xem đề xuất đang chờ + thông báo (US-04); cảnh báo Khẩn (BR-33); chế độ xả (RD-05) | Kênh thông báo ngoài ứng dụng (SMS / email) — không trong spec |

Gọi endpoint chưa làm (API-05, 06, 08–10, 15–20) ⇒ `404 Không tìm thấy API`. Tài khoản doctor / admin đăng nhập được nhưng chỉ thấy màn hình "Chưa có giao diện cho vai trò này".

## 2. Cách chạy

```bash
cd medbook
docker compose up db -d                   # PostgreSQL 16 trên localhost:55432
npm ci
npm start                                  # migrate + seed (không ghi đè dữ liệu) → http://localhost:4300
# Test — LUÔN dùng CSDL riêng:
docker compose exec db createdb -U medbook medbook_test   # một lần
DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook_test npm test && npm run lint
```

| Biến môi trường mới | Mặc định | Dùng khi |
| --- | --- | --- |
| `WAITLIST_ENGINE_ENABLED` | `true` | `false` để kiểm chế độ xả |
| `WAITLIST_SWEEP_INTERVAL_MS` | `15000` | Giảm (ví dụ `2000`) để thấy hết hạn nhanh khi test tay |

Mật khẩu mọi tài khoản demo: `demo123`. Danh sách tài khoản: [`api-specification.md` §1](./api-specification.md#tài-khoản-demo-mật-khẩu-demo123).

> ⚠️ **Không dùng `an@medbook.local` làm người chờ Tim mạch**: seed có lịch `booked` Tim mạch của An ⇒ BR-07 từ chối ("Bệnh nhân đang có lịch hẹn ở chuyên khoa này"). Kịch bản nghiệm thu trong `HUONG-DAN-ACTIVITY-1.md` §6 dùng An — hãy thay bằng Nam hoặc Huy (hoặc hủy lịch của An trước).

## 3. Dựng nhanh tình huống "slot trống → đề xuất xuất hiện"

**Qua giao diện (≈ 1 phút)** — đã chạy thử thành công ngày 2026-12-03:

1. `mai.staff@` → panel **Danh sách chờ** → Bệnh nhân **Đỗ Hoàng Nam**, Chuyên khoa **Tim mạch**, mức **Cao** → *Thêm*. (Thêm **Lê Quang Huy** mức **Khẩn** nếu muốn kiểm thứ tự.)
2. Panel **Lịch làm việc** → thêm slot **BS. Hoàng Anh Tuấn**, **ngày mai** 10:00–10:30 → bấm **Chặn giờ** → bấm **Mở lại**. (Hoặc: `linh@` đặt slot đó rồi hủy.)
3. Slot hiện "Đang giữ cho danh sách chờ"; panel **Đề xuất đang chờ** có 1 dòng (bấm *Tải lại* nếu cần).
4. Đăng xuất → `huy@` (nếu có) hoặc `nam@` → thẻ đề xuất có đếm ngược 15:00 → **Chấp nhận** → "Lịch của tôi" có lịch *Chờ xác nhận*.

**Qua SQL (cho ca thời gian)** — trên CSDL đang chạy:

```sql
-- Làm đề xuất quá hạn ngay (sweeper xử lý ≤ 15 s):
update offers set expires_at = now() - interval '1 second' where status = 'pending';
-- Đẩy đề xuất Khẩn qua nửa khoảng trả lời để thấy cảnh báo staff:
update offers set sent_at = now() - interval '8 minutes', expires_at = now() + interval '7 minutes' where status = 'pending';
-- Slot sát giờ (< 2 giờ) để kiểm "không đủ thời gian": tạo slot hôm nay, giờ bắt đầu = giờ VN hiện tại + 60 phút.
```

## 4. Kết quả kiểm thử

| Mục | Kết quả | Chi tiết |
| --- | --- | --- |
| `npm test` | **69/69 pass** (14 cũ không sửa + 5 legacy + 50 waitlist) | [`unit-test-report.md`](./unit-test-report.md) — ma trận 37 AC MVP → test |
| Coverage | 93.65 % dòng · 86.73 % nhánh | Thấp ở code khởi động (sweeper, listener) |
| Đồng thời | AC-01.2 (3 request), AC-11.8 (3 request), AC-11.9 (chấp nhận sát hạn ‖ engine, lặp 5 lần) | Bất biến: ≤ 1 lịch hoạt động / slot |
| `npm run lint` | 0 lỗi | |
| Migrate / seed ×2 | Không lỗi, không ghi đè | FR-023 |
| UI | Smoke tay trên trình duyệt (staff → patient → accept) | `coding-log.md` Batch 3 |

## 5. Khu vực rủi ro — cần QA kiểm kỹ

| # | Khu vực | Vì sao | Gợi ý ca kiểm |
| --- | --- | --- | --- |
| R-1 | **Múi giờ** (HT-GAP-23) | Slot lưu `date` + `time` không múi giờ; server chạy UTC; T, hạn trả lời, "hôm nay" tính theo UTC+7 | Slot hôm nay lúc giờ VN + 90 phút (không mời) vs + 150 phút (mời); kiểm gần nửa đêm VN (17:00 UTC) |
| R-2 | **Đồng thời** | Chấp nhận ‖ hết hạn, hai tab cùng chấp nhận, hủy lịch ‖ đặt thường | Hai tab trình duyệt bấm *Chấp nhận* cùng lúc; đặt thường slot vừa hủy |
| R-3 | **Hành vi endpoint cũ** | HT-API-16 / 11 đã đổi (giữ slot) | Hủy lịch **không** có ai chờ ⇒ slot đặt lại được ngay; chặn / mở lại / đổi giờ slot đang giữ |
| R-4 | **Quyền riêng tư** (BR-21) | Bệnh nhân không được thấy dữ liệu người khác | Chấp nhận / từ chối id đề xuất của người khác ⇒ 404; thông báo không có tên người khác |
| R-5 | **Sweeper** | Không có test tự động cho `start()` (TD-5) | Để server chạy, ép quá hạn bằng SQL §3, chờ ≤ 15 s ⇒ người kế nhận đề xuất |
| R-6 | **UI** | Không có test UI tự động | Đồng hồ đếm ngược về 0 ⇒ nút bị khóa; đăng xuất giữa chừng; F5 |
| R-7 | **Chế độ xả** | Chỉ test ở mức service | `WAITLIST_ENGINE_ENABLED=false npm start`: hủy lịch ⇒ slot trống ngay, không đề xuất mới |

## 6. Vấn đề đã biết & TECH DEBT

| ID | Mô tả | Nguồn | Task |
| --- | --- | --- | --- |
| TD-1 | Chấp nhận đề xuất không kiểm bệnh nhân đã tự đặt lịch khác **cùng chuyên khoa** sau khi được mời (BR-28 lúc chấp nhận) — **cần BA xác nhận** | review CR-03 | T061 |
| TD-2 | Logic "giữ slot" lặp ở `appointmentService` và `slotService` | CR-04 | — |
| TD-3 | Nhãn "Đang giữ cho danh sách chờ" chỉ hiện khi đã có đề xuất `pending`; ≤ 15 s giữa hai lượt có thể hiện "Đã đặt" + nút *Mở lại* (bấm ⇒ 409 đúng) | CR-05 | T060 |
| TD-4 | "Hôm nay" khi kiểm `preferredTo` lấy theo đồng hồ Node, engine dùng đồng hồ CSDL | CR-06 | T059 |
| TD-5 | Sweeper `start/stop` và listener `waitlist:work` không có test tự động | CR-08 | — |
| TD-6 | Chưa kiểm chứng nhiều tiến trình engine song song (thiết kế an toàn nhờ `skip locked`, chưa chạy thử) | CR-09 | — |
| KI-1 | UI không tự làm mới: staff / bệnh nhân bấm *Tải lại* để thấy đề xuất mới (quyết định B3-4) | coding-log | — |
| KI-2 | AC-11.9 là test không tất định (kiểm bất biến của cả hai kết quả) | unit-test-report L-1 | — |

## 7. Tệp đã thay đổi (so với `main`)

| Nhóm | Tệp |
| --- | --- |
| Mới — backend | `src/config.js`, `src/events/waitlistBus.js`, `src/jobs/offerSweeper.js`, `src/utils/notificationTemplates.js`, `src/services/{waitlistService,offerEngine,offerService,notificationService}.js`, `src/repositories/{waitlist,offer,slotEvent,notification,settings,patient}Repository.js`, `src/routes/{_wrap,waitlist.routes,offers.routes,notifications.routes}.js` |
| Sửa — backend | `server.js` (router, listener, sweeper, 5xx chung), `src/db/{migrate,seed,pool}.js`, `src/services/{appointmentService,slotService}.js`, `src/repositories/{slot,appointment,doctor}Repository.js` |
| Frontend | `public/index.html`, `public/styles.css`, `public/js/{main,state}.js`, `public/js/views/{staff,patient}.js` |
| Test | `tests/helpers.js`, `tests/legacy-rules.test.js`, `tests/waitlist.test.js`; `package.json` script `test` (`--test-concurrency=1`) · **`tests/api.test.js` không đổi** |
| Cấu hình | `.eslintrc.json` (khôi phục để `npm run lint` chạy được) |
| Tài liệu | `specs/001-waiting-list/*` (spec, plan, tasks, data-model, contracts, quickstart, checklists) |

CSDL: 8 bảng mới (`waitlist_entries`, `priority_changes`, `offer_rounds`, `slot_events`, `offers`, `notifications`, `waitlist_settings`, `settings_changes`), `users.role` thêm `doctor` / `admin`, `users.doctor_id`. Không đổi `slots` / `appointments` (slot đang giữ = `slots.status='booked'` + vòng `open`).

## 8. Quyết định quan trọng (Human đã duyệt)

| Quyết định | Nội dung | Nguồn |
| --- | --- | --- |
| AD-01 B | Outbox `slot_events` + Offer Engine trong tiến trình + sweeper 15 s | Blueprint Day 2 |
| AD-06 B | Hủy lịch có người chờ ⇒ giữ slot **ngay trong giao dịch hủy** (không có khe để đặt thường chen vào) | Blueprint Day 2 |
| CHK004 / 005 / 009 | Chạm mép giờ không tính trùng · loại người đã từ chối **trong vòng hiện tại** · ngưỡng Khẩn = nửa khoảng trả lời **thực** | Bước 2.2 |
| Scope | MVP T001–T042 + T056 | `task-plan.md` |
| B1–B3, CR | 21 quyết định khi code + 9 mục review | `coding-log.md`, `review-report.md` |

## 9. AI đã làm đúng / sai

| Đúng | Sai / cần người sửa |
| --- | --- |
| Phát hiện mâu thuẫn tài liệu (`offer_rounds.event_id` vs research R-06) và **sửa tài liệu trước code** (Constitution VII) | Lần đầu để engine mở vòng cả khi không có ai chờ ⇒ thông báo sai + slot bị khóa tạm (CR-01) — **66 test không bắt được**, review đọc code mới thấy |
| Sinh test đồng thời theo AC (AC-11.8, 11.9) và test múi giờ (FR-022) ngay từ Batch 1 | `listOpenRoundsForDrain` trả object thay vì id ⇒ chế độ xả không chạy; test RD-05 bắt được |
| Giữ nguyên 14 test cũ, khóa thêm luật cũ (legacy-rules) trước khi sửa luồng cũ | `quickstart.md` Day 2 dùng An làm người chờ, mâu thuẫn seed + BR-07 (converge T057 sửa) |
| | Batch event ban đầu dừng cả lượt khi một sự kiện lỗi (sửa B3-1) |

## 10. Development Package

| # | Tệp | Nội dung |
| --- | --- | --- |
| 1 | [`task-plan.md`](./task-plan.md) | Kế hoạch, phạm vi, Team decision |
| 2 | [`dev-context.md`](./dev-context.md) | Ngữ cảnh phát triển, chiến lược đã duyệt |
| 3 | [`coding-log.md`](./coding-log.md) | Nhật ký 3 batch + Fixes from review |
| 4 | [`unit-test-report.md`](./unit-test-report.md) | AC → test, coverage |
| 5 | [`review-report.md`](./review-report.md) | 9 vấn đề, Decision, trạng thái sửa |
| 6 | [`api-specification.md`](./api-specification.md) | Đặc tả API từ code |
| 7 | [`quality-gate.md`](./quality-gate.md) | Đánh giá Quality Gate |
| — | [`analyze-report.md`](./analyze-report.md) | `/speckit-analyze` 3 lần + converge |
