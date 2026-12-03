// contracts/events.md §5. Chỉ dùng dữ liệu slot của chính thông báo — không tên / ưu tiên bệnh nhân khác (BR-21).

function viDate(iso) {
  const [year, month, day] = String(iso).split("-");
  return `${day}/${month}/${year}`;
}

const TEMPLATES = {
  offer_created: (v) =>
    `Có khung giờ trống cho bạn: ${v.doctorName}, ${viDate(v.date)} ${v.startTime}. Vui lòng phản hồi trước ${v.deadline}.`,
  offer_accepted: (v) =>
    `Bạn đã nhận lịch ${v.doctorName}, ${viDate(v.date)} ${v.startTime}. Lịch đang chờ nhân viên xác nhận.`,
  offer_expired: (v) =>
    `Đề xuất khung giờ ${viDate(v.date)} ${v.startTime} đã hết hạn. Bạn vẫn ở trong danh sách chờ.`,
  offer_withdrawn: (v) =>
    `Đề xuất khung giờ ${viDate(v.date)} ${v.startTime} đã được nhân viên thu hồi. Bạn vẫn ở trong danh sách chờ.`,
  offer_cancelled: (v) => `Đề xuất khung giờ ${viDate(v.date)} ${v.startTime} không còn hiệu lực.`,
  slot_filled: (v) =>
    `Khung giờ ${v.doctorName}, ${viDate(v.date)} ${v.startTime} đã được lấp từ danh sách chờ.`,
  no_candidate: (v) =>
    `Khung giờ ${v.doctorName}, ${viDate(v.date)} ${v.startTime} không có bệnh nhân phù hợp trong danh sách chờ — đã mở cho đặt thường.`,
  insufficient_time: (v) =>
    `Khung giờ ${v.doctorName}, ${viDate(v.date)} ${v.startTime} quá sát giờ khám để mời từ danh sách chờ — đã mở cho đặt thường.`,
  urgent_offer_pending: (v) =>
    `Đề xuất cho bệnh nhân mức Khẩn (${v.doctorName}, ${viDate(v.date)} ${v.startTime}) chưa được phản hồi — cân nhắc gọi nhắc.`,
};

/** `slot` cần doctorName, date (YYYY-MM-DD), startTime; `extra` bổ sung biến riêng (deadline). */
function renderMessage(type, slot, extra = {}) {
  return TEMPLATES[type]({ ...slot, ...extra });
}

module.exports = { renderMessage };
