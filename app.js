"use strict";

const STORAGE_KEY = "calendar.events";
const MAX_TITLE = 100;
const MAX_NOTES = 500;
const MAX_VISIBLE = 3; // events shown per day before "+N more"
const MIN_DATE = "1900-01-01";
const MAX_DATE = "2100-12-31";
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

const $ = (id) => document.getElementById(id);

// ---------- Dates ("YYYY-MM-DD" strings in local time) ----------

function toISO(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (value < MIN_DATE || value > MAX_DATE) return false;
  const [year, month, day] = value.split("-").map(Number);
  return toISO(new Date(year, month - 1, day)) === value; // rejects dates like Feb 30
}

// ---------- Validation (used for both the form and loaded data) ----------

function isTimeOrBlank(value) {
  return value === "" || (typeof value === "string" && TIME.test(value));
}

// Returns { field, message } for the first problem, or null if the event is valid.
function findProblem({ title, date, start, end, notes }) {
  if (typeof title !== "string" || !title.trim()) return { field: "title", message: "Enter a title." };
  if (title.length > MAX_TITLE) return { field: "title", message: `Keep the title to ${MAX_TITLE} characters.` };
  if (!isValidDate(date)) return { field: "date", message: "Enter a valid date between 1900 and 2100." };
  if (!isTimeOrBlank(start)) return { field: "start", message: "Enter a valid start time." };
  if (!isTimeOrBlank(end)) return { field: "end", message: "Enter a valid end time." };
  if (end && !start) return { field: "start", message: "Add a start time, or clear the end time." };
  if (end && end <= start) return { field: "end", message: "The end time must be after the start time." };
  if (typeof notes !== "string" || notes.length > MAX_NOTES) {
    return { field: "notes", message: `Keep the notes to ${MAX_NOTES} characters.` };
  }
  return null;
}

// ---------- Storage ----------

let events = [];

function loadEvents() {
  events = [];
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    if (!Array.isArray(saved)) throw new Error("Saved events are not a list");
    events = saved.filter((e) => e && typeof e.id === "string" && !findProblem(e));
    $("status").textContent = events.length < saved.length ? "Some saved events couldn't be read and were skipped." : "";
  } catch {
    $("status").textContent = "Saved events couldn't be read, so the calendar is empty.";
  }
}

// Returns false, leaving the current events unchanged, if the browser refuses the save.
function saveEvents(nextEvents) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextEvents));
  } catch {
    return false;
  }
  events = nextEvents;
  $("status").textContent = "";
  return true;
}

// ---------- Month grid ----------

const now = new Date();
let viewYear = now.getFullYear();
let viewMonth = now.getMonth();
const expandedDays = new Set(); // dates showing all their events

function render() {
  const first = new Date(viewYear, viewMonth, 1);
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cellCount = Math.ceil((first.getDay() + daysInMonth) / 7) * 7;

  $("month-title").textContent = first.toLocaleDateString("en", { month: "long", year: "numeric" });

  const cells = [];
  for (let i = 0; i < cellCount; i++) {
    cells.push(createDay(new Date(viewYear, viewMonth, 1 - first.getDay() + i)));
  }
  $("grid").replaceChildren(...cells);
}

function createDay(date) {
  const iso = toISO(date);
  const isToday = iso === toISO(new Date());

  const cell = document.createElement("div");
  cell.className = "day";
  cell.dataset.date = iso;
  cell.classList.toggle("outside", date.getMonth() !== viewMonth);
  cell.classList.toggle("is-today", isToday);

  const number = document.createElement("button");
  number.type = "button";
  number.className = "day-number";
  number.textContent = date.getDate();
  const label = date.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  number.setAttribute("aria-label", `${label}, add event`);
  if (isToday) number.setAttribute("aria-current", "date");
  cell.append(number);

  // Events without a time come first, then by start time.
  const dayEvents = events
    .filter((e) => e.date === iso)
    .sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
  const isExpanded = expandedDays.has(iso);
  const visible = isExpanded ? dayEvents : dayEvents.slice(0, MAX_VISIBLE);
  cell.append(...visible.map(createEventButton));

  if (dayEvents.length > MAX_VISIBLE) {
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "more";
    toggle.textContent = isExpanded ? "Show less" : `+${dayEvents.length - MAX_VISIBLE} more`;
    toggle.setAttribute("aria-expanded", String(isExpanded));
    cell.append(toggle);
  }
  return cell;
}

