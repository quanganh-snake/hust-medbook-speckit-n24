# Architecture Blueprint — Dynamic Appointment Rescheduling & Waiting List Management

> **WB-2 · Activity 2** · **Trạng thái:** Đã chốt (Human, 2026-12-03) · Đầu vào: [`../act1-requirement-packages/`](../act1-requirement-packages/README.md) · Đầu ra cho Day 3 (AI-ready specification).

## Mục lục

| File | Bước WB-2 | Nội dung |
| --- | --- | --- |
| [`00-DesignContext.md`](./00-DesignContext.md) | 1 | Task-specific Context: requirement, module, API, data, ràng buộc C-01…C-11 |
| [`01-ImpactAnalysis.md`](./01-ImpactAnalysis.md) | 1 | Impact Analysis Matrix (Reuse / Extend / Modify / New), integration point, rủi ro I-1…I-7 |
| [`02-ArchitectureAlternatives.md`](./02-ArchitectureAlternatives.md) | 2 | 3 phương án A / B / C |
| [`03-ArchitectureDecision.md`](./03-ArchitectureDecision.md) | 3 | Trade-off Matrix (A 285 · **B 370** · C 320), phản biện, Architecture Decision |
| [`04-ComponentDesign.md`](./04-ComponentDesign.md) | 4 | Structural View |
| [`05-InteractionFlow.md`](./05-InteractionFlow.md) | 4 | Interaction View: Main + 5 Alternative + 10 Exception flow |
| [`06-ApiEventCatalogue.md`](./06-ApiEventCatalogue.md) | 4 | API-01…20, thay đổi HT-API, EV-01…04, 9 loại thông báo |
| [`07-DataModel.md`](./07-DataModel.md) | 4 | Data View: 8 entity mới, 1 mở rộng, DC-01…10 |
| [`08-StateTransition.md`](./08-StateTransition.md) | 4 | Đề xuất, vòng mời + slot, mục chờ |
| [`09-SecurityReliabilityReview.md`](./09-SecurityReliabilityReview.md) | 5.1 | Top Risk (3 tình huống bắt buộc), 17 rủi ro, RD-01…05 |
| [`10-RequirementTraceability.md`](./10-RequirementTraceability.md) | 5.2 | Traceability Matrix US / BR / AC, kết luận review |
| [`HUMAN-DECISIONS.md`](./HUMAN-DECISIONS.md) | 3–5 | AD-01…06, RD-01…05, DOQ-01…03, AC-GAP — mỗi mục 3 phương án + Khác |

## Spec Kit (trong repo `hust-medbook-speckit-n24/medbook/`)

| Lệnh Spec Kit | Kết quả | Nguồn từ Blueprint |
| --- | --- | --- |
| `specify init --here --integration claude --script sh` | `.specify/`, `.claude/skills/speckit-*` | — |
| `/speckit-constitution` | `.specify/memory/constitution.md` v1.0.0 (8 nguyên tắc I–VIII) | `context/boi-canh-chung/10-nguyen-tac-va-rang-buoc.md` |
| `/speckit-specify` | `specs/001-waiting-list/spec.md` (FR-001…026, SC-001…005), `checklists/requirements.md` (pass) | Requirement Package Activity 1 + BR-33, 34 |
| `/speckit-plan` | `plan.md`, `research.md` (R-01…09), `data-model.md`, `contracts/api.md`, `contracts/events.md`, `quickstart.md` | 02, 03, 04–09 |

Bước tiếp theo (Day 3): bổ sung AC cho US Must / Should vào `spec.md` (AC-GAP), rồi `/speckit-tasks` → `/speckit-analyze` → `/speckit-implement`.

## Tóm tắt cho phần trình bày (5 phút)

### 1. Requirement Impact (30 giây)
- **3 module bị ảnh hưởng nhiều nhất:** `slotService.updateSlot` (Modify: chuyển sang giao dịch, BR-27, kích hoạt khi mở lại) · `appointmentService.cancelAppointment` (Extend: giữ slot + ghi sự kiện) · schema `users` (thêm vai trò doctor, admin).
- **Tái sử dụng:** 13/16 endpoint không đổi; `bookAppointment` tự chặn đặt thường slot đang giữ; luồng xác nhận lịch; chỉ mục 1 lịch hoạt động / slot; `requireRole`.
- **Bổ sung:** `offerEngine`, `offerService`, `waitlistService`, thông báo, cấu hình, 8 bảng, sweeper.

