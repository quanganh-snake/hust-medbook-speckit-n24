# 04 — Component Design (Structural View)

> **WB-2 · Activity 2 · Bước 4 — View 1.** Chi tiết hóa quyết định **AD-01 = B** (Outbox + Offer Engine trong tiến trình + sweeper). Ưu tiên Reuse → Extend → New. Cây thư mục đầy đủ: `medbook/specs/001-waiting-list/plan.md` §Project Structure.

## 1. Sơ đồ thành phần

```mermaid
flowchart TB
  subgraph UI[public/js — SPA vanilla]
    PV[views/patient.js EXT]
    SV[views/staff.js EXT]
    DV[views/doctor.js NEW]
    AV[views/admin.js NEW]
  end
  subgraph R[Routes]
    AR[appointments.routes REUSE]
    DR[doctors.routes REUSE]
    WR[waitlist.routes NEW]
    OR[offers.routes NEW]
    NR[notifications.routes NEW]
    DOR[doctor.routes NEW]
    ADR[admin.routes NEW]
  end
  subgraph S[Services]
    AS[appointmentService EXT]
    SS[slotService MOD]
    WS[waitlistService NEW]
    OS[offerService NEW]
    OE[offerEngine NEW]
    NS[notificationService NEW]
    DS[doctorScheduleService NEW]
    CS[settingsService NEW]
  end
  BUS((waitlistBus NEW))
  JOB[jobs/offerSweeper NEW]
  subgraph Repo[Repositories]
    SR[slotRepository EXT]
    APR[appointmentRepository EXT]
    WRP[waitlistRepository NEW]
    ORP[offerRepository NEW]
    ER[slotEventRepository NEW]
    NRP[notificationRepository NEW]
    CR[settingsRepository NEW]
  end
  UI --> R
  AR --> AS
  DR --> SS
  WR --> WS
  OR --> OS
  NR --> NS
  DOR --> DS
  ADR --> CS
  AS --> ER & WRP & SR & APR
  SS --> ER & WRP & ORP & SR
  AS -. emit .-> BUS
  SS -. emit .-> BUS
  OS -. emit .-> BUS
  WS -. emit .-> BUS
  BUS -. nghe .-> OE
  JOB --> OE
  OE --> ORP & WRP & SR & APR & ER & NRP & CR
  OS --> ORP & SR & APR & WRP & NRP
```

Quy tắc: service không gọi service (C-03) — phối hợp qua dữ liệu (bảng `slot_events`, vòng mời `open`) và tín hiệu `waitlist:work` không mang dữ liệu. **Chỉ `offerEngine` tạo đề xuất và kết thúc vòng mời.**

## 2. Structural View

