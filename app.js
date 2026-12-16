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
let authMode = 'login';
if (localStorage.getItem('daymark-theme') === 'dark') document.documentElement.classList.add('dark');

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

async function request(url, options = {}) { const response = await fetch(url, { headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }, ...options }); const result = await response.json(); if (!response.ok) throw new Error(result.error || 'Request failed'); return result; }
function openAuth(mode = 'login') { authMode = mode; $('#auth-modal').hidden = false; $('#auth-title').textContent = mode === 'login' ? 'Log in to Daymark' : 'Create your Daymark account'; $('#auth-submit').textContent = mode === 'login' ? 'Log in' : 'Create account'; $('#auth-name').hidden = mode === 'login'; $('#auth-name').required = mode !== 'login'; $('#auth-switch').textContent = mode === 'login' ? 'Need an account? Register' : 'Already have an account? Log in'; $('#auth-error').textContent = ''; }
function setLoggedIn(user) { $('#auth-button').textContent = user ? user.name.slice(0, 2).toUpperCase() : 'JD'; $('#customer-panel').hidden = !user; if (user) loadCustomers(); }
async function loadCustomers() { try { const { customers } = await request('/api/customers'); $('#customer-list').innerHTML = customers.map((customer) => `<li><span><strong>${escapeHtml(customer.name)}</strong><small>${escapeHtml(customer.email)}${customer.phone ? ` · ${escapeHtml(customer.phone)}` : ''}</small></span><button data-customer-id="${customer.id}" aria-label="Delete customer">×</button></li>`).join('') || '<li class="no-customers">No customers saved yet.</li>'; } catch (error) { if (error.message.includes('logged')) setLoggedIn(null); } }
$('#auth-button').addEventListener('click', async () => { const { user } = await request('/api/me'); if (user) { $('#customer-panel').hidden = !$('#customer-panel').hidden; loadCustomers(); } else openAuth(); });
$('#modal-close').addEventListener('click', () => { $('#auth-modal').hidden = true; });
$('#auth-switch').addEventListener('click', () => openAuth(authMode === 'login' ? 'register' : 'login'));
$('#auth-form').addEventListener('submit', async (event) => { event.preventDefault(); const data = Object.fromEntries(new FormData(event.currentTarget)); try { const result = await request(`/api/${authMode}`, { method: 'POST', body: JSON.stringify(data) }); $('#auth-modal').hidden = true; event.currentTarget.reset(); setLoggedIn(result.user); } catch (error) { $('#auth-error').textContent = error.message; } });
$('#customer-form').addEventListener('submit', async (event) => { event.preventDefault(); try { await request('/api/customers', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget))) }); event.currentTarget.reset(); loadCustomers(); } catch (error) { alert(error.message); } });
$('#customer-list').addEventListener('click', async (event) => { const button = event.target.closest('[data-customer-id]'); if (!button) return; await request(`/api/customers/${button.dataset.customerId}`, { method: 'DELETE' }); loadCustomers(); });
$('#navbar-account').addEventListener('click', () => { window.location.href = 'login.html'; });
$('#theme-toggle').addEventListener('click', () => { const dark = document.documentElement.classList.toggle('dark'); localStorage.setItem('daymark-theme', dark ? 'dark' : 'light'); $('#theme-toggle').textContent = dark ? '☀' : '☾'; });
$('#theme-toggle').textContent = document.documentElement.classList.contains('dark') ? '☀' : '☾';
document.querySelectorAll('[data-navbar-view]').forEach((button) => button.addEventListener('click', () => { document.querySelectorAll('[data-navbar-view]').forEach((item) => item.classList.toggle('active', item === button)); if (button.dataset.navbarView === 'customers') { $('#customer-panel').hidden = false; loadCustomers(); $('#customer-panel').scrollIntoView({ behavior: 'smooth', block: 'start' }); } else { $('#customer-panel').hidden = true; window.scrollTo({ top: 0, behavior: 'smooth' }); } }));
request('/api/me').then(({ user }) => setLoggedIn(user)).catch(() => setLoggedIn(null));
