# Implementation Plan: Dynamic Appointment Rescheduling & Waiting List Management

**Branch**: `001-waiting-list` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-waiting-list/spec.md` + Architecture Blueprint `wb2/act2-architecture-blueprint/` (AD-01 = Option B, Human 2026-12-03)

## Summary

Khi một slot trở nên khả dụng (hủy lịch hoặc staff mở lại slot chặn), hệ thống mời tuần tự bệnh nhân phù hợp nhất trong danh sách chờ, giữ slot trong thời hạn trả lời, xử lý chấp nhận / từ chối / hết hạn và thông báo in-app cho bệnh nhân, staff, bác sĩ. Hướng kỹ thuật (research R-01): **Outbox + Offer Engine trong tiến trình + sweeper 15 giây** — giao dịch cũ chỉ ghi một dòng `slot_events`; `offerEngine` là thành phần duy nhất tạo đề xuất và kết thúc vòng mời; mọi chuyển trạng thái là update có điều kiện; slot đang giữ biểu diễn bằng `slots.status = 'booked'` + vòng mời `open` nên 13/16 endpoint cũ không đổi.

## Technical Context

**Language/Version**: Node.js 20 (CommonJS)

**Primary Dependencies**: `express` ^4.19.2, `pg` ^8.12.0 — không thêm (Constitution II); dùng `events.EventEmitter` của Node

**Storage**: PostgreSQL 16 — 8 bảng mới, 1 cột + 1 CHECK mới ở `users` (data-model.md)

**Testing**: `node --test` + `node:assert`, test tích hợp HTTP thật + PostgreSQL thật; file mới `tests/waitlist.test.js`, `tests/legacy-rules.test.js`; 14 test cũ không sửa. Các file test chia sẻ một DB và đều `truncate` trước mỗi test ⇒ **chạy tuần tự theo file** (`node --test --test-concurrency=1`, analyze A1). Dữ liệu thời gian trong test tạo tương đối với `now()` theo `Asia/Ho_Chi_Minh` (A4)

**Target Platform**: Docker Compose (`node:20-alpine` + `postgres:16`), một tiến trình ứng dụng

**Project Type**: Web application một khối (Express phục vụ API + SPA vanilla trong `public/`)

**Performance Goals**: đề xuất hết hạn được xử lý và người tiếp theo được mời ≤ 1 phút sau hạn (SC-003); thao tác chấp nhận / từ chối hoàn tất trong một request

**Constraints**: không đổi hợp đồng 16 endpoint với dữ liệu cũ; giao dịch + khóa dòng cho mọi đổi `slots.status`; thời gian so sánh theo `Asia/Ho_Chi_Minh`; lỗi tiếng Việt không lộ SQL

**Scale/Scope**: dữ liệu demo (6 bác sĩ, vài chục slot, 5 bệnh nhân); 20 endpoint mới, 2 endpoint cũ đổi hành vi có điều kiện; 2 màn hình mới (doctor, admin), 2 màn hình mở rộng (patient, staff)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Nguyên tắc | Trước Phase 0 | Sau Phase 1 | Bằng chứng |
| --- | :---: | :---: | --- |
| I. Không phá hợp đồng | ✅ | ✅ | `contracts/api.md` §2: chỉ HT-API-16, HT-API-11 đổi hành vi, **chỉ** khi có mục chờ hoặc slot đang giữ — trạng thái không tồn tại trước đây; HT-API-02 thêm phần tử, giữ hình dạng; seed không có mục chờ ⇒ 14 test giữ nguyên |
| II. Không dependency | ✅ | ✅ | Chỉ `EventEmitter`, `setInterval` của Node |
| III. Phân lớp | ✅ | ✅ | Service cũ chỉ gọi repository mới (`slotEventRepository`, `waitlistRepository.countWaitingBySpecialization`); phối hợp giữa service qua `waitlistBus` (không phải lời gọi service) |
| IV. SQL tham số hóa | ✅ | ✅ | Repository mới theo mẫu `slotSelect` / `appointmentSelect` |
| V. Đồng thời an toàn | ✅ | ✅ | Thứ tự khóa R-07; `updateSlot` chuyển sang giao dịch (đóng HT-GAP-10); 4 chỉ mục duy nhất mới (INV-2…4) |
| VI. BR có mã + chủ | ✅ | ✅ | `10-RequirementTraceability.md`: mỗi BR-01…32 có đúng một thành phần chịu trách nhiệm |
| VII. Tài liệu trước | ✅ | ✅ | Blueprint + plan trước code |
| VIII. Test từ AC | ✅ | ✅ | `quickstart.md` + kế hoạch test: mỗi AC-02.x / 03.x / 11.x một ca; ca đồng thời AC-11.8, 11.9, AC-02.9 |

Không có vi phạm → Complexity Tracking để trống.

## Project Structure

### Documentation (this feature)

```text
specs/001-waiting-list/
├── spec.md
├── plan.md              # file này
├── research.md          # R-01…R-09
├── data-model.md        # ENT-01…ENT-08, INV-1…6
├── quickstart.md        # kịch bản kiểm chứng thủ công + lệnh test
├── contracts/
│   ├── api.md           # API-01…API-20 + thay đổi HT-API-11, 16, 02
│   └── events.md        # EV-01…EV-04, chế độ xả + loại thông báo
└── checklists/
    └── requirements.md