| Component | Reuse / New / Extend | Responsibility | Requirement liên quan |
| --- | :---: | --- | --- |
| `demoAuth`, `requireRole` | Reuse | Xác thực header, chặn vai trò cho 4 vai trò | BR-01 |
| `authService`, `userRepository` | Extend | Đăng nhập vai trò mới; `findDoctorIdByUser`; hình dạng người dùng công khai **không đổi** | BR-01, R-04 |
| `migrate.js` | Extend | 8 bảng mới, CHECK vai trò, `users.doctor_id`, 6 chỉ mục duy nhất / tìm kiếm mới | BR-01, INV-2…4 |
| `seed.js` | Extend | 6 tài khoản doctor, 1 admin, cấu hình mặc định — `on conflict do nothing` | BR-30, C-09 |
| `appointmentService.cancelAppointment` | Extend | Trong giao dịch cũ: quyết định giữ slot (có mục chờ cùng chuyên khoa và engine bật) — giữ thì tạo vòng `open`; ghi `slot_events`; sau commit phát `waitlist:work` | BR-09 a, AD-06 |
| `appointmentService.bookAppointment` | Reuse | Từ chối 409 vì slot đang giữ có `status = 'booked'` | BR-15 |
| `slotService.updateSlot` | **Modify** | Chuyển sang giao dịch có khóa slot (đóng HT-GAP-10); mở lại slot chặn = kích hoạt; chặn slot đang giữ = hủy đề xuất, dừng vòng; sửa giờ / mở lại slot đang giữ = 409 | BR-09 b, BR-27 |
| `waitlistService` | New | Tạo mục chờ, đổi ưu tiên + lịch sử, rời / gỡ (hủy đề xuất đang giữ), danh sách theo thứ tự xét, lịch sử mục chờ, danh sách bệnh nhân cho staff | BR-04…08, 22, 24, 25 |
| `offerEngine` | New | `tick()`: hết hạn đề xuất, hết hiệu lực mục chờ, xử lý `slot_events`, chọn ứng viên tiếp theo cho vòng `open`, báo staff đề xuất Khẩn chờ lâu; mở / kết thúc vòng; giữ / nhả slot; chế độ xả khi tắt engine | BR-08 (hết hiệu lực), 09, 10, 11, 12, 13, 14, 17 (hết hạn), 19, 23, 26, 28, 32, 33 |
| `offerService` | New | Chấp nhận (giao dịch nguyên tử tạo lịch), từ chối, rút (bắt buộc lý do); danh sách đề xuất cho staff / bệnh nhân; kiểm sở hữu | BR-16, 17 (từ chối), 18, 21, 34 |
| `notificationRepository` + `notificationService` | New | Repository: ghi thông báo theo loại cố định, cùng giao dịch của bên gọi; service: đọc thông báo của người gọi | BR-20, 21 |
| `doctorScheduleService` | New | Lịch hẹn, slot của bác sĩ gắn tài khoản; ẩn số điện thoại | BR-02, 31 |
| `settingsService` | New | Đọc / sửa X, T trong khoảng hợp lệ, ghi lịch sử; báo cáo tồn đọng của engine cho admin (API-20) | BR-03, 29; RD-04 |
| `slotRepository` | Extend | `findForUpdateWithContext` (bác sĩ, chuyên khoa, `slot_start_at` theo UTC+7) | BR-12, 23 |
| `appointmentRepository` | Extend | `countOverlapping(patientId, slot)`, `countActiveInSpecialization`, `listByDoctor`; `create` dùng lại | BR-07, 16, 28, 31 |
| `waitlistRepository`, `offerRepository`, `slotEventRepository`, `settingsRepository`, `patientRepository` | New | SQL tham số hóa, update có điều kiện `… where status = … returning` | C-04, C-05 |
| `waitlistBus` (`src/events/`) | New | `EventEmitter` phát `waitlist:work` — không mang dữ liệu | AD-01 |
| `offerSweeper` (`src/jobs/`) | New | `setInterval(15 s)` + chạy ngay khi khởi động → `offerEngine.tick()`; không chạy chồng | BR-32, AD-03 |
| `config.js` | New | `WAITLIST_ENGINE_ENABLED` (false = chế độ xả — RD-05), `WAITLIST_SWEEP_INTERVAL_MS` | Rollback (03 §5) |
| `server.js` | Extend | Gắn 5 router; `start()` khởi động sweeper nếu engine bật; endpoint mới trả "Lỗi máy chủ" cho lỗi 500 | C-08 |
| `views/patient.js` | Extend | Thẻ đề xuất (chấp nhận + chọn hình thức / từ chối), "Danh sách chờ của tôi", thông báo | US-10…14 |
| `views/staff.js` | Extend | Bảng danh sách chờ (tạo, đổi ưu tiên, gỡ, lịch sử), đề xuất đang chờ (rút), thông báo; nhãn "Đang giữ cho danh sách chờ" | US-01, 04…09 |
| `views/doctor.js`, `views/admin.js` | New | Lịch của bác sĩ; cấu hình X, T + lịch sử | US-15…18 |
| `tests/waitlist.test.js` | New | Ca theo AC, ca đồng thời | Constitution VIII |
| `tests/api.test.js` | Reuse | Không sửa | C-01 |

## 3. Thành phần cố ý **không** thêm

| Không thêm | Lý do |
| --- | --- |
| Message broker, worker tiến trình riêng | AD-01 = B; C-02 |
| Trạng thái `held` cho `slots` | AD-02 = A |
| Service "orchestrator" gọi các service khác | C-03 |
| Kênh email / SMS | D-18 |

## 4. Human Checkpoint — Bước 4

| Câu hỏi | Kết quả |
| --- | --- |
| Boundary và responsibility hợp lý? | ✅ Human phê duyệt (2026-12-03) |
| Ưu tiên Reuse → Extend → New? | ✅ 13/16 endpoint cũ, `bookAppointment`, chỉ mục duy nhất, `requireRole` dùng nguyên |
| Có thành phần thêm mà không có lý do? | ✅ Không — mỗi thành phần mới trỏ về BR ở cột cuối |
| Có điểm AI tự giả định? | BR-20 / BR-21 đặt ở nhiều service theo dữ liệu mỗi service sở hữu — ghi nhận ở `10-RequirementTraceability.md` |
