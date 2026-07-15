// All requests go to /api/* — Nginx (see nginx.conf) reverse-proxies this
// to the backend container. This means the frontend never needs to know
// the backend's IP/port, and there are no CORS issues in production.
const API = '/api';

let allTasks = [];
let currentFilter = 'All';

const el = (id) => document.getElementById(id);

// ---------- API status check ----------
async function checkHealth() {
  const dot = el('apiDot');
  const text = el('apiStatusText');
  try {
    const res = await fetch(`${API}/health`);
    if (!res.ok) throw new Error('bad status');
    dot.className = 'dot ok';
    text.textContent = 'API connected';
  } catch (err) {
    dot.className = 'dot bad';
    text.textContent = 'API unreachable';
  }
}

// ---------- Load tasks + stats ----------
async function loadTasks() {
  try {
    const res = await fetch(`${API}/tasks`);
    allTasks = await res.json();
    renderStats();
    renderTasks();
  } catch (err) {
    console.error('Failed to load tasks', err);
  }
}

function renderStats() {
  const total = allTasks.length;
  const pending = allTasks.filter(t => t.status === 'Pending').length;
  const progress = allTasks.filter(t => t.status === 'In Progress').length;
  const done = allTasks.filter(t => t.status === 'Completed').length;
  el('statTotal').textContent = total;
  el('statPending').textContent = pending;
  el('statProgress').textContent = progress;
  el('statDone').textContent = done;
}

function fmtDate(d) {
  if (!d) return null;
  const date = new Date(d);
  if (isNaN(date)) return null;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function renderTasks() {
  const list = el('taskList');
  const empty = el('emptyState');
  const filtered = currentFilter === 'All'
    ? allTasks
    : allTasks.filter(t => t.status === currentFilter);

  list.innerHTML = '';

  if (!filtered.length) {
    empty.hidden = false;
    return;
  }
  empty.hidden = true;

  filtered.forEach(task => {
    const railClass = task.status.replace(' ', '-');
    const due = fmtDate(task.due_date);
    const card = document.createElement('div');
    card.className = 'task-card';
    card.innerHTML = `
      <div class="task-rail ${railClass}"></div>
      <div class="task-body">
        <div class="task-top">
          <div>
            <div class="task-title ${task.status === 'Completed' ? 'done' : ''}">${escapeHtml(task.title)}</div>
            ${task.description ? `<div class="task-desc">${escapeHtml(task.description)}</div>` : ''}
          </div>
          <div class="task-actions">
            <button class="icon-btn" data-action="edit" title="Edit">✎</button>
            <button class="icon-btn" data-action="delete" title="Delete">✕</button>
          </div>
        </div>
        <div class="task-meta">
          <span class="badge">${escapeHtml(task.category)}</span>
          <span class="badge priority-${task.priority}">${task.priority}</span>
          ${due ? `<span class="badge due">Due ${due}</span>` : ''}
          <select class="status-select" data-action="status">
            <option ${task.status === 'Pending' ? 'selected' : ''}>Pending</option>
            <option ${task.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
            <option ${task.status === 'Completed' ? 'selected' : ''}>Completed</option>
          </select>
        </div>
      </div>
    `;

    card.querySelector('[data-action="delete"]').addEventListener('click', () => deleteTask(task.id));
    card.querySelector('[data-action="edit"]').addEventListener('click', () => openEditModal(task));
    card.querySelector('[data-action="status"]').addEventListener('change', (e) => {
      updateTask(task.id, { ...task, status: e.target.value });
    });

    list.appendChild(card);
  });
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str ?? '';
  return d.innerHTML;
}

// ---------- Create ----------
el('taskForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const body = {
    title: el('fTitle').value.trim(),
    description: el('fDescription').value.trim(),
    category: el('fCategory').value.trim() || 'General',
    priority: el('fPriority').value,
    status: el('fStatus').value,
    due_date: el('fDueDate').value || null
  };
  if (!body.title) return;

  try {
    const res = await fetch(`${API}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error('Create failed');
    e.target.reset();
    el('fPriority').value = 'Medium';
    el('fStatus').value = 'Pending';
    el('fCategory').value = 'DevOps';
    await loadTasks();
  } catch (err) {
    alert('Could not create task. Check that the backend is running.');
  }
});

// ---------- Update ----------
async function updateTask(id, body) {
  try {
    const res = await fetch(`${API}/tasks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    if (!res.ok) throw new Error('Update failed');
    await loadTasks();
  } catch (err) {
    alert('Could not update task.');
  }
}

// ---------- Delete ----------
async function deleteTask(id) {
  if (!confirm('Delete this task?')) return;
  try {
    const res = await fetch(`${API}/tasks/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Delete failed');
    await loadTasks();
  } catch (err) {
    alert('Could not delete task.');
  }
}

// ---------- Edit modal ----------
function openEditModal(task) {
  el('eId').value = task.id;
  el('eTitle').value = task.title;
  el('eDescription').value = task.description || '';
  el('eCategory').value = task.category;
  el('ePriority').value = task.priority;
  el('eStatus').value = task.status;
  el('eDueDate').value = task.due_date ? task.due_date.substring(0, 10) : '';
  el('editModal').hidden = false;
}
el('cancelEdit').addEventListener('click', () => { el('editModal').hidden = true; });
el('editModal').addEventListener('click', (e) => { if (e.target.id === 'editModal') el('editModal').hidden = true; });

el('editForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = el('eId').value;
  await updateTask(id, {
    title: el('eTitle').value.trim(),
    description: el('eDescription').value.trim(),
    category: el('eCategory').value.trim() || 'General',
    priority: el('ePriority').value,
    status: el('eStatus').value,
    due_date: el('eDueDate').value || null
  });
  el('editModal').hidden = true;
});

// ---------- Filters ----------
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});

// ---------- Init ----------
checkHealth();
loadTasks();
setInterval(checkHealth, 15000);
