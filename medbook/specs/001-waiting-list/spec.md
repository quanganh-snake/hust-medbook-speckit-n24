# Feature Specification: Dynamic Appointment Rescheduling & Waiting List Management

**Feature Branch**: `001-waiting-list`

**Created**: 2026-12-03

**Status**: Ready for planning (mọi điểm cần làm rõ đã được Human chốt — xem Clarifications)

**Input**: Requirement Package WB-2 Activity 1 (`wb2/act1-requirement-packages/`: BusinessProblem, BusinessRules BR-01…BR-34, UserStories US-01…US-18, AcceptanceCriteria, RequirementReview, PrioritizedBacklog) — đã được Human chốt ngày 2026-12-02; BR-33, BR-34 bổ sung từ Architecture Review ngày 2026-12-03.

## Clarifications

### Session 2026-12-02 (Requirement Package, Human chốt)

- Q: Có thêm vai trò bác sĩ và quản trị không? → A: Có — thêm `doctor` (chỉ xem lịch của mình, nhận thông báo) và `admin` (chỉ cấu hình tham số danh sách chờ) (D-01 = C, D-25, D-26).
- Q: Sự kiện nào làm slot "trở nên khả dụng"? → A: Hủy lịch `booked`/`confirmed` (bệnh nhân hoặc staff) và staff mở lại slot đang chặn; thêm slot mới không kích hoạt (D-02).
- Q: Ai đưa bệnh nhân vào danh sách chờ? → A: Staff tạo và gán ưu tiên; bệnh nhân xem và tự rời (D-03).
- Q: Mức ưu tiên? → A: Khẩn (1) › Cao (2) › Thường (3); đổi phải có lý do; đổi không làm mất thời điểm vào danh sách (D-04, OQ-01).
- Q: Thứ tự chọn? → A: Lọc phù hợp → ưu tiên cao → vào danh sách sớm → mã mục chờ nhỏ (D-05).
- Q: Mời tuần tự hay song song? → A: Tuần tự; 1 đề xuất đang chờ / slot, 1 / bệnh nhân (D-09).
- Q: Thời gian phản hồi X và ngưỡng tối thiểu T? → A: X = 15 phút, T = 2 giờ, admin cấu hình; X ∈ [5, 60] phút, T ∈ [X, 24 giờ] (D-10, D-11, OQ-06).
- Q: Slot có được giữ khi đang mời? → A: Có (D-12).
- Q: Hết hạn phải được xử lý trong bao lâu? → A: ≤ 1 phút sau hạn, không cần người dùng thao tác (OQ-09).
- Q: Kênh thông báo? → A: Chỉ trong ứng dụng (D-18).
- Q: Đổi lịch cho bệnh nhân đã có lịch? → A: Không trong phiên bản này (D-17).

Toàn bộ 35 quyết định: `wb2/act1-requirement-packages/HUMAN-DECISIONS.md`.

### Session 2026-12-03 (Architecture Review, Human chốt)

- Q: Bệnh nhân mức Khẩn không thấy đề xuất kịp thì sao? → A: Đề xuất Khẩn chờ từ nửa X trở lên ⇒ báo staff một lần để gọi nhắc (RD-03 = B → BR-33).
- Q: Staff rút đề xuất có cần giải trình? → A: Bắt buộc lý do, lưu lịch sử (RD-02 = B → BR-34).

### Session 2026-12-03 (Day 3 — Bước 2.2, Human chốt: Tống Bá Quang Anh)

- Q: Ngưỡng "từ một nửa thời gian phản hồi" của BR-33 tính thế nào? → A: Một nửa **khoảng trả lời thực của đề xuất**: báo khi `now ≥ sent_at + (expires_at − sent_at) / 2` (đúng cả khi slot sát giờ hoặc X vừa đổi).
- Q: Hai lịch chạm nhau (kết thúc = bắt đầu) có "chồng giờ"? → A: Không. Chồng giờ ⇔ cùng ngày và `a.start < b.end` và `b.start < a.end` (áp dụng BR-10 e, BR-16).
- Q: Bệnh nhân đã từ chối / để hết hạn / bị rút đề xuất cho slot S bị loại trong phạm vi nào? → A: **Chỉ trong vòng mời hiện tại** của S; vòng mời mới của S (slot trống lại lần sau) xét lại bình thường (BR-10 f, BR-26).