### 2. Architecture Decision (1,5 phút)
- **High-level:** Outbox + Offer Engine trong tiến trình + sweeper 15 giây (Option B, 370/500).

```mermaid
flowchart LR
  C[Hủy lịch / mở lại slot] -->|cùng giao dịch: giữ slot + vòng mời + slot_events| DB[(PostgreSQL)]
  C -. tín hiệu .-> E[offerEngine]
  S[Sweeper 15s] --> E
  E --> DB
  P[Bệnh nhân chấp nhận / từ chối] --> O[offerService] --> DB
```

- **Vì sao:** không đổi ranh giới giao dịch và hợp đồng cũ; service không gọi service; hết hạn ≤ 1 phút mà không thêm dependency; tắt được bằng cờ (chế độ xả).
- **Trade-off chấp nhận:** thêm bảng sự kiện + tác vụ nền; vòng mời nhất quán "sau commit" (tối đa 15 giây nếu mất tín hiệu).

### 3. Interaction Flow (1 phút)
Hủy lịch → (cùng giao dịch) slot giữ `booked` + vòng `open` + `slot_events` → engine chọn ứng viên (lọc → Khẩn › Cao › Thường → vào sớm → mã nhỏ) → đề xuất hạn `min(now + 15', giờ khám)` + thông báo → bệnh nhân chấp nhận: khóa slot → khóa đề xuất → kiểm hạn, trùng lịch → tạo lịch `booked` (cùng giao dịch). Từ chối / hết hạn → người tiếp theo. Chi tiết: [`05`](./05-InteractionFlow.md).

### 4. AI Review Findings
| AI phát hiện | Nhóm đồng ý? | Điều chỉnh |
| --- | --- | --- |
| T-1 chấp nhận đồng thời, T-3 chấp nhận sau hạn | Đồng ý | Khóa slot trước, update có điều kiện, kiểm hạn bằng đồng hồ DB |
| T-2 bệnh nhân không thấy đề xuất | Đồng ý, **mạnh tay hơn AI** | RD-03 = B: đề xuất Khẩn chờ ≥ X/2 → báo staff gọi nhắc (BR-33) |
| F-01 sập tiến trình | Đồng ý, **mạnh tay hơn AI** | RD-04 = B: endpoint admin xem tồn đọng (API-20) |
| S-06 staff lạm dụng rút đề xuất | Đồng ý | Lý do bắt buộc (BR-34) |
| Deadlock giữa chặn slot và engine (AI tự phát hiện khi review) | Đồng ý | Vòng `open` tạo cùng giao dịch giữ slot — định nghĩa "đang giữ" chỉ còn một nguồn |

### 5. Đủ ngữ cảnh cho AI Developer chưa?
**Đã có:** spec (26 FR, AC cho US-02, 03, 11), constitution, kiến trúc đã chốt, 20 API + thay đổi 2 API cũ có điều kiện, data model (cột, CHECK, chỉ mục), state machine, thứ tự khóa, sự kiện, chiến lược test thời gian (R-09), kịch bản quickstart.
**Cần bổ sung:** (1) AC cho US Must / Should còn thiếu (US-01, 04, 05, 10, 12 có kịch bản; cần chuẩn hóa thành AC có mã); (2) test cho quy tắc cũ chưa được bảo vệ trước khi sửa `cancelAppointment` / `updateSlot`; (3) nội dung câu chữ tiếng Việt cho từng loại thông báo; (4) thiết kế giao diện (bố cục thẻ đề xuất, bảng danh sách chờ).

## Thống kê quyết định Human

| Nhóm | Số quyết định | Khác khuyến nghị AI |
| --- | ---: | --- |
| AD (kiến trúc) | 6 | 0 |
| RD (rủi ro) | 5 | 2 (RD-03, RD-04) |
| DOQ + AC-GAP | 4 | 0 |
| Phê duyệt checkpoint | 5 (Bước 1–2, 3, 4, 5.1, 5.2) | — |
