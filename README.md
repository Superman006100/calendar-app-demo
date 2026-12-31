# Calendar app

A simple calendar with week and month views that runs in the browser. It is plain HTML, CSS and JavaScript, with no dependencies or build step.

## Run it

Download or clone this repository, then open `index.html` in your browser.

## Features

- Week view with hourly rows, a row for events without a time, and a line marking the current time
- Month view, plus a sidebar with a mini month for jumping to a date
- Click a day or an hour to add an event there
- Add, edit and delete events, with optional start time, end time and notes
- Checks for blank titles, invalid dates and end times that aren't after the start
- Layout that adapts to phones, tablets and desktops
- Works with the keyboard alone

## Your data

Events are saved as JSON in your browser's localStorage and are never sent anywhere. They are not encrypted, so avoid sensitive details. They don't sync between browsers, and clearing your browser data deletes them.

## Limits

Events last a single day. There are no recurring events or reminders.

## Files

- `index.html`: the page and the event form
- `styles.css`: layout and colours
- `app.js`: dates, validation, storage, views and events
- `tasks/todo.md`: the build checklist and review notes