## User Scenarios & Testing *(mandatory)*

Thứ tự theo MoSCoW đã chốt: P1 = Must, P2 = Should, P3 = Could. Mã `US-xx` giữ nguyên từ Requirement Package.

### User Story 1 — US-01 Staff thêm bệnh nhân vào danh sách chờ (Priority: P1)

Nhân viên điều phối thêm bệnh nhân vào danh sách chờ với chuyên khoa, bác sĩ mong muốn (tùy chọn), mức ưu tiên và khoảng ngày (tùy chọn).

**Why this priority**: Không có mục chờ thì không có gì để mời.

**Independent Test**: Staff tạo mục chờ cho An ở Tim mạch, mức Cao → mục chờ xuất hiện ở trạng thái Đang chờ.

**Acceptance Scenarios**:

1. **AC-01.1** — **Given** An chưa có mục chờ và không có lịch hoạt động ở Tim mạch, **When** staff tạo mục chờ Tim mạch, Cao, **Then** có mục chờ Đang chờ với thời điểm vào danh sách = lúc tạo.
2. **AC-01.2** — **Given** An đã có mục chờ Đang chờ ở Tim mạch, **When** staff tạo mục chờ Tim mạch thứ hai, **Then** bị từ chối (BR-06).
3. **AC-01.3** — **Given** An có lịch `booked` ở Tim mạch, **When** staff tạo mục chờ Tim mạch, **Then** bị từ chối (BR-07).
4. **AC-01.4** — **Given** bác sĩ được chọn không thuộc chuyên khoa, hoặc "từ ngày" > "đến ngày", hoặc "đến ngày" ở quá khứ, **When** staff tạo mục chờ, **Then** bị từ chối, không tạo gì (BR-04).
5. **AC-01.5** — **Given** người gọi là bệnh nhân, bác sĩ hoặc admin, **When** tạo mục chờ, **Then** bị từ chối "Không đủ quyền".

---

### User Story 2 — US-05 Staff đổi mức ưu tiên kèm lý do (Priority: P1)

**Why this priority**: Human nâng lên Must — ưu tiên y tế thay đổi theo bệnh trạng là yếu tố an toàn người bệnh.

**Independent Test**: Đổi mức của Nhi từ Thường lên Khẩn kèm lý do → thứ tự xét đổi, lịch sử ghi nhận.

**Acceptance Scenarios**:

1. **AC-05.1** — **Given** mục chờ của Nhi mức Thường, **When** staff đổi sang Khẩn với lý do, **Then** mức đổi, thời điểm vào danh sách giữ nguyên, lịch sử đổi ưu tiên có (người đổi, thời điểm, Thường → Khẩn, lý do) (BR-05, BR-22, BR-24).
2. **AC-05.2** — **Given** như trên, **When** staff đổi mà không có lý do, **Then** bị từ chối, mức không đổi.

---

### User Story 3 — US-02 Tự động mời bệnh nhân phù hợp nhất khi slot trống (Priority: P1)

**Why this priority**: Giá trị cốt lõi của tính năng.

**Independent Test**: Hủy lịch của Linh ở slot S (BS Tuấn, Tim mạch) → có đúng 1 đề xuất cho Huy (Khẩn).

**Acceptance Scenarios**: AC-02.1 … AC-02.11 trong `AcceptanceCriteria.md` (dữ liệu chung §0), tóm tắt:

1. **Given** E-Huy (Khẩn), E-An (Cao 08:00), E-Nhi (Cao 10:00), lúc D 07:00, **When** lịch của Linh ở S (D 10:00) bị hủy, **Then** đúng 1 đề xuất cho Huy, hạn 07:15; S không còn trong danh sách trống; Huy được thông báo (AC-02.1).
2. **Given** không có E-Huy, **When** S trống, **Then** mời An (cùng mức, vào sớm hơn) (AC-02.2).
3. **Given** E-Huy chỉ định BS Hùng, E-An có khoảng ngày kết thúc trước D, **When** S trống, **Then** mời Nhi (AC-02.3).
4. **Given** S bị chặn, **When** staff mở lại S, **Then** vòng mời bắt đầu; **When** staff thêm slot mới, **Then** không có đề xuất (AC-02.4).
5. **Given** không có ứng viên, **When** S trống, **Then** S còn trống cho đặt thường, staff thấy "không có ứng viên" (AC-02.5).
6. **Given** lúc D 08:30 (S còn 1 giờ 30 < T), **When** S trống, **Then** không mời, staff thấy "không đủ thời gian" (AC-02.6).
7. **Given** Huy có lịch chồng giờ hoặc đang giữ đề xuất khác, **When** S trống, **Then** Huy bị bỏ qua, mời An (AC-02.7, AC-02.8).
8. **Given** S đang giữ cho Huy, **When** Nam đặt thường S, **Then** bị từ chối (AC-02.9).
9. **Given** Huy đã từ chối / để hết hạn S, **When** chọn người tiếp theo cho S, **Then** Huy không được mời lại (AC-02.10).
10. **Given** S đang giữ cho Huy, **When** staff chặn giờ S, **Then** đề xuất Đã hủy, vòng mời dừng; **When** staff sửa giờ / mở lại S, **Then** bị từ chối (AC-02.11).

---

### User Story 4 — US-10 Bệnh nhân thấy đề xuất dành cho mình (Priority: P1)

**Independent Test**: Huy đăng nhập thấy thẻ đề xuất với bác sĩ, chuyên khoa, phòng, ngày giờ, hạn trả lời.

**Acceptance Scenarios**:

1. **AC-10.1** — **Given** Huy có đề xuất đang chờ, **When** Huy mở ứng dụng, **Then** thấy thẻ đề xuất và thông báo "đề xuất mới"; không thấy vị trí hàng chờ hay mức ưu tiên (BR-20, BR-21).
2. **AC-10.2** — **Given** An không có đề xuất, **When** An mở ứng dụng, **Then** không thấy đề xuất nào của người khác.

---

### User Story 5 — US-11 Bệnh nhân chấp nhận đề xuất (Priority: P1)

**Independent Test**: Huy chấp nhận với hình thức online trước hạn → có lịch `booked` ở S.

**Acceptance Scenarios**: AC-11.1 … AC-11.10, tóm tắt:

1. **Given** đề xuất cho Huy, hạn 07:15, **When** Huy chấp nhận 07:10 online, **Then** lịch `booked` online của Huy ở S, đề xuất Đã chấp nhận, mục chờ Đã xếp lịch, staff và BS Tuấn được thông báo (AC-11.1).
2. **When** chấp nhận in_person rồi staff xác nhận, **Then** lịch Đã xác nhận qua luồng cũ (AC-11.2).
3. **When** hình thức không hợp lệ, **Then** bị từ chối, đề xuất vẫn đang chờ (AC-11.3).
4. **When** chấp nhận sau hạn (kể cả chưa được đánh dấu hết hạn), sau khi bị rút, hoặc sau khi đã từ chối, **Then** bị từ chối, không có lịch (AC-11.4, 11.5, 11.6).
5. **Given** Huy vừa có lịch chồng giờ, **When** chấp nhận, **Then** bị từ chối, đề xuất kết thúc, mời An (AC-11.7).
6. **When** hai yêu cầu chấp nhận đồng thời, hoặc chấp nhận đúng lúc hết hạn, **Then** chỉ một kết quả, S có đúng 1 lịch hoạt động (AC-11.8, 11.9).
7. **When** An chấp nhận đề xuất của Huy, **Then** bị từ chối, không lộ thông tin (AC-11.10).

