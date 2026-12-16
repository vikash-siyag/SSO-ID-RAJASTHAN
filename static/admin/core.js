// RajSSO Admin core (state, helpers, GitHub publishing, router). Views live in views.js; boot in admin.js. Content is saved to GitHub (one atomic commit) -> Cloudflare rebuilds the site automatically.
import { renderPage } from './lib/render.mjs';
import { auditPage } from './lib/audit.mjs';
import { linkGraph } from './lib/links.mjs';
import { esc, wordCount, stripTags, hiDate } from './lib/util.mjs';

const $ = (s, r = document) => r.querySelector(s);
const el = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [n, v] of Object.entries(a || {})) { if (n === 'on') for (const [ev, f] of Object.entries(v)) e.addEventListener(ev, f); else if (n === 'class') e.className = v; else if (n === 'html') e.innerHTML = v; else if (v !== false && v != null) e.setAttribute(n, v === true ? '' : v); } k.flat(9).forEach((c) => c != null && c !== false && e.append(c.nodeType ? c : document.createTextNode(c))); return e; };
const today = () => new Date().toISOString().slice(0, 10);
const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };
const S = { site: null, nav: null, redirects: {}, linkRules: [], keywords: null, pages: [], build: null, route: 'dashboard', arg: null, gh: LS.get('rajsso_gh', {}), apiTok: sessionStorage.getItem('rep_admin_session') || '', msgs: null };

// ---------------------------------------------------------------- ui helpers
function toast(msg, kind = '') { const t = el('div', { class: 'toast ' + kind }, msg); $('#toast').append(t); setTimeout(() => t.remove(), kind === 'err' ? 8000 : 3500); }
function modal(content) { const m = $('#modal'); m.innerHTML = ''; const box = el('div', {}, content); m.append(box); m.classList.remove('hide'); m.onclick = (e) => { if (e.target === m) closeModal(); }; }
function closeModal() { $('#modal').classList.add('hide'); }
const pill = (t, k = '') => el('span', { class: 'pill ' + k }, t);
const scoreEl = (n) => el('span', { class: 'score ' + (n >= 95 ? 'hi' : n >= 80 ? 'mid' : 'lo') }, n);
async function jget(u) { const r = await fetch(u, { cache: 'no-store' }); if (!r.ok) throw new Error(u + ' → ' + r.status); return r.json(); }

// ---------------------------------------------------------------- data loading
async function load() {
  const base = '/admin/content-seed/';
  const [site, nav, redirects, linkRules, keywords, idx, build] = await Promise.all([jget(base + 'site.json'), jget(base + 'nav.json'), jget(base + 'redirects.json'), jget(base + 'links.json'), jget(base + 'keywords.json'), jget(base + 'pages/_index.json'), jget('/admin/data/build.json').catch(() => null)]);
  Object.assign(S, { site, nav, redirects, linkRules, keywords, build });
  S.pages = await Promise.all(idx.map(async (f) => ({ id: f.slice(0, -5), ...(await jget(base + 'pages/' + f)) })));
}
const ctxFor = (pages = S.pages) => ({ site: S.site, nav: S.nav, pages: pages.filter((p) => p.status !== 'draft'), redirects: S.redirects, linkRules: S.linkRules, assets: { css: ['/assets/css/style.css', '/assets/css/v2.css'], js: '/assets/js/v2.js' } });
function analyze() {
  const ctx = ctxFor(); const rendered = {}; const live = ctx.pages;
  for (const p of live) if (!p.legacy) rendered[p.url] = renderPage(p, ctx).html;
  const graph = linkGraph(Object.fromEntries(Object.entries(rendered).filter(([u]) => !live.find((p) => p.url === u)?.noindex)));
  const res = Object.fromEntries(live.filter((p) => !p.legacy).map((p) => [p.url, auditPage(p, rendered[p.url], ctx, graph)]));
  return { ctx, rendered, graph, res };
}

