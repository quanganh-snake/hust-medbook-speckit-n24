const notificationRepository = require("../repositories/notificationRepository");

/** API-14: thông báo của người gọi và của vai trò staff (DOQ-02); bệnh nhân chỉ thấy của mình (BR-21). */
async function listMine(user) {
  return notificationRepository.listForUser(user);
}

module.exports = { listMine };
