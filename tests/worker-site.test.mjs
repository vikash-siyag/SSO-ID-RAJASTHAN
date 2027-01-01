import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import worker from '../worker/index.js';
import { makeDB } from './d1-shim.mjs';

const DIST = new URL('../dist/', import.meta.url).pathname;
const SITE = 'https://www.rajsso.in';
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.xml': 'application/xml', '.txt': 'text/plain', '.png': 'image/png', '.svg': 'image/svg+xml' };
// Mock of the Workers static-assets binding with html_handling="none": exact files only.
const assets = (prettyUrls = false) => ({ async fetch(req) {
  let p = decodeURIComponent(new URL(req.url).pathname);
  if (prettyUrls && p.endsWith('.html')) return new Response(null, { status: 308, headers: { Location: p.slice(0, -5) } });   // simulates the platform default
  if (prettyUrls && !p.includes('.') && !p.endsWith('/')) p += '.html';
  const f = path.join(DIST, p);
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response('nf', { status: 404 });
  return new Response(fs.readFileSync(f), { headers: { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' } });
} });
const db = makeDB();
db.raw.exec("CREATE TABLE contact_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL, district TEXT, category TEXT, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)");
const env = { DB: db, ASSETS: assets(), OMR_HASH_SECRET: 'test-secret-0123456789abcdef', ADMIN_SETUP_KEY: 'setup-key' };
const get = (p, init = {}, e = env) => worker.fetch(new Request(SITE + p, { redirect: 'manual', ...init }), e);
const post = (p, body, headers = {}, e = env) => worker.fetch(new Request(SITE + p, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: SITE, 'CF-Connecting-IP': '9.9.9.9', ...headers }, body: JSON.stringify(body) }), e);

test('pages are served at their exact legacy URLs, with security + cache headers', async () => {
  for (const p of ['/', '/p/sso-login.html', '/2026/02/sso-id-kaise-banaye-2026.html', '/blog/sso-login-recruitment-portal.html', '/omr/', '/sso-rajasthan-gov-in.html', '/about.html']) {
    const r = await get(p); assert.equal(r.status, 200, p);
    assert.equal(r.headers.get('x-content-type-options'), 'nosniff'); assert.match(r.headers.get('strict-transport-security'), /max-age/);
    assert.match(r.headers.get('cache-control'), /max-age=300/);
    assert.match(await r.text(), /<link rel="canonical" href="https:\/\/www\.rajsso\.in/);
  }
});
test('works even if the platform answers .html with a pretty-URL redirect (URL never changes)', async () => {
  const r = await get('/p/sso-login.html', {}, { ...env, ASSETS: assets(true) }); assert.equal(r.status, 200); assert.match(await r.text(), /SSO/);
});
test('redirects: apex->www, ?m=1 (old Blogger), duplicate pages, trailing slash, extensionless', async () => {
  let r = await worker.fetch(new Request('https://rajsso.in/p/sso-login.html?m=1', { redirect: 'manual' }), env); assert.equal(r.status, 301); assert.equal(r.headers.get('location'), 'https://www.rajsso.in/p/sso-login.html');
  r = await get('/p/sso-login.html?m=1'); assert.equal(r.status, 301); assert.equal(r.headers.get('location'), '/p/sso-login.html');
  r = await get('/?m=1'); assert.equal(r.headers.get('location'), '/');
  r = await get('/blog/how-to-create-sso-id.html'); assert.equal(r.status, 301); assert.equal(r.headers.get('location'), '/2026/02/sso-id-kaise-banaye-2026.html');
  r = await get('/blog/forgot-sso-id-password-reset.html'); assert.equal(r.headers.get('location'), '/p/sso-forget-id.html');
  r = await get('/index.html'); assert.equal(r.headers.get('location'), '/');
  r = await get('/omr'); assert.equal(r.headers.get('location'), '/omr/');
  r = await get('/about'); assert.equal(r.headers.get('location'), '/about.html');
  r = await get('/p/sso-login.html?utm_source=x'); assert.equal(r.status, 200);
});
test('404 page has status 404 and noindex; admin + OMR app are noindex', async () => {
  const r = await get('/does-not-exist.html'); assert.equal(r.status, 404); assert.match(await r.text(), /noindex/);
  for (const p of ['/admin/', '/admin/omr.html']) { const a = await get(p); assert.equal(a.status, 200, p); assert.match(a.headers.get('x-robots-tag'), /noindex/); assert.equal(a.headers.get('cache-control'), 'no-store'); }
  assert.equal((await get('/sitemap.xml')).status, 200); assert.equal((await get('/robots.txt')).status, 200);
});
test('non-GET on pages is rejected', async () => { const r = await worker.fetch(new Request(SITE + '/', { method: 'POST' }), env); assert.equal(r.status, 405); });

test('contact form: validation, honeypot, storage, rate limit, origin check', async () => {
  assert.equal((await post('/api/contact', { name: 'A', email: 'x', message: 'short' })).status, 400);
  const ok = await post('/api/contact', { name: 'Rahul Sharma', email: 'r@x.in', district: 'Jaipur', category: 'लॉगिन', message: 'मेरा SSO लॉगिन नहीं हो रहा है, मदद करें' }); assert.equal(ok.status, 200);
  assert.equal(db.raw.prepare('SELECT COUNT(*) c FROM contact_messages').get().c, 1);
  const bot = await post('/api/contact', { name: 'Bot', email: 'b@x.in', message: 'spam spam spam spam', website: 'http://spam' }); assert.equal(bot.status, 200);
  assert.equal(db.raw.prepare('SELECT COUNT(*) c FROM contact_messages').get().c, 1, 'honeypot must not store');
  assert.equal((await post('/api/contact', { name: 'Rahul', email: 'r@x.in', message: 'x'.repeat(20) }, { Origin: 'https://evil.example' })).status, 403);
  let last; for (let i = 0; i < 6; i++) last = await post('/api/contact', { name: 'Rahul', email: 'r@x.in', message: 'लगातार संदेश ' + i + ' भेज रहा हूँ' }, { 'CF-Connecting-IP': '7.7.7.7' });
  assert.equal(last.status, 429);
});
test('admin: setup once, login, me, messages inbox, logout; wrong password rate-limited', async () => {
  assert.equal((await post('/api/admin/setup', { name: 'Owner', email: 'o@x.in', password: 'long-enough-pass-1' }, { 'X-Admin-Setup-Key': 'bad' })).status, 403);
  assert.equal((await post('/api/admin/setup', { name: 'Owner', email: 'o@x.in', password: 'short' }, { 'X-Admin-Setup-Key': 'setup-key' })).status, 400);
  assert.equal((await post('/api/admin/setup', { name: 'Owner', email: 'o@x.in', password: 'long-enough-pass-1' }, { 'X-Admin-Setup-Key': 'setup-key' })).status, 201);
  assert.equal((await post('/api/admin/setup', { name: 'Two', email: 't@x.in', password: 'long-enough-pass-2' }, { 'X-Admin-Setup-Key': 'setup-key' })).status, 409);
  assert.equal((await post('/api/admin/login', { email: 'o@x.in', password: 'nope' })).status, 401);
  const l = await post('/api/admin/login', { email: 'o@x.in', password: 'long-enough-pass-1' }); assert.equal(l.status, 200); const { token } = await l.json();
  const H = { Authorization: 'Bearer ' + token };
  const me = await worker.fetch(new Request(SITE + '/api/admin/me', { headers: H }), env); assert.equal((await me.json()).admin.email, 'o@x.in');
  assert.equal((await worker.fetch(new Request(SITE + '/api/admin/messages'), env)).status, 401);
  const msgs = await (await worker.fetch(new Request(SITE + '/api/admin/messages', { headers: H }), env)).json(); assert.ok(msgs.messages.length >= 1);
  const id = msgs.messages[0].id;
  assert.equal((await worker.fetch(new Request(SITE + '/api/admin/messages/' + id, { method: 'PUT', headers: { ...H, 'Content-Type': 'application/json', Origin: SITE }, body: JSON.stringify({ status: 'done' }) }), env)).status, 200);
  assert.equal(db.raw.prepare('SELECT status FROM contact_messages WHERE id=?').get(id).status, 'done');
  assert.equal((await worker.fetch(new Request(SITE + '/api/admin/logout', { method: 'POST', headers: { ...H, Origin: SITE } }), env)).status, 200);
  assert.equal((await worker.fetch(new Request(SITE + '/api/admin/me', { headers: H }), env)).status, 401);
  let r; for (let i = 0; i < 11; i++) r = await post('/api/admin/login', { email: 'o@x.in', password: 'wrong' + i }, { 'CF-Connecting-IP': '5.5.5.5' });
  assert.equal(r.status, 429);
});
test('API without database binding fails clearly; OMR public list works with no exams', async () => {
  const r = await post('/api/contact', { name: 'Rahul', email: 'r@x.in', message: 'x'.repeat(20) }, {}, { ASSETS: env.ASSETS }); assert.equal(r.status, 503);
  const p = await get('/api/omr/public'); assert.equal(p.status, 200); assert.equal((await p.json()).visible, false);
});

test('OMR: /omr/ pages embed the app; old /omr/app.html redirects; exam deep-link pages carry their key', async () => {
  let r = await get('/omr/'); let h = await r.text(); assert.equal(r.status, 200); assert.match(h, /id="omr-app"/); assert.match(h, /\/assets\/omr\.js\?v=/); assert.match(h, /\/assets\/omr\.css\?v=/);
  h = await (await get('/omr/ras/')).text(); assert.match(h, /data-exam="ras"/);
  h = await (await get('/omr/cet/')).text(); assert.match(h, /data-exam="cet"/); assert.match(h, /name="robots" content="index/);
  r = await get('/omr/app.html'); assert.equal(r.status, 301); assert.equal(r.headers.get('location'), '/omr/');
  assert.equal((await get('/assets/omr.js')).status, 200); assert.equal((await get('/assets/omr-export.js')).status, 200);
});

test('ORIGINAL pages are served unchanged apart from inlined CSS', async () => {
  const fs2 = await import('node:fs');
  const { inlineCss } = await import('../lib/lazy.mjs');
  const css = fs2.readFileSync(new URL('../static/assets/css/style.css', import.meta.url), 'utf8');
  for (const [url, file] of [['/', 'index.html'], ['/p/sso-login.html', 'p/sso-login.html'], ['/2026/02/sso-id-kaise-banaye-2026.html', '2026/02/sso-id-kaise-banaye-2026.html'], ['/blog/rajasthan-sso-kya-hai.html', 'blog/rajasthan-sso-kya-hai.html'], ['/about.html', 'about.html']]) {
    const r = await get(url); assert.equal(r.status, 200, url);
    assert.equal(await r.text(), inlineCss(fs2.readFileSync(new URL('../legacy/' + file, import.meta.url), 'utf8'), css), url + ' must equal the original HTML');
  }
});
