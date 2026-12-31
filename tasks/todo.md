# Calendar app (month view)

Plain HTML, CSS and JavaScript, with no dependencies or build step. Open `index.html` to run it.

Assumptions: weeks start on Sunday; events are single-day; data stays in this browser's localStorage, unencrypted.

## Checklist

- [x] **1. Create `tasks/todo.md`**
  - Every task below is listed with its acceptance criteria
- [x] **2. Month grid** with Previous, Next and Today buttons
  - Dates fall under the right weekdays, including leap years and December to January
  - Today is highlighted
- [x] **3. Storage** (load and save)
  - Events survive a reload
  - Missing or corrupt data gives an empty calendar, not a crash
  - A failed save shows a message
- [x] **4. Add-event modal** using the native `<dialog>`
  - Clicking a day or "Add event" opens it with the date filled in
  - Esc and Cancel close it without saving
- [x] **5. Validation**
  - A blank title, invalid date, or end time not after start is blocked with an inline message
  - Title is capped at 100 characters, notes at 500
- [x] **6. Show, edit and delete events**
  - Events appear on their day in time order
  - Clicking an event opens the same modal filled in
  - Delete asks for confirmation
  - Busy days show "+N more", which expands
- [x] **7. Responsive layout and keyboard use**
  - No sideways scrolling at 360px, 768px or 1280px
  - Every action works by keyboard with visible focus
- [x] **8. Security check**
  - User text is rendered with `textContent`, never `innerHTML`
  - Loaded data is checked
  - A Content Security Policy blocks inline and third-party scripts
  - No secrets are in the code
- [x] **9. Test in the browser and add the review section**
  - Each criterion above is checked, including a `<script>` title showing as plain text
  - Any failures are reported

## Review

**Built:** a month-view calendar in three files. `index.html` holds the page and modal, `styles.css` the layout, and `app.js` the dates, validation, storage and events.

**Tested:** every criterion above was checked with a script driving headless Chrome on the real `index.html`, and all checks passed. This covered weekdays for every month from 2023 to 2101, a simulated full-storage failure, corrupt saved data, keyboard-only use, and 360px, 768px and 1280px widths. Other browsers, real phones and screen readers were not tested.

**Changed after looking at screenshots:** on phones, event times are hidden in the grid so titles have room. Opening the event shows the time.

**Security**
- Event text is only added to the page as plain text; a `<script>` title and an `onerror` image both showed as text and did not run.
- Saved events go through the same validation as the form when loaded.
- The Content Security Policy allows only the app's own script and stylesheet; an injected inline script was blocked.
- There are no secrets, network requests or third-party code.

**Known limits**
- Events are unencrypted in this browser, so avoid sensitive details. Clearing browser data deletes them.
- If saved data is corrupt, unreadable events are skipped with a notice, and the next save removes them for good.
- Events are single-day, with no recurring events or reminders.
