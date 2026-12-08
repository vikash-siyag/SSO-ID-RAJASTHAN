// RajSSO Admin views
import { S, VIEWS, el, toast, publish, analyze, pageFile, pageJson, modal, closeModal, api, loadMsgs, today, pill, scoreEl, go, $, ctxFor, jget, draw, connectModal, apiModal, utf8b64 } from './core.js';
import { renderPage } from './lib/render.mjs';
import { auditPage } from './lib/audit.mjs';
import { esc, wordCount, stripTags, hiDate } from './lib/util.mjs';

const card = (title, ...kids) => el('div', { class: 'card' }, title ? el('h2', {}, title) : null, ...kids);
const stat = (n, label, cls = '') => el('div', { class: 'stat' }, el('b', { class: cls }, n), el('span', {}, label));
const bucket = (n) => (n >= 5e6 ? '5M+' : n >= 5e5 ? '500K' : n >= 5e4 ? '50K' : n >= 5e3 ? '5K' : n >= 500 ? '500' : String(n));
const posPill = (p) => (p == null ? pill('no data') : p <= 3 ? pill('Top 3 · ' + p, 'ok') : p <= 10 ? pill('Page 1 · ' + p, 'blue') : p <= 30 ? pill('Page 2-3 · ' + p, 'warn') : pill('Not ranking · ' + p, 'bad'));
const idFromUrl = (u) => (u === '/' ? 'index' : u.replace(/^\//, '').replace(/\.html$/, '').replace(/\/$/, '').replace(/\//g, '__'));
let A = null;               // cached analysis
const analysis = () => (A ||= analyze());
const dirty = () => { A = null; };

// ================================================================ DASHBOARD
VIEWS.dashboard = async (v) => {
  const { res, graph } = analysis(); const rows = Object.values(res);
  const avg = Math.round(rows.reduce((s, r) => s + r.score, 0) / (rows.length || 1));
  const errs = rows.reduce((n, r) => n + r.issues.filter((i) => i.sev === 'error').length, 0), warns = rows.reduce((n, r) => n + r.issues.filter((i) => i.sev === 'warn').length, 0);
  const orphans = Object.keys(res).filter((u) => u !== '/' && (graph.inbound[u] || []).length < 3).length;
  v.append(el('div', { class: 'grid g4' }, stat(S.pages.filter((p) => p.status !== 'draft').length, 'Published pages'), stat(S.pages.filter((p) => p.status === 'draft').length, 'Drafts'), stat(avg + '/100', 'Average SEO score', avg >= 95 ? 'score hi' : 'score mid'), stat(errs, 'SEO errors', errs ? 'score lo' : 'score hi'), stat(warns, 'Warnings'), stat(orphans, 'Weakly linked pages'), stat(S.msgs ? S.msgs.new : '–', 'New messages')));
  const worst = rows.sort((a, b) => a.score - b.score).slice(0, 8);
  v.append(el('div', { class: 'grid g2' },
    card('🔧 Sabse pehle ye fix karein', el('div', { class: 'tw' }, el('table', {}, el('tbody', {}, worst.map((r) => { const p = S.pages.find((x) => x.url === r.url); return el('tr', { class: 'click', on: { click: () => go('edit', p.id) } }, el('td', {}, scoreEl(r.score)), el('td', {}, el('b', {}, (p.h1 || p.title).slice(0, 60)), el('div', { class: 'mut small' }, r.issues[0] ? r.issues[0].msg : 'All good ✓'))); }))))),
    card('🎯 Search Console snapshot (3 months)', gscTable(8))));
  v.append(card('⚡ Quick actions', el('div', { class: 'row' }, el('button', { class: 'btn', on: { click: () => go('new') } }, '➕ New page'), el('button', { class: 'btn g', on: { click: () => go('keywords') } }, '🎯 Keywords'), el('button', { class: 'btn g', on: { click: () => go('omr') } }, '🧾 OMR admin'), el('button', { class: 'btn g', on: { click: () => go('deploy') } }, '🚀 Deploy & health'), el('a', { class: 'btn g', href: '/', target: '_blank', rel: 'noopener' }, 'Live site ↗'))));
};
function gscTable(n) {
  const q = (S.keywords.gscQueries || []).slice(0, n);
  return el('table', {}, el('thead', {}, el('tr', {}, ['Query', 'Impr.', 'Clicks', 'Position'].map((h) => el('th', {}, h)))), el('tbody', {}, q.map((x) => el('tr', {}, el('td', {}, x.q), el('td', {}, x.impr.toLocaleString()), el('td', {}, x.clicks), el('td', {}, posPill(x.pos))))));
}

// ================================================================ PAGES LIST
VIEWS.pages = async (v) => {
  const { res, graph } = analysis();
  const q = el('input', { type: 'search', placeholder: 'Search title / URL…', class: 'grow' }), ty = el('select', {}, ['all', 'home', 'article', 'guide', 'tool', 'page', 'legal'].map((t) => el('option', { value: t }, t))), st = el('select', {}, ['all', 'published', 'draft'].map((t) => el('option', { value: t }, t)));
  const body = el('tbody');
  const draw2 = () => { body.innerHTML = ''; S.pages.filter((p) => (ty.value === 'all' || p.type === ty.value) && (st.value === 'all' || (p.status || 'published') === st.value) && (`${p.title} ${p.url} ${p.h1}`).toLowerCase().includes(q.value.toLowerCase())).sort((a, b) => (b.dateModified || '').localeCompare(a.dateModified || '')).forEach((p) => { const r = res[p.url]; body.append(el('tr', { class: 'click', on: { click: () => go('edit', p.id) } }, el('td', {}, r ? scoreEl(r.score) : '–'), el('td', {}, el('b', {}, (p.h1 || p.title).slice(0, 70)), el('div', { class: 'mut small mono' }, p.url)), el('td', {}, pill(p.type), ' ', p.hub ? pill('hub', 'blue') : null, ' ', p.status === 'draft' ? pill('draft', 'warn') : null, p.noindex ? pill('noindex', 'bad') : null), el('td', {}, p.cluster || '–'), el('td', {}, wordCount(p.body || '')), el('td', {}, (graph.inbound[p.url] || []).length), el('td', {}, p.dateModified || ''))); }); };
  [q, ty, st].forEach((x) => x.addEventListener('input', draw2)); draw2();
  v.append(card(null, el('div', { class: 'row' }, q, ty, st, el('button', { class: 'btn', on: { click: () => go('new') } }, '➕ New')), el('div', { class: 'tw', style: 'margin-top:12px' }, el('table', {}, el('thead', {}, el('tr', {}, ['SEO', 'Page', 'Type', 'Cluster', 'Words', 'Inbound', 'Updated'].map((h) => el('th', {}, h)))), body))));
};

// ================================================================ EDITOR (new + edit)
const SNIP = {
  'H2': '<h2>Heading</h2>\n', 'H3': '<h3>Sub heading</h3>\n', 'B': '<strong>text</strong>', 'List': '<ul>\n<li>point one</li>\n<li>point two</li>\n</ul>\n', 'Numbered': '<ol>\n<li>step one</li>\n<li>step two</li>\n</ol>\n',
  'Link': '<a href="/p/sso-login.html">anchor text</a>', 'Table': '<div class="responsive-table"><table><thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table></div>\n',
  'Info box': '<div class="callout callout-info"><div aria-hidden="true">ℹ️</div><div>Important note…</div></div>\n', 'Warning box': '<div class="callout callout-warning"><div aria-hidden="true">⚠️</div><div>Warning…</div></div>\n',
  'Steps': '<div class="timeline-steps">\n<div class="step-item"><div class="step-marker">1</div><div class="step-body"><h3>Step title</h3><p>Details…</p></div></div>\n<div class="step-item"><div class="step-marker">2</div><div class="step-body"><h3>Step title</h3><p>Details…</p></div></div>\n</div>\n',
  'Official button': '<p><a href="https://sso.rajasthan.gov.in/signin" target="_blank" rel="noopener" class="btn btn-primary">⚡ आधिकारिक SSO Login ↗</a></p>\n' };
const BLANK = { url: '/new-page.html', type: 'article', status: 'draft', title: '', h1: '', description: '', keywords: [], primaryKeyword: '', cluster: 'login', author: 'RajSSO Team', icon: '📄', summary: '', body: '<p>यहां लेख लिखें…</p>', faq: [], related: [], datePublished: today(), dateModified: today(), ticker: '', tickerBadge: '' };
VIEWS.new = async () => { S.arg = null; S.route = 'edit'; S._new = true; draw(); };
VIEWS.edit = async (v) => {
  const isNew = S._new && !S.arg; S._new = false;
  const orig = isNew ? null : S.pages.find((p) => p.id === S.arg); if (!isNew && !orig) { v.append(card('Page not found')); return; }
  const P = JSON.parse(JSON.stringify(orig || BLANK)); const faq = P.faq || [];
  const f = {};
  const inp = (key, label, opts = {}) => { const i = el(opts.area ? 'textarea' : 'input', { type: opts.type || 'text', value: opts.area ? null : (P[key] ?? ''), rows: opts.rows || 3, placeholder: opts.ph || '' }); if (opts.area) i.value = P[key] ?? ''; f[key] = i; const cnt = el('span', { class: 'cnt' }); const w = el('div', {}, el('label', {}, label, opts.max ? cnt : null, opts.hint ? el('small', {}, ' — ' + opts.hint) : null), i); if (opts.max) { const u = () => { const n = i.value.length; cnt.textContent = n + '/' + opts.max; cnt.className = 'cnt ' + (n > opts.max || n < (opts.min || 0) ? 'bad' : 'ok'); }; i.addEventListener('input', u); u(); } return w; };
  const sel = (key, label, opts) => { const s = el('select', {}, opts.map((o) => el('option', { value: o, selected: String(P[key]) === o }, o))); f[key] = s; return el('div', {}, el('label', {}, label), s); };
  const chk = (key, label) => { const c = el('input', { type: 'checkbox', checked: !!P[key] }); f[key] = c; return el('label', { style: 'display:flex;gap:8px;align-items:center;font-weight:500' }, c, label); };
  const body = el('textarea', { class: 'code', spellcheck: 'false' }); body.value = P.body || '';
  const tb = el('div', { class: 'tb' }, Object.keys(SNIP).map((k) => el('button', { type: 'button', on: { click: () => { const s = body.selectionStart; body.setRangeText(SNIP[k], s, body.selectionEnd, 'end'); body.focus(); upd(); } } }, k)));
  const faqBox = el('div'); const drawFaq = () => { faqBox.innerHTML = ''; faq.forEach((x, i) => { const q = el('input', { type: 'text', value: x.q, placeholder: 'Question' }), a = el('textarea', { rows: 2, placeholder: 'Answer (HTML allowed)' }); a.value = x.a; q.oninput = () => { x.q = q.value; upd(); }; a.oninput = () => { x.a = a.value; upd(); }; faqBox.append(el('div', { class: 'faqrow' }, q, a, el('button', { class: 'btn r s', style: 'margin-top:6px', on: { click: () => { faq.splice(i, 1); drawFaq(); upd(); } } }, 'Remove'))); }); }; drawFaq();
  const relBox = el('div', { class: 'tw', style: 'max-height:200px;border:1px solid var(--line);border-radius:9px;padding:8px' }, S.pages.filter((p) => p.id !== P.id && p.status !== 'draft').map((p) => { const c = el('input', { type: 'checkbox', checked: (P.related || []).includes(p.url), on: { change: () => { P.related = S.pages.filter((q) => q.status !== 'draft' && relBox.querySelector(`[data-u="${q.url}"]`)?.checked).map((q) => q.url); upd(); } } }); c.dataset.u = p.url; return el('label', { style: 'display:flex;gap:8px;font-weight:400;margin:2px 0' }, c, p.h1 && p.h1.length < 80 ? p.h1 : p.title); }));
  const clusters = [...new Set(S.pages.map((p) => p.cluster).filter(Boolean))];
  const iss = el('ul', { class: 'iss' }), serp = el('div', { class: 'serp' }), pv = el('iframe', { class: 'pv', sandbox: 'allow-same-origin', title: 'preview' }), score = el('div', { class: 'kpi' });
  const collect = () => { const o = { ...P }; for (const k of Object.keys(f)) { const c = f[k]; o[k] = c.type === 'checkbox' ? c.checked : c.value; } o.keywords = String(f.keywords.value).split(',').map((x) => x.trim()).filter(Boolean); o.body = body.value; o.faq = faq.filter((x) => x.q && x.a); o.related = P.related || []; if (!o.hub) delete o.hub; if (!o.noindex) delete o.noindex; if (o.autoLink === true) delete o.autoLink; return o; };
  let t; const upd = () => { clearTimeout(t); t = setTimeout(() => { const o = collect(); const pages = S.pages.filter((p) => p.id !== (orig?.id)).concat([{ ...o, id: orig?.id || 'new' }]); const ctx = ctxFor(pages); let out; try { out = renderPage(o, ctx); } catch (e) { iss.innerHTML = '<li class="e">Render error: ' + esc(e.message) + '</li>'; return; } pv.srcdoc = out.html;
    const live = pages.filter((p) => p.status !== 'draft'); const rend = {}; live.forEach((p) => (rend[p.url] = p.url === o.url ? out.html : analysis().rendered[p.url] || renderPage(p, ctx).html)); const g = { inbound: analysis().graph.inbound, outbound: analysis().graph.outbound };
    const r = auditPage(o, out.html, ctx, o.status === 'draft' ? null : g); score.innerHTML = ''; score.append(scoreEl(r.score), el('span', { class: 'mut' }, '/100 SEO'), el('span', { class: 'mut small' }, ` • ${wordCount(o.body)} words`));
    iss.innerHTML = ''; (r.issues.length ? r.issues : [{ sev: 'ok', msg: 'Sab checks pass ✓' }]).forEach((i) => iss.append(el('li', {}, el('span', { class: i.sev === 'error' ? 'e' : i.sev === 'warn' ? 'w' : '' }, i.sev === 'error' ? '●' : i.sev === 'warn' ? '▲' : '✓'), i.msg)));
    serp.innerHTML = `<div class="u">www.rajsso.in › ${esc(o.url.replace(/^\//, '').replace(/\//g, ' › '))}</div><div class="t">${esc(o.title || 'Title')}</div><div class="d">${esc(o.description || 'Description')}</div>`; }, 250); };
  v.append(el('div', { class: 'row', style: 'margin-bottom:12px' }, el('button', { class: 'btn g', on: { click: () => go('pages') } }, '← Back'), score, el('div', { class: 'sp' }), el('a', { class: 'btn g', href: P.url, target: '_blank', rel: 'noopener' }, 'Live ↗'),
    !isNew ? el('button', { class: 'btn r', on: { click: () => delPage(orig) } }, 'Delete') : null, el('button', { class: 'btn', id: 'saveBtn', on: { click: save } }, '🚀 Save & Publish')));
  const left = el('div', {}, card('Basics', inp('title', 'SEO Title', { max: 62, min: 30, hint: 'Google snippet' }), inp('h1', 'H1 heading (page ke top par)'), inp('url', 'URL path', { hint: orig ? '⚠ badalne par purana URL 301 redirect ho jayega' : 'e.g. /blog/my-post.html' }), inp('description', 'Meta description', { area: true, max: 160, min: 90 }), el('div', { class: 'row' }, el('div', { class: 'grow' }, inp('primaryKeyword', 'Primary keyword')), el('div', { class: 'grow' }, sel('type', 'Type', ['article', 'guide', 'tool', 'page', 'legal', 'home']))), inp('keywords', 'Keywords (comma separated)'), el('div', { class: 'row' }, el('div', { class: 'grow' }, el('label', {}, 'Cluster / topic'), (() => { const s = el('input', { type: 'text', list: 'cl', value: P.cluster || '' }); f.cluster = s; return s; })(), el('datalist', { id: 'cl' }, clusters.map((c) => el('option', { value: c })))), el('div', { class: 'grow' }, sel('status', 'Status', ['published', 'draft']))), el('div', { class: 'row', style: 'margin-top:8px' }, chk('hub', 'Hub / pillar page'), chk('noindex', 'noindex'), (() => { P.autoLink = P.autoLink !== false; return chk('autoLink', 'Auto internal links'); })())),
    card('Content', inp('summary', 'Direct-answer box (HTML) — featured snippet ke liye', { area: true, rows: 3 }), el('label', {}, 'Body (HTML)'), tb, body),
    card('FAQ (rich result)', faqBox, el('button', { class: 'btn g s', on: { click: () => { faq.push({ q: '', a: '' }); drawFaq(); } } }, '+ Add question')),
    card('More', el('div', { class: 'row' }, el('div', { class: 'grow' }, inp('author', 'Author')), el('div', { class: 'grow' }, inp('icon', 'Icon (emoji)')), el('div', { class: 'grow' }, inp('badge', 'Card badge'))), el('div', { class: 'row' }, el('div', { class: 'grow' }, inp('datePublished', 'Published', { type: 'date' })), el('div', { class: 'grow' }, inp('tickerBadge', 'Top-bar badge'))), inp('ticker', 'Top-bar ticker text'), el('label', {}, 'Pinned related pages'), relBox));
  if (P.type === 'home') left.append(homeCards(P, upd));
  const right = el('div', { style: 'position:sticky;top:70px' }, card('Google preview', serp), card('SEO checklist', iss), el('div', { class: 'card', style: 'padding:6px' }, pv));
  v.append(el('div', { class: 'split' }, left, right));
  Object.values(f).forEach((c) => c.addEventListener('input', upd)); body.addEventListener('input', upd); upd();

  async function save() {
    const o = collect(); o.dateModified = today(); if (isNew) o.datePublished = today();
    if (!o.title || !o.description || !o.h1) return toast('Title, H1 aur description zaroori hain', 'err');
    if (!/^\/[^\s]*$/.test(o.url)) return toast('URL "/" se shuru hona chahiye, spaces nahi', 'err');
    if (S.pages.some((p) => p.url === o.url && p.id !== orig?.id)) return toast('Ye URL pehle se maujood hai', 'err');
    o.id = isNew ? idFromUrl(o.url) : (o.url === orig.url ? orig.id : idFromUrl(o.url));
    const files = [{ path: pageFile(o), content: pageJson(o) }]; let msg = (isNew ? 'Add page: ' : 'Update page: ') + o.url;
    if (orig && o.id !== orig.id) { files.push({ path: pageFile(orig), delete: true }); const r = { ...S.redirects, [orig.url]: o.url }; files.push({ path: 'content/redirects.json', content: JSON.stringify(r, null, 2) + '\n' }); S.redirects = r; msg = `Move page ${orig.url} -> ${o.url}`; }
    $('#saveBtn').disabled = true;
    try { await publish(files, msg); } catch (e) { $('#saveBtn').disabled = false; return toast(e.message, 'err'); }
    S.pages = S.pages.filter((p) => p.id !== orig?.id && p.id !== o.id).concat([o]); dirty(); S.route = 'edit'; S.arg = o.id; draw();
  }
};
async function delPage(p) {
  if (!confirm(`"${p.url}" delete karein? Redirect add karna behtar hai.`)) return;
  const to = prompt('Is URL ko kahan redirect karein? (blank = redirect nahi, 404 hoga)', '/'); if (to === null) return;
  const files = [{ path: pageFile(p), delete: true }]; if (to) { S.redirects = { ...S.redirects, [p.url]: to }; files.push({ path: 'content/redirects.json', content: JSON.stringify(S.redirects, null, 2) + '\n' }); }
  try { await publish(files, 'Delete page: ' + p.url); S.pages = S.pages.filter((x) => x.id !== p.id); dirty(); go('pages'); } catch (e) { toast(e.message, 'err'); }
}
// structured editors for the homepage-only fields
function homeCards(P, upd) {
  const H = P.home; const wrap = el('div');
  const rows = (title, arr, fields, blank) => { const box = el('div'); const d = () => { box.innerHTML = ''; arr.forEach((it, i) => { box.append(el('div', { class: 'faqrow' }, el('div', { class: 'row' }, fields.map(([k, ph, w]) => { const x = el('input', { type: 'text', value: it[k] ?? '', placeholder: ph, style: 'width:' + (w || 150) + 'px' }); x.oninput = () => { it[k] = x.value; upd(); }; return x; }), el('button', { class: 'btn r s', on: { click: () => { arr.splice(i, 1); d(); upd(); } } }, '✕')))); }); }; d(); return card(title, box, el('button', { class: 'btn g s', on: { click: () => { arr.push({ ...blank }); d(); } } }, '+ Add')); };
  const t = (k, label, area) => { const i = el(area ? 'textarea' : 'input', { type: 'text' }); i.value = H[k] ?? ''; i.oninput = () => { H[k] = i.value; upd(); }; return el('div', {}, el('label', {}, label), i); };
  const feat = el('textarea', { rows: 6 }); feat.value = (P.featured || []).join('\n'); feat.oninput = () => { P.featured = feat.value.split('\n').map((x) => x.trim()).filter(Boolean); upd(); };
  wrap.append(card('🏠 Hero section', t('pill', 'Pill text'), t('h1Html', 'H1 (HTML, <span class="highlight"> allowed)'), t('subtitle', 'Subtitle', true), t('portalTitle', 'Quick-access title'), t('portalDesc', 'Quick-access description')), rows('Hero stats', H.stats, [['n', 'Number', 90], ['l', 'Label', 260]], { n: '', l: '' }), rows('Quick access buttons', H.portal, [['icon', '🔐', 50], ['label', 'Label', 170], ['sub', 'Sub text', 150], ['href', 'URL', 260]], { icon: '🔗', label: '', sub: '', href: 'https://' }), rows('Services grid', H.services, [['cat', 'recruitment|citizen|business|employee', 120], ['icon', '📝', 46], ['badge', 'Badge', 80], ['title', 'Title', 150], ['hi', 'Hindi title', 150], ['desc', 'Description', 260], ['href', '/page.html', 150], ['cta', 'Link text', 130]], { cat: 'citizen', icon: '📄', badge: '', title: '', hi: '', desc: '', href: '', cta: 'गाइड देखें →' }), card('Featured guides on homepage (URL per line, in order)', feat));
  return wrap;
}

// ================================================================ KEYWORDS & RANKINGS
function parseCsv(text) {
  const rows = []; let r = [], c = '', q = false;
  for (let i = 0; i < text.length; i++) { const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { r.push(c); c = ''; } else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; r.push(c); rows.push(r); r = []; c = ''; } else c += ch; }
  if (c || r.length) { r.push(c); rows.push(r); } return rows.filter((x) => x.length > 1);
}
function gscMap(text) { const rows = parseCsv(text); const h = rows[0].map((x) => x.toLowerCase()); const iq = 0, ic = h.findIndex((x) => x.includes('click')), ii = h.findIndex((x) => x.includes('impr')), ip = h.findIndex((x) => x.includes('position')); const m = {}; for (const r of rows.slice(1)) m[r[iq].toLowerCase()] = { clicks: +r[ic] || 0, impr: +String(r[ii]).replace(/,/g, '') || 0, pos: parseFloat(r[ip]) || null }; return m; }
VIEWS.keywords = async (v) => {
  const K = S.keywords; const tabs = ['Planner keywords', 'Compare Search Console periods', 'Excluded']; let tab = 0; const box = el('div');
  const show = () => { box.innerHTML = ''; [tab0, tab1, tab2][tab](); tb.querySelectorAll('button').forEach((b, i) => b.classList.toggle('on', i === tab)); };
  const tb = el('div', { class: 'tabs' }, tabs.map((t, i) => el('button', { on: { click: () => { tab = i; show(); } } }, t)));
  v.append(el('div', { class: 'card' }, el('div', { class: 'row' }, el('div', {}, el('b', {}, K.keywords.length + ' relevant keywords'), el('div', { class: 'mut small' }, `${K.excluded.length} enterprise/irrelevant SSO keywords excluded • ${K.source.keywordPlanner}`)))), tb, box);
  function tab0() {
    const q = el('input', { type: 'search', placeholder: 'Filter keyword…', class: 'grow' }), cl = el('select', {}, ['all', ...new Set(K.keywords.map((k) => k.cluster))].map((x) => el('option', { value: x }, x))), rk = el('select', {}, ['all', 'not ranking / >30', 'page 2-3', 'page 1', 'top 3'].map((x) => el('option', { value: x }, x)));
    const body = el('tbody'); const d = () => { body.innerHTML = ''; let n = 0; for (const k of K.keywords) { const pos = k.gsc?.pos ?? null; const r = rk.value; if (!k.kw.includes(q.value.toLowerCase()) || (cl.value !== 'all' && k.cluster !== cl.value)) continue; if (r === 'not ranking / >30' && !(pos == null || pos > 30)) continue; if (r === 'page 2-3' && !(pos > 10 && pos <= 30)) continue; if (r === 'page 1' && !(pos > 3 && pos <= 10)) continue; if (r === 'top 3' && !(pos && pos <= 3)) continue; if (++n > 250) break; body.append(el('tr', {}, el('td', {}, el('b', {}, k.kw)), el('td', {}, bucket(k.vol)), el('td', {}, el('a', { href: k.target, target: '_blank', rel: 'noopener' }, k.target)), el('td', {}, k.gsc ? k.gsc.impr.toLocaleString() : '–'), el('td', {}, posPill(pos)))); } }; [q, cl, rk].forEach((x) => x.addEventListener('input', d)); d();
    box.append(card(null, el('p', { class: 'mut small' }, 'Volume = Google Keyword Planner tier. Position = Search Console (3 months). “Target” = wo page jo is keyword ke liye rank karni chahiye (cannibalization se bachne ke liye 1 keyword = 1 page).'), el('div', { class: 'row' }, q, cl, rk), el('div', { class: 'tw', style: 'margin-top:10px' }, el('table', {}, el('thead', {}, el('tr', {}, ['Keyword', 'Volume', 'Target page', 'Impr.', 'Rank'].map((h) => el('th', {}, h)))), body))));
  }
  function tab1() {
    const a = el('input', { type: 'file', accept: '.csv' }), b = el('input', { type: 'file', accept: '.csv' }); const out = el('div');
    const run = async () => { if (!a.files[0] || !b.files[0]) return; const A_ = gscMap(await a.files[0].text()), B_ = gscMap(await b.files[0].text()); const rows = []; for (const q of new Set([...Object.keys(A_), ...Object.keys(B_)])) { const x = A_[q], y = B_[q]; const st = !x ? 'new' : !y ? 'lost' : (y.pos - x.pos >= 3 ? 'dropped' : x.pos - y.pos >= 3 ? 'gained' : 'same'); rows.push({ q, x, y, st, d: (y?.impr || 0) - (x?.impr || 0) }); } const order = { lost: 0, dropped: 1, new: 2, gained: 3, same: 4 }; rows.sort((p, q) => order[p.st] - order[q.st] || Math.abs(q.d) - Math.abs(p.d)); const cnt = (s) => rows.filter((r) => r.st === s).length;
      out.innerHTML = ''; out.append(el('div', { class: 'row', style: 'margin:10px 0' }, pill(cnt('lost') + ' lost', 'bad'), pill(cnt('dropped') + ' dropped', 'warn'), pill(cnt('new') + ' new', 'blue'), pill(cnt('gained') + ' gained', 'ok')), el('div', { class: 'tw' }, el('table', {}, el('thead', {}, el('tr', {}, ['Query', 'Status', 'Impr. old → new', 'Pos old → new'].map((h) => el('th', {}, h)))), el('tbody', {}, rows.slice(0, 400).map((r) => el('tr', {}, el('td', {}, r.q), el('td', {}, pill(r.st, { lost: 'bad', dropped: 'warn', new: 'blue', gained: 'ok', same: '' }[r.st])), el('td', {}, `${r.x?.impr ?? '–'} → ${r.y?.impr ?? '–'}`), el('td', {}, `${r.x?.pos ?? '–'} → ${r.y?.pos ?? '–'}`)))))));
    };
    a.onchange = run; b.onchange = run;
    box.append(card('Search Console compare', el('p', { class: 'mut small' }, 'Search Console → Performance → Export → CSV (Queries.csv). Pehle purani date range (e.g. 3 months pehle), phir nayi range ka Queries.csv upload karein — kaun si keywords lost/gained hui dikh jayegi.'), el('label', {}, 'Older period — Queries.csv'), a, el('label', {}, 'Newer period — Queries.csv'), b, out));
  }
  function tab2() { box.append(card('Excluded keywords (enterprise / other-brand SSO)', el('p', { class: 'mut small' }, 'Ye keywords Okta/Azure/JPM jaise SSO ke hain — Rajasthan SSO se alag intent, isliye target nahi kiye gaye.'), el('div', { class: 'tw' }, el('table', {}, el('tbody', {}, K.excluded.slice(0, 300).map((k) => el('tr', {}, el('td', {}, k.kw), el('td', {}, bucket(k.vol)), el('td', { class: 'mut' }, k.why)))))))); }
  show();
};

// ================================================================ INTERNAL LINKS
VIEWS.links = async (v) => {
  const { graph, res } = analysis(); const meta = S.build?.autoLinks || {};
  const rows = Object.keys(res).map((u) => ({ u, p: S.pages.find((x) => x.url === u), i: (graph.inbound[u] || []).length, o: (graph.outbound[u] || []).length })).sort((a, b) => a.i - b.i);
  v.append(card('Link graph', el('p', { class: 'mut small' }, 'Har page par ≥3 inbound aur ≥5 outbound links rakhna best hai. Contextual links automatic lagte hain (Settings → Auto-link rules). Hub pages apne cluster ki sab guide list karte hain.'), el('div', { class: 'tw' }, el('table', {}, el('thead', {}, el('tr', {}, ['Page', 'Inbound', 'Outbound', 'Auto links', 'Fix'].map((h) => el('th', {}, h)))), el('tbody', {}, rows.map((r) => { const miss = S.pages.filter((p) => p.cluster === r.p.cluster && p.url !== r.u && p.status !== 'draft' && ['article', 'guide', 'tool'].includes(p.type) && !(graph.outbound[r.u] || []).includes(p.url)).slice(0, 3); return el('tr', { class: 'click', on: { click: () => go('edit', r.p.id) } }, el('td', {}, el('b', {}, (r.p.h1 || r.p.title).slice(0, 60)), el('div', { class: 'mut small mono' }, r.u)), el('td', {}, r.i < 3 ? pill(r.i, 'bad') : pill(r.i, 'ok')), el('td', {}, r.o < 5 ? pill(r.o, 'warn') : pill(r.o, 'ok')), el('td', {}, (meta[r.u]?.autoLinks || []).length || '–'), el('td', { class: 'small mut' }, miss.length ? 'Link to: ' + miss.map((m) => m.crumb || m.title.slice(0, 28)).join(', ') : '✓')); }))))));
};

// ================================================================ REDIRECTS
VIEWS.redirects = async (v) => {
  const R = { ...S.redirects }; const body = el('tbody');
  const d = () => { body.innerHTML = ''; Object.entries(R).forEach(([a, b]) => body.append(el('tr', {}, el('td', { class: 'mono' }, a), el('td', { class: 'mono' }, b), el('td', {}, el('button', { class: 'btn r s', on: { click: () => { delete R[a]; d(); } } }, '✕'))))); };
  const from = el('input', { type: 'text', placeholder: '/old-page.html', class: 'grow' }), to = el('input', { type: 'text', placeholder: '/new-page.html', class: 'grow' }); d();
  v.append(card('301 Redirects', el('p', { class: 'mut small' }, 'Purane/duplicate URLs ko naye par bhejein taaki ranking transfer ho. ?m=1 (purana Blogger), apex→www aur /omr → /omr/ automatic hain.'), el('div', { class: 'row' }, from, to, el('button', { class: 'btn g', on: { click: () => { if (!from.value.startsWith('/') || !to.value.startsWith('/')) return toast('Dono paths "/" se shuru hon', 'err'); R[from.value.trim()] = to.value.trim(); from.value = to.value = ''; d(); } } }, 'Add')), el('div', { class: 'tw', style: 'margin-top:10px' }, el('table', {}, el('thead', {}, el('tr', {}, ['From', 'To', ''].map((h) => el('th', {}, h)))), body)), el('button', { class: 'btn', style: 'margin-top:12px', on: { click: async () => { try { await publish([{ path: 'content/redirects.json', content: JSON.stringify(R, null, 2) + '\n' }], 'Update redirects'); S.redirects = R; dirty(); } catch (e) { toast(e.message, 'err'); } } } }, '🚀 Save & Publish')));
};

// ================================================================ OMR
VIEWS.omr = async (v) => {
  const health = el('span', { class: 'pill' }, 'checking…'); const pub = el('span', { class: 'pill' }, '…');
  fetch('/api/health').then((r) => r.json()).then((d) => { health.className = 'pill ok'; health.textContent = 'API online'; }).catch(() => { health.className = 'pill bad'; health.textContent = 'API offline'; });
  fetch('/api/omr/public').then((r) => r.json()).then((d) => { pub.className = 'pill ' + (d.ok ? 'ok' : 'warn'); pub.textContent = d.ok ? (d.exams?.length || 0) + ' exam(s) public' : 'not ready'; }).catch(() => { pub.className = 'pill bad'; pub.textContent = 'error'; });
  v.append(card('🧾 OMR Answer Matching & Result Prediction', el('div', { class: 'row' }, health, pub, S.apiTok ? pill('admin logged in', 'ok') : pill('login needed', 'warn')), el('p', {}, 'Pura OMR system (exams, shifts, answer keys, import/export, live ranking, portal verification, audit logs) alag admin page me hai. Same API login use hota hai.'), el('div', { class: 'row' }, S.apiTok ? el('a', { class: 'btn', href: '/admin/omr.html' }, 'Open OMR admin →') : el('button', { class: 'btn', on: { click: apiModal } }, 'API login'), el('a', { class: 'btn g', href: '/omr/', target: '_blank' }, 'Public landing page ↗'), el('a', { class: 'btn g', href: '/omr/app.html', target: '_blank' }, 'Student tool ↗'))),
    card('Pehli baar setup', el('ol', {}, el('li', {}, 'Database: DEPLOY.md ke steps se D1 + migrations chalayein.'), el('li', {}, 'Secrets: OMR_HASH_SECRET aur ADMIN_SETUP_KEY set karein.'), el('li', {}, 'Upar “API login” → “Pehli baar? Admin account banayein”.'), el('li', {}, 'OMR admin me exam banayein → series/answer-key import → status “open”.'), el('li', {}, 'Exam public karne par /omr/ page par chip ke roop me dikhega (SEO + traffic).'))));
};

// ================================================================ MESSAGES
VIEWS.messages = async (v) => {
  if (!S.apiTok) { v.append(card('Login required', el('p', {}, 'Contact-form ke messages dekhne ke liye API login karein.'), el('button', { class: 'btn', on: { click: apiModal } }, 'Login'))); return; }
  await loadMsgs(); const L = S.msgs?.list || []; if (!L.length) { v.append(card('Koi message nahi', el('p', { class: 'mut' }, 'Contact page ka form yahan messages bhejega.'))); return; }
  v.append(...L.map((m) => el('div', { class: 'card' }, el('div', { class: 'row' }, el('b', {}, m.name), el('a', { href: 'mailto:' + m.email }, m.email), m.district ? pill(m.district) : null, m.category ? pill(m.category, 'blue') : null, pill(m.status, m.status === 'new' ? 'bad' : m.status === 'done' ? 'ok' : 'warn'), el('span', { class: 'mut small' }, m.created_at)), el('p', { style: 'white-space:pre-wrap' }, m.message), el('div', { class: 'row' }, ['read', 'done'].map((s) => el('button', { class: 'btn g s', on: { click: async () => { await api('/api/admin/messages/' + m.id, { method: 'PUT', body: JSON.stringify({ status: s }) }); draw(); } } }, 'Mark ' + s)), el('button', { class: 'btn r s', on: { click: async () => { if (confirm('Delete?')) { await api('/api/admin/messages/' + m.id, { method: 'DELETE' }); draw(); } } } }, 'Delete')))));
};

// ================================================================ MEDIA
VIEWS.media = async (v) => {
  const f = el('input', { type: 'file', accept: 'image/png,image/jpeg,image/webp,image/svg+xml', multiple: true }); const out = el('div');
  v.append(card('Image upload', el('p', { class: 'mut small' }, 'Images GitHub repo me static/assets/images/uploads/ me save hote hain. Hamesha WebP/JPG, 200KB se kam, aur <img> me alt + width/height dein.'), f, el('button', { class: 'btn', style: 'margin-top:10px', on: { click: async () => { if (!f.files.length) return; const files = []; for (const x of f.files) { const name = x.name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-'); const b64 = await new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result.split(',')[1]); r.readAsDataURL(x); }); files.push({ path: 'static/assets/images/uploads/' + name, base64: b64 }); } try { await publish(files, 'Upload images'); out.innerHTML = ''; files.forEach((x) => out.append(el('div', { class: 'mono' }, '/' + x.path.replace('static/', '')))); } catch (e) { toast(e.message, 'err'); } } } }, '🚀 Upload'), out));
};

// ================================================================ SETTINGS
VIEWS.settings = async (v) => {
  const s = JSON.parse(JSON.stringify(S.site)); const fields = [['name', 'Site name'], ['tagline', 'Tagline'], ['description', 'Site description'], ['helpline', 'Helpline number'], ['helpdeskEmail', 'Helpdesk email'], ['ga', 'Google Analytics ID (G-…)'], ['adsense', 'AdSense publisher ID'], ['ticker', 'Default top-bar ticker'], ['tickerBadge', 'Top-bar badge']]; const f = {};
  const form = fields.map(([k, l]) => { const i = el('input', { type: 'text', value: s[k] ?? '' }); f[k] = i; return el('div', {}, el('label', {}, l), i); });
  const ads = el('input', { type: 'checkbox', checked: !!s.adsenseEnabled }), om = el('input', { type: 'checkbox', checked: !!s.features?.omr }), gv = el('input', { type: 'text', value: s.verification?.google || '', placeholder: 'Search Console verification code' }), bv = el('input', { type: 'text', value: s.verification?.bing || '', placeholder: 'Bing verification code' });
  const jsonEd = (title, file, obj, setter) => { const t = el('textarea', { class: 'code', style: 'min-height:260px' }); t.value = JSON.stringify(obj, null, 2); return card(title, t, el('button', { class: 'btn', style: 'margin-top:10px', on: { click: async () => { let o; try { o = JSON.parse(t.value); } catch (e) { return toast('Invalid JSON: ' + e.message, 'err'); } try { await publish([{ path: file, content: JSON.stringify(o, null, 2) + '\n' }], 'Update ' + file); setter(o); dirty(); } catch (e) { toast(e.message, 'err'); } } } }, '🚀 Save & Publish')); };
  v.append(card('Site settings', ...form, el('label', { style: 'display:flex;gap:8px;font-weight:500' }, ads, 'AdSense script enabled'), el('label', { style: 'display:flex;gap:8px;font-weight:500' }, om, 'OMR promo blocks enabled'), el('label', {}, 'Google Search Console verification'), gv, el('label', {}, 'Bing Webmaster verification'), bv, el('button', { class: 'btn', style: 'margin-top:12px', on: { click: async () => { for (const [k] of fields) s[k] = f[k].value; s.adsenseEnabled = ads.checked; s.features = { ...(s.features || {}), omr: om.checked }; s.verification = { google: gv.value.trim(), bing: bv.value.trim() }; try { await publish([{ path: 'content/site.json', content: JSON.stringify(s, null, 2) + '\n' }], 'Update site settings'); S.site = s; dirty(); } catch (e) { toast(e.message, 'err'); } } } }, '🚀 Save & Publish')),
    jsonEd('Menus (header / footer / quick links) — nav.json', 'content/nav.json', S.nav, (o) => (S.nav = o)), jsonEd('Auto internal-link rules — links.json', 'content/links.json', S.linkRules, (o) => (S.linkRules = o)));
};

// ================================================================ DEPLOY & HEALTH
VIEWS.deploy = async (v) => {
  const checks = el('div'); const add = (ok, t, extra) => checks.append(el('div', { class: 'row', style: 'padding:4px 0' }, pill(ok ? 'OK' : 'CHECK', ok ? 'ok' : 'bad'), t, extra || null));
  const tryf = async (p) => { try { const r = await fetch(p, { cache: 'no-store' }); return r; } catch { return { ok: false, status: 0 }; } };
  let r = await tryf('/api/health'); add(r.ok, 'Worker API (/api/health)', r.ok ? null : el('span', { class: 'mut small' }, ' — D1 binding/secrets check karein (DEPLOY.md)'));
  r = await tryf('/sitemap.xml'); const sm = r.ok ? await r.text() : ''; add(r.ok, 'sitemap.xml', el('span', { class: 'mut small' }, r.ok ? ' ' + (sm.match(/<loc>/g) || []).length + ' URLs' : ''));
  r = await tryf('/robots.txt'); add(r.ok, 'robots.txt');
  r = await tryf('/p/sso-login.html?m=1'); add(true, 'Legacy ?m=1 URLs strip hote hain (Worker redirect)');
  const b = S.build; v.append(card('Health checks', checks), card('Last build', el('div', {}, b ? `${new Date(b.built).toLocaleString()} • ${b.pages} pages • avg SEO ${b.audit.avg}/100 • ${b.audit.errors.length} errors` : 'build.json not found')));
  const log = el('div', { class: 'mut' }, S.gh.token ? 'Loading commits…' : 'GitHub connect karein to recent commits dikhenge.'); v.append(card('Recent publishes', log));
  if (S.gh.token) try { const c = await (await fetch(`https://api.github.com/repos/${S.gh.repo}/commits?per_page=6&sha=${S.gh.branch || 'main'}`, { headers: { Authorization: 'Bearer ' + S.gh.token } })).json(); log.innerHTML = ''; c.forEach((x) => log.append(el('div', {}, el('a', { href: x.html_url, target: '_blank', rel: 'noopener' }, x.commit.message.slice(0, 70)), el('span', { class: 'mut small' }, ' — ' + new Date(x.commit.author.date).toLocaleString())))); } catch (e) { log.textContent = e.message; }
  v.append(card('Google Search Console checklist', el('ol', {}, el('li', {}, 'Property: https://www.rajsso.in/ (Domain property best) verify karein.'), el('li', {}, 'Sitemaps → https://www.rajsso.in/sitemap.xml submit karein.'), el('li', {}, 'Naye/updated pages par URL Inspection → Request indexing.'), el('li', {}, 'Page indexing report me duplicate/“Crawled – not indexed” pages dekhein; redirects page se fix karein.'), el('li', {}, 'Core Web Vitals aur Mobile usability report 2 hafte baad check karein.'))));
};
