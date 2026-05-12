# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the app

Open `index.html` directly in a browser — no build step, no server, no dependencies.

To clear persisted data during testing, run in the browser console:
```js
localStorage.removeItem('tasks');
```

## Architecture

Strict three-file separation — **no inline JS or CSS anywhere**:

- `index.html` — static markup and IDs only. JS is loaded via `<script src="app.js" defer>`.
- `style.css` — all visual styling. Uses CSS custom properties defined in `:root` for colors, radius, and shadow.
- `app.js` — all logic. Two module-level variables hold state: `tasks` (array) and `currentFilter` (string). Every mutation calls `saveTasks()` then `render()`.

### Data flow

`tasks` is the single source of truth. Shape: `{ id: number, text: string, completed: boolean }`. IDs are `Date.now()` timestamps.

`render()` is a full re-render: it clears `#task-list` and rebuilds it from `getFilteredTasks()`. There is no partial DOM update.

Events are delegated — listeners sit on `#task-list` and `#filters`, not on individual items. Use `e.target.closest(selector)` to identify the clicked element.

### CSS conventions

All theme values (colors, radius, shadow) are CSS custom properties on `:root`. Completed state is expressed solely via the `.completed` class on the `<li>`, which targets `label` via CSS descendant selector — no inline styles are ever set by JS.
