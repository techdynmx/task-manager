let tasks = [];
let currentFilter = 'all';

function loadTasks() {
  const stored = localStorage.getItem('tasks');
  tasks = stored ? JSON.parse(stored) : [];
}

function saveTasks() {
  localStorage.setItem('tasks', JSON.stringify(tasks));
}

function isOverdue(dueDate) {
  if (!dueDate) return false;
  const today = new Date().toISOString().slice(0, 10);
  return dueDate < today;
}

const PRIORITIES = ['low', 'medium', 'high'];

function addTask(text, dueDate) {
  tasks.push({ id: Date.now(), text, completed: false, dueDate: dueDate || null, priority: 'low' });
  saveTasks();
  render();
}

function cyclePriority(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  const next = PRIORITIES[(PRIORITIES.indexOf(task.priority || 'low') + 1) % PRIORITIES.length];
  task.priority = next;
  saveTasks();
  render();
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) task.completed = !task.completed;
  saveTasks();
  render();
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  render();
}

function setFilter(filter) {
  currentFilter = filter;
  document.querySelectorAll('#filters button').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === filter);
  });
  render();
}

function getFilteredTasks() {
  if (currentFilter === 'active') return tasks.filter(t => !t.completed);
  if (currentFilter === 'done') return tasks.filter(t => t.completed);
  return tasks;
}

function render() {
  const list = document.getElementById('task-list');
  const count = document.getElementById('task-count');
  const filtered = getFilteredTasks();

  list.innerHTML = '';

  if (filtered.length === 0) {
    const empty = document.createElement('li');
    empty.className = 'empty-state';
    empty.textContent = 'No tasks here.';
    list.appendChild(empty);
  } else {
    filtered.forEach(task => {
      const priority = task.priority || 'low';

      const li = document.createElement('li');
      li.classList.add(`priority-${priority}`);
      if (task.completed) li.classList.add('completed');
      if (!task.completed && isOverdue(task.dueDate)) li.classList.add('overdue');

      const priorityBtn = document.createElement('button');
      priorityBtn.className = 'priority-btn';
      priorityBtn.dataset.id = task.id;
      priorityBtn.dataset.action = 'priority';
      priorityBtn.title = 'Click to change priority';
      priorityBtn.textContent = priority[0].toUpperCase();

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = task.completed;
      checkbox.id = `task-${task.id}`;
      checkbox.dataset.id = task.id;

      const textWrap = document.createElement('div');
      textWrap.className = 'task-text';

      const label = document.createElement('label');
      label.htmlFor = `task-${task.id}`;
      label.textContent = task.text;

      textWrap.appendChild(label);

      if (task.dueDate) {
        const due = document.createElement('span');
        due.className = 'due-date';
        due.textContent = `Due ${task.dueDate}`;
        textWrap.appendChild(due);
      }

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'delete-btn';
      deleteBtn.dataset.id = task.id;
      deleteBtn.title = 'Delete task';
      deleteBtn.textContent = '×';

      li.appendChild(priorityBtn);
      li.appendChild(checkbox);
      li.appendChild(textWrap);
      li.appendChild(deleteBtn);
      list.appendChild(li);
    });
  }

  const remaining = tasks.filter(t => !t.completed).length;
  count.textContent = `${remaining} task${remaining !== 1 ? 's' : ''} left`;
}

document.addEventListener('DOMContentLoaded', () => {
  loadTasks();
  render();

  document.getElementById('task-form').addEventListener('submit', e => {
    e.preventDefault();
    const input = document.getElementById('task-input');
    const text = input.value.trim();
    if (!text) return;
    const dueDate = document.getElementById('due-date').value;
    addTask(text, dueDate);
    input.value = '';
    document.getElementById('due-date').value = '';
  });

  document.getElementById('filters').addEventListener('click', e => {
    const btn = e.target.closest('button[data-filter]');
    if (btn) setFilter(btn.dataset.filter);
  });

  document.getElementById('task-list').addEventListener('click', e => {
    const checkbox = e.target.closest('input[type="checkbox"][data-id]');
    if (checkbox) { toggleTask(Number(checkbox.dataset.id)); return; }

    const priorityBtn = e.target.closest('button.priority-btn[data-id]');
    if (priorityBtn) { cyclePriority(Number(priorityBtn.dataset.id)); return; }

    const deleteBtn = e.target.closest('button.delete-btn[data-id]');
    if (deleteBtn) deleteTask(Number(deleteBtn.dataset.id));
  });
});
