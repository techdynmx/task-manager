let tasks = [];
let currentFilter = 'all';
let searchQuery = '';
let activeTagFilter = null;
let editingId = null;
let dragSrcId = null;
const openSubtasks = new Set();
let nextId = Date.now();

const PRIORITIES = ['low', 'medium', 'high'];

// Persistence

function loadTasks() {
  try {
    const stored = localStorage.getItem('tasks');
    tasks = stored ? JSON.parse(stored).map(normalizeTask) : [];
  } catch {
    tasks = [];
  }
}

function saveTasks() {
  try {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  } catch (e) {
    if (e.name !== 'QuotaExceededError') throw e;
  }
}

function normalizeTask(t) {
  return {
    id: t.id,
    text: t.text,
    completed: t.completed || false,
    dueDate: t.dueDate || null,
    priority: t.priority || 'low',
    subtasks: t.subtasks || [],
    recurrence: t.recurrence || '',
    tags: t.tags || []
  };
}

// Utilities

function isOverdue(dueDate) {
  if (!dueDate) return false;
  return dueDate < new Date().toISOString().slice(0, 10);
}

function advanceDueDate(dueDate, recurrence) {
  const base = dueDate ? new Date(dueDate) : new Date();
  base.setUTCDate(base.getUTCDate() + (recurrence === 'daily' ? 1 : 7));
  return base.toISOString().slice(0, 10);
}

function getAllTags() {
  const set = new Set();
  tasks.forEach(t => (t.tags || []).forEach(tag => set.add(tag)));
  return [...set].sort();
}

function parseTags(input) {
  return input.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
}

// Task CRUD

function addTask(text, dueDate, recurrence, tags) {
  tasks.push(normalizeTask({ id: ++nextId, text, completed: false, dueDate, priority: 'low', subtasks: [], recurrence, tags }));
  saveTasks();
  render();
}

function editTask(id, newText) {
  const task = tasks.find(t => t.id === id);
  if (task && newText.trim()) task.text = newText.trim();
  editingId = null;
  saveTasks();
  render();
}

function cyclePriority(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.priority = PRIORITIES[(PRIORITIES.indexOf(task.priority) + 1) % PRIORITIES.length];
  saveTasks();
  render();
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  task.completed = !task.completed;
  if (task.completed && task.recurrence) {
    tasks.push(normalizeTask({
      id: ++nextId,
      text: task.text,
      completed: false,
      dueDate: advanceDueDate(task.dueDate, task.recurrence),
      priority: task.priority,
      subtasks: [],
      recurrence: task.recurrence,
      tags: [...task.tags]
    }));
  }
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  openSubtasks.delete(id);
  saveTasks();
  render();
}

function moveTask(srcId, dstId) {
  const srcIdx = tasks.findIndex(t => t.id === srcId);
  const dstIdx = tasks.findIndex(t => t.id === dstId);
  if (srcIdx === -1 || dstIdx === -1 || srcIdx === dstIdx) return;
  const [moved] = tasks.splice(srcIdx, 1);
  tasks.splice(dstIdx, 0, moved);
  saveTasks();
  render();
}

// Subtasks

function addSubtask(taskId, text) {
  const task = tasks.find(t => t.id === taskId);
  if (!task) return;
  task.subtasks.push({ id: ++nextId, text, completed: false });
  saveTasks();
  render();
}

function toggleSubtask(taskId, subtaskId) {
  const task = tasks.find(t => t.id === taskId);
  if (!task) return;
  const sub = task.subtasks.find(s => s.id === subtaskId);
  if (sub) sub.completed = !sub.completed;
  saveTasks();
  render();
}

function deleteSubtask(taskId, subtaskId) {
  const task = tasks.find(t => t.id === taskId);
  if (!task) return;
  task.subtasks = task.subtasks.filter(s => s.id !== subtaskId);
  saveTasks();
  render();
}

function toggleSubtaskOpen(taskId) {
  openSubtasks.has(taskId) ? openSubtasks.delete(taskId) : openSubtasks.add(taskId);
  render();
}

// Inline edit

function startEdit(id) {
  editingId = id;
  render();
}

function cancelEdit() {
  editingId = null;
  render();
}

// Filters

function setFilter(filter) {
  currentFilter = filter;
  document.querySelectorAll('#filters button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === filter);
  });
  render();
}

function setTagFilter(tag) {
  activeTagFilter = activeTagFilter === tag ? null : tag;
  render();
}

