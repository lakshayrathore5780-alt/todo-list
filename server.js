const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const PORT = Number(process.env.PORT) || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const CUSTOMERS_FILE = path.join(DATA_DIR, 'customers.json');
const sessions = new Map();

fs.mkdirSync(DATA_DIR, { recursive: true });
for (const file of [USERS_FILE, CUSTOMERS_FILE]) if (!fs.existsSync(file)) fs.writeFileSync(file, '[]');

const readData = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeData = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2));
const json = (res, status, body, headers = {}) => { res.writeHead(status, { 'Content-Type': 'application/json', ...headers }); res.end(JSON.stringify(body)); };
const body = (req) => new Promise((resolve, reject) => { let raw = ''; req.on('data', (chunk) => { raw += chunk; if (raw.length > 1e6) req.destroy(); }); req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(new Error('Invalid JSON')); } }); req.on('error', reject); });
const cookies = (req) => Object.fromEntries((req.headers.cookie || '').split(';').filter(Boolean).map((item) => { const [key, ...value] = item.trim().split('='); return [key, decodeURIComponent(value.join('='))]; }));
const publicUser = (user) => ({ id: user.id, name: user.name, email: user.email });
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) { return new Promise((resolve, reject) => crypto.scrypt(password, salt, 64, (error, key) => error ? reject(error) : resolve(`${salt}:${key.toString('hex')}`))); }
async function validPassword(password, stored) { const [salt, key] = stored.split(':'); const candidate = await hashPassword(password, salt); return crypto.timingSafeEqual(Buffer.from(candidate.split(':')[1], 'hex'), Buffer.from(key, 'hex')); }
function currentUser(req) { const session = sessions.get(cookies(req).daymark_session); return session ? readData(USERS_FILE).find((user) => user.id === session.userId) : null; }
function requireUser(req, res) { const user = currentUser(req); if (!user) { json(res, 401, { error: 'You must be logged in.' }); return null; } return user; }
function sessionCookie(id) { return `daymark_session=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400`; }

async function api(req, res, url) {
  try {
    if (req.method === 'POST' && url.pathname === '/api/register') {
      const input = await body(req); const name = String(input.name || '').trim(); const email = String(input.email || '').trim().toLowerCase(); const password = String(input.password || '');
      if (!name || !email || password.length < 8) return json(res, 400, { error: 'Name, email, and a password of at least 8 characters are required.' });
      const users = readData(USERS_FILE); if (users.some((user) => user.email === email)) return json(res, 409, { error: 'An account with that email already exists.' });
      const user = { id: crypto.randomUUID(), name, email, passwordHash: await hashPassword(password), createdAt: new Date().toISOString() }; users.push(user); writeData(USERS_FILE, users);
      const sessionId = crypto.randomUUID(); sessions.set(sessionId, { userId: user.id, createdAt: Date.now() }); return json(res, 201, { user: publicUser(user) }, { 'Set-Cookie': sessionCookie(sessionId) });
    }
    if (req.method === 'POST' && url.pathname === '/api/login') {
      const input = await body(req); const email = String(input.email || '').trim().toLowerCase(); const password = String(input.password || ''); const user = readData(USERS_FILE).find((item) => item.email === email);
      if (!user || !(await validPassword(password, user.passwordHash))) return json(res, 401, { error: 'Email or password is incorrect.' });
      const sessionId = crypto.randomUUID(); sessions.set(sessionId, { userId: user.id, createdAt: Date.now() }); return json(res, 200, { user: publicUser(user) }, { 'Set-Cookie': sessionCookie(sessionId) });
    }
    if (req.method === 'POST' && url.pathname === '/api/logout') { sessions.delete(cookies(req).daymark_session); return json(res, 200, { ok: true }, { 'Set-Cookie': 'daymark_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0' }); }
    if (req.method === 'GET' && url.pathname === '/api/me') { const user = currentUser(req); return json(res, 200, { user: user ? publicUser(user) : null }); }
    if (url.pathname.startsWith('/api/customers')) {
      const user = requireUser(req, res); if (!user) return;
      const customers = readData(CUSTOMERS_FILE); const own = customers.filter((customer) => customer.userId === user.id); const id = url.pathname.split('/')[3];
      if (req.method === 'GET') return json(res, 200, { customers: own });
      if (req.method === 'POST') { const input = await body(req); if (!input.name || !input.email) return json(res, 400, { error: 'Customer name and email are required.' }); const customer = { id: crypto.randomUUID(), userId: user.id, name: String(input.name).trim(), email: String(input.email).trim(), phone: String(input.phone || '').trim(), createdAt: new Date().toISOString() }; customers.push(customer); writeData(CUSTOMERS_FILE, customers); return json(res, 201, { customer }); }
      const index = customers.findIndex((customer) => customer.id === id && customer.userId === user.id); if (index < 0) return json(res, 404, { error: 'Customer not found.' });
      if (req.method === 'DELETE') { customers.splice(index, 1); writeData(CUSTOMERS_FILE, customers); return json(res, 200, { ok: true }); }
      if (req.method === 'PUT') { const input = await body(req); customers[index] = { ...customers[index], name: String(input.name || customers[index].name).trim(), email: String(input.email || customers[index].email).trim(), phone: String(input.phone || '').trim() }; writeData(CUSTOMERS_FILE, customers); return json(res, 200, { customer: customers[index] }); }
    }
    return json(res, 404, { error: 'Not found.' });
  } catch (error) { console.error(error); return json(res, 500, { error: 'Something went wrong.' }); }
}

const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
const server = http.createServer((req, res) => { const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`); if (url.pathname.startsWith('/api/')) return api(req, res, url); let file = path.normalize(path.join(ROOT, url.pathname === '/' ? 'index.html' : url.pathname)); if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return json(res, 404, { error: 'Not found.' }); res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res); });
server.listen(PORT, () => console.log(`Daymark running at http://localhost:${PORT}`));
