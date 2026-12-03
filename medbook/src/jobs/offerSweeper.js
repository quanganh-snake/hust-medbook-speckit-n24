const config = require("../config");
const offerEngine = require("../services/offerEngine");

let interval = null;

function run() {
  offerEngine.tick().catch((error) => console.error("[offerSweeper]", error));
}

/** EV-04: lúc khởi động chạy ngay, sau đó tối đa mỗi 60 giây (mặc định 15 giây). */
function start() {
  if (interval) return;
  run();
  interval = setInterval(run, config.sweepIntervalMs);
}

function stop() {
  if (!interval) return;
  clearInterval(interval);
  interval = null;
}

module.exports = { start, stop };