function getFilteredTasks() {
  let result = tasks;
  if (currentFilter === 'active') result = result.filter(t => !t.completed);
  if (currentFilter === 'done') result = result.filter(t => t.completed);
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    result = result.filter(t => t.text.toLowerCase().includes(q));
  }
  if (activeTagFilter) result = result.filter(t => (t.tags || []).includes(activeTagFilter));
  return result;
}

// Dark mode

function initDarkMode() {
  if (localStorage.getItem('dark-mode') === 'true') {
    document.documentElement.dataset.theme = 'dark';
    document.getElementById('dark-toggle').textContent = '☀️';
  }
}

function toggleDarkMode() {
  const isDark = document.documentElement.dataset.theme === 'dark';
  if (isDark) {
    delete document.documentElement.dataset.theme;
    localStorage.setItem('dark-mode', 'false');
    document.getElementById('dark-toggle').textContent = '🌙';
  } else {
    document.documentElement.dataset.theme = 'dark';
    localStorage.setItem('dark-mode', 'true');
    document.getElementById('dark-toggle').textContent = '☀️';
  }
}

// Export

function exportJSON() {
  downloadBlob(new Blob([JSON.stringify(tasks, null, 2)], { type: 'application/json' }), 'tasks.json');
}

function exportCSV() {
  const rows = tasks.map(t =>
    [t.id, `"${t.text.replace(/"/g, '""')}"`, t.completed, t.dueDate || '', t.priority, t.recurrence || '', `"${(t.tags || []).join(';')}"`].join(',')
  );
  downloadBlob(new Blob([['id,text,completed,dueDate,priority,recurrence,tags', ...rows].join('\n')], { type: 'text/csv' }), 'tasks.csv');
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}

// Render

function renderTagFilters() {
  const nav = document.getElementById('tag-filters');
  const tags = getAllTags();
  nav.innerHTML = '';
  if (!tags.length) return;

  const allBtn = document.createElement('button');
  allBtn.textContent = 'All tags';
  allBtn.dataset.tag = '';
  if (activeTagFilter === null) allBtn.classList.add('active');
  nav.appendChild(allBtn);

  tags.forEach(tag => {
    const btn = document.createElement('button');
    btn.textContent = tag;
    btn.dataset.tag = tag;
    if (activeTagFilter === tag) btn.classList.add('active');
    nav.appendChild(btn);
  });
}

