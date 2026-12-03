import { state, labels } from "../state.js";
import { api, el, escapeHtml, toast, updateMetric } from "../api.js";
import { appointmentChip, empty, onClick, renderRail, slotChip } from "../ui.js";

export function renderSlotDoctorOptions() {
  el("slotDoctor").innerHTML = state.doctors.length
    ? state.doctors
        .map(
          (doctor) =>
            `<option value="${escapeHtml(doctor.id)}">${escapeHtml(doctor.name)} · ${escapeHtml(doctor.specialization)}</option>`,
        )
        .join("")
    : '<option value="">Chưa có bác sĩ</option>';
}

export async function loadStaffAppointments() {
  if (state.user.role !== "staff") return;

  const date = el("staffDate").value;
  const appointments = await api(
    `/api/appointments${date ? `?date=${encodeURIComponent(date)}` : ""}`,
  );
  updateMetric("staffAppointmentMetric", appointments.length);

  const list = el("staffAppointments");
  renderRail(list, appointments, {
    emptyText: "Không có lịch hẹn nào trong ngày đã chọn.",
    row: (item) => ({
      state:
        item.status === "cancelled"
          ? "is-off"
          : item.status === "confirmed"
            ? "is-done"
            : "is-pending",
      body: `
        <span class="rail-main">
          <span class="rail-title">${escapeHtml(item.patientName)} · ${escapeHtml(item.doctorName)}</span>
          <span class="rail-meta">
            <span class="mono">${escapeHtml(item.patientPhone)}</span>
            · Phòng ${escapeHtml(item.room)} · ${escapeHtml(labels[item.type])}
          </span>
        </span>
        <span class="rail-actions">
          ${appointmentChip(item.status)}
          ${
            item.status === "booked"
              ? `<button class="btn btn--primary btn--sm" data-confirm="${escapeHtml(item.id)}">Xác nhận</button>`
              : ""
          }
          ${
            item.status === "cancelled"
              ? ""
              : `<button class="btn btn--danger btn--sm" data-cancel="${escapeHtml(item.id)}">Hủy</button>`
          }
        </span>
      `,
    }),
  });

  onClick(list, "[data-confirm]", (button) => confirmAppointment(Number(button.dataset.confirm)));
  onClick(list, "[data-cancel]", (button) => cancelAppointment(Number(button.dataset.cancel)));
}

export async function confirmAppointment(id) {
  await api(`/api/appointments/${id}/confirm`, { method: "POST", body: "{}" });
  toast("Đã xác nhận lịch hẹn");
  window.dispatchEvent(new CustomEvent("medbook:reload"));
}

export async function cancelAppointment(id) {
  await api(`/api/appointments/${id}/cancel`, { method: "POST", body: "{}" });
  toast("Đã hủy lịch hẹn");
  window.dispatchEvent(new CustomEvent("medbook:reload"));
}

export async function loadManageSlots() {
  if (state.user.role !== "staff") return;

  const date = el("staffDate").value;
  const slots = await api(`/api/slots${date ? `?date=${encodeURIComponent(date)}` : ""}`);
  updateMetric(
    "availableSlotMetric",
    slots.filter((slot) => slot.status === "available").length,
  );

  const list = el("manageSlots");
  renderRail(list, slots, {
    emptyText: "Chưa có khung giờ nào cho ngày này. Thêm một khung giờ ở trên.",
    row: (slot) => ({
      state: slot.status === "available" ? "is-open" : "is-taken",
      body: `
        <span class="rail-main">
          <span class="rail-title">${escapeHtml(slot.doctorName)}</span>
          <span class="rail-meta">Phòng ${escapeHtml(slot.room)} · ${escapeHtml(slot.specialization)}</span>
        </span>
        <span class="rail-actions">
          ${state.pendingStaffOffers.some((offer) => offer.slotId === slot.id) ? '<span class="chip chip--pending">Đang giữ cho danh sách chờ</span>' : slotChip(slot.status)}
          <button
            class="btn btn--quiet btn--sm"
            data-toggle-slot="${escapeHtml(slot.id)}"
            data-status="${slot.status === "available" || state.pendingStaffOffers.some((offer) => offer.slotId === slot.id) ? "booked" : "available"}"
          >
            ${slot.status === "available" || state.pendingStaffOffers.some((offer) => offer.slotId === slot.id) ? "Chặn giờ" : "Mở lại"}
          </button>
        </span>
      `,
    }),
  });

  onClick(list, "[data-toggle-slot]", (button) =>
    updateSlot(Number(button.dataset.toggleSlot), { status: button.dataset.status }),
  );
}

export async function createSlot(event) {
  event.preventDefault();
  await api("/api/slots", {
    method: "POST",
    body: JSON.stringify({
      doctorId: Number(el("slotDoctor").value),
      date: el("newSlotDate").value,
      startTime: el("newSlotStart").value,
      endTime: el("newSlotEnd").value,
    }),
  });
  toast("Đã thêm khung giờ");
  window.dispatchEvent(new CustomEvent("medbook:reload"));
}

export async function updateSlot(id, changes) {
  await api(`/api/slots/${id}`, { method: "PUT", body: JSON.stringify(changes) });
  toast(changes.status === "available" ? "Đã mở lại khung giờ" : "Đã chặn khung giờ");
  window.dispatchEvent(new CustomEvent("medbook:reload"));
}

const priorityLabel = { 1: "Khẩn", 2: "Cao", 3: "Thường" };

