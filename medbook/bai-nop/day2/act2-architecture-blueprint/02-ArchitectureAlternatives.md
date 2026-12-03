# 02 — Architecture Alternatives

> **WB-2 · Activity 2 · Bước 2 — Architecture Exploration.** Ba phương án khác nhau về **cách tổ chức và phối hợp thành phần**, cùng đáp ứng requirement của [`01-ImpactAnalysis.md`](./01-ImpactAnalysis.md). AI **không** chọn phương án cuối cùng ở bước này.
> Phương án dùng message broker (RabbitMQ / Redis) đã được xét và **loại ngay** vì thêm dịch vụ hạ tầng và dependency runtime (Constitution II, C-02).

## 1. Ba phương án

### Option A — Xử lý đồng bộ trong giao dịch hiện có (Inline Transactional)

Logic danh sách chờ là một module nghiệp vụ dùng chung (`waitlistDomain`), được gọi **bên trong** giao dịch hủy lịch và sửa slot. Cùng một giao dịch: hủy lịch → chọn ứng viên → tạo đề xuất → giữ slot. Hết hạn được xử lý "lười" khi có người đọc / thao tác đề xuất, cộng một bộ quét định kỳ trong tiến trình.

```mermaid
flowchart LR
  R[Route cancel] --> AS[appointmentService.cancel]
  AS -->|cùng giao dịch| WD[waitlistDomain.startRound]
  WD --> REPO[(offers / waitlist / slots)]
  SW[Sweeper trong tiến trình] --> WD
```

### Option B — Outbox + Offer Engine trong tiến trình (Event-driven, in-process)

Giao dịch hủy lịch / mở lại slot chỉ ghi thêm **một dòng sự kiện** `slot_freed` vào bảng sự kiện (outbox) — cùng giao dịch nên không mất sự kiện. Sau commit, **Offer Engine** (service mới, gọi xuống repository) được "đánh thức" ngay trong tiến trình; đồng thời một **sweeper** chạy định kỳ (≤ 15 giây) xử lý sự kiện tồn đọng và đề xuất hết hạn. Engine chạy giao dịch riêng: khóa slot, chọn ứng viên, tạo đề xuất.

```mermaid
flowchart LR
  R1[Route cancel / PUT slot] --> AS[appointmentService / slotService]
  AS -->|cùng giao dịch| EV[(slot_events)]
  AS -. sau commit: nudge .-> OE[Offer Engine]
  SW[Sweeper ≤15s] --> OE
  OE --> EV
  OE --> DB[(offers / rounds / waitlist / slots / notifications)]
  R2[Route offers accept/decline] --> OS[offerService] --> DB
```

### Option C — Outbox + Worker tiến trình riêng (Event-driven, out-of-process)

Như B về bảng sự kiện, nhưng mọi xử lý vòng mời và hết hạn chạy trong **một tiến trình Node riêng** (`worker.js`, container thứ hai cùng image trong `docker-compose.yml`), polling bảng sự kiện và đề xuất hết hạn. Tiến trình API chỉ ghi sự kiện và xử lý chấp nhận / từ chối.

```mermaid
flowchart LR
  API[API process] -->|ghi sự kiện| EV[(slot_events)]
  W[Worker process - polling] --> EV
  W --> DB[(offers / rounds / waitlist / slots)]
  API -->|accept / decline| DB
```

## 2. Bảng so sánh

| | Option A — Inline | Option B — Outbox + Engine in-process | Option C — Outbox + Worker riêng |
| --- | --- | --- | --- |
| **Ý tưởng chính** | Mọi thứ xảy ra trong giao dịch hủy / sửa slot | Ghi sự kiện cùng giao dịch, xử lý sau commit trong cùng tiến trình | Ghi sự kiện cùng giao dịch, xử lý ở tiến trình khác |
| **Reuse** | `appointmentService`, `slotService`, repositories, chỉ mục duy nhất, `bookAppointment` | Như A + giữ nguyên ranh giới giao dịch cũ | Như B |
| **Extend / New** | Extend sâu 2 service cũ; New: module domain, bảng offers/waitlist, sweeper | Extend nhẹ 2 service cũ (1 lệnh ghi sự kiện); New: `offerEngine`, `waitlistService`, `offerService`, bảng sự kiện, sweeper | Như B + New: `worker.js`, service compose thứ hai |
| **Integration Approach** | Gọi hàm đồng bộ trong giao dịch | Outbox + nudge trong tiến trình + quét định kỳ | Outbox + polling liên tiến trình |
| **API / data thay đổi** | Endpoint mới cho mục chờ, đề xuất; bảng mới; không bảng sự kiện | Như A + bảng `slot_events` | Như B + cấu hình triển khai mới |
| **Requirement chính** | US-02, 03, 11; BR-09, 15, 16; BR-32 phụ thuộc sweeper | US-02, 03, 11; BR-09, 13…17, 32; C-03, C-06 | Như B |
| **Ưu điểm** | Nguyên tử tuyệt đối: slot không bao giờ "trống" giữa hủy và mời; ít thành phần | Không làm chậm / làm hỏng giao dịch hủy; không mất sự kiện khi sập; tôn trọng "service không gọi service"; tắt được engine bằng cờ cấu hình | Cô lập lỗi engine khỏi API; mở rộng worker độc lập |
| **Hạn chế** | Hủy lịch thất bại nếu logic danh sách chờ lỗi → **phá HT-BR-09** (C-01); giao dịch dài giữ khóa slot + lịch; service cũ phụ thuộc module mới (lách C-03) | Có khe thời gian từ commit đến khi engine chạy (I-6); thêm một bảng và một tác vụ nền | Hai tiến trình phải vận hành; độ trễ = chu kỳ polling; test tích hợp cần chạy worker; tăng độ phức tạp so với quy mô demo |
| **Trade-off chính** | Đơn giản + nguyên tử ↔ rủi ro hồi quy chức năng cũ | Tách rời + an toàn ↔ thêm bảng sự kiện, nhất quán "sau commit" | Cô lập + mở rộng ↔ chi phí vận hành, triển khai |
| **Risk / Assumption** | Rollback khó (logic cài vào giao dịch cũ); `Cần xác nhận`: chấp nhận cancel chậm hơn | Khe I-6 → cần AD-06; nhiều bản chạy cùng lúc phải an toàn nhờ update có điều kiện | `Cần xác nhận`: đội vận hành chấp nhận thêm container; CI phải chạy worker |

## 3. Human Checkpoint — Bước 2

| Câu hỏi | Kết quả AI tự kiểm / chờ Human |
| --- | --- |
| Các phương án khác nhau thật về cách tổ chức? | ✅ Đồng bộ trong giao dịch / sự kiện + xử lý trong tiến trình / sự kiện + tiến trình riêng |
| Mỗi phương án giải quyết requirement quan trọng? | ✅ cả ba; A yếu ở C-01 (hồi quy) |
| Có bỏ sót khả năng Reuse? | ✅ Cả ba tái dùng `bookAppointment` để chặn đặt thường slot đang giữ (nếu AD-02 = giữ ở `booked`) |
| Có component mới chưa cần thiết? | ⚠️ C thêm tiến trình riêng — chỉ cần khi chạy nhiều bản / tải lớn |
| Phương án thay đổi quá lớn so với requirement? | ⚠️ C |
| Assumption làm đổi tính khả thi | I-6 (khe thời gian), A-01 (một tiến trình) |
| Phê duyệt danh sách phương án | ✅ Human đồng ý (2026-12-03) → chọn ở [`03`](./03-ArchitectureDecision.md) |