function render() {
  const list = document.getElementById('task-list');
  const count = document.getElementById('task-count');
  const filtered = getFilteredTasks();

  list.innerHTML = '';
  renderTagFilters();

  if (filtered.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'No tasks here.';
    list.appendChild(empty);
  } else {
    filtered.forEach(task => {
      const priority = task.priority || 'low';
      const subtasks = task.subtasks || [];

      const li = document.createElement('li');
      li.draggable = true;
      li.dataset.id = task.id;
      li.classList.add(`priority-${priority}`);
      if (task.completed) li.classList.add('completed');
      if (!task.completed && isOverdue(task.dueDate)) li.classList.add('overdue');

      // Main row
      const taskRow = document.createElement('div');
      taskRow.className = 'task-row';

      const priorityBtn = document.createElement('button');
      priorityBtn.className = 'priority-btn';
      priorityBtn.dataset.id = task.id;
      priorityBtn.dataset.action = 'priority';
      priorityBtn.title = `Priority: ${priority}`;
      priorityBtn.textContent = priority[0].toUpperCase();

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = task.completed;
      checkbox.id = `task-${task.id}`;
      checkbox.dataset.id = task.id;

      const textWrap = document.createElement('div');
      textWrap.className = 'task-text';

      if (task.id === editingId) {
        const editInput = document.createElement('input');
        editInput.type = 'text';
        editInput.className = 'edit-input';
        editInput.value = task.text;
        let submitted = false;
        editInput.addEventListener('blur', () => { if (!submitted) editTask(task.id, editInput.value || task.text); });
        editInput.addEventListener('keydown', e => {
          if (e.key === 'Enter') { e.preventDefault(); submitted = true; editTask(task.id, editInput.value || task.text); }
          if (e.key === 'Escape') { e.preventDefault(); submitted = true; cancelEdit(); }
        });
        textWrap.appendChild(editInput);
        requestAnimationFrame(() => { editInput.focus(); editInput.select(); });
      } else {
        const label = document.createElement('label');
        label.htmlFor = `task-${task.id}`;
        label.textContent = task.text;
        label.dataset.id = task.id;
        label.title = 'Double-click to edit';
        textWrap.appendChild(label);
      }

      // Meta: due date, recurrence badge, tag chips
      const hasMeta = task.dueDate || task.recurrence || (task.tags || []).length;
      if (hasMeta) {
        const meta = document.createElement('div');
        meta.className = 'task-meta';

        if (task.dueDate) {
          const due = document.createElement('span');
          due.className = 'due-date';
          due.textContent = `Due ${task.dueDate}`;
          meta.appendChild(due);
        }

        if (task.recurrence) {
          const recur = document.createElement('span');
          recur.className = 'recur-badge';
          recur.textContent = `↻ ${task.recurrence}`;
          meta.appendChild(recur);
        }

        (task.tags || []).forEach(tag => {
          const chip = document.createElement('span');
          chip.className = 'tag-chip';
          chip.textContent = tag;
          chip.dataset.tag = tag;
          chip.dataset.action = 'tag-filter';
          chip.title = `Filter by "${tag}"`;
          meta.appendChild(chip);
        });

        textWrap.appendChild(meta);
      }

      // Subtask toggle
      const subtaskToggle = document.createElement('button');
      subtaskToggle.className = 'subtask-toggle';
      subtaskToggle.dataset.id = task.id;
      subtaskToggle.dataset.action = 'subtask-toggle';
      if (subtasks.length > 0) {
        const done = subtasks.filter(s => s.completed).length;
        subtaskToggle.textContent = `${openSubtasks.has(task.id) ? '▾' : '▸'} ${done}/${subtasks.length}`;
        subtaskToggle.title = 'Toggle subtasks';
      } else {
        subtaskToggle.textContent = '+ sub';
        subtaskToggle.title = 'Add subtask';
      }

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'delete-btn';
      deleteBtn.dataset.id = task.id;
      deleteBtn.dataset.action = 'delete';
      deleteBtn.title = 'Delete task';
      deleteBtn.textContent = '×';

      taskRow.append(priorityBtn, checkbox, textWrap, subtaskToggle, deleteBtn);
      li.appendChild(taskRow);

      // Subtask list (when open)
      if (openSubtasks.has(task.id)) {
        const subtaskList = document.createElement('ul');
        subtaskList.className = 'subtask-list';

        subtasks.forEach(sub => {
          const subLi = document.createElement('li');
          subLi.className = 'subtask-item' + (sub.completed ? ' completed' : '');

          const subCheck = document.createElement('input');
          subCheck.type = 'checkbox';
          subCheck.checked = sub.completed;
          subCheck.dataset.taskId = task.id;
          subCheck.dataset.subtaskId = sub.id;
          subCheck.dataset.action = 'subtask-check';

          const subText = document.createElement('span');
          subText.className = 'subtask-text';
          subText.textContent = sub.text;

          const subDel = document.createElement('button');
          subDel.className = 'delete-btn';
          subDel.dataset.taskId = task.id;
          subDel.dataset.subtaskId = sub.id;
          subDel.dataset.action = 'subtask-delete';
          subDel.textContent = '×';

          subLi.append(subCheck, subText, subDel);
          subtaskList.appendChild(subLi);
        });

        const addSubLi = document.createElement('li');
        addSubLi.className = 'subtask-add';
        const addSubInput = document.createElement('input');
        addSubInput.type = 'text';
        addSubInput.placeholder = 'Add subtask… (Enter to save)';
        addSubInput.dataset.taskId = task.id;
        addSubInput.className = 'subtask-input';
        addSubLi.appendChild(addSubInput);
        subtaskList.appendChild(addSubLi);

        li.appendChild(subtaskList);
      }

      list.appendChild(li);
    });
  }

  const remaining = tasks.filter(t => !t.completed).length;
  count.textContent = `${remaining} task${remaining !== 1 ? 's' : ''} left`;
}

// Init

