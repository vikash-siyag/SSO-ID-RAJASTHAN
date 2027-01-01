// rajsso.in – one Cloudflare Worker: static site (ASSETS) + redirects/headers + API (admin login, contact form, OMR).
import { handleLive } from './live.js';
import { handleOmr } from './omr.js';
import { getAdmin, hashPassword, verifyPassword, createSession, sha256, randomHex } from './auth.js';
import { REDIRECTS } from './generated.js';

const J = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const json = (d, s = 200) => new Response(JSON.stringify(d), { status: s, headers: J });
const body = async (req, max = 64 * 1024) => { try { const t = await req.text(); if (t.length > max) return null; return JSON.parse(t); } catch { return null; } };
const nowIso = () => new Date().toISOString();

async function limited(env, key, max, windowMs) {
  const since = new Date(Date.now() - windowMs).toISOString();
  const c = (await env.DB.prepare('SELECT COUNT(*) c FROM login_attempts WHERE key = ? AND created_at > ?').bind(key, since).first()).c;
  if (c >= max) return true;
  await env.DB.prepare('INSERT INTO login_attempts (key, created_at) VALUES (?, ?)').bind(key, nowIso()).run();
  return false;
}

// ---------------------------------------------------------------- API
async function api(request, env, url) {
  const path = url.pathname, m = request.method;
  if (m === 'OPTIONS') return new Response(null, { status: 204, headers: { Allow: 'GET, POST, PUT, DELETE, OPTIONS' } });
  const origin = request.headers.get('Origin');
  const allowed = new Set([url.origin, ...String(env.ALLOWED_ORIGINS || '').split(',').map((x) => x.trim()).filter(Boolean)]);
  if (origin && !allowed.has(origin)) return json({ ok: false, error: 'Origin not allowed' }, 403);
  if (!env.DB) return json({ ok: false, error: 'Database (D1 binding "DB") is not configured' }, 503);
  const ip = request.headers.get('CF-Connecting-IP') || 'x';
  try {
    const omr = await handleOmr(request, env, { getAdmin, hashPassword, verifyPassword, sha256, randomHex, response: json, readBody: body });
    if (omr) return omr;

    if (path === '/api/health' && m === 'GET') return json({ ok: true, service: 'rajsso', time: nowIso() });

    if (path === '/api/admin/setup' && m === 'POST') {
      if (!env.ADMIN_SETUP_KEY) return json({ ok: false, error: 'ADMIN_SETUP_KEY secret is not set' }, 500);
      if ((request.headers.get('X-Admin-Setup-Key') || '') !== env.ADMIN_SETUP_KEY) return json({ ok: false, error: 'Invalid setup key' }, 403);
      const b = await body(request); if (!b) return json({ ok: false, error: 'Invalid JSON' }, 400);
      const name = String(b.name || '').trim(), email = String(b.email || '').trim().toLowerCase(), pw = String(b.password || '');
      if (name.length < 2 || name.length > 80) return json({ ok: false, error: 'Name must be 2-80 characters' }, 400);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: 'Valid email is required' }, 400);
      if (pw.length < 12 || pw.length > 128) return json({ ok: false, error: 'Password must be 12-128 characters' }, 400);
      if (await env.DB.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").first()) return json({ ok: false, error: 'Admin account already exists' }, 409);
      await env.DB.prepare("INSERT INTO users (id, name, email, password_hash, role, is_active) VALUES (?, ?, ?, ?, 'admin', 1)").bind(randomHex(16), name, email, await hashPassword(pw)).run();
      return json({ ok: true, message: 'First admin created' }, 201);
    }
    if (path === '/api/admin/login' && m === 'POST') {
      if (await limited(env, 'adminlogin:' + ip, 10, 15 * 60000)) return json({ ok: false, error: 'Too many attempts. Try again in 15 minutes.' }, 429);
      const b = await body(request); if (!b) return json({ ok: false, error: 'Invalid JSON' }, 400);
      const email = String(b.email || '').trim().toLowerCase();
      const u = await env.DB.prepare("SELECT id, name, email, password_hash FROM users WHERE email = ? AND role = 'admin' AND is_active = 1 LIMIT 1").bind(email).first();
      if (!u || !(await verifyPassword(String(b.password || ''), u.password_hash))) return json({ ok: false, error: 'Invalid email or password' }, 401);
      const s = await createSession(env, u.id);
      return json({ ok: true, token: s.token, expires_at: s.expires, admin: { id: u.id, name: u.name, email: u.email } });
    }
    if (path === '/api/admin/me' && m === 'GET') { const a = await getAdmin(request, env); return a ? json({ ok: true, admin: a }) : json({ ok: false, error: 'Unauthorized' }, 401); }
    if (path === '/api/admin/logout' && m === 'POST') {
      const h = request.headers.get('Authorization') || ''; const t = h.startsWith('Bearer ') ? h.slice(7) : '';
      if (t) await env.DB.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').bind(await sha256(t)).run();
      return json({ ok: true });
    }

    // public contact form (honeypot + rate limit)
    if (path === '/api/contact' && m === 'POST') {
      const b = await body(request, 16 * 1024); if (!b) return json({ ok: false, error: 'Invalid request' }, 400);
      if (b.website) return json({ ok: true });                                  // honeypot: pretend success to bots
      const name = String(b.name || '').trim(), email = String(b.email || '').trim(), msg = String(b.message || '').trim();
      if (name.length < 2 || name.length > 80) return json({ ok: false, error: 'कृपया सही नाम लिखें' }, 400);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return json({ ok: false, error: 'कृपया सही ईमेल लिखें' }, 400);
      if (msg.length < 10 || msg.length > 3000) return json({ ok: false, error: 'संदेश 10 से 3000 अक्षरों का होना चाहिए' }, 400);
      if (await limited(env, 'contact:' + ip, 5, 3600000)) return json({ ok: false, error: 'बहुत ज्यादा संदेश — कृपया एक घंटे बाद कोशिश करें' }, 429);
      await env.DB.prepare('INSERT INTO contact_messages (name, email, district, category, message) VALUES (?, ?, ?, ?, ?)').bind(name, email, String(b.district || '').slice(0, 40), String(b.category || '').slice(0, 60), msg).run();
      return json({ ok: true });
    }

    // admin: messages inbox
    if (path === '/api/admin/messages' && m === 'GET') {
      if (!(await getAdmin(request, env))) return json({ ok: false, error: 'Unauthorized' }, 401);
      const st = url.searchParams.get('status');
      const rows = (st ? await env.DB.prepare('SELECT * FROM contact_messages WHERE status = ? ORDER BY id DESC LIMIT 200').bind(st).all() : await env.DB.prepare('SELECT * FROM contact_messages ORDER BY id DESC LIMIT 200').all()).results;
      const counts = (await env.DB.prepare("SELECT status, COUNT(*) c FROM contact_messages GROUP BY status").all()).results;
      return json({ ok: true, messages: rows, counts });
    }
    const mm = path.match(/^\/api\/admin\/messages\/(\d+)$/);
    if (mm) {
      if (!(await getAdmin(request, env))) return json({ ok: false, error: 'Unauthorized' }, 401);
      if (m === 'PUT') { const b = await body(request); const s = ['new', 'read', 'done'].includes(b?.status) ? b.status : null; if (!s) return json({ ok: false, error: 'Invalid status' }, 400); await env.DB.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').bind(s, Number(mm[1])).run(); return json({ ok: true }); }
      if (m === 'DELETE') { await env.DB.prepare('DELETE FROM contact_messages WHERE id = ?').bind(Number(mm[1])).run(); return json({ ok: true }); }
    }
    return json({ ok: false, error: 'API route not found' }, 404);
  } catch (e) {
    console.error('api error', e && e.stack || e);
    return json({ ok: false, error: 'Internal server error' }, 500);
  }
}

