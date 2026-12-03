# Kế hoạch slide — Day 3 · Activity 1 (Development)

> Bản kế hoạch, chưa phải slide. Căn cứ nội dung: WB-3 §Deliverables Activity 1 (5 phút, 5 mục), `HUONG-DAN-ACTIVITY-1.md` §1 (6 bước Input → Output) và §7 (6 câu tổng kết), Development Package trong `bai-nop/day3/activity1-dev/`. Input của Day 3 lấy từ `bai-nop/day2/act1-requirement-package/` (Requirement Package) và `bai-nop/day2/act2-architecture-blueprint/` (Architecture Blueprint). Yêu cầu riêng: nói rõ **Input**, **Output**, **bản chạy demo** và **các thay đổi trong code**.

## 1. Yêu cầu → slide

| Yêu cầu | Nguồn | Slide |
| --- | --- | --- |
| **Input: Requirement Package** (Day 2 · Activity 1) | Yêu cầu riêng, HUONG-DAN §1 | S3 |
| **Input: Architecture Blueprint** (Day 2 · Activity 2) | Yêu cầu riêng, WB-3 Bước 1 "Input" | S4 |
| Input được Spec Kit hóa + truy vết đến code / test | WB-3 Bước 1, HUONG-DAN §1.1 | S5 |
| Task thực hiện: phân rã User Story thành task, nhóm chọn task nào | WB-3 Deliverable 1 | S2, S7 |
| Input / Output của từng bước Day 3 | HUONG-DAN §1.1, yêu cầu riêng | S6, S8 |
| Implementation Summary: file / component tạo mới, thay đổi | WB-3 Deliverable 2 | S9–S12 |
| Bản chạy demo | Yêu cầu riêng, HUONG-DAN §6 | S13 + kịch bản demo §4 |
| Verification: Unit Test và Code Review phát hiện gì | WB-3 Deliverable 3 | S14, S15 |
| Human–AI Collaboration | WB-3 Deliverable 4 | S16 |
| Quality Gate Decision và lý do | WB-3 Deliverable 5 | S17 |
| Tổng kết 6 câu | HUONG-DAN §7 | S18 |

## 2. Cấu trúc slide (18 slide chính, 5 phần, phụ lục)

Thời gian dưới đây tính cho bản **10 phút**. Bản 5 phút (WB-3) chỉ dùng các slide có dấu ★.

### Phần 0 — Mở đầu

| # | Tiêu đề | Nội dung chính | Hình / bằng chứng | Nguồn | Thời gian |
| --- | --- | --- | --- | --- | --- |
| S1 ★ | Trang bìa | MedBook · Danh sách chờ & tự động lấp khung giờ trống · Day 3 Activity 1 · Nhóm 24, 3 thành viên, ngày | — | — | 0:10 |
| S2 ★ | Bài toán & hành trình 3 bước | Vấn đề: slot bị hủy thì trống, staff gọi tay (P-1); người cần khám gấp không được ưu tiên (P-4). Hành trình: **Requirement Package → Architecture Blueprint → Development Package**. Phạm vi MVP: 8 User Story P1 | Dải 3 ô (Day 2 Act 1 → Day 2 Act 2 → Day 3 Act 1), ô Day 3 tô đậm | `BusinessProblem.md`, `task-plan.md` | 0:30 |

### Phần 1 — INPUT từ Day 2