---

### User Story 6 — US-12 Bệnh nhân từ chối đề xuất (Priority: P1)

**Acceptance Scenarios**:

1. **AC-12.1** — **Given** đề xuất cho Huy đang chờ, **When** Huy từ chối, **Then** đề xuất Đã từ chối, mục chờ giữ vị trí, An được mời (BR-17; AC-03.1).
2. **AC-12.2** — **When** người khác từ chối, hoặc từ chối sau hạn / lần hai, **Then** bị từ chối, không đổi gì (AC-03.8).

---

### User Story 7 — US-03 Chuyển sang bệnh nhân tiếp theo khi từ chối / hết hạn (Priority: P1)

**Acceptance Scenarios**: AC-03.1 … AC-03.8, tóm tắt:

1. **Given** Huy không phản hồi, **When** đến 07:15, **Then** đề xuất Đã hết hạn không cần ai thao tác và An được mời trước 07:16 (AC-03.2, BR-32).
2. **Given** Huy đã từ chối S, **When** S2 trống, **Then** Huy vẫn được mời cho S2 (AC-03.3).
3. **Given** hết ứng viên, **Then** S còn trống cho đặt thường, staff thấy "không có ứng viên" (AC-03.4).
4. **Given** không còn đủ T, **Then** dừng mời, staff thấy "không đủ thời gian" (AC-03.5).
5. **Given** An vừa phát sinh trùng lịch, **Then** An bị bỏ qua (AC-03.6).
6. **When** staff rút đề xuất, **Then** Đã rút, người tiếp theo được mời, Huy không được mời lại cho S (AC-03.7).

---

### User Story 8 — US-04 Staff theo dõi đề xuất và được báo khi cần xử lý (Priority: P1)

**Acceptance Scenarios**:

1. **AC-04.1** — **Given** S có đề xuất đang chờ, **When** staff mở màn hình danh sách chờ, **Then** thấy đề xuất (bệnh nhân, slot, hạn).
2. **AC-04.2** — **When** S được lấp / không có ứng viên / không đủ thời gian, **Then** staff có thông báo tương ứng (BR-20).

---

### User Story 9 — US-06, US-07, US-09, US-13, US-14 (Priority: P2)

**Why this priority**: Should — hoàn thiện kiểm soát của staff và minh bạch cho bệnh nhân; luồng chính vẫn chạy được khi thiếu.

**Acceptance Scenarios** (bổ sung theo AC-GAP, Human chốt 2026-12-03):

1. **AC-06.1** — **Given** E-An Đang chờ, không giữ đề xuất, **When** staff gỡ, **Then** E-An Đã gỡ và không còn là ứng viên (BR-08).
2. **AC-06.2** — **Given** E-Huy đang giữ đề xuất cho S, **When** staff gỡ E-Huy, **Then** đề xuất Đã hủy (`entry_closed`), Huy được thông báo, An được mời cho S (BR-25).
3. **AC-06.3** — **Given** mục chờ đã đóng (Đã xếp lịch / Đã rời / Đã gỡ / Hết hiệu lực), **When** staff gỡ, **Then** bị từ chối, không đổi gì.
4. **AC-07.1** — **Given** đề xuất của Huy đang chờ, **When** staff rút **không** kèm lý do, **Then** bị từ chối, đề xuất vẫn đang chờ (BR-34). Có lý do ⇒ như AC-03.7, lý do lưu trong lịch sử.
5. **AC-09.1** — **Given** E-Huy (Khẩn), E-An (Cao 08:00), E-Nhi (Cao 10:00), E-Nam (Thường), **When** staff xem danh sách chờ Tim mạch, **Then** thứ tự là Huy, An, Nhi, Nam — đúng thứ tự bộ chọn dùng (BR-11).
6. **AC-09.2** — **Given** Nhi được đổi từ Cao lên Khẩn sau Huy, **When** xem lại, **Then** Huy (vào 01/12 09:00) đứng trước Nhi (vào 01/12 10:00) vì thời điểm vào danh sách không đổi (BR-24).
7. **AC-13.1** — **Given** Huy có 1 mục chờ và 2 đề xuất đã kết thúc, **When** Huy xem "Danh sách chờ của tôi", **Then** thấy mục chờ và kết quả đề xuất; **không** thấy mức ưu tiên, vị trí, hay dữ liệu bệnh nhân khác (BR-21).
8. **AC-14.1** — **Given** E-An Đang chờ, **When** An tự rời, **Then** E-An Đã rời; nếu An đang giữ đề xuất thì đề xuất Đã hủy và người tiếp theo được mời (BR-25).
9. **AC-14.2** — **Given** mục chờ của Huy, **When** An gửi yêu cầu rời mục chờ đó, **Then** "Không tìm thấy" và không đổi gì (BR-21).

