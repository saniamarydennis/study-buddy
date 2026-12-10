const STORAGE_KEY = "study-buddy-sessions-v1";
const form = document.querySelector("#session-form");
const list = document.querySelector("#session-list");
const emptyState = document.querySelector("#empty-state");
const clearButton = document.querySelector("#clear-button");
const dateInput = document.querySelector("#study-date");

function localDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function loadSessions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter(isValidSession) : [];
  } catch {
    return [];
  }
}

function isValidSession(session) {
  return session && typeof session.id === "string" &&
    typeof session.subject === "string" && Number.isFinite(session.minutes) &&
    session.minutes > 0 && typeof session.date === "string";
}

let sessions = loadSessions();
dateInput.value = localDateString();

function saveSessions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
}

function formatDuration(minutes) {
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  if (hours && remainder) return `${hours} hr ${remainder} min`;
  if (hours) return `${hours} hr`;
  return `${remainder} min`;
}

function formatDate(dateString) {
  const today = localDateString();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = localDateString(yesterdayDate);
  if (dateString === today) return "Today";
  if (dateString === yesterday) return "Yesterday";
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
}

function updateStats() {
  const today = localDateString();
  const todayMinutes = sessions.filter(item => item.date === today).reduce((sum, item) => sum + item.minutes, 0);
  const totalMinutes = sessions.reduce((sum, item) => sum + item.minutes, 0);
  document.querySelector("#today-hours").textContent = Math.floor(todayMinutes / 60);
  document.querySelector("#today-minutes").textContent = todayMinutes % 60;
  document.querySelector("#total-hours").textContent = Math.floor(totalMinutes / 60);
  document.querySelector("#total-minutes").textContent = totalMinutes % 60;
  document.querySelector("#session-count").textContent = sessions.length;
}

function renderSessions() {
  const sorted = [...sessions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  list.replaceChildren();
  emptyState.hidden = sorted.length > 0;
  clearButton.hidden = sorted.length === 0;

  for (const session of sorted) {
    const item = document.createElement("article");
    item.className = "session-item";

    const icon = document.createElement("span");
    icon.className = "subject-icon";
    icon.setAttribute("aria-hidden", "true");
    icon.textContent = "✎";

    const main = document.createElement("div");
    main.className = "session-main";
    const title = document.createElement("p");
    title.className = "session-title";
    title.textContent = session.subject;
    const detail = document.createElement("p");
    detail.className = "session-detail";
    detail.textContent = session.notes || "Study session";
    main.append(title, detail);

    const side = document.createElement("div");
    side.className = "session-side";
    const duration = document.createElement("p");
    duration.className = "session-duration";
    duration.textContent = formatDuration(session.minutes);
    const date = document.createElement("p");
    date.className = "session-date";
    date.textContent = formatDate(session.date);
    const remove = document.createElement("button");
    remove.className = "delete-button";
    remove.type = "button";
    remove.textContent = "Delete";
    remove.setAttribute("aria-label", `Delete ${session.subject} session`);
    remove.addEventListener("click", () => {
      sessions = sessions.filter(entry => entry.id !== session.id);
      saveSessions();
      updateView();
    });
    side.append(duration, date, remove);
    item.append(icon, main, side);
    list.append(item);
  }
  updateStats();
}

function updateView() {
  renderSessions();
}

form.addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(form);
  const subject = String(data.get("subject")).trim();
  const minutes = Number(data.get("duration"));
  const date = String(data.get("date"));
  const notes = String(data.get("notes")).trim();
  if (!subject || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440 || !date) return;

  sessions.push({
    id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    subject,
    minutes,
    date,
    notes,
    createdAt: Date.now()
  });
  saveSessions();
  form.reset();
  dateInput.value = localDateString();
  document.querySelector("#subject").focus();
  updateView();
});

clearButton.addEventListener("click", () => {
  sessions = [];
  saveSessions();
  updateView();
});

updateView();