// ---------------------------------------------------------------- GitHub publishing (atomic multi-file commit)
async function gh(path, opts = {}) {
  const { repo, token } = S.gh; if (!repo || !token) throw new Error('GitHub not connected');
  const r = await fetch('https://api.github.com/repos/' + repo + path, { ...opts, headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' }, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('GitHub: ' + (d.message || r.status));
  return d;
}
const utf8b64 = (s) => { const b = new TextEncoder().encode(s); let x = ''; b.forEach((c) => (x += String.fromCharCode(c))); return btoa(x); };
async function commit(files, message) {
  const branch = S.gh.branch || 'main';
  const ref = await gh(`/git/ref/heads/${branch}`); const base = ref.object.sha;
  const bc = await gh(`/git/commits/${base}`);
  const tree = [];
  for (const f of files) {
    if (f.delete) tree.push({ path: f.path, mode: '100644', type: 'blob', sha: null });
    else if (f.base64) { const b = await gh('/git/blobs', { method: 'POST', body: { content: f.base64, encoding: 'base64' } }); tree.push({ path: f.path, mode: '100644', type: 'blob', sha: b.sha }); }
    else tree.push({ path: f.path, mode: '100644', type: 'blob', content: f.content });
  }
  const t = await gh('/git/trees', { method: 'POST', body: { base_tree: bc.tree.sha, tree } });
  const c = await gh('/git/commits', { method: 'POST', body: { message, tree: t.sha, parents: [base] } });
  await gh(`/git/refs/heads/${branch}`, { method: 'PATCH', body: { sha: c.sha } });
  return c;
}
const pageFile = (p) => 'content/pages/' + p.id + '.json';
const pageJson = (p) => { const { id, ...rest } = p; return JSON.stringify(rest, null, 1) + '\n'; };
async function publish(files, message) {
  if (!S.gh.repo || !S.gh.token) { connectModal(); throw new Error('Pehle GitHub connect karein'); }
  const c = await commit(files, message); toast('✅ Published → Cloudflare 1–2 minute me site update kar dega', 'ok'); return c;
}

// ---------------------------------------------------------------- shell / router
const NAV = [['dashboard', '📊', 'Dashboard'], ['pages', '📄', 'Pages & Posts'], ['new', '➕', 'New Page'], ['home', '🏠', 'Homepage'], ['sec', 'SEO'], ['keywords', '🎯', 'Keywords & Rankings'], ['links', '🔗', 'Internal Links'], ['redirects', '↪️', 'Redirects'], ['sec', 'Tools'], ['omr', '🧾', 'OMR Dashboard'], ['omrsetup', '🧙', 'OMR Quick Setup'], ['messages', '✉️', 'Messages'], ['media', '🖼️', 'Media'], ['sec', 'Site'], ['settings', '⚙️', 'Settings & Menus'], ['deploy', '🚀', 'Deploy & Health']];
function renderNav() {
  const n = $('#nav'); n.innerHTML = '';
  for (const [id, ic, label] of NAV) {
    if (id === 'sec') { n.append(el('div', { class: 'sec' }, ic)); continue; }
    const b = el('button', { class: S.route === id || (S.route === 'edit' && id === 'pages') ? 'on' : '', on: { click: () => go(id) } }, el('span', {}, ic), label);
    if (id === 'messages' && S.msgs?.new) b.append(el('span', { class: 'badge' }, S.msgs.new));
    n.append(b);
  }
}
function go(route, arg = null) { S.route = route; S.arg = arg; $('#side').classList.remove('open'); history.replaceState(null, '', '#' + route + (arg ? '/' + encodeURIComponent(arg) : '')); draw(); }
const TITLES = { dashboard: 'Dashboard', pages: 'Pages & Posts', new: 'New Page', edit: 'Edit Page', home: 'Homepage', keywords: 'Keywords & Rankings', links: 'Internal Links', redirects: 'Redirects', omr: 'OMR Dashboard', omrflags: 'Deleted & Doubtful questions', omrsetup: 'OMR Quick Setup', messages: 'Messages', media: 'Media', settings: 'Settings & Menus', deploy: 'Deploy & Health' };
function chips() {
  const g = $('#chipGh'), a = $('#chipApi');
  g.className = 'chip ' + (S.gh.token ? 'ok' : 'no'); g.textContent = 'GitHub: ' + (S.gh.token ? S.gh.repo : 'not connected'); g.onclick = connectModal;
  a.className = 'chip ' + (S.apiTok ? 'ok' : 'no'); a.textContent = 'API: ' + (S.apiTok ? 'logged in' : 'login'); a.onclick = apiModal;
}
async function draw() {
  $('#title').textContent = TITLES[S.route] || 'Admin'; renderNav(); chips();
  const v = $('#view'); v.innerHTML = '';
  try { await VIEWS[S.route](v); } catch (e) { console.error(e); v.append(el('div', { class: 'card' }, '⚠️ ' + e.message)); }
}

// ---------------------------------------------------------------- connect modals
function connectModal() {
  const repo = el('input', { type: 'text', value: S.gh.repo || '', placeholder: 'username/rajsso' }), br = el('input', { type: 'text', value: S.gh.branch || 'main' }), tk = el('input', { type: 'password', value: S.gh.token || '', placeholder: 'github_pat_…' });
  modal([el('h2', {}, 'GitHub connect (content publish ke liye)'), el('p', { class: 'mut small' }, 'GitHub → Settings → Developer settings → Fine-grained tokens → sirf is repo ke liye, permission: Contents = Read and write. Token sirf aapke browser me save hota hai.'), el('label', {}, 'Repository'), repo, el('label', {}, 'Branch'), br, el('label', {}, 'Token'), tk,
    el('div', { class: 'row', style: 'margin-top:14px' }, el('button', { class: 'btn', on: { click: async () => { S.gh = { repo: repo.value.trim(), branch: br.value.trim() || 'main', token: tk.value.trim() }; try { await gh('/branches/' + S.gh.branch); LS.set('rajsso_gh', S.gh); toast('GitHub connected ✓', 'ok'); closeModal(); chips(); } catch (e) { S.gh = LS.get('rajsso_gh', {}); toast(e.message, 'err'); } } } }, 'Test & Save'), el('button', { class: 'btn g', on: { click: () => { localStorage.removeItem('rajsso_gh'); S.gh = {}; closeModal(); chips(); } } }, 'Disconnect'), el('button', { class: 'btn g', on: { click: closeModal } }, 'Close'))]);
}
function apiModal() {
  if (S.apiTok) { modal([el('h2', {}, 'API session'), el('p', {}, 'Aap OMR/messages API me logged in hain.'), el('div', { class: 'row' }, el('button', { class: 'btn r', on: { click: async () => { await fetch('/api/admin/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + S.apiTok } }).catch(() => {}); sessionStorage.removeItem('rep_admin_session'); S.apiTok = ''; closeModal(); chips(); draw(); } } }, 'Logout'), el('button', { class: 'btn g', on: { click: closeModal } }, 'Close'))]); return; }
  const em = el('input', { type: 'email', placeholder: 'admin email' }), pw = el('input', { type: 'password', placeholder: 'password' });
  const setup = el('details', { style: 'margin-top:12px' }, el('summary', {}, 'Pehli baar? Admin account banayein'), el('label', {}, 'Setup key (ADMIN_SETUP_KEY secret)'), el('input', { type: 'password', id: 'sk' }), el('label', {}, 'Naam'), el('input', { type: 'text', id: 'sn' }), el('label', {}, 'Email'), el('input', { type: 'email', id: 'se' }), el('label', {}, 'Password (12+ characters)'), el('input', { type: 'password', id: 'sp' }), el('button', { class: 'btn g', style: 'margin-top:10px', on: { click: async () => { const r = await fetch('/api/admin/setup', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin-Setup-Key': $('#sk').value }, body: JSON.stringify({ name: $('#sn').value, email: $('#se').value, password: $('#sp').value }) }); const d = await r.json(); toast(d.ok ? 'Admin ban gaya — ab login karein' : d.error, d.ok ? 'ok' : 'err'); } } }, 'Create first admin'));
  modal([el('h2', {}, 'API login (OMR + Messages)'), el('label', {}, 'Email'), em, el('label', {}, 'Password'), pw, el('div', { class: 'row', style: 'margin-top:14px' }, el('button', { class: 'btn', on: { click: async () => { const r = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: em.value, password: pw.value }) }); const d = await r.json().catch(() => ({})); if (!d.ok) return toast(d.error || 'Login failed', 'err'); S.apiTok = d.token; sessionStorage.setItem('rep_admin_session', d.token); closeModal(); chips(); loadMsgs(); draw(); } } }, 'Login'), el('button', { class: 'btn g', on: { click: closeModal } }, 'Close')), setup]);
}
async function api(path, opts = {}) { const r = await fetch(path, { ...opts, headers: { Authorization: 'Bearer ' + S.apiTok, 'Content-Type': 'application/json', ...(opts.headers || {}) } }); const d = await r.json().catch(() => ({ ok: false, error: 'Bad response' })); if (r.status === 401) { sessionStorage.removeItem('rep_admin_session'); S.apiTok = ''; chips(); } return d; }
async function loadMsgs() { if (!S.apiTok) return; const d = await api('/api/admin/messages'); if (d.ok) { S.msgs = { list: d.messages, new: (d.counts.find((c) => c.status === 'new') || {}).c || 0 }; renderNav(); } }

const VIEWS = {};
window.__admin = { S, go, VIEWS, el, toast, publish, analyze, pageFile, pageJson, modal, closeModal, api, loadMsgs, utf8b64, today, pill, scoreEl, hiDate, esc, wordCount, stripTags, jget, ctxFor, commit, load, draw };
export { S, VIEWS, el, toast, publish, analyze, pageFile, pageJson, modal, closeModal, api, loadMsgs, utf8b64, today, pill, scoreEl, go, $, ctxFor, jget, draw, load, chips, renderNav, connectModal, apiModal, LS };

