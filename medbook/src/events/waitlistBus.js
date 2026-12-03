const { EventEmitter } = require("events");

// EV-03: tín hiệu "có việc mới" không mang dữ liệu. Mất tín hiệu không mất việc — sweeper (EV-04) sẽ làm.
const WORK = "waitlist:work";
const bus = new EventEmitter();

function signalWork() {
  bus.emit(WORK);
}

function onWork(listener) {
  bus.on(WORK, listener);
}

function offWork(listener) {
  bus.off(WORK, listener);
}

module.exports = { signalWork, onWork, offWork };
