const seedTasks = [
  { id: 1, text: 'Review the week and set intentions', done: true, date: 'Today' },
  { id: 2, text: 'Drink a full glass of water', done: false, date: 'Today' },
  { id: 3, text: 'Reply to important messages', done: false, date: 'Today' },
  { id: 4, text: 'Take a proper lunch break', done: false, date: 'Today' },
  { id: 5, text: 'Read for 20 minutes', done: false, date: 'Tomorrow' },
];

let tasks = JSON.parse(localStorage.getItem('daymark-tasks') || 'null') || seedTasks;
let currentFilter = 'all';
const $ = (selector) => document.querySelector(selector);

function save() { localStorage.setItem('daymark-tasks', JSON.stringify(tasks)); }
function visibleTasks() {
  if (currentFilter === 'active') return tasks.filter((task) => !task.done);
  if (currentFilter === 'completed') return tasks.filter((task) => task.done);
  if (currentFilter === 'today') return tasks.filter((task) => task.date === 'Today');
  return tasks;
}
function render() {
  const list = $('#task-list');
  const shown = visibleTasks();
  list.innerHTML = shown.map((task) => `<li class="task-item ${task.done ? 'done' : ''}">
    <button class="check" data-action="toggle" data-id="${task.id}" aria-label="Mark ${task.done ? 'incomplete' : 'complete'}">✓</button>
    <span class="task-text">${escapeHtml(task.text)}</span><span class="task-date">${task.date}</span>
    <button class="delete" data-action="delete" data-id="${task.id}" aria-label="Delete task">×</button>
  </li>`).join('');
  $('#empty-state').hidden = shown.length > 0;
  const done = tasks.filter((task) => task.done).length;
  const percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  $('#progress-number').textContent = `${percent}%`;
  $('#progress-total').textContent = `${done}/${tasks.length}`;
  $('#progress-copy').textContent = percent === 100 ? 'You did it. Enjoy your clear mind.' : percent > 0 ? 'Nice work. Keep your momentum going.' : 'A clear list makes a clear mind.';
  $('#progress-ring').style.background = `conic-gradient(#fff ${percent * 3.6}deg, #ffffff2b 0deg)`;
  $('#all-count').textContent = tasks.length; $('#today-count').textContent = tasks.filter((task) => task.date === 'Today').length; $('#completed-count').textContent = done;
  $('#task-count').textContent = `${shown.length} ${shown.length === 1 ? 'task' : 'tasks'}`;
  $('#list-title').textContent = currentFilter === 'today' ? 'Today' : currentFilter === 'completed' ? 'Completed' : currentFilter === 'active' ? 'Incomplete' : 'All tasks';
}
function escapeHtml(text) { const div = document.createElement('div'); div.textContent = text; return div.innerHTML; }
function celebrateStatus(completing) {
  const celebration = $('#completion-celebration');
  celebration.classList.remove('show');
  celebration.classList.toggle('sad', !completing);
  celebration.querySelector('.celebration-icon').textContent = completing ? '👍' : '😔';
  celebration.querySelector('.celebration-message').textContent = completing ? 'Nice work!' : 'Task reopened';
  void celebration.offsetWidth;
  celebration.classList.add('show');
  setTimeout(() => celebration.classList.remove('show'), 900);
}
function setFilter(filter) {
  currentFilter = filter;
  document.querySelectorAll('[data-filter]').forEach((button) => button.classList.toggle('active', button.dataset.filter === filter));
  render();
}
$('#task-form').addEventListener('submit', (event) => { event.preventDefault(); const input = $('#task-input'); const text = input.value.trim(); if (!text) return; tasks.unshift({ id: Date.now(), text, done: false, date: 'Today' }); input.value = ''; save(); setFilter('all'); });
$('#task-list').addEventListener('click', (event) => { const button = event.target.closest('button'); if (!button) return; const id = Number(button.dataset.id); if (button.dataset.action === 'toggle') { const task = tasks.find((item) => item.id === id); const completing = task && !task.done; tasks = tasks.map((task) => task.id === id ? { ...task, done: !task.done } : task); save(); render(); if (task) celebrateStatus(completing); return; } if (button.dataset.action === 'delete') tasks = tasks.filter((task) => task.id !== id); save(); render(); });
document.querySelectorAll('[data-filter]').forEach((button) => button.addEventListener('click', () => setFilter(button.dataset.filter)));
$('#clear-completed').addEventListener('click', () => { tasks = tasks.filter((task) => !task.done); save(); render(); });
const today = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date()); $('#date-label').textContent = today;
render();
