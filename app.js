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

function parseISO(iso) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (value < MIN_DATE || value > MAX_DATE) return false;
  return toISO(parseISO(value)) === value; // rejects dates like Feb 30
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

// ---------- Current view ----------

const MINUTES_PER_DAY = 24 * 60;
const isPhone = window.matchMedia("(max-width: 600px)").matches;

let view = isPhone ? "month" : "week";
let cursor = startOfToday(); // the date the view is built around
let miniMonth = cursor; // any date in the month shown in the sidebar
let renderedToday = ""; // lets the clock notice when the day changes
const expandedDays = new Set(); // month view: dates showing all their events

function startOfToday() {
  return addDays(new Date(), 0);
}

function addDays(date, days) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function startOfWeek(date) {
  return addDays(date, -date.getDay());
}

function isSameMonth(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

function fullDate(date) {
  return date.toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

function toMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

// "15:00" -> "3 PM", "15:30" -> "3:30 PM"
function formatTime(time) {
  const [hours, minutes] = time.split(":");
  const suffix = hours < 12 ? "AM" : "PM";
  return `${hours % 12 || 12}${minutes === "00" ? "" : `:${minutes}`} ${suffix}`;
}

function rangeTitle() {
  if (view === "month") return cursor.toLocaleDateString("en", { month: "long", year: "numeric" });
  const first = startOfWeek(cursor);
  const last = addDays(first, 6);
  if (isSameMonth(first, last)) return first.toLocaleDateString("en", { month: "long", year: "numeric" });
  const short = (date, year) => date.toLocaleDateString("en", { month: "short", ...(year && { year: "numeric" }) });
  return `${short(first, first.getFullYear() !== last.getFullYear())} – ${short(last, true)}`;
}

function render() {
  renderedToday = toISO(new Date());
  $("range-title").textContent = rangeTitle();
  $("view").value = view;
  $("prev").setAttribute("aria-label", `Previous ${view}`);
  $("next").setAttribute("aria-label", `Next ${view}`);
  $("week").hidden = view !== "week";
  $("month").hidden = view !== "month";
  $(view === "week" ? "grid" : "week").replaceChildren(); // so focus never lands in the hidden view
  if (view === "week") renderWeek();
  else renderMonth();
  renderMini();
}

function goTo(date) {
  cursor = date;
  miniMonth = date;
  render();
}

function step(direction) {
  if (view === "week") return goTo(addDays(cursor, 7 * direction));
  const target = new Date(cursor.getFullYear(), cursor.getMonth() + direction, 1);
  const today = startOfToday();
  goTo(isSameMonth(target, today) ? today : target);
}

$("prev").addEventListener("click", () => step(-1));
$("next").addEventListener("click", () => step(1));
$("today").addEventListener("click", () => {
  goTo(startOfToday());
  scrollToNow();
});
$("view").addEventListener("change", () => {
  view = $("view").value;
  render();
  scrollToNow();
});

// ---------- Shared pieces ----------

function createElement(tag, className, text = "") {
  const element = document.createElement(tag);
  if (tag === "button") element.type = "button";
  element.className = className;
  element.textContent = text;
  return element;
}

function createDayNumber(date) {
  const number = createElement("button", "day-number", date.getDate());
  number.setAttribute("aria-label", `${fullDate(date)}, add event`);
  if (toISO(date) === renderedToday) number.setAttribute("aria-current", "date");
  return number;
}

// Events without a time come first, then by start time.
function eventsOn(iso) {
  return events
    .filter((e) => e.date === iso)
    .sort((a, b) => a.start.localeCompare(b.start) || a.title.localeCompare(b.title));
}

// Event text is user input: only ever add it as text, never with innerHTML.
function createEventButton(event) {
  const button = createElement("button", "event");
  button.dataset.id = event.id;
  button.title = event.title;
  button.append(createElement("span", "event-title", event.title));
  return button;
}

// ---------- Week view ----------

function renderWeek() {
  const week = $("week");
  const scrollTop = week.scrollTop;
  const days = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(cursor), i));

  const head = createElement("div", "week-head");
  head.append(createElement("div", "corner"), ...days.map(createWeekDay));
  head.append(createElement("div", "time-zone", timeZoneLabel(days[0])), ...days.map(createAllDay));

  const hours = createElement("div", "hours");
  hours.setAttribute("aria-hidden", "true");
  for (let hour = 0; hour < 24; hour++) {
    hours.append(createElement("span", "hour", hour ? formatTime(`${hour}:00`) : ""));
  }
  const body = createElement("div", "week-body");
  body.append(hours, ...days.map(createColumn));

  week.replaceChildren(head, body);
  week.scrollTop = scrollTop;
  updateNowLine();
}