### User Story 10 — US-15, US-17 (Priority: P2)

**Acceptance Scenarios**:

1. **AC-15.1** — **Given** tài khoản `bs.tuan@medbook.local` gắn BS Tuấn, **When** xem lịch hẹn, **Then** chỉ thấy lịch ở slot của BS Tuấn với tên bệnh nhân, ngày giờ, hình thức, trạng thái; **không** có số điện thoại (BR-02, BR-31).
2. **AC-15.2** — **Given** tài khoản bác sĩ, **When** gọi endpoint của staff hoặc bệnh nhân (ví dụ danh sách lịch hẹn của staff, đặt lịch), **Then** "Không đủ quyền" (BR-01).
3. **AC-17.1** — **Given** X = 15, T = 120, **When** admin đặt X = 10, **Then** lưu; lịch sử ghi (người đổi, thời điểm, 15 → 10); đề xuất đang chờ giữ hạn cũ; đề xuất gửi sau dùng X = 10 (BR-29).
4. **AC-17.2** — **When** admin đặt X = 70, hoặc X = 4, hoặc T < X, hoặc T > 1440, **Then** bị từ chối, giá trị cũ giữ nguyên (BR-29).
5. **AC-17.3** — **Given** người gọi là staff, **When** đổi cấu hình, **Then** "Không đủ quyền" (BR-03).

### User Story 11 — US-08, US-16, US-18 (Priority: P3)

- US-08 Staff xem lịch sử đề xuất / đổi ưu tiên (BR-22).
- US-16 Bác sĩ được thông báo khi slot của mình được lấp qua danh sách chờ (BR-20).
- US-18 Admin xem lịch sử thay đổi cấu hình (BR-03).

### Edge Cases

- Hai yêu cầu chấp nhận cùng lúc; chấp nhận đúng thời điểm hết hạn (AC-11.8, 11.9).
- Thông báo không hiển thị được nhưng đề xuất vẫn đếm giờ — thông báo in-app được lưu, bệnh nhân thấy khi mở ứng dụng; hạn không kéo dài.
- Bệnh nhân chấp nhận sau khi đề xuất đã hết hạn nhưng chưa được xử lý hết hạn (AC-11.4).
- Hệ thống khởi động lại khi có đề xuất đang chờ: đề xuất quá hạn được xử lý ngay khi hệ thống chạy lại.
- Mục chờ hết hiệu lực khi qua "đến ngày" (BR-08) trong lúc đang giữ đề xuất (BR-25).
- Giờ quanh 00:00–07:00 (giờ Việt Nam so với UTC) khi so sánh T và hạn trả lời (BR-23).

## Requirements *(mandatory)*

### Functional Requirements

Mỗi FR trỏ về Business Rule đã chốt (`BusinessRules.md`).

