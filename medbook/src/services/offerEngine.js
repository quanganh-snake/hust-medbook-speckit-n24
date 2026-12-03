const { withTransaction } = require("../db/pool");
const slotRepository = require("../repositories/slotRepository");
const offerRepository = require("../repositories/offerRepository");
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
async function processNextEvent() {
  return withTransaction(async (client) => {
    const event = await slotEventRepository.claimNext(client);
    if (!event) return null;

    const slot = await slotRepository.findForUpdateWithContext(client, event.slotId);
    let round = await offerRepository.findOpenRoundForUpdate(client, event.slotId);
    if (!round && event.roundId === null && slot.status === "available") {
      await slotRepository.updateStatus(client, slot.id, "booked");
      round = await offerRepository.openRound(client, slot.id);
    }
    const outcome = round ? await offerNext(client, slot, round.id) : "skipped";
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
  const stats = { events: 0, offered: 0, released: 0, errors: 0 };
  const count = (outcome) => {
    if (outcome === "offered") stats.offered += 1;
    if (outcome === "no_candidate" || outcome === "insufficient_time") stats.released += 1;
  };

  for (let i = 0; i < BATCH_LIMIT; i += 1) {
    const outcome = await attempt("slot_event", stats, processNextEvent);
    if (outcome === null) break;
    stats.events += 1;
    count(outcome);
  }

  const slotIds = await attempt("list_rounds", stats, () =>
    offerRepository.listSlotsNeedingOffer(BATCH_LIMIT),
  );
  for (const slotId of slotIds || []) {
    count(await attempt(`round slot ${slotId}`, stats, () => processRound(slotId)));
  }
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