// Event text is user input: only ever add it as text, never with innerHTML.
function createEventButton(event) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "event";
  button.dataset.id = event.id;
  if (event.start) {
    const time = document.createElement("span"); // hidden on small screens to leave room for the title
    time.className = "event-time";
    time.textContent = `${event.start} `;
    button.append(time);
  }
  button.append(event.title); // append() adds a string as plain text
  button.title = event.title;
  return button;
}

function toggleDay(iso) {
  if (!expandedDays.delete(iso)) expandedDays.add(iso);
  render();
  document.querySelector(`[data-date="${iso}"] .more`).focus();
}

function showMonth(year, month) {
  const target = new Date(year, month, 1); // rolls over between December and January
  viewYear = target.getFullYear();
  viewMonth = target.getMonth();
  render();
}

$("prev").addEventListener("click", () => showMonth(viewYear, viewMonth - 1));
$("next").addEventListener("click", () => showMonth(viewYear, viewMonth + 1));
$("today").addEventListener("click", () => {
  const today = new Date();
  showMonth(today.getFullYear(), today.getMonth());
});

// ---------- Event modal ----------

const FIELDS = ["title", "date", "start", "end", "notes"];
let editingId = null; // null while adding a new event

function openDialog(values) {
  editingId = values.id ?? null;
  for (const field of FIELDS) $(field).value = values[field] ?? "";
  $("dialog-title").textContent = editingId ? "Edit event" : "Add event";
  $("delete").hidden = !editingId;
  showProblem(null);
  $("event-dialog").showModal();
  $("title").focus();
}

function showProblem(problem) {
  $("form-error").textContent = problem ? problem.message : "";
  for (const field of FIELDS) $(field).setAttribute("aria-invalid", String(problem?.field === field));
  if (problem?.field) $(problem.field).focus();
}

// Show the month containing the date, and put focus back on that day.
function closeAndShow(date) {
  $("event-dialog").close();
  const [year, month] = date.split("-").map(Number);
  showMonth(year, month - 1);
  document.querySelector(`[data-date="${date}"] .day-number`).focus();
}

$("event-form").addEventListener("submit", (submitEvent) => {
  submitEvent.preventDefault();

  // A half-typed time reads as blank, so ask the browser whether it is incomplete.
  for (const field of ["start", "end"]) {
    if ($(field).validity.badInput) return showProblem({ field, message: `Finish or clear the ${field} time.` });
  }

  const event = { id: editingId ?? crypto.randomUUID() };
  for (const field of FIELDS) event[field] = $(field).value.trim();

  const problem = findProblem(event);
  if (problem) return showProblem(problem);

  const others = events.filter((e) => e.id !== event.id);
  if (!saveEvents([...others, event])) {
    return showProblem({ message: "The event couldn't be saved. Browser storage may be full or turned off." });
  }
  closeAndShow(event.date);
});

$("cancel").addEventListener("click", () => $("event-dialog").close());

$("add").addEventListener("click", () => {
  // Default to today, or to the 1st when another month is showing.
  const today = new Date();
  const showingToday = today.getFullYear() === viewYear && today.getMonth() === viewMonth;
  openDialog({ date: toISO(showingToday ? today : new Date(viewYear, viewMonth, 1)) });
});

$("grid").addEventListener("click", (click) => {
  const cell = click.target.closest(".day");
  if (!cell) return;
  const eventButton = click.target.closest(".event");
  if (eventButton) openDialog(events.find((e) => e.id === eventButton.dataset.id));
  else if (click.target.closest(".more")) toggleDay(cell.dataset.date);
  else openDialog({ date: cell.dataset.date });
});

$("delete").addEventListener("click", () => {
  const event = events.find((e) => e.id === editingId);
  if (!event) return $("event-dialog").close(); // already deleted in another tab
  if (!confirm(`Delete "${event.title}"?`)) return;
  if (!saveEvents(events.filter((e) => e.id !== editingId))) {
    return showProblem({ message: "The event couldn't be deleted. Browser storage may be turned off." });
  }
  closeAndShow(event.date);
});

// ---------- Start ----------

// Pick up changes made in another tab, so this one doesn't overwrite them.
window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  loadEvents();
  render();
});

loadEvents();
render();