- **FR-001** (BR-01): Hệ thống MUST hỗ trợ 4 vai trò `patient`, `staff`, `doctor`, `admin`; quyền của `patient`/`staff` trên chức năng hiện có giữ nguyên; `doctor`/`admin` không có quyền ở chức năng của `patient`/`staff`.
- **FR-002** (BR-02, BR-31): `doctor` MUST chỉ xem lịch hẹn và slot của bác sĩ gắn với tài khoản mình, không thấy số điện thoại, mục chờ, mức ưu tiên, đề xuất.
- **FR-003** (BR-03, BR-29): `admin` MUST cấu hình được X ∈ [5, 60] phút và T ∈ [X, 24 giờ]; mỗi thay đổi lưu lịch sử; giá trị mới chỉ áp dụng cho đề xuất gửi sau.
- **FR-004** (BR-04, BR-06, BR-07): Chỉ `staff` MUST tạo mục chờ với dữ liệu hợp lệ; tối đa 1 mục chờ Đang chờ / bệnh nhân / chuyên khoa; không tạo khi bệnh nhân có lịch hoạt động ở chuyên khoa đó.
- **FR-005** (BR-05, BR-24): Staff MUST đổi được mức ưu tiên kèm lý do bắt buộc; thời điểm vào danh sách không đổi.
- **FR-006** (BR-08, BR-25): Mục chờ MUST có trạng thái Đang chờ, Đã xếp lịch, Đã rời, Đã gỡ, Hết hiệu lực; đóng mục chờ khi đang giữ đề xuất ⇒ đề xuất Đã hủy, mời người tiếp theo.
- **FR-007** (BR-09): Vòng mời MUST bắt đầu khi slot chuyển `booked → available` do hủy lịch hoặc staff mở lại slot đang chặn; tạo slot mới không kích hoạt.
- **FR-008** (BR-10, BR-26, BR-28): Hệ thống MUST chỉ mời ứng viên hợp lệ theo đủ các điều kiện (a)…(g) của BR-10, BR-26, BR-28. "Chồng giờ" (e) ⇔ cùng ngày và hai khoảng giờ giao nhau thực sự (chạm nhau không tính). Điều kiện (f) và BR-26 áp dụng **trong vòng mời hiện tại** của slot.
- **FR-009** (BR-11): Hệ thống MUST chọn ứng viên theo thứ tự ưu tiên cao → vào danh sách sớm → mã mục chờ nhỏ.
- **FR-010** (BR-12): Hệ thống MUST chỉ mời khi giờ bắt đầu slot ≥ hiện tại + T; nếu không đạt, kết thúc vòng mời, nhả slot, ghi nhận "không đủ thời gian".
- **FR-011** (BR-13): Mỗi slot và mỗi bệnh nhân MUST có tối đa 1 đề xuất đang chờ.
- **FR-012** (BR-14): Hạn trả lời MUST = min(gửi + X, giờ bắt đầu slot).
- **FR-013** (BR-15): Slot đang có đề xuất đang chờ MUST không xuất hiện trong danh sách trống và không đặt được qua luồng thường.
- **FR-014** (BR-16): Chấp nhận MUST hợp lệ chỉ khi đúng bệnh nhân, đề xuất đang chờ và chưa quá hạn, hình thức `in_person`/`online`, không chồng giờ; kết quả tất cả-hoặc-không: lịch `booked`, đề xuất Đã chấp nhận, mục chờ Đã xếp lịch.
- **FR-015** (BR-17, BR-32): Từ chối hoặc hết hạn MUST kết thúc đề xuất, giữ vị trí mục chờ và mời người tiếp theo; hết hạn MUST được xử lý trong ≤ 1 phút sau hạn không cần người dùng thao tác.
- **FR-016** (BR-18, BR-26): Staff MUST rút được đề xuất đang chờ; bệnh nhân đó không được mời lại cho slot đó trong vòng mời.
- **FR-017** (BR-19): Không còn ứng viên ⇒ MUST nhả slot cho đặt thường và ghi nhận "không có ứng viên".
- **FR-018** (BR-27): Staff chặn giờ slot đang giữ ⇒ đề xuất Đã hủy, vòng mời dừng; sửa giờ / mở lại slot đang giữ ⇒ bị từ chối.
- **FR-019** (BR-20): Hệ thống MUST lưu và hiển thị thông báo trong ứng dụng cho bệnh nhân được mời, staff và bác sĩ theo các sự kiện của BR-20.
- **FR-020** (BR-21): Bệnh nhân MUST chỉ xem được mục chờ, đề xuất, thông báo của chính mình; kiểm tra sở hữu ở tầng nghiệp vụ.
- **FR-021** (BR-22): Hệ thống MUST lưu lịch sử đề xuất và lịch sử đổi ưu tiên; staff xem được.
- **FR-022** (BR-23): Mọi phép so sánh thời gian của tính năng MUST dùng giờ Việt Nam (UTC+7).
- **FR-023** (BR-30): Dữ liệu mẫu MUST có 6 tài khoản `doctor` và 1 tài khoản `admin`; nạp lại không ghi đè dữ liệu người dùng.
- **FR-024** (Constitution I): Hành vi của 16 endpoint hiện có đối với mọi trạng thái dữ liệu đã tồn tại MUST không đổi; 14 test hiện có MUST xanh.
- **FR-025** (BR-33): Khi đề xuất của mục chờ mức Khẩn đã chờ từ một nửa khoảng trả lời thực của nó trở lên (`now ≥ sent_at + (expires_at − sent_at) / 2`), staff MUST nhận thông báo một lần cho đề xuất đó; hạn trả lời không đổi.
- **FR-026** (BR-34): Staff rút đề xuất MUST kèm lý do; lý do được lưu trong lịch sử đề xuất.

