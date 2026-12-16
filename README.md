# Daymark Todo List

Daymark is a lightweight, responsive todo list built with plain HTML, CSS, and JavaScript. It provides a focused daily workspace for adding tasks, tracking progress, and staying organized.

## Features

- Add new tasks from the input field
- Mark tasks as complete or incomplete
- Delete individual tasks
- Filter tasks by **All**, **In progress**, **Done**, or **Today**
- View completion counts and an overall progress ring
- Clear all completed tasks at once
- Persist tasks in the browser with `localStorage`
- Responsive layout for desktop and mobile screens

## Getting started

No build step or dependency installation is required.

1. Open [index.html](./index.html) directly in a browser, or serve this folder with any static file server.
2. Add a task using the input at the top of the list.
3. Click the circular check button to complete a task.

For example, with Python installed:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Project structure

| File | Purpose |
| --- | --- |
| [index.html](./index.html) | Application markup and layout |
| [styles.css](./styles.css) | Visual styling and responsive behavior |
| [app.js](./app.js) | Task state, filtering, rendering, and persistence |
| [login.html](./login.html) | Dedicated customer login and registration page |
| [login.js](./login.js) | Login page form behavior and API integration |
| [server.js](./server.js) | Local authentication and customer data API |

## Data storage

Tasks are stored locally in the browser under the `daymark-tasks` key. They are not sent to a server and will remain available when the app is reopened in the same browser.

To reset the sample data, clear the site's local storage from the browser developer tools and reload the page.

## Customization

- Update the starter tasks in `seedTasks` inside [app.js](./app.js).
- Adjust colors, spacing, and responsive breakpoints in [styles.css](./styles.css).
- Change the page title, labels, or layout in [index.html](./index.html).

## Browser support

The app uses standard browser APIs including `localStorage`, `Intl.DateTimeFormat`, template literals, and event delegation. Current versions of Chrome, Edge, Firefox, and Safari are recommended.