function timeZoneLabel(date) {
  const offset = -date.getTimezoneOffset();
  if (offset === 0) return "GMT";
  const minutes = Math.abs(offset) % 60;
  return `GMT${offset < 0 ? "-" : "+"}${Math.floor(Math.abs(offset) / 60)}${minutes ? `:${String(minutes).padStart(2, "0")}` : ""}`;
}

function createWeekDay(date) {
  const day = createElement("div", "week-day");
  day.dataset.date = toISO(date);
  day.classList.toggle("is-today", day.dataset.date === renderedToday);
  const name = createElement("span", "", date.toLocaleDateString("en", { weekday: "short" }));
  name.setAttribute("aria-hidden", "true");
  day.append(name, createDayNumber(date));
  return day;
}

function createAllDay(date) {
  const cell = createElement("div", "all-day");
  cell.dataset.date = toISO(date);
  cell.setAttribute("role", "group");
  cell.setAttribute("aria-label", `${fullDate(date)}, no set time`);
  cell.append(...eventsOn(cell.dataset.date).filter((e) => !e.start).map(createEventButton));
  return cell;
}

function createColumn(date) {
  const column = createElement("div", "column");
  column.dataset.date = toISO(date);
  column.setAttribute("role", "group");
  column.setAttribute("aria-label", fullDate(date));

  for (const { event, top, bottom, lane, lanes } of layOut(eventsOn(column.dataset.date).filter((e) => e.start))) {
    const button = createEventButton(event);
    const time = event.end ? `${formatTime(event.start)} – ${formatTime(event.end)}` : formatTime(event.start);
    button.append(" ", createElement("span", "event-time", time));
    button.style.top = `${(top / MINUTES_PER_DAY) * 100}%`;
    button.style.height = `${((bottom - top) / MINUTES_PER_DAY) * 100}%`;
    button.style.left = `${(lane / lanes) * 100}%`;
    button.style.width = `${100 / lanes}%`;
    column.append(button);
  }
  return column;
}

// Works out where timed events go. Events that overlap share the width in side-by-side lanes.
function layOut(timedEvents) {
  const placed = [];
  let group = []; // events that overlap each other, directly or in a chain
  let groupBottom = 0;
  const finishGroup = () => {
    const lanes = Math.max(0, ...group.map((item) => item.lane + 1));
    for (const item of group) item.lanes = lanes;
    placed.push(...group);
    group = [];
  };

  for (const event of timedEvents) {
    // No end time is drawn as an hour, and anything short as half an hour so it stays readable.
    const start = toMinutes(event.start);
    const end = event.end ? toMinutes(event.end) : start + 60;
    const top = Math.min(start, MINUTES_PER_DAY - 30);
    const bottom = Math.min(Math.max(end, top + 30), MINUTES_PER_DAY);

    if (top >= groupBottom) finishGroup();
    let lane = 0;
    while (group.some((item) => item.lane === lane && item.bottom > top)) lane++;
    group.push({ event, top, bottom, lane });
    groupBottom = Math.max(...group.map((item) => item.bottom));
  }
  finishGroup();
  return placed;
}

function minutesNow() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

function updateNowLine() {
  const column = document.querySelector(`.column[data-date="${renderedToday}"]`);
  if (!column) return;
  const line = column.querySelector(".now-line") ?? column.appendChild(createElement("div", "now-line"));
  line.style.top = `${(minutesNow() / MINUTES_PER_DAY) * 100}%`;
}

// Puts the current time in the middle of the visible hours.
function scrollToNow() {
  if (view !== "week") return;
  const week = $("week");
  const head = week.querySelector(".week-head").offsetHeight;
  const body = week.querySelector(".week-body").offsetHeight;
  week.scrollTop = (minutesNow() / MINUTES_PER_DAY) * body - (week.clientHeight - head) / 2;
}

setInterval(() => {
  if (toISO(new Date()) !== renderedToday) render();
  else if (view === "week") updateNowLine();
}, 30_000);

$("week").addEventListener("click", (click) => {
  const eventButton = click.target.closest(".event");
  if (eventButton) return openDialog(events.find((e) => e.id === eventButton.dataset.id));
  const day = click.target.closest("[data-date]");
  if (!day) return;
  const values = { date: day.dataset.date };
  if (day.classList.contains("column")) {
    const { top, height } = day.getBoundingClientRect();
    const hour = Math.min(23, Math.max(0, Math.floor(((click.clientY - top) / height) * 24)));
    values.start = `${String(hour).padStart(2, "0")}:00`;
    values.end = hour === 23 ? "23:59" : `${String(hour + 1).padStart(2, "0")}:00`;
  }
  openDialog(values);
});

