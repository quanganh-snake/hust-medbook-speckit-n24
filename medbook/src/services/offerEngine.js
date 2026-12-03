const { withTransaction } = require("../db/pool");
const config = require("../config");
const slotRepository = require("../repositories/slotRepository");
const offerRepository = require("../repositories/offerRepository");
const waitlistRepository = require("../repositories/waitlistRepository");
const slotEventRepository = require("../repositories/slotEventRepository");
const settingsRepository = require("../repositories/settingsRepository");
const notificationRepository = require("../repositories/notificationRepository");
const { renderMessage } = require("../utils/notificationTemplates");

// Offer Engine (AD-01 B, contracts/events.md EV-04). Mọi trạng thái nằm trong CSDL;
// `running` / `rerun` chỉ chống chạy chồng trong một tiến trình.
const BATCH_LIMIT = 20;
let running = false;
let rerun = false;

/** Kết thúc vòng, trả slot cho đặt thường, báo staff (BR-12, BR-19). */
async function releaseSlot(client, slot, roundId, outcome) {
  await offerRepository.endRound(client, roundId, outcome);
  await slotRepository.updateStatus(client, slot.id, "available");
  await notificationRepository.notifyStaff(client, {
    type: outcome,
    message: renderMessage(outcome, slot),
    slotId: slot.id,
  });
}

/**
 * Mời người tiếp theo của vòng đang mở. Phải gọi trong giao dịch đã khóa slot rồi vòng.
 * BR-10…14, BR-19. Trả về 'pending' | 'offered' | 'no_candidate' | 'insufficient_time'.
 */
async function offerNext(client, slot, roundId) {
  if (await offerRepository.hasPendingInRound(client, roundId)) return "pending";

  const settings = await settingsRepository.get(client);
  if (!(await slotRepository.hasLeadTime(client, slot.id, settings.minLeadMinutes))) {
    await releaseSlot(client, slot, roundId, "insufficient_time");
    return "insufficient_time";
  }

  const candidate = await offerRepository.findCandidate(client, slot, roundId);
  if (!candidate) {
    await releaseSlot(client, slot, roundId, "no_candidate");
    return "no_candidate";
  }

  const offer = await offerRepository.createOffer(client, {
    roundId,
    slotId: slot.id,
    entryId: candidate.id,
    patientId: candidate.patientId,
    responseMinutes: settings.responseMinutes,
  });
  await notificationRepository.notifyPatient(client, candidate.patientId, {
    type: "offer_created",
    message: renderMessage("offer_created", slot, { deadline: offer.deadline }),
    offerId: offer.id,
    slotId: slot.id,
  });
  return "offered";
}

/**
 * EV-01/EV-02: một sự kiện slot trống, một giao dịch. Khóa: sự kiện → slot → vòng.
 * Sự kiện có vòng (giữ ở giao dịch nguồn) → mời; sự kiện không giữ → mở vòng nếu slot vẫn trống.
 */
async function processNextEvent(eventId) {
  return withTransaction(async (client) => {
    const event = await slotEventRepository.claimById(client, eventId);
    if (!event) return null;

    const slot = await slotRepository.findForUpdateWithContext(client, event.slotId);
    let round = await offerRepository.findOpenRoundForUpdate(client, event.slotId);
    // CR-01: sự kiện không giữ slot chỉ mở vòng khi lúc này đã có người chờ cùng chuyên khoa;
    // nếu không, slot giữ nguyên `available` như hành vi cũ của HT-API-16 / HT-API-11.
    if (
      config.waitlistEngineEnabled &&
      !round &&
      event.roundId === null &&
      slot.status === "available" &&
      (await waitlistRepository.hasWaitingInSpecialization(client, slot.specializationId))
    ) {
      await slotRepository.updateStatus(client, slot.id, "booked");
      round = await offerRepository.openRound(client, slot.id);
    }
    const outcome = config.waitlistEngineEnabled && round
      ? await offerNext(client, slot, round.id)
      : "skipped";
    await slotEventRepository.markProcessed(client, event.id);
    return outcome;
  });
}

/** EV-04 việc 4: vòng đang mở mà chưa có đề xuất chờ (sau từ chối / hết hạn / rút). */
async function processRound(slotId) {
  return withTransaction(async (client) => {
    const slot = await slotRepository.findForUpdateWithContext(client, slotId);
    const round = await offerRepository.findOpenRoundForUpdate(client, slotId);
    if (!round) return "skipped";
    return offerNext(client, slot, round.id);
  });
}

/** BR-17, BR-32: quá hạn tự động, khóa slot rồi đề xuất để không đua với accept. */
async function expireOffer(ref) {
  return withTransaction(async (client) => {
    const slot = await slotRepository.findForUpdateWithContext(client, ref.slotId);
    const offer = await offerRepository.findOfferForUpdate(client, ref.id);
    if (!offer || offer.status !== "pending" || !offer.isExpired) return false;
    await offerRepository.endOffer(client, offer.id, "expired");
    await notificationRepository.notifyPatient(client, offer.patientId, {
      type: "offer_expired",
      message: renderMessage("offer_expired", slot),
      offerId: offer.id,
      slotId: slot.id,
    });
    return true;
  });
}

