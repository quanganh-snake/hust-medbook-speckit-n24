import { state } from "./state.js";
import { api, el, escapeHtml, roleLabel, today, toast } from "./api.js";
import { empty as emptyState } from "./ui.js";
import {
  fillLoginFromQuickAccount,
  loadUsers,
  login,
  restoreSession,
  showLogin,
} from "./views/login.js";
import {
  loadDoctors,
  loadMyAppointments,
  loadMyOffers,
  loadSlots,
  loadSpecializations,
  respondToOffer,
  stopOfferCountdown,
} from "./views/patient.js";
import {
  changeWaitlistPriority,
  createSlot,
  createWaitlistEntry,
  loadManageSlots,
  loadStaffAppointments,
  loadStaffOffers,
  loadWaitlist,
  loadWaitlistOptions,
  renderSlotDoctorOptions,
  renderWaitlistDoctorOptions,
} from "./views/staff.js";

/* ─────────────────────────────  Giao diện sáng / tối  ───────────────────────────── */

function syncThemeButton(theme) {
  const dark = theme === "dark";
  el("themeLabel").textContent = dark ? "Giao diện sáng" : "Giao diện tối";
  el("themeToggle").setAttribute("aria-pressed", String(dark));
}

/** Mặc định là giao diện sáng; chỉ chuyển tối khi người dùng tự chọn. */
function activeTheme() {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function toggleTheme() {
  const next = activeTheme() === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("medbookTheme", next);
  syncThemeButton(next);
}

/* ─────────────────────────────  Khung ứng dụng  ───────────────────────────── */

const NAV = {
  patient: [
    ["patientView", "Tổng quan"],
    ["doctorList", "Tìm bác sĩ"],
    ["myAppointments", "Lịch của tôi"],
    ["myOffers", "Đề xuất"],
    ["patientNotifications", "Thông báo"],
  ],
  staff: [
    ["staffView", "Tổng quan"],
    ["staffAppointments", "Lịch hẹn"],
    ["manageSlots", "Lịch làm việc"],
    ["waitlistForm", "Danh sách chờ"],
    ["staffOffers", "Đề xuất"],
    ["staffNotifications", "Thông báo"],
  ],
};

function renderNav() {
  const nav = el("nav");
  nav.innerHTML = (NAV[state.user.role] || [])
    .map(
      ([target, label], index) =>
        `<button type="button" class="${index === 0 ? "active" : ""}" data-scroll="${target}">${label}</button>`,
    )
    .join("");

  nav.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      el(button.dataset.scroll).scrollIntoView({ behavior: "smooth", block: "start" });
      nav.querySelectorAll("button").forEach((node) => node.classList.remove("active"));
      button.classList.add("active");
    });
  });
}

function renderUserShell() {
  const patient = state.user.role === "patient";
  const staff = state.user.role === "staff";
  el("currentName").textContent = state.user.name;
  el("currentUser").textContent = state.user.email;
  el("roleBadge").textContent = roleLabel(state.user.role);
  el("pageTitle").textContent = patient ? "Đặt lịch khám" : staff ? "Điều phối trong ngày" : "MedBook";
  el("patientView").classList.toggle("hidden", !patient);
  el("staffView").classList.toggle("hidden", !staff);
  el("otherRoleView").classList.toggle("hidden", patient || staff);
  renderNav();
}

async function loadNotifications() {
  if (!state.user) return;
  const role = state.user.role;
  const notifications = await api("/api/notifications");
  if (!state.user || state.user.role !== role) return;
  const node = el(role === "patient" ? "patientNotifications" : "staffNotifications");
  node.innerHTML = notifications.length
    ? `<ul>${notifications.map((item) => `<li>
        <span>${escapeHtml(item.message)}</span>
        <time datetime="${escapeHtml(item.createdAt)}">${escapeHtml(new Date(item.createdAt).toLocaleString("vi-VN"))}</time>
      </li>`).join("")}</ul>`
    : emptyState("Chưa có thông báo. Tải lại để kiểm tra cập nhật.");
}

