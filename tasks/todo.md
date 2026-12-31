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

---

# Redesign: week view to match the reference image

Status: approved and complete. Same three files, still no dependencies. Saved events keep their current format, so existing events carry over.

## Checklist

- [x] **10. Page layout and colours**
  - Pale blue-grey page, white rounded calendar panel, blue accent, left sidebar
  - Top bar has a menu button, calendar icon and name, Today, Previous, Next, the date range and a Week/Month switch
  - The menu button shows and hides the sidebar
- [x] **11. Week view** (the default on larger screens)
  - Seven day columns, with weekday and date above; today is a blue circle
  - Hour lines and labels, with the time zone (such as GMT+5:45) in the corner
  - The heading reads "Dec 2026 – Jan 2027" when a week spans two months
  - Opens scrolled to around the current time; a red line marks the time now and keeps moving
- [x] **12. Events in the week view**
  - Events without a time sit in the all-day row; timed events sit at their hour, sized by length
  - Events with no end time are drawn as one hour; overlapping events sit side by side
  - Clicking an empty slot opens the form with that date and hour; clicking an event edits it
- [x] **13. Sidebar**
  - "Create" button opens the add-event form
  - Mini month with its own arrows; clicking a date goes to that week or month
- [x] **14. Month view restyled to match**
  - Everything it does today still works; Previous, Next and Today follow the view being shown
- [x] **15. Small screens and keyboard**
  - No sideways page scrolling at 360px, 768px or 1280px; phones start in month view with the sidebar closed
  - Every action works by keyboard with visible focus
- [x] **16. Security check, browser tests and review**
  - Event text is still added only as text, and the Content Security Policy is not loosened
  - Earlier checks are rerun, new ones are added, and the README and review are updated

## Left out unless requested

These would be buttons that do nothing in this app: Search, Help, Settings, Tasks, Upgrade, the apps menu, profile photo, Search for people, Booking pages and the right-hand icon strip. The calendar lists (My calendars, Birthdays, Holidays in Nepal) are also left out, because the app has only one calendar. The Google logo is replaced by a simple icon of our own.

## Redesign review

**Built:** a week view with an all-day row, hourly grid and current-time line; a sidebar with Create and a mini month; a new top bar with a Week/Month switch; and a restyled month view. The form, validation rules and saved event format are unchanged.

**Tested:** 76 checks passed in headless Chrome on the real `index.html`: the earlier checks, adapted to the new layout, plus new ones for the week view, sidebar, keyboard use and both views at 360px, 768px and 1280px. Other browsers, real phones and screen readers were not tested.

**Fixed along the way**
- After switching views, keyboard focus could land in the hidden view. The hidden view is now emptied.
- One busy day made every month row taller. Now only that week grows.

**Security:** the Content Security Policy is unchanged, event text is still only added as plain text, and there are no secrets, network requests or third-party code.

**Good to know**
- By keyboard, choose a date to add an event and type its time; clicking an hour slot needs a mouse or touch.
- With the sidebar closed, Create floats in the bottom-right corner and can cover part of the calendar until you scroll.
- In narrow columns, overlapping events show only part of their titles; open one to read it in full.

---

# Deploy to Netlify

Status: approved, in progress. No app code changes. The site will be public to anyone with the link; each visitor's events stay in their own browser.

## Checklist

- [x] **17. Add `netlify.toml` and `.gitignore`**
  - Only `index.html`, `app.js` and `styles.css` are published (copied to `dist/`), not `tasks/`, `.claude/` or the README
  - Security headers stop other sites from framing the app and browsers from guessing file types
  - `dist/` and `.netlify/` are ignored by git
- [ ] **18. Sign in to Netlify**
  - Run the Netlify CLI through `npx`, with no permanent install; the user approves the sign-in in their browser
- [ ] **19. Create the site and deploy a preview**
  - The preview loads, and adding an event and reloading works
- [ ] **20. Deploy to production and check the live site**
  - The three files and the security headers are served; `tasks/todo.md` and `README.md` return 404
- [ ] **21. Security check and review section**
  - No secrets or tokens are in the published files or the repository

---

# Move the styling to Tailwind CSS

Status: waiting for approval. Based on the current Tailwind docs (read through Context7) and the latest release, 4.3.5. The app keeps its current look and behaviour; only how it is styled changes.

Approach: the Tailwind CLI turns `src/input.css` into `styles.css`. The generated `styles.css` is committed, so opening `index.html` still works without installing anything, and the Netlify setup stays as it is. The browser (CDN) version of Tailwind is not used, because it would mean loosening the Content Security Policy.

## Checklist

- [ ] **22. Set up Tailwind**
  - `tailwindcss` and `@tailwindcss/cli` 4.3.5 are dev dependencies, with `npm run build` and `npm run dev` scripts
  - `node_modules/` is ignored by git; the lockfile is committed
- [ ] **23. Create `src/input.css`**
  - Current colours become `@theme` variables, giving classes such as `bg-accent`
  - Only `index.html` and `app.js` are scanned for classes
  - Custom CSS is kept only where utilities would be unclear, such as the hour lines and shared button styles
- [ ] **24. Move `index.html` to utility classes** (top bar, sidebar, form)
  - Ids and accessibility labels are unchanged; the form stays centred, as Tailwind removes the default dialog margin
- [ ] **25. Move `app.js` to utility classes** (week view, month view, mini month, events)
  - Only class names change; names the code uses to find elements, such as `event` and `day`, stay
- [ ] **26. Compare before and after in the browser**
  - Week view, month view and the form look the same at 360px, 768px and 1280px, with no sideways page scrolling
  - Adding, editing and deleting events, the sidebar and visible keyboard focus still work
- [ ] **27. Security check, README and review**
  - The Content Security Policy is unchanged, `npm audit` is checked, and no secrets or third-party scripts reach the browser
  - The README explains the build step