export async function loadWaitlistOptions() {
  if (state.user.role !== "staff") return;
  const [patients, doctors] = await Promise.all([api("/api/patients"), api("/api/doctors")]);
  state.staffDoctors = doctors;
  el("waitlistPatient").innerHTML = patients.length
    ? `<option value="">Chọn bệnh nhân</option>${patients.map((patient) =>
        `<option value="${escapeHtml(patient.id)}">${escapeHtml(patient.name)} · ${escapeHtml(patient.phone)}</option>`).join("")}`
    : '<option value="">Chưa có bệnh nhân</option>';
  el("waitlistSpecialization").innerHTML =
    `<option value="">Chọn chuyên khoa</option>${state.specializations.map((item) =>
      `<option value="${escapeHtml(item.id)}">${escapeHtml(item.name)}</option>`).join("")}`;
  renderWaitlistDoctorOptions();
}

export function renderWaitlistDoctorOptions() {
  const selected = el("waitlistDoctor").value;
  const specializationId = Number(el("waitlistSpecialization").value);
  const doctors = state.staffDoctors.filter((doctor) =>
    Number(doctor.specializationId) === specializationId);
  el("waitlistDoctor").innerHTML =
    '<option value="">Bất kỳ bác sĩ nào</option>' +
    doctors.map((doctor) => `<option value="${escapeHtml(doctor.id)}">${escapeHtml(doctor.name)}</option>`).join("");
  if (doctors.some((doctor) => String(doctor.id) === selected)) el("waitlistDoctor").value = selected;
}

export async function createWaitlistEntry(event) {
  event.preventDefault();
  const error = el("waitlistError");
  error.classList.add("hidden");
  const from = el("waitlistFrom").value;
  const to = el("waitlistTo").value;
  if (from && to && from > to) {
    error.textContent = "Ngày bắt đầu không thể sau ngày kết thúc.";
    error.classList.remove("hidden");
    el("waitlistTo").focus();
    return;
  }
  try {
    await api("/api/waitlist", {
      method: "POST",
      body: JSON.stringify({
        patientId: Number(el("waitlistPatient").value),
        specializationId: Number(el("waitlistSpecialization").value),
        doctorId: el("waitlistDoctor").value ? Number(el("waitlistDoctor").value) : undefined,
        priority: Number(el("waitlistPriority").value),
        preferredFrom: from || undefined,
        preferredTo: to || undefined,
      }),
    });
    el("waitlistForm").reset();
    renderWaitlistDoctorOptions();
    toast("Đã thêm bệnh nhân vào danh sách chờ");
    window.dispatchEvent(new CustomEvent("medbook:reload"));
  } catch (cause) {
    error.textContent = cause.message;
    error.classList.remove("hidden");
  }
}

export async function loadWaitlist() {
  if (state.user.role !== "staff") return;
  const entries = await api("/api/waitlist");
  el("waitlistEmpty").classList.toggle("hidden", entries.length > 0);
  el("waitlistRows").innerHTML = entries.map((entry, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${escapeHtml(entry.patientName)}</td>
      <td>${escapeHtml(entry.specialization)}${entry.doctorName ? ` · ${escapeHtml(entry.doctorName)}` : " · Bất kỳ bác sĩ nào"}</td>
      <td>${escapeHtml(entry.preferredFrom || "Bất kỳ")} – ${escapeHtml(entry.preferredTo || "Bất kỳ")}</td>
      <td><form class="priority-form" data-priority-form="${escapeHtml(entry.id)}">
        <label>Ưu tiên
          <select name="priority" aria-label="Ưu tiên của ${escapeHtml(entry.patientName)}">
            ${[1, 2, 3].map((value) => `<option value="${value}" ${entry.priority === value ? "selected" : ""}>${priorityLabel[value]}</option>`).join("")}
          </select>
        </label>
        <label>Lý do đổi
          <input name="reason" required maxlength="500" aria-label="Lý do đổi ưu tiên của ${escapeHtml(entry.patientName)}" />
        </label>
        <button class="btn btn--quiet btn--sm" type="submit">Lưu ưu tiên</button>
        <span class="form-error hidden" role="alert" data-priority-error></span>
      </form></td>
    </tr>`).join("");
}

export async function changeWaitlistPriority(event) {
  const form = event.target.closest("[data-priority-form]");
  if (!form || !el("waitlistRows").contains(form)) return;
  event.preventDefault();
  const error = form.querySelector("[data-priority-error]");
  error.classList.add("hidden");
  try {
    await api(`/api/waitlist/${encodeURIComponent(form.dataset.priorityForm)}/priority`, {
      method: "PATCH",
      body: JSON.stringify({
        priority: Number(form.elements.priority.value),
        reason: form.elements.reason.value.trim(),
      }),
    });
    toast("Đã đổi mức ưu tiên");
    window.dispatchEvent(new CustomEvent("medbook:reload"));
  } catch (cause) {
    error.textContent = cause.message;
    error.classList.remove("hidden");
  }
}

export async function loadStaffOffers() {
  if (state.user.role !== "staff") return;
  state.pendingStaffOffers = await api("/api/offers?status=pending");
  el("staffOffers").innerHTML = state.pendingStaffOffers.length
    ? `<ul>${state.pendingStaffOffers.map((offer) => `<li class="offer-card">
        <strong>${escapeHtml(offer.patientName)} · ${escapeHtml(offer.doctorName)}</strong>
        <span>${escapeHtml(offer.specialization)} · Phòng ${escapeHtml(offer.room)}</span>
        <span>${escapeHtml(offer.date)} · ${escapeHtml(offer.startTime)}–${escapeHtml(offer.endTime)}</span>
        <span>Hạn trả lời: ${escapeHtml(new Date(offer.expiresAt).toLocaleString("vi-VN"))}</span>
      </li>`).join("")}</ul>`
    : empty("Không có đề xuất nào đang chờ. Tải lại để kiểm tra cập nhật.");
}
