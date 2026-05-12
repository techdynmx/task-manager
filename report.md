# Task Manager — Project Report

_Generated: 2026-05-12 | Repo: [techdynmx/task-manager](https://github.com/techdynmx/task-manager)_

---

## Project Summary

A lightweight, dependency-free task manager built with vanilla HTML, CSS, and JavaScript. No build step, no server, no frameworks — open `index.html` in a browser and it runs.

The app follows a strict three-file architecture: markup in `index.html`, all styling in `style.css` using CSS custom properties, and all logic in `app.js`. State lives in a single `tasks` array persisted to `localStorage`. Every mutation triggers a full re-render, keeping the data flow simple and predictable.

**Stack:** Vanilla JS · CSS custom properties · localStorage  
**Files:** `index.html`, `app.js`, `style.css`, `CLAUDE.md`  
**Entry point:** Open `index.html` directly in any browser

---

## Features Built

### Core Task Management
- **Add tasks** — text input with optional due date picker
- **Complete / incomplete** — checkbox toggles task state
- **Delete tasks** — remove individual tasks instantly
- **Task count** — footer shows number of remaining (incomplete) tasks

### Filtering
- **All** — show every task
- **Active** — show only incomplete tasks
- **Done** — show only completed tasks
- **Empty state** — friendly message when a filter returns no results

### Priority System
- Three levels: **Low** (green) · **Medium** (orange) · **High** (red)
- Priority button cycles Low → Medium → High → Low
- Color-coded left border on each task item for at-a-glance scanning

### Due Dates & Overdue Detection
- Optional date picker attached to each new task
- Due date rendered below the task text
- Overdue tasks (due before today) highlighted with a red background and text

### Persistence
- All tasks saved to `localStorage` automatically on every change
- Tasks restored on page reload
- Graceful error handling if storage quota is exceeded

---

## Commits This Week

_Week of 2026-05-06 through 2026-05-12_

| SHA | Message | Date | Author |
|-----|---------|------|--------|
| [`a1c6665`](https://github.com/techdynmx/task-manager/commit/a1c6665e926b1a9d6b137bde8b2d455bfc613fab) | Initial commit | 2026-05-12 | Rahul Sakaria |

> Note: This is the project's first week — the initial commit established the full feature set above in one shot.

---

## Suggested Next Features

### High Value / Low Effort
- **Inline task editing** — click task text to edit it in-place; saves on blur or Enter
- **Keyboard shortcuts** — `n` to focus the input, `Escape` to cancel, standard Tab navigation
- **Dark mode toggle** — CSS custom properties are already set up; adding a `[data-theme="dark"]` override is minimal work

### Medium Effort
- **Text search / keyword filter** — a search input that narrows the visible task list in real time
- **Drag-and-drop reordering** — HTML5 Drag API or a small library like SortableJS to let users manually order tasks
- **Export tasks** — download current tasks as a CSV or JSON file for backup or sharing

### Larger Features
- **Subtasks** — nested children under a parent task, collapsible in the UI
- **Recurring tasks** — mark a task as daily/weekly so it reappears automatically after completion
- **Categories / tags** — label tasks with custom tags and filter by them alongside the existing All/Active/Done filters