```

### Source Code (repository root = `medbook/`)

```text
server.js                         # + gắn 5 router mới; start(): khởi động offerSweeper nếu engine bật
src/
├── config.js                     # MỚI: WAITLIST_ENGINE_ENABLED, WAITLIST_SWEEP_INTERVAL_MS
├── events/waitlistBus.js         # MỚI: EventEmitter 'waitlist:work'
├── jobs/offerSweeper.js          # MỚI: setInterval → offerEngine.tick()
├── db/migrate.js                 # + bảng ENT-01…08, CHECK vai trò, users.doctor_id
├── db/seed.js                    # + 6 doctor, 1 admin, waitlist_settings (on conflict do nothing)
├── services/
│   ├── appointmentService.js     # EXTEND cancelAppointment: giữ slot / ghi slot_events / emit
│   ├── slotService.js            # MODIFY updateSlot: giao dịch, BR-27, kích hoạt khi mở lại
│   ├── waitlistService.js        # MỚI: mục chờ, ưu tiên, rời / gỡ, lịch sử, danh sách bệnh nhân
│   ├── offerEngine.js            # MỚI: tick, processEvents, expireOffers, expireEntries, selectNext
│   ├── offerService.js           # MỚI: accept, decline, withdraw, danh sách đề xuất
│   ├── notificationService.js    # MỚI: đọc thông báo của người gọi
│   ├── doctorScheduleService.js  # MỚI: lịch, slot của bác sĩ đăng nhập
│   └── settingsService.js        # MỚI: X, T + lịch sử; tình trạng tồn đọng (API-20)
├── repositories/
│   ├── waitlistRepository.js     # MỚI (+ priority_changes)
│   ├── offerRepository.js        # MỚI (offers + offer_rounds)
│   ├── slotEventRepository.js    # MỚI
│   ├── notificationRepository.js # MỚI
│   ├── settingsRepository.js     # MỚI (+ settings_changes)
│   ├── patientRepository.js      # MỚI (danh sách bệnh nhân cho staff)
│   ├── appointmentRepository.js  # + countOverlapping, countActiveInSpecialization, listByDoctor
│   ├── slotRepository.js         # + findForUpdateWithContext (doctor, specialization, slot_start_at)
│   └── userRepository.js         # + findDoctorIdByUser
└── routes/
    ├── waitlist.routes.js        # MỚI: API-01…06, 09, 10
    ├── offers.routes.js          # MỚI: API-07, 08, 11, 12, 13
    ├── notifications.routes.js   # MỚI: API-14
    ├── doctor.routes.js          # MỚI: API-15, 16
    ├── admin.routes.js           # MỚI: API-17…20
    └── _wrap.js                  # MỚI: bọc lỗi 500 → "Lỗi máy chủ" cho router mới (S-05)
public/
├── index.html                    # + khu vực doctor, admin; thẻ đề xuất, danh sách chờ
├── js/state.js                   # + nhãn trạng thái mục chờ / đề xuất / ưu tiên
├── js/main.js                    # + điều hướng 4 vai trò, nạp thông báo
└── js/views/{patient,staff}.js + doctor.js, admin.js (MỚI)
tests/
├── api.test.js                   # KHÔNG SỬA
├── legacy-rules.test.js          # MỚI: quy tắc cũ chưa có test (HT-BR-09, 15) — trước khi sửa service cũ
└── waitlist.test.js              # MỚI
```

**Structure Decision**: giữ cấu trúc một khối hiện có (route → service → repository, ADR-006); thêm hai thư mục nhỏ `src/events/`, `src/jobs/` cho tín hiệu trong tiến trình và tác vụ nền — cả hai không chứa luật nghiệp vụ.

## Complexity Tracking

Không có vi phạm Constitution cần giải trình.