async function loadAll() {
  if (!state.user) return;
  el("apiStatus").textContent = "Đang đồng bộ";
  if (state.user.role === "patient") {
    await Promise.all([loadDoctors(), loadMyAppointments(), loadMyOffers(), loadNotifications()]);
  } else if (state.user.role === "staff") {
    await loadStaffOffers();
    await Promise.all([loadStaffAppointments(), loadManageSlots(), loadWaitlist(), loadNotifications()]);
  }
  if (state.user) el("apiStatus").textContent = "Đã kết nối";
}

async function loadAfterLogin() {
  renderUserShell();
  if (state.user.role === "patient") {
    el("slotList").innerHTML = emptyState("Chọn một bác sĩ để xem khung giờ còn trống.");
  }
  if (state.user.role === "patient" || state.user.role === "staff") {
    await loadSpecializations();
    await loadDoctors();
    renderSlotDoctorOptions();
    if (state.user.role === "staff") await loadWaitlistOptions();
    await loadAll();
  } else {
    el("apiStatus").textContent = "Đã kết nối";
  }
}

/* Mọi handler đều đi qua đây để lỗi API hiện thành toast thay vì im lặng. */
function guard(handler) {
  return async (event) => {
    try {
      await handler(event);
    } catch (error) {
      toast(error.message);
    }
  };
}

function bindEvents() {
  el("quickAccount").addEventListener("change", fillLoginFromQuickAccount);
  el("loginForm").addEventListener("submit", guard((event) => login(event, loadAfterLogin)));
  el("logoutBtn").addEventListener("click", () => {
    stopOfferCountdown();
    state.pendingStaffOffers = [];
    showLogin();
  });
  el("themeToggle").addEventListener("click", toggleTheme);

  el("searchDoctorsBtn").addEventListener("click", guard(loadDoctors));
  el("specializationFilter").addEventListener("change", guard(loadDoctors));
  el("doctorSearch").addEventListener("keydown", (event) => {
    if (event.key === "Enter") guard(loadDoctors)(event);
  });
  el("slotDate").addEventListener("change", guard(() => loadSlots()));
  el("refreshMyAppointments").addEventListener("click", guard(loadMyAppointments));
  el("refreshMyOffers").addEventListener("click", guard(loadAll));
  el("myOffers").addEventListener("click", guard((event) => {
    const button = event.target.closest("[data-accept-offer], [data-decline-offer]");
    if (!button || !el("myOffers").contains(button)) return;
    return respondToOffer(button, button.hasAttribute("data-accept-offer") ? "accept" : "decline");
  }));

  el("staffDate").addEventListener("change", guard(loadAll));
  el("loadStaffAppointments").addEventListener("click", guard(loadStaffAppointments));
  el("refreshManageSlots").addEventListener("click", guard(loadManageSlots));
  el("slotForm").addEventListener("submit", guard(createSlot));
  el("waitlistForm").addEventListener("submit", guard(createWaitlistEntry));
  el("waitlistSpecialization").addEventListener("change", renderWaitlistDoctorOptions);
  el("waitlistRows").addEventListener("submit", guard(changeWaitlistPriority));
  el("refreshWaitlist").addEventListener("click", guard(loadWaitlist));
  el("refreshStaffOffers").addEventListener("click", guard(loadAll));

  window.addEventListener("medbook:reload", guard(loadAll));
}

async function boot() {
  try {
    el("slotDate").value = today();
    el("staffDate").value = today();
    el("newSlotDate").value = today();
    syncThemeButton(activeTheme());

    await loadUsers();
    bindEvents();

    if (await restoreSession()) {
      await loadAfterLogin();
    } else {
      showLogin();
    }
  } catch (error) {
    toast(error.message);
  }
}

boot();