document.addEventListener('DOMContentLoaded', () => {
  loadTasks();
  initDarkMode();
  render();

  // Add task
  document.getElementById('task-form').addEventListener('submit', e => {
    e.preventDefault();
    const input = document.getElementById('task-input');
    const text = input.value.trim();
    if (!text) return;
    addTask(
      text,
      document.getElementById('due-date').value || null,
      document.getElementById('recurrence').value,
      parseTags(document.getElementById('tag-input').value)
    );
    input.value = '';
    document.getElementById('due-date').value = '';
    document.getElementById('recurrence').value = '';
    document.getElementById('tag-input').value = '';
  });

  // Search
  document.getElementById('search-input').addEventListener('input', e => {
    searchQuery = e.target.value.trim();
    render();
  });

  // Status filters
  document.getElementById('filters').addEventListener('click', e => {
    const btn = e.target.closest('button[data-filter]');
    if (btn) setFilter(btn.dataset.filter);
  });

  // Tag filters
  document.getElementById('tag-filters').addEventListener('click', e => {
    const btn = e.target.closest('button[data-tag]');
    if (!btn) return;
    setTagFilter(btn.dataset.tag || null);
  });

  // Dark mode
  document.getElementById('dark-toggle').addEventListener('click', toggleDarkMode);

  // Export
  document.getElementById('export-json').addEventListener('click', exportJSON);
  document.getElementById('export-csv').addEventListener('click', exportCSV);

  const taskList = document.getElementById('task-list');

  // Checkbox changes (main task + subtask)
  taskList.addEventListener('change', e => {
    const main = e.target.closest('input[type="checkbox"][data-id]');
    if (main) { toggleTask(Number(main.dataset.id)); return; }

    const sub = e.target.closest('input[data-action="subtask-check"]');
    if (sub) toggleSubtask(Number(sub.dataset.taskId), Number(sub.dataset.subtaskId));
  });

  // Button clicks on task list
  taskList.addEventListener('click', e => {
    const priorityBtn = e.target.closest('button[data-action="priority"]');
    if (priorityBtn) { cyclePriority(Number(priorityBtn.dataset.id)); return; }

    const deleteBtn = e.target.closest('button[data-action="delete"]');
    if (deleteBtn) { deleteTask(Number(deleteBtn.dataset.id)); return; }

    const subtaskToggle = e.target.closest('button[data-action="subtask-toggle"]');
    if (subtaskToggle) { toggleSubtaskOpen(Number(subtaskToggle.dataset.id)); return; }

    const subtaskDelete = e.target.closest('button[data-action="subtask-delete"]');
    if (subtaskDelete) { deleteSubtask(Number(subtaskDelete.dataset.taskId), Number(subtaskDelete.dataset.subtaskId)); return; }

    const tagChip = e.target.closest('span[data-action="tag-filter"]');
    if (tagChip) { setTagFilter(tagChip.dataset.tag); return; }
  });

  // Inline edit on double-click
  taskList.addEventListener('dblclick', e => {
    const label = e.target.closest('label[data-id]');
    if (label) startEdit(Number(label.dataset.id));
  });

  // Subtask input enter
  taskList.addEventListener('keydown', e => {
    if (e.target.classList.contains('subtask-input') && e.key === 'Enter') {
      const text = e.target.value.trim();
      if (text) addSubtask(Number(e.target.dataset.taskId), text);
    }
  });

  // Drag and drop reordering
  taskList.addEventListener('dragstart', e => {
    const li = e.target.closest('li[data-id]');
    if (!li) return;
    dragSrcId = Number(li.dataset.id);
    requestAnimationFrame(() => li.classList.add('dragging'));
  });

  taskList.addEventListener('dragend', () => {
    document.querySelectorAll('#task-list li.dragging, #task-list li.drag-over').forEach(el => {
      el.classList.remove('dragging', 'drag-over');
    });
  });

  taskList.addEventListener('dragover', e => {
    e.preventDefault();
    const li = e.target.closest('li[data-id]');
    if (!li || Number(li.dataset.id) === dragSrcId) return;
    document.querySelectorAll('#task-list li.drag-over').forEach(el => el.classList.remove('drag-over'));
    li.classList.add('drag-over');
  });

  taskList.addEventListener('dragleave', e => {
    const li = e.target.closest('li[data-id]');
    if (li) li.classList.remove('drag-over');
  });

  taskList.addEventListener('drop', e => {
    e.preventDefault();
    const li = e.target.closest('li[data-id]');
    if (!li || !dragSrcId) return;
    const dstId = Number(li.dataset.id);
    li.classList.remove('drag-over');
    if (dragSrcId !== dstId) moveTask(dragSrcId, dstId);
    dragSrcId = null;
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    const active = document.activeElement;
    const inInput = active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT';

    if (!inInput && e.key === 'n') {
      e.preventDefault();
      document.getElementById('task-input').focus();
    }

    if (e.key === 'Escape') {
      if (editingId !== null) cancelEdit();
      else document.getElementById('search-input').blur();
    }
  });
});