| # | Tiêu đề | Nội dung chính | Hình / bằng chứng | Nguồn | Thời gian |
| --- | --- | --- | --- | --- | --- |
| S3 | **Input 1 — Requirement Package** | 7 tệp: Business Problem (mục tiêu G-1…4, pain point P-1, P-4) → 26 câu hỏi làm rõ → **34 BR** → **18 User Story** → **29 AC** (Given–When–Then) → Review **23 vấn đề** → Backlog MoSCoW (**Must: 8 US**). **35 quyết định Human** (26 D + 9 OQ), 2 lần Human chọn khác AI (D-01 thêm vai trò doctor/admin; US-05 từ Should lên Must). Chốt các thông số: X = 15 phút, T = 2 giờ, thông báo trong ứng dụng, không đổi lịch | Phễu: Problem → Q → BR → US → AC → Backlog, kèm số lượng từng tầng | `act1-requirement-package/README.md` | 0:45 |
| S4 | **Input 2 — Architecture Blueprint** | Impact Analysis: 13/16 endpoint giữ nguyên; sửa `cancelAppointment`, `updateSlot`, `users`; 7 rủi ro tích hợp I-1…7 (thứ tự khóa, `updateSlot` không giao dịch, chưa có tác vụ nền). **3 phương án:** A 285 · **B 370** · C 320 điểm → **AD-01 = B**: Outbox `slot_events` + Offer Engine trong tiến trình + sweeper 15 s. AD-02…06 (slot giữ = `booked` + vòng `open`; giữ slot ngay trong giao dịch hủy…). Rủi ro RD-01…05 (cảnh báo Khẩn BR-33, rút đề xuất cần lý do BR-34, chế độ xả). Data model 8 entity, 20 API, state machine | Biểu đồ cột 3 phương án + sơ đồ kiến trúc B (mermaid trong README Blueprint) | `act2-architecture-blueprint/README.md`, `03-ArchitectureDecision.md` | 0:45 |
| S5 ★ | Từ Day 2 → Spec Kit → code (truy vết) | Hai package được Spec Kit hóa: `constitution.md` (I–VIII), `spec.md` (26 FR, AC), `plan.md` + `research.md`, `data-model.md`, `contracts/api.md`, `events.md`. **Một chuỗi truy vết ví dụ:** D-10 (X = 15') → **BR-14** → US-02 / **AC-02.1** → Blueprint `06`/`07` → **FR-012** → **T022** → `offerRepository.createOffer` (`least(now()+X, slot_start_at)`) → test `AC-02.1 … 15 minute window` ✅. Day 3 bổ sung khi dùng Input: thêm AC cho 5 US Must còn thiếu (AC-GAP); sửa data-model (`event_id` → `round_id`, B1-1) | Chuỗi ô ngang có mũi tên; mỗi ô ghi tên file | `spec.md`, `10-RequirementTraceability.md`, code, test | 0:40 |

### Phần 2 — QUY TRÌNH Day 3: Input → Output

| # | Tiêu đề | Nội dung chính | Hình / bằng chứng | Nguồn | Thời gian |
| --- | --- | --- | --- | --- | --- |
| S6 | 6 bước: Input → AI → Output → Human | Bảng 6 hàng: Bước · Input (file cụ thể) · Lệnh (`/speckit-tasks`, `/speckit-analyze`, `/speckit-implement`, `/speckit-converge`, prompt) · Output · Human quyết định gì | Bảng 6 hàng, cột Human có biểu tượng 👤 | HUONG-DAN §1.1, các file output | 0:40 |
| S7 ★ | Phân rã task & task được chọn | `/speckit-tasks`: 56 task (T001–T056), 15 phase. `/speckit-analyze`: 0 CRITICAL, 2 HIGH, cả hai đã sửa. **Team decision:** T001–T042 + T056 (43 task), 3 batch. Converge thêm T057–T061 | Bảng 3 batch: task, nội dung, commit | `task-plan.md`, `analyze-report.md` | 0:30 |
| S8 ★ | **Output** — Development Package | 8 tệp + `analyze-report.md`; mỗi tệp 1 dòng nội dung + chữ ký Human + commit | Bảng 9 dòng ✅ | `dev-handoff.md` §10 | 0:30 |

### Phần 3 — THAY ĐỔI TRONG CODE

| # | Tiêu đề | Nội dung chính | Hình / bằng chứng | Nguồn | Thời gian |
| --- | --- | --- | --- | --- | --- |
| S9 ★ | Thay đổi code — tổng quan | 36 tệp, **+3 268 / −47** dòng: `src` +1 756 (26 tệp), `public` +425 (6), `tests` +1 070 (3). CSDL: 8 bảng mới, `users` thêm vai trò doctor/admin. `package.json` chỉ đổi script test, **không thêm dependency** | Biểu đồ cột theo thư mục; danh sách tệp mới / sửa | `git diff --stat main..HEAD` | 0:35 |
| S10 | Blueprint → code thực tế | Sơ đồ thành phần Blueprint (`04-ComponentDesign.md`) đặt cạnh tệp thật: route → service → repository; `slot_events`, `offerEngine`, `waitlistBus`, `offerSweeper`. Đánh dấu: **đúng thiết kế** (AD-01…06, RD-03, RD-05), **lệch có lý do** (B1-1 `round_id`; CR-01 làm rõ AD-06), **chưa làm** (API-20 / RD-04, thuộc P3) | Sơ đồ tô màu mới / sửa / giữ nguyên + 3 nhãn đúng / lệch / chưa làm | `04-ComponentDesign.md`, code | 0:30 |
| S11 ★ | Luồng chính end-to-end | Hủy lịch → giữ slot + mở vòng + ghi sự kiện (một giao dịch) → engine chọn ứng viên (BR-10, 11) → đề xuất 15 phút → chấp nhận (khóa slot → khóa đề xuất) / từ chối / hết hạn → mời người kế | Sequence diagram 5 actor | `05-InteractionFlow.md`, `offerEngine.js`, `offerService.js` | 0:40 |
| S12 | Endpoint cũ đổi hành vi (before / after) | HT-API-16 `cancelAppointment` + `releaseToWaitlist`; HT-API-11 `updateSlot` chạy trong giao dịch + khóa slot, trả 409 khi slot đang giữ. Response và thông báo lỗi cũ giữ nguyên | 2 đoạn code ≤ 12 dòng | `appointmentService.js:59-110`, `slotService.js:41-111` | 0:30 |

### Phần 4 — DEMO

| # | Tiêu đề | Nội dung chính | Hình / bằng chứng | Nguồn | Thời gian |
| --- | --- | --- | --- | --- | --- |
| S13 ★ | **Demo** | Chạy trực tiếp theo kịch bản §4; dự phòng bằng ảnh chụp | 5 ảnh dự phòng (bảng §5) | `dev-handoff.md` §3 | 1:45 |
| S13a, S13b | Ảnh dự phòng ① nhân viên · ② bệnh nhân | Chỉ chiếu khi demo trực tiếp lỗi | 8 ảnh chụp thật (`assets/`) | — | — |

### Phần 5 — KIỂM CHỨNG & QUYẾT ĐỊNH

| # | Tiêu đề | Nội dung chính | Hình / bằng chứng | Nguồn | Thời gian |
| --- | --- | --- | --- | --- | --- |
| S14 ★ | Unit test | **69/69 pass** (14 gốc + 5 luật cũ + 50 mới); 37 AC MVP đều có test (AC lấy từ Requirement Package); coverage 93.65 % / 86.73 %; test đồng thời AC-01.2, 11.8, 11.9 | Bảng số liệu | `unit-test-report.md` | 0:35 |
| S15 ★ | Code review | 9 vấn đề (1 High, 3 Medium, 5 Low); 3 FIX NOW đã sửa kèm test; 6 TECH DEBT. **CR-01:** 66 test đều xanh nhưng review vẫn tìm ra lỗi | Bảng thu gọn + khung CR-01 | `review-report.md` | 0:40 |
| S16 ★ | Human–AI Collaboration | Thống kê quyết định Human qua 3 package: Requirement 35 · Blueprint 15 + 5 checkpoint · Day 3: Team decision, 3 CHK, 21 quyết định B1–B3, 9 CR, Gate. AI làm tốt / AI sai và ai phát hiện | Hai cột + bảng đếm quyết định | 3 package | 0:35 |
| S17 ★ | Quality Gate | 7 tiêu chí đều Đạt → **PASS — Ready for QA**; ngoại lệ E-1; TD-1…6 chuyển QA; tag `day3-activity1-done` | Bảng 7 dòng ✅ | `quality-gate.md` | 0:30 |
| S18 | Tổng kết & bài học | 6 câu HUONG-DAN §7 (nháp câu 5–6 ở §8) | Bullet ngắn | `quality-gate.md` §7 | 0:30 |
| A1–A7 | Phụ lục | A1 Requirement Package: danh sách 34 BR · A2 Blueprint: 6 AD + 5 RD và trạng thái hiện thực · A3 API mới + mã lỗi · A4 ma trận AC → test · A5 TECH DEBT · A6 lịch sử commit (Day 2 + Day 3) · A7 lệnh chạy / tài khoản demo | Bảng | Các package, `git log` | — |

**Thời gian:** S1–S18 khoảng **11:20**. **Để vừa 10 phút:** chuyển S10 và S12 xuống phụ lục (−1:00) và rút demo còn 1:30, còn khoảng **10:05**.
**Bản 5 phút:** 12 slide ★, mỗi slide khoảng 20 giây, demo 1:30 (hoặc dùng ảnh), tổng khoảng 5:10. Ở bản này, S5 gánh cả hai Input của Day 2 (S3, S4 chuyển xuống phụ lục).

## 3. Thông điệp chính (người nghe cần nhớ 3 điều)

1. **Code được dẫn dắt từ yêu cầu:** mọi dòng code mới truy được về BR / AC (Requirement Package) và quyết định kiến trúc (Blueprint), sau đó được khóa lại bằng test.
2. **Không làm hỏng hệ thống cũ:** 14 test gốc không bị sửa và vẫn pass, không thêm dependency, hai endpoint cũ chỉ đổi hành vi khi có người trong danh sách chờ.
3. **Con người kiểm soát ở mọi bước:** hơn 50 quyết định Human qua 3 package; review của con người bắt được lỗi mà test bỏ sót (CR-01).

## 4. Kịch bản demo (≈ 2 phút)

**Chuẩn bị trước buổi (T−10 phút):**

```bash
cd medbook && docker compose up db -d
DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook_test node -e \
  "require('./server').migrateAndSeed({reset:true}).then(()=>process.exit(0))"   # dữ liệu sạch
DATABASE_URL=postgres://medbook:medbook@localhost:55432/medbook_test npm start    # http://localhost:4300
```

Mở sẵn 2 cửa sổ trình duyệt: cửa sổ A là staff, cửa sổ B ẩn danh là bệnh nhân. Không dùng `an@` vì An đã có lịch Tim mạch nên BR-07 sẽ chặn.

| Bước | Ai | Thao tác | Điều cần chỉ cho người xem | BR / AC |
| --- | --- | --- | --- | --- |
| 1 | `mai.staff@` (A) | Danh sách chờ → thêm **Lê Quang Huy**, Tim mạch, **Khẩn**; thêm **Đỗ Hoàng Nam**, Tim mạch, **Cao** | Bảng thứ tự xét: Huy đứng trước | AC-01.1, AC-09.2 |
| 2 | staff (A) | Lịch làm việc → chọn ngày mai → thêm slot BS Hoàng Anh Tuấn 10:00–10:30 → **Chặn giờ** → **Mở lại** | Slot hiện "Đang giữ cho danh sách chờ"; panel Đề xuất có 1 dòng cho Huy | AC-02.4, AC-02.1 |
| 3 | `huy@` (B) | Đăng nhập | Thẻ đề xuất có đồng hồ đếm ngược 15:00 và thông báo "Có khung giờ trống cho bạn…"; không hiển thị vị trí hàng chờ | AC-10.1 |
| 4 | Huy (B) | **Từ chối** → đăng xuất → `nam@` | Nam nhận đề xuất ngay; Huy vẫn giữ vị trí trong danh sách | AC-12.1 |
| 5 | Nam (B) | Chọn Online → **Chấp nhận** | "Lịch của tôi" có lịch *Chờ xác nhận*; A (Tải lại) có thông báo "đã được lấp" | AC-11.1, AC-04.2 |
| 6 (tùy chọn) | Terminal | `npm test` (khoảng 5 s) | `# pass 69 # fail 0` | — |

**Dự phòng:** nếu demo trực tiếp lỗi (Docker, mạng), chuyển sang 5 ảnh chụp ở §5 hoặc video ghi sẵn. Điểm rủi ro: bước 2 cần slot của **ngày mai** để không vướng ngưỡng T = 2 giờ.

## 5. Tài sản cần chuẩn bị

| Tài sản | Cách làm | Dùng ở |
| --- | --- | --- |
| Ảnh 1: form + bảng danh sách chờ (staff) | Chụp trình duyệt trên `medbook_test`, chạy theo kịch bản §4 | S13 |
| Ảnh 2: slot "Đang giữ cho danh sách chờ" + panel Đề xuất đang chờ | như trên | S13 |
| Ảnh 3: thẻ đề xuất có đồng hồ đếm ngược (bệnh nhân) | như trên | S13 |
| Ảnh 4: lịch *Chờ xác nhận* + thông báo | như trên | S13 |
| Ảnh 5: terminal `npm test` 69/69 + `npm run lint` | Chụp terminal | S14 |
| Phễu Requirement Package (số lượng từng tầng) | Vẽ bằng shape; số liệu lấy từ README Act 1 §Thống kê | S3 |
| Biểu đồ điểm 3 phương án (A 285 · B 370 · C 320) + sơ đồ kiến trúc B | Biểu đồ cột gốc của PPTX; sơ đồ vẽ lại từ mermaid trong README Blueprint | S4 |
| Chuỗi truy vết BR-14 → test | Shape + mũi tên; kiểm từng mắt xích có thật trong file | S5 |
| Sơ đồ quy trình 6 bước, kiến trúc, sequence | Vẽ bằng shape trong slide, không dùng ảnh ngoài | S6, S10, S11 |
| Đoạn code before / after | Trích từ `git diff main` (≤ 12 dòng mỗi đoạn) | S12 |
| Số liệu | `git diff --shortstat`, `unit-test-report.md`, `review-report.md`, README hai package Day 2 | S3, S4, S9, S14, S15, S16 |
| Video demo dự phòng (tùy chọn) | Quay màn hình kịch bản §4 | S13 |

## 6. Các bước làm slide (đã thực hiện — `build_slides.py` → `day3-activity1-dev.pptx`, 27 slide)

1. Chụp 5 ảnh (bước 1–5 §4) bằng trình duyệt tự động, dữ liệu reset sạch.
2. Viết script dựng slide (nằm cạnh tệp này); giữ cùng font, màu theo giao diện MedBook (xanh `#0f6b5c`).
3. Dựng S1–S18 + phụ lục; mỗi slide ≤ 6 dòng chữ; chi tiết đưa vào speaker notes.
4. Render từng slide ra ảnh, tự kiểm tra: chữ không tràn, ảnh rõ, số liệu khớp nguồn.
5. Ghi speaker notes, ước lượng thời gian từng slide, đánh dấu ★ cho bản 5 phút.
6. Bàn giao để Human duyệt, sau đó commit vào `bai-nop/day3/presentation/`.

## 7. Quyết định của Human (2026-12-03)

| Quyết định | Chọn |
| --- | --- |
| Định dạng | **PPTX** (python-pptx) |
| Thời lượng | **10 phút**; 11 slide ★ dùng cho bản 5 phút (WB-3) |
| Demo | **Trực tiếp**, kèm 5 ảnh chụp dự phòng trong slide |
| Câu 5–6 tổng kết | **AI soạn nháp, nhóm sửa** (nháp ở §8) |
| Trang bìa | Nhóm 24 — Tống Bá Quang Anh (20252602M) · Chu Đăng Tuấn (20252733M) · Hà Đăng Huy (20252600M) |

## 8. Nháp câu 5–6 (nhóm sửa trước khi đưa lên S18)

> `[NHÁP — NHÓM XÁC NHẬN]` Nháp này chỉ dựa trên bằng chứng có trong repo. AI không biết nhóm đã viết lại prompt nào, bao nhiêu lần; các chỗ đó để trong ngoặc vuông.

**Câu 5 — Quality Gate có ngăn việc gì không?**
Gate không ra FAIL, nhưng phần chuẩn bị cho Gate đã chặn ba việc trước khi bàn giao:
(1) `/speckit-converge` phát hiện `quickstart.md` dùng An làm người chờ, mâu thuẫn với seed + BR-07. Nếu bàn giao luôn, QA sẽ chạy kịch bản nghiệm thu và thất bại ngay ở bước 1 (đã sửa ở T057).
(2) `contracts/api.md` lệch với code ở 6 điểm (đã sửa ở T058).
(3) Ngoại lệ E-1 (lỗi 5xx của endpoint cũ) và TD-1 (BR-28 lúc chấp nhận) phải được Human chấp nhận **có ghi tên** thay vì lọt vào bàn giao một cách âm thầm. Gate cũng bắt buộc chạy lại test để có bằng chứng mới (69/69), không dùng lại kết quả cũ.

**Câu 6 — Prompt nào phải viết lại nhiều nhất; khung 1.4 còn thiếu mục nào?**
- Prompt phải sửa nhiều nhất: `[nhóm điền — ví dụ: prompt Batch 1 /speckit-implement, số lần sửa, lý do]`.
- Mục nên thêm vào khung 1.4: **"7. Dữ liệu & trạng thái hiện có — AI phải dựa vào dữ liệu mẫu / trạng thái nào?"** Bằng chứng: hai lỗi lớn nhất đều do thiếu thông tin này. Lỗi thứ nhất: kịch bản dùng An dù An đã có lịch Tim mạch. Lỗi thứ hai (CR-01): không nói rõ trường hợp "hủy lịch khi danh sách chờ rỗng". Gợi ý thứ hai: thêm vào mục 6 (Điểm dừng) điều kiện **"kiểm cả trạng thái sau khi tác vụ nền chạy"**, vì test của HT-API-16 chỉ kiểm trạng thái trước `tick()`.