### Key Entities *(include if feature involves data)*

- **Mục chờ (Waitlist Entry)**: bệnh nhân, chuyên khoa, bác sĩ mong muốn (tùy chọn), mức ưu tiên, khoảng ngày (tùy chọn), thời điểm vào danh sách, trạng thái.
- **Đề xuất (Offer)**: slot, mục chờ, bệnh nhân, thời điểm gửi, hạn trả lời, trạng thái (Đang chờ, Đã chấp nhận, Đã từ chối, Đã hết hạn, Đã rút, Đã hủy), lý do kết thúc, người rút.
- **Vòng mời (Offer Round)**: một lần slot trở nên khả dụng đến khi được lấp, hết ứng viên, không đủ thời gian hoặc bị dừng.
- **Thông báo (Notification)**: người nhận, loại sự kiện, nội dung, thời điểm.
- **Lịch sử đổi ưu tiên**, **Lịch sử cấu hình**, **Cấu hình danh sách chờ (X, T)**.
- **Tài khoản bác sĩ**: liên kết một tài khoản với đúng một bác sĩ.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 0 slot có hơn 1 lịch hẹn hoạt động dưới mọi kịch bản đồng thời đã định nghĩa (AC-11.8, 11.9).
- **SC-002**: 0 đề xuất được gửi cho bệnh nhân đang có lịch chồng giờ.
- **SC-003**: 100% đề xuất kết thúc ở một trạng thái cuối; đề xuất hết hạn được xử lý và người tiếp theo được mời trong ≤ 1 phút sau hạn.
- **SC-004**: 14 kiểm thử hiện có tiếp tục đạt; hành vi các chức năng cũ không đổi.
- **SC-005** (đo sau triển khai): ≥ 60% slot trống được lấp qua danh sách chờ; staff không còn gọi thủ công cho các ca có ứng viên.

## Assumptions

- Dữ liệu demo nhỏ (6 bác sĩ, vài chục slot); không có chỉ tiêu tải riêng ngoài SC-003.
- Xác thực demo giữ nguyên; tài khoản mới được cấp qua dữ liệu mẫu (BR-30).
- Bệnh nhân chỉ biết đề xuất khi mở ứng dụng (thông báo in-app) — rủi ro R-15 đã được chấp nhận.
- Luồng đặt thường vẫn cho phép đặt hai lịch trùng giờ (R-16 đã chấp nhận); chỉ luồng danh sách chờ chặn.
- Ngoài phạm vi: đổi lịch, email/SMS, staff chọn tay ứng viên, bác sĩ sửa ưu tiên, admin quản lý tài khoản, báo cáo KPI.
