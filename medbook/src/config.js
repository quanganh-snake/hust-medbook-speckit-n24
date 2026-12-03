const DEFAULT_SWEEP_INTERVAL_MS = 15000;
const MAX_SWEEP_INTERVAL_MS = 60000;

// Chu kỳ > 60 s làm hỏng SC-003 (hết hạn được xử lý trong ≤ 1 phút) nên bị thay bằng mặc định.
function sweepIntervalMs(raw) {
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value) || value <= 0 || value > MAX_SWEEP_INTERVAL_MS) {
    return DEFAULT_SWEEP_INTERVAL_MS;
  }
  return value;
}

module.exports = {
  /** RD-05: `false` = chế độ xả — không giữ slot, không tạo đề xuất mới. Đọc mỗi lần để test bật/tắt được. */
  get waitlistEngineEnabled() {
    return process.env.WAITLIST_ENGINE_ENABLED !== "false";
  },
  get sweepIntervalMs() {
    return sweepIntervalMs(process.env.WAITLIST_SWEEP_INTERVAL_MS);
  },
};
