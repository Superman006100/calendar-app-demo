# Calendar app

A simple month-view calendar that runs in the browser. It is plain HTML, CSS and JavaScript, with no dependencies or build step.

## Run it

Download or clone this repository, then open `index.html` in your browser.

## Features

- Month view with Previous, Next and Today buttons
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
- `app.js`: dates, validation, storage and events
- `tasks/todo.md`: the build checklist and review notes