// ---------- Month view ----------

function renderMonth() {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const daysInMonth = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
  const cellCount = Math.ceil((first.getDay() + daysInMonth) / 7) * 7;
  const days = Array.from({ length: cellCount }, (_, i) => addDays(startOfWeek(first), i));
  $("grid").replaceChildren(...days.map(createDay));
}

function createDay(date) {
  const iso = toISO(date);
  const cell = createElement("div", "day");
  cell.dataset.date = iso;
  cell.classList.toggle("outside", !isSameMonth(date, cursor));
  cell.classList.toggle("is-today", iso === renderedToday);
  cell.append(createDayNumber(date));

  const dayEvents = eventsOn(iso);
  const isExpanded = expandedDays.has(iso);
  for (const event of isExpanded ? dayEvents : dayEvents.slice(0, MAX_VISIBLE)) {
    const button = createEventButton(event);
    if (event.start) button.prepend(createElement("span", "event-time", formatTime(event.start)), " ");
    cell.append(button);
  }

  if (dayEvents.length > MAX_VISIBLE) {
    const toggle = createElement("button", "more", isExpanded ? "Show less" : `+${dayEvents.length - MAX_VISIBLE} more`);
    toggle.setAttribute("aria-expanded", String(isExpanded));
    cell.append(toggle);
  }
  return cell;
}

function toggleDay(iso) {
  if (!expandedDays.delete(iso)) expandedDays.add(iso);
  render();
  document.querySelector(`.day[data-date="${iso}"] .more`).focus();
}

// ---------- Sidebar ----------

function renderMini() {
  $("mini-title").textContent = miniMonth.toLocaleDateString("en", { month: "long", year: "numeric" });
  const first = startOfWeek(new Date(miniMonth.getFullYear(), miniMonth.getMonth(), 1));
  const days = Array.from({ length: 42 }, (_, i) => {
    const date = addDays(first, i);
    const button = createElement("button", "mini-day", date.getDate());
    button.dataset.goto = toISO(date);
    button.setAttribute("aria-label", fullDate(date));
    button.classList.toggle("outside", !isSameMonth(date, miniMonth));
    button.classList.toggle("selected", toISO(date) === toISO(cursor));
    if (toISO(date) === renderedToday) button.setAttribute("aria-current", "date");
    return button;
  });
  $("mini").replaceChildren(...days);
}

function stepMini(direction) {
  miniMonth = new Date(miniMonth.getFullYear(), miniMonth.getMonth() + direction, 1);
  renderMini();
}

$("mini-prev").addEventListener("click", () => stepMini(-1));
$("mini-next").addEventListener("click", () => stepMini(1));
$("mini").addEventListener("click", (click) => {
  const iso = click.target.dataset.goto;
  if (!iso) return;
  goTo(parseISO(iso));
  document.querySelector(`[data-goto="${iso}"]`).focus();
});

function showSidebar(isOpen) {
  $("sidebar").hidden = !isOpen;
  document.body.classList.toggle("sidebar-closed", !isOpen);
  $("menu").setAttribute("aria-expanded", String(isOpen));
}

$("menu").addEventListener("click", () => showSidebar($("sidebar").hidden));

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

// Show the event's date, then focus the event if it is visible, or its day if not.
function closeAndShow({ id, date }) {
  $("event-dialog").close();
  goTo(parseISO(date));
  const target = document.querySelector(`main [data-id="${CSS.escape(id)}"]`);
  (target ?? document.querySelector(`main [data-date="${date}"] .day-number`)).focus();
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
  closeAndShow(event);
});

$("cancel").addEventListener("click", () => $("event-dialog").close());

$("add").addEventListener("click", () => {
  // Default to today if it is showing, otherwise the first day of the week or month.
  const today = startOfToday();
  const first = view === "week" ? startOfWeek(cursor) : new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const isShowing = view === "week" ? toISO(startOfWeek(today)) === toISO(first) : isSameMonth(today, first);
  openDialog({ date: toISO(isShowing ? today : first) });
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
  closeAndShow(event);
});

// ---------- Start ----------

// Pick up changes made in another tab, so this one doesn't overwrite them.
window.addEventListener("storage", (event) => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  loadEvents();
  render();
});

showSidebar(!isPhone);
loadEvents();
render();
scrollToNow();
