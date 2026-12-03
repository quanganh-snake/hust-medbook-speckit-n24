# Requirements Quality Checklist: Waiting List — vùng rủi ro

**Purpose**: Kiểm tra chất lượng **yêu cầu** (đủ, rõ, nhất quán, đo được) ở các vùng rủi ro trước khi lập trình — không phải kiểm tra code
**Created**: 2026-12-03 (`/speckit-checklist`, Bước 2.1 HUONG-DAN-ACTIVITY-1)
**Feature**: [spec.md](../spec.md) · đối chiếu với `plan.md`, `data-model.md`, `contracts/`, Requirement Package `bai-nop/day2/act1-requirement-package/BusinessRules.md`

## Quy tắc chọn ứng viên

- [x] CHK001 Thứ tự chọn và phân xử khi bằng nhau có được định nghĩa tất định? [Clarity, Spec §FR-009] — BR-11: ưu tiên → `joined_at` → mã mục chờ
- [x] CHK002 Đổi ưu tiên có ảnh hưởng thời điểm vào danh sách được nêu rõ? [Clarity, Spec §FR-005] — BR-24
- [x] CHK003 "Phù hợp chuyên khoa / bác sĩ" và khoảng ngày có tiêu chí đo được? [Clarity, Spec §FR-008] — BR-10 b, c, d
- [x] CHK004 "Chồng giờ" (BR-10 e, BR-16) có định nghĩa biên — hai lịch chạm nhau (kết thúc = bắt đầu) có tính là chồng? [Ambiguity, Spec §FR-008, §FR-014] — Human 2026-12-03: không tính; Spec Clarifications Day 3, FR-008
- [x] CHK005 Phạm vi loại trừ "đã từ chối / để hết hạn cho chính S" là **trong vòng mời hiện tại** hay **mọi vòng sau** của slot S? [Conflict, Spec §FR-008] — Human 2026-12-03: trong vòng hiện tại; FR-008

## Vòng đời đề xuất

- [x] CHK006 Mọi trạng thái cuối của đề xuất và điều kiện chuyển có được liệt kê? [Completeness] — data-model §3; 08-StateTransition §1
- [x] CHK007 Hạn trả lời có công thức đo được, kể cả khi slot sát giờ? [Measurability, Spec §FR-012] — BR-14 `min(gửi + X, giờ bắt đầu)`
- [x] CHK008 Độ trễ xử lý hết hạn có ngưỡng? [Measurability, Spec §FR-015] — BR-32 ≤ 1 phút; SC-003
- [x] CHK009 Ngưỡng báo staff cho đề xuất Khẩn "từ nửa X" dùng X nào? [Ambiguity, Spec §FR-025] — Human 2026-12-03: nửa khoảng trả lời thực của đề xuất; FR-025
- [x] CHK010 Hành vi khi tham số X, T đổi giữa chừng có được nêu? [Consistency, Spec §FR-003] — BR-29

## Đồng thời và nhất quán

- [x] CHK011 Kết quả mong đợi khi hai yêu cầu chấp nhận đồng thời có được nêu (bao nhiêu thành công)? [Measurability, Spec US5 #6] — AC-11.8 đúng một
- [x] CHK012 Chấp nhận đúng thời điểm hết hạn có kết quả xác định? [Clarity] — AC-11.9
- [x] CHK013 Khe giữa hủy lịch và bắt đầu mời có được xử lý? [Coverage] — AD-06, research R-06
- [x] CHK014 Staff thao tác trên slot đang giữ có yêu cầu? [Coverage, Spec §FR-018] — BR-27, AC-02.11
- [x] CHK015 Phục hồi sau khi tiến trình dừng có yêu cầu? [Coverage, Recovery] — Edge Cases; RD-04; EV-04 chạy khi khởi động

## Thông báo

- [x] CHK016 Ai nhận thông báo nào có được liệt kê đủ? [Completeness, Spec §FR-019] — BR-20, BR-33; contracts/events.md §4
- [x] CHK017 Nội dung thông báo có được định nghĩa và không lộ dữ liệu người khác? [Clarity, Gap → đã sửa] — bổ sung contracts/events.md §5 (thiếu sót nhỏ, đã sửa ở bước này)
- [x] CHK018 Trạng thái đã đọc / thời gian lưu có được quyết định? [Completeness] — DOQ-01 = A (không "đã đọc", 50 mới nhất)

## Quyền sở hữu và riêng tư

- [x] CHK019 Bệnh nhân thao tác trên đề xuất / mục chờ của người khác có kết quả xác định? [Coverage, Spec §FR-020] — AC-11.10, AC-03.8, AC-14.2 (404, không lộ)
- [x] CHK020 Dữ liệu bác sĩ được thấy có giới hạn rõ? [Clarity, Spec §FR-002] — BR-31
- [x] CHK021 Giới hạn của xác thực demo có được ghi nhận như rủi ro chấp nhận? [Assumption] — RD-01 = A

## Phạm vi và đo lường

- [x] CHK022 Tiêu chí thành công đo được và tách phần kiểm thử được / đo sau triển khai? [Measurability, Spec §SC] — SC-001…005
- [x] CHK023 Hành vi cũ không đổi có được biến thành yêu cầu kiểm thử được? [Coverage, Spec §FR-024] — 14 test + T004

## Notes

- Lượt rà soát 1 (2026-12-03): 20 / 23 mục đáp ứng có bằng chứng; 1 thiếu sót nhỏ đã sửa tài liệu (CHK017); **3 mục cần Human quyết định: CHK004, CHK005, CHK009**.
- Bước 2.2 (2026-12-03, Human: Tống Bá Quang Anh): CHK004, CHK005, CHK009 đã chốt và ghi vào `spec.md` Clarifications + FR-008, FR-025. **23 / 23 mục `[x]`.**