/** BR-08, BR-25: mục chờ quá ngày ưu tiên không còn là ứng viên; đề xuất của nó bị hủy. */
async function expireEntry(ref) {
  return withTransaction(async (client) => {
    const slot = ref.slotId
      ? await slotRepository.findForUpdateWithContext(client, ref.slotId)
      : null;
    const offer = ref.offerId ? await offerRepository.findOfferForUpdate(client, ref.offerId) : null;
    const entry = await waitlistRepository.findForUpdate(client, ref.id);
    if (!entry || entry.status !== "waiting") return false;
    const date = await client.query(
      `select preferred_to < (now() at time zone 'Asia/Ho_Chi_Minh')::date as expired
       from waitlist_entries where id = $1`,
      [entry.id],
    );
    if (!date.rows[0].expired) return false;
    if (offer && offer.status === "pending" && offer.entryId === entry.id) {
      await offerRepository.endOffer(client, offer.id, "cancelled", { endReason: "entry_closed" });
      await notificationRepository.notifyPatient(client, entry.patientId, {
        type: "offer_cancelled",
        message: renderMessage("offer_cancelled", slot),
        offerId: offer.id,
        slotId: slot.id,
      });
    }
    await waitlistRepository.close(client, entry.id, "expired");
    return true;
  });
}

/** BR-33: chỉ một cảnh báo / đề xuất Khẩn sau nửa khoảng trả lời THỰC. */
async function alertUrgent(ref) {
  return withTransaction(async (client) => {
    const slot = await slotRepository.findForUpdateWithContext(client, ref.slotId);
    const offer = await offerRepository.findOfferForUpdate(client, ref.id);
    if (!offer || offer.status !== "pending") return false;
    if (!(await offerRepository.markUrgentAlerted(client, offer.id))) return false;
    await notificationRepository.notifyStaff(client, {
      type: "urgent_offer_pending",
      message: renderMessage("urgent_offer_pending", slot),
      offerId: offer.id,
      slotId: slot.id,
    });
    return true;
  });
}

/** RD-05: chế độ xả đóng vòng không có đề xuất pending; không mời mới. */
async function drainRound(slotId) {
  return withTransaction(async (client) => {
    const slot = await slotRepository.findForUpdateWithContext(client, slotId);
    const round = await offerRepository.findOpenRoundForUpdate(client, slotId);
    if (!round || await offerRepository.hasPendingInRound(client, round.id)) return false;
    await offerRepository.endRound(client, round.id, "stopped");
    await slotRepository.updateStatus(client, slot.id, "available");
    return true;
  });
}

/** F-02: một việc lỗi được ghi log, việc khác vẫn chạy; việc lỗi được thử lại ở lượt sau. */
async function attempt(label, stats, work) {
  try {
    return await work();
  } catch (error) {
    stats.errors += 1;
    console.error(`[offerEngine] ${label}:`, error);
    return null;
  }
}

async function runOnce() {
  const stats = { expired: 0, entriesExpired: 0, events: 0, offered: 0, released: 0, alerts: 0, drained: 0, errors: 0 };
  const count = (outcome) => {
    if (outcome === "offered") stats.offered += 1;
    if (outcome === "no_candidate" || outcome === "insufficient_time") stats.released += 1;
  };
  const expired = await attempt("list_expired", stats, () => offerRepository.listOverdue(BATCH_LIMIT));
  for (const ref of expired || []) {
    if (await attempt(`expire offer ${ref.id}`, stats, () => expireOffer(ref))) stats.expired += 1;
  }
  const entries = await attempt("list_entries_expired", stats, () =>
    offerRepository.listEntryExpirations(BATCH_LIMIT),
  );
  for (const ref of entries || []) {
    if (await attempt(`expire entry ${ref.id}`, stats, () => expireEntry(ref))) stats.entriesExpired += 1;
  }
  const eventIds = await attempt("list_events", stats, () => slotEventRepository.listPendingIds(BATCH_LIMIT));
  for (const id of eventIds || []) {
    const outcome = await attempt(`slot_event ${id}`, stats, () => processNextEvent(id));
    if (outcome !== null) {
      stats.events += 1;
      count(outcome);
    }
  }
  const slotIds = await attempt("list_rounds", stats, () =>
    config.waitlistEngineEnabled
      ? offerRepository.listSlotsNeedingOffer(BATCH_LIMIT)
      : offerRepository.listOpenRoundsForDrain(BATCH_LIMIT),
  );
  for (const slotId of slotIds || []) {
    const outcome = await attempt(`round slot ${slotId}`, stats, () =>
      config.waitlistEngineEnabled ? processRound(slotId) : drainRound(slotId),
    );
    if (!config.waitlistEngineEnabled && outcome) stats.drained += 1;
    else count(outcome);
  }
  if (config.waitlistEngineEnabled) {
    const urgent = await attempt("list_urgent", stats, () => offerRepository.listUrgentToAlert(BATCH_LIMIT));
    for (const ref of urgent || []) {
      if (await attempt(`urgent offer ${ref.id}`, stats, () => alertUrgent(ref))) stats.alerts += 1;
    }
  }
  // CR-07: chỉ ghi log khi lượt có việc (RD-04), tránh một dòng mỗi 15 giây lúc rảnh.
  if (Object.values(stats).some((value) => value > 0)) console.info("[offerEngine]", stats);
  return stats;
}

/**
 * Một lượt xử lý. Gọi khi có tín hiệu `waitlist:work` và theo chu kỳ sweeper; test gọi trực tiếp (R-09).
 * Đang chạy mà có yêu cầu mới thì chạy thêm một lượt ngay sau đó, không chạy chồng.
 */
async function tick() {
  if (running) {
    rerun = true;
    return null;
  }
  running = true;
  try {
    let stats;
    do {
      rerun = false;
      stats = await runOnce();
    } while (rerun);
    return stats;
  } finally {
    running = false;
  }
}

module.exports = { tick, offerNext };
