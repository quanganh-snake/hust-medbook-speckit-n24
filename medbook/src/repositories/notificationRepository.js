const { query } = require("../db/pool");

// Mọi hàm ghi nhận `client` của giao dịch đang làm thay đổi trạng thái (AD-05, BR-20).

async function notifyPatient(client, patientId, { type, message, offerId = null, slotId = null }) {
  await client.query(
    `insert into notifications (recipient_user_id, type, message, offer_id, slot_id)
     select u.id, $2, $3, $4, $5 from users u where u.patient_id = $1 and u.role = 'patient'`,
    [patientId, type, message, offerId, slotId],
  );
}

async function notifyDoctor(client, doctorId, { type, message, offerId = null, slotId = null }) {
  await client.query(
    `insert into notifications (recipient_user_id, type, message, offer_id, slot_id)
     select u.id, $2, $3, $4, $5 from users u where u.doctor_id = $1 and u.role = 'doctor'`,
    [doctorId, type, message, offerId, slotId],
  );
}

/** DOQ-02: một dòng cho vai trò `staff`, mọi nhân viên cùng thấy. */
async function notifyStaff(client, { type, message, offerId = null, slotId = null }) {
  await client.query(
    `insert into notifications (recipient_role, type, message, offer_id, slot_id)
     values ('staff', $1, $2, $3, $4)`,
    [type, message, offerId, slotId],
  );
}

async function listForUser(user) {
  return query(
    `select id, type, message, offer_id as "offerId", slot_id as "slotId", created_at as "createdAt"
     from notifications
     where recipient_user_id = $1 or recipient_role = $2
     order by created_at desc, id desc
     limit 50`,
    [user.id, user.role],
  );
}

module.exports = { notifyPatient, notifyDoctor, notifyStaff, listForUser };