// ---------------------------------------------------------------- site (static assets)
const SEC = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()', 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains' };
const redirect = (to, code = 301) => new Response(null, { status: code, headers: { Location: to, 'Cache-Control': 'public, max-age=3600' } });

async function fetchAsset(env, url, request) {
  const mk = (p) => new Request(new URL(p, url).toString(), { method: request.method === 'HEAD' ? 'HEAD' : 'GET', headers: request.headers });
  let res = await env.ASSETS.fetch(mk(url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname));
  // Defensive: if the platform's "pretty URL" handling answers with a redirect (html_handling not "none"), follow it internally so the public URL never changes.
  for (let i = 0; i < 2 && [301, 302, 307, 308].includes(res.status); i++) { const loc = res.headers.get('Location'); if (!loc) break; res = await env.ASSETS.fetch(mk(new URL(loc, url).pathname)); }
  return res;
}

async function site(request, env, url) {
  const m = request.method;
  if (m !== 'GET' && m !== 'HEAD') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  const p = url.pathname;
  const sp = new URLSearchParams(url.search);
  // One hop only: protocol, host, Blogger params and path are fixed in a single 301.
  const prod = url.hostname === 'rajsso.in' || url.hostname === 'www.rajsso.in';
  const fixOrigin = prod && (url.hostname === 'rajsso.in' || url.protocol === 'http:');
  let dropped = false;
  if (sp.has('m') || sp.has('amp') || sp.get('output') === 'amp') { sp.delete('m'); sp.delete('amp'); sp.delete('output'); dropped = true; }
  let to = REDIRECTS[p] || (p.endsWith('/index.html') ? p.slice(0, -10) : p);
  if (to !== '/' && !to.endsWith('/') && !/\.[a-z0-9]+$/i.test(to)) {          // /omr -> /omr/ ; /about -> /about.html ; unknown -> real 404
    for (const [probe, dest] of [[to + '/index.html', to + '/'], [to + '.html', to + '.html']]) {
      const r = await env.ASSETS.fetch(new Request(new URL(probe, url).toString(), { method: 'GET' }));
      if (r.status === 200) { to = dest; break; }
    }
  }
  if (fixOrigin || dropped || to !== p) {
    const q = dropped ? (sp.toString() ? '?' + sp : '') : url.search;
    return redirect((fixOrigin ? 'https://www.rajsso.in' : '') + to + q);
  }
  let res = await fetchAsset(env, url, request), status = res.status;
  if (status === 404) { res = await fetchAsset(env, new URL('/404.html', url), request); status = 404; }
  const h = new Headers(res.headers);
  for (const [k, v] of Object.entries(SEC)) h.set(k, v);
  if (url.hostname.endsWith('.workers.dev')) h.set('X-Robots-Tag', 'noindex');   // keep the preview host out of search
  const ct = h.get('Content-Type') || '';
  const priv = p.startsWith('/admin');
  if (priv) { h.set('Cache-Control', 'no-store'); h.set('X-Robots-Tag', 'noindex, nofollow'); }
  else if (url.searchParams.has('v') && /\.(css|js)$/.test(p)) h.set('Cache-Control', 'public, max-age=31536000, immutable');
  else if (ct.includes('text/html')) h.set('Cache-Control', status === 404 ? 'no-store' : 'public, max-age=300, s-maxage=600');
  else if (/\.(xml|txt)$/.test(p)) h.set('Cache-Control', 'public, max-age=3600');
  else h.set('Cache-Control', 'public, max-age=86400');
  return new Response(request.method === 'HEAD' ? null : res.body, { status, headers: h });
}

export default {
  async fetch(request, env) {
    { const u = new URL(request.url); if (u.hostname !== 'rajsso.in' && !(u.hostname === 'www.rajsso.in' && u.protocol === 'http:')) { const r = await handleLive(request, env, u, { getAdmin }); if (r) return r; } }
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) return api(request, env, url);
    return site(request, env, url);
  },
};
