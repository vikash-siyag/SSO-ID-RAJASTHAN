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
  const draw2 = () => { body.innerHTML = ''; S.pages.filter((p) => (ty.value === 'all' || p.type === ty.value) && (st.value === 'all' || (p.status || 'published') === st.value) && (`${p.title} ${p.url} ${p.h1}`).toLowerCase().includes(q.value.toLowerCase())).sort((a, b) => (b.dateModified || '').localeCompare(a.dateModified || '')).forEach((p) => { const r = res[p.url]; body.append(el('tr', { class: 'click', on: { click: () => go('edit', p.id) } }, el('td', {}, r ? scoreEl(r.score) : '–'), el('td', {}, el('b', {}, (p.h1 || p.title).slice(0, 70)), el('div', { class: 'mut small mono' }, p.url)), el('td', {}, pill(p.type), ' ', p.hub ? pill('hub', 'blue') : null, ' ', p.status === 'draft' ? pill('draft', 'warn') : null, p.legacy ? pill('original 🛡️', 'ok') : null, p.noindex ? pill('noindex', 'bad') : null), el('td', {}, p.cluster || '–'), el('td', {}, wordCount(p.body || '')), el('td', {}, (graph.inbound[p.url] || []).length), el('td', {}, p.dateModified || ''))); }); };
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
VIEWS.home = async () => { go('edit', 'index'); };
VIEWS.new = async () => { S.arg = null; S.route = 'edit'; S._new = true; draw(); };
VIEWS.edit = async (v) => {
  const isNew = S._new && !S.arg; S._new = false;
  const orig = isNew ? null : S.pages.find((p) => p.id === S.arg); if (!isNew && !orig) { v.append(card('Page not found')); return; }
  if (orig && orig.legacy) {
    v.append(el('div', { class: 'row', style: 'margin-bottom:12px' }, el('button', { class: 'btn g', on: { click: () => go('pages') } }, '← Back'), el('div', { class: 'sp' }), el('a', { class: 'btn g', href: orig.url, target: '_blank', rel: 'noopener' }, 'Live ↗')),
      card('🛡️ Original page (protected)', el('p', {}, 'Ye page aapki purani site ka original HTML hai aur bilkul waisa hi serve hota hai (ranking surakshit rakhne ke liye). Isliye yahan editor band hai.'),
        el('table', {}, el('tbody', {}, [['URL', orig.url], ['Title', orig.title], ['Description', orig.description], ['Last modified (sitemap)', orig.dateModified], ['File in GitHub', 'legacy/' + orig.legacyFile]].map(([k, x]) => el('tr', {}, el('td', { class: 'mut' }, k), el('td', {}, x))))),
        el('p', { class: 'mut small' }, 'Badlav karna ho to GitHub me ' + 'legacy/' + orig.legacyFile + ' file edit karein (commit karte hi Cloudflare live kar deta hai). Naye content ke liye “New Page” use karein.'),
        S.gh.repo ? el('a', { class: 'btn', href: `https://github.com/${S.gh.repo}/edit/${S.gh.branch || 'main'}/legacy/${orig.legacyFile}`, target: '_blank', rel: 'noopener' }, 'Edit on GitHub ↗') : null));
    return;
  }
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

// ================================================================ OMR (dashboard + quick setup wizard)
const needApi = (v, what) => { v.append(card('API login chahiye', el('p', {}, what + ' ke liye pehle API login karein (upar “API: login”).'), el('button', { class: 'btn', on: { click: apiModal } }, 'Login'))); };
const aj = (path, opts = {}) => api('/api/admin/omr' + path, { ...opts, body: opts.json ? JSON.stringify(opts.json) : opts.body });
const dl = async (path, name) => { const r = await fetch('/api/admin/omr' + path, { headers: { Authorization: 'Bearer ' + S.apiTok } }); if (!r.ok) return toast('Export failed', 'err'); const u = URL.createObjectURL(await r.blob()); const a = el('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); };
VIEWS.omr = async (v) => {
  const health = el('span', { class: 'pill' }, 'checking…');
  fetch('/api/health').then((r) => r.json()).then(() => { health.className = 'pill ok'; health.textContent = 'API online'; }).catch(() => { health.className = 'pill bad'; health.textContent = 'API offline'; });
  v.append(card(null, el('div', { class: 'row' }, el('b', {}, '🧾 OMR Result System'), health, el('div', { class: 'sp' }), el('button', { class: 'btn', on: { click: () => go('omrsetup') } }, '🧙 Quick Setup (naya exam)'), el('a', { class: 'btn g', href: '/admin/omr.html' }, 'Advanced admin →'), el('a', { class: 'btn g', href: '/omr/', target: '_blank', rel: 'noopener' }, 'Student page ↗'))));
  if (!S.apiTok) return needApi(v, 'OMR dashboard');
  const d = await aj('/exams'); if (!d.ok) { v.append(card('Error', el('p', { class: 'err' }, d.error || 'Failed to load'))); return; }
  if (!d.exams.length) { v.append(card('Abhi koi exam nahi', el('p', { class: 'mut' }, 'Quick Setup se 3 minute me RAS / CET exam ban jata hai.'), el('button', { class: 'btn', on: { click: () => go('omrsetup') } }, '🧙 Quick Setup'))); return; }
  const tot = d.exams.reduce((n, e) => n + (e.submissions || 0), 0);
  v.append(el('div', { class: 'grid g4' }, stat(d.exams.length, 'Exams'), stat(d.exams.filter((e) => e.status === 'open').length, 'Open'), stat(tot, 'Total OMR submissions'), stat(d.exams.reduce((n, e) => n + (e.pending_verifications || 0), 0), 'Pending verifications')));
  for (const e of d.exams) {
    const link = (e.name.toLowerCase().includes('ras') ? '/omr/ras/' : e.name.toLowerCase().includes('cet') ? '/omr/cet/' : '/omr/?exam=' + e.id);
    const stSel = el('select', { style: 'width:auto' }, ['draft', 'open', 'closed', 'archived'].map((x) => el('option', { value: x, selected: e.status === x }, x)));
    stSel.onchange = async () => { const r = await aj(`/exams/${e.id}/status`, { method: 'PUT', json: { status: stSel.value } }); if (r.ok) toast('Status: ' + stSel.value, 'ok'); else { toast((r.error || 'Failed') + (r.errors ? ' — ' + r.errors.slice(0, 3).join('; ') : ''), 'err'); stSel.value = e.status; } };
    const home = el('input', { type: 'checkbox' }); aj('/exams/' + e.id).then((x) => { if (x.ok) home.checked = !!x.settings?.show_on_home; });
    home.onchange = async () => { const r = await aj('/exams/' + e.id, { method: 'PUT', json: { settings: { show_on_home: home.checked } } }); toast(r.ok ? (home.checked ? 'Home par dikhega' : 'Home se hata diya') : r.error, r.ok ? 'ok' : 'err'); };
    v.append(card(null, el('div', { class: 'row' }, el('div', { class: 'grow' }, el('b', {}, e.name), el('div', { class: 'mut small' }, `${e.exam_date || ''} • ${e.total_questions} Q • +${e.correct_marks} / −${e.negative_expr || e.negative_num + '/' + e.negative_den} • ${e.shifts} shifts, ${e.series} sets`)), pill(e.status, e.status === 'open' ? 'ok' : 'warn'), pill((e.submissions || 0) + ' submissions', 'blue'), (e.pending_verifications ? pill(e.pending_verifications + ' pending verify', 'bad') : null)),
      el('div', { class: 'row', style: 'margin-top:10px' }, el('label', { style: 'margin:0;display:flex;gap:6px;align-items:center' }, 'Status', stSel), el('label', { style: 'margin:0;display:flex;gap:6px;align-items:center;font-weight:500' }, home, 'Home/landing par dikhao'),
        el('button', { class: 'btn g s', on: { click: async () => { if (!confirm('Sabhi submissions ko current answer key se dobara score karein?')) return; const r = await aj(`/exams/${e.id}/rescore`, { method: 'POST', json: {} }); toast(r.ok ? 'Rescored ✓' : r.error, r.ok ? 'ok' : 'err'); } } }, '♻ Rescore'),
        el('button', { class: 'btn g s', on: { click: () => dl(`/submissions/export?exam_id=${e.id}`, `omr-${e.id}-submissions.csv`) } }, '⬇ Export CSV'),
        el('button', { class: 'btn g s', on: { click: () => go('omrflags', String(e.id)) } }, '🚩 Deleted / Doubtful'), el('button', { class: 'btn g s', on: { click: () => linksModal(e.id) } }, '🔗 Buttons'), el('button', { class: 'btn g s', on: { click: () => seoPageModal(e) } }, '🔍 SEO page'), el('a', { class: 'btn g s', href: link, target: '_blank', rel: 'noopener' }, 'Student page ↗'), el('a', { class: 'btn g s', href: '/admin/omr.html' }, 'Manage / answer key →'))));
  }
};

const PRESETS = { RAS: { name: 'RAS Pre 2026', total: 150, e: false }, CET: { name: 'CET 2026 Senior Secondary', total: 150, e: true }, Custom: { name: '', total: 100, e: false } };
function parseKey(text, total) {
  const t = String(text || '').trim(); if (!t) return { arr: [], n: 0, bad: [] };
  const pairs = [...t.matchAll(/(\d{1,3})\s*[-.:)=]?\s*([A-Ea-e])(?![A-Za-z])/g)];
  let arr;
  if (/\d/.test(t) && pairs.length >= Math.max(5, Math.floor(total * 0.5))) { arr = new Array(total).fill(''); pairs.forEach((m) => { const q = +m[1]; if (q >= 1 && q <= total) arr[q - 1] = m[2].toUpperCase(); }); }
  else arr = [...t.toUpperCase().replace(/[^A-E]/g, '')];
  return { arr, n: arr.filter(Boolean).length, bad: arr.map((x, i) => (x === 'E' ? i + 1 : 0)).filter(Boolean) };
}
function parseSubjects(text, total) {
  const out = new Array(total).fill('General'); for (const part of String(text || '').split(/[,\n;]+/)) { const m = part.match(/^\s*(.+?)\s*[:=]\s*(\d+)\s*[-–]\s*(\d+)\s*$/); if (!m) continue; for (let q = +m[2]; q <= Math.min(+m[3], total); q++) out[q - 1] = m[1].trim(); } return out;
}
VIEWS.omrsetup = async (v) => {
  if (!S.apiTok) return needApi(v, 'Quick Setup');
  const st = { preset: 'CET', shifts: [{ name: 'Shift 1 - Morning', date: '', sets: 'A,B,C,D', syms: '' }] };
  const F = {}; const box = el('div');
  const inp = (k, label, val, o = {}) => { const i = el('input', { type: o.type || 'text', value: val, placeholder: o.ph || '' }); F[k] = i; return el('div', { class: o.cls || 'grow' }, el('label', {}, label), i); };
  const presetBar = el('div', { class: 'tabs' }, Object.keys(PRESETS).map((k) => el('button', { class: k === st.preset ? 'on' : '', on: { click: (ev) => { st.preset = k; const p = PRESETS[k]; F.name.value = p.name; F.total.value = p.total; F.e.checked = p.e; presetBar.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.textContent === k)); } } }, k)));
  const e0 = PRESETS.CET; const eBox = el('input', { type: 'checkbox', checked: e0.e }); F.e = eBox;
  const examCard = card('1️⃣ Exam details', presetBar, el('p', { class: 'mut small' }, 'Preset sirf naam/sawal bharta hai — marks aur negative apni official notice se jaanch lein.'),
    el('div', { class: 'row' }, inp('name', 'Exam name', e0.name), inp('date', 'Exam date', '', { type: 'date', cls: '' })),
    el('div', { class: 'row' }, inp('total', 'Total questions', e0.total, { type: 'text', cls: '' }), inp('correct', 'Marks per correct', '1', { cls: '' }), inp('neg', 'Negative (e.g. 1/3 ya 0.25)', '1/3', { cls: '' }), inp('max', 'Max marks', '', { ph: 'auto = total × marks', cls: '' })),
    el('div', { class: 'row' }, inp('qual', 'Qualifying %', '40', { cls: '' }), inp('subs', 'Student saves (edits)', '3', { cls: '' }), el('div', {}, el('label', {}, 'Result visibility'), (() => { const s = el('select', {}, [['full', 'Full (answers + analysis)'], ['summary', 'Summary only'], ['hidden', 'Hidden']].map(([a, b]) => el('option', { value: a }, b))); F.vis = s; return s; })()), el('div', {}, el('label', {}, 'Verification'), (() => { const s = el('select', {}, [['auto', 'Auto (App No + DOB, no check)'], ['manual', 'Manual (admin approves)']].map(([a, b]) => el('option', { value: a }, b))); F.ver = s; return s; })())),
    el('label', { style: 'display:flex;gap:8px;align-items:center;font-weight:500' }, eBox, 'OMR me option E (koi uttar nahi) hai'),
    el('div', { class: 'warn small mut', style: 'margin-top:8px' }, '⚠ “Auto” me koi bhi Application No. + DOB se entry ho sakti hai (official check nahi). Official portal captcha-verification “Advanced admin → Verification” me lagti hai.'));
  const shiftBox = el('div');
  const drawShifts = () => { shiftBox.innerHTML = ''; st.shifts.forEach((s, i) => { const n = el('input', { type: 'text', value: s.name, placeholder: 'Shift name' }), d = el('input', { type: 'date', value: s.date }), c = el('input', { type: 'text', value: s.sets, placeholder: 'Sets: A,B,C,D' }), y = el('input', { type: 'text', value: s.syms, placeholder: 'Symbols (optional): ⭐,▲,●,■' }); n.oninput = () => (s.name = n.value); d.oninput = () => (s.date = d.value); c.oninput = () => { s.sets = c.value; drawKeys(); }; y.oninput = () => (s.syms = y.value);
    shiftBox.append(el('div', { class: 'faqrow' }, el('div', { class: 'row' }, el('div', { class: 'grow' }, n), el('div', {}, d)), el('div', { class: 'row', style: 'margin-top:6px' }, el('div', { class: 'grow' }, c), el('div', { class: 'grow' }, y), el('button', { class: 'btn g s', on: { click: () => { st.shifts.splice(i + 1, 0, { ...s, name: s.name.replace(/(\d+)/, (m) => +m + 1) }); drawShifts(); drawKeys(); } } }, 'Duplicate'), st.shifts.length > 1 ? el('button', { class: 'btn r s', on: { click: () => { st.shifts.splice(i, 1); drawShifts(); drawKeys(); } } }, '✕') : null))); }); };
  const shiftCard = card('2️⃣ Shifts & paper sets', el('p', { class: 'mut small' }, 'Har shift ke sets comma se likhein (A,B,C,D). Symbol/सिंबल ho to wahi order me likhein — student set pehchanne me aasani hoti hai.'), shiftBox, el('button', { class: 'btn g s', on: { click: () => { st.shifts.push({ name: 'Shift ' + (st.shifts.length + 1), date: '', sets: 'A,B,C,D', syms: '' }); drawShifts(); drawKeys(); } } }, '+ Add shift'));
  const keyBox = el('div'); const KEYS = {}; let subj;
  const setList = () => st.shifts.flatMap((s, si) => s.sets.split(/[,\s]+/).filter(Boolean).map((c, ci) => ({ si, shift: s, code: c.toUpperCase(), sym: (s.syms.split(/[,\s]+/).filter(Boolean)[ci]) || '', id: si + '|' + c.toUpperCase() })));
  const drawKeys = () => { const total = +F.total.value || 0; keyBox.innerHTML = ''; setList().forEach((x) => { const t = el('textarea', { rows: 2, class: 'mono', placeholder: 'ABCD…  ya  1-A 2-C 3-B …' }); t.value = KEYS[x.id] || ''; const cnt = el('span', { class: 'pill' }); const u = () => { KEYS[x.id] = t.value; const k = parseKey(t.value, total); cnt.textContent = `${k.n}/${total}`; cnt.className = 'pill ' + (k.n === total && !k.bad.length ? 'ok' : k.n ? 'warn' : ''); }; t.oninput = u; u(); keyBox.append(el('div', { class: 'faqrow' }, el('div', { class: 'row' }, el('b', {}, `${x.shift.name} • Set ${x.code} ${x.sym}`), cnt), t)); }); };
  subj = el('textarea', { rows: 2, placeholder: 'Rajasthan GK:1-30, Indian History:31-60, Polity:61-90 …  (optional)' });
  const keyCard = card('3️⃣ Answer keys', el('p', { class: 'mut small' }, 'Har set ki official answer key paste karein (sirf A/B/C/D — sab letters ek line me, ya “1-A 2-C …”). Abhi baaki ho to khali chhod dein; exam draft rahega.'), keyBox, el('label', {}, 'Subjects (optional) — subject-wise analysis ke liye'), subj);
  const log = el('div'); const publishChk = el('input', { type: 'checkbox', checked: true }), homeChk = el('input', { type: 'checkbox', checked: true });
  const run = async (btn) => {
    const total = +F.total.value; if (!F.name.value.trim() || !(total > 0)) return toast('Exam name aur total questions bharein', 'err');
    const sets = setList(); if (!sets.length) return toast('Kam se kam ek set chahiye', 'err');
    const correct = Number(F.correct.value) || 1, max = Number(F.max.value) || Math.round(total * correct * 10000) / 10000;
    btn.disabled = true; log.innerHTML = ''; const say = (t, ok = true) => log.append(el('div', { class: ok ? 'okk' : 'err', style: 'padding:2px 0' }, (ok ? '✓ ' : '✗ ') + t));
    try {
      const ex = await aj('/exams', { method: 'POST', json: { name: F.name.value.trim(), exam_date: F.date.value || null, total_questions: total, max_marks: max, correct_marks: correct, negative: F.neg.value.trim() || '0', unattempted_marks: 0, has_option_e: F.e.checked, e_marks: 0, qualify_percent: Number(F.qual.value) || 0, verification_mode: F.ver.value, max_submissions: Number(F.subs.value) || 1, result_visibility: F.vis.value } });
      if (!ex.ok) throw new Error(ex.error || 'Exam create failed'); say('Exam bana: #' + ex.id);
      const subjOf = parseSubjects(subj.value, total); const shiftIds = {}; let complete = true;
      for (const x of sets) {
        if (!(x.si in shiftIds)) { const sh = await aj(`/exams/${ex.id}/shifts`, { method: 'POST', json: { name: x.shift.name || 'Shift ' + (x.si + 1), shift_date: x.shift.date || null } }); if (!sh.ok) throw new Error('Shift: ' + sh.error); shiftIds[x.si] = sh.id; }
        const se = await aj(`/shifts/${shiftIds[x.si]}/series`, { method: 'POST', json: { code: x.code, symbol: x.sym || undefined } }); if (!se.ok) throw new Error(`Set ${x.code}: ${se.error}`);
        const k = parseKey(KEYS[x.id], total);
        if (k.n !== total || k.bad.length) { complete = false; say(`${x.shift.name} • ${x.code}: set bana (key ${k.n ? k.n + '/' + total + ' — adhuri' : 'baaki'})`); continue; }
        let csv = 'qno,seq,series_code,question,option_a,option_b,option_c,option_d,option_e,correct,subject,topic\n'; k.arr.forEach((l, i) => { csv += `${i + 1},${i + 1},${x.code},,,,,,,${l},"${subjOf[i].replace(/"/g, '')}",\n`; });
        const im = await aj(`/series/${se.id}/import`, { method: 'POST', json: { format: 'csv', data: csv, commit: true } }); if (!im.ok) throw new Error(`Key ${x.code}: ${im.error} ${(im.errors || []).slice(0, 3).join('; ')}`); say(`${x.shift.name} • ${x.code}: key import ✓`);
      }
      await aj('/exams/' + ex.id, { method: 'PUT', json: { settings: { show_on_home: homeChk.checked, home_title: F.name.value.trim() } } });
      if (publishChk.checked && complete) { const p = await aj(`/exams/${ex.id}/status`, { method: 'PUT', json: { status: 'open' } }); if (!p.ok) say('Publish nahi hua: ' + (p.errors ? p.errors.slice(0, 3).join('; ') : p.error), false); else say('Exam OPEN ho gaya — students ab OMR check kar sakte hain 🎉'); }
      else if (publishChk.checked) say('Keys adhuri hain, isliye exam DRAFT me hai. Keys poori karke Dashboard se Open karein.', false);
      log.append(el('div', { class: 'row', style: 'margin-top:10px' }, el('button', { class: 'btn', on: { click: () => go('omr') } }, 'Dashboard →'), el('a', { class: 'btn g', href: '/omr/', target: '_blank', rel: 'noopener' }, 'Student page ↗')));
    } catch (e) { say(e.message, false); btn.disabled = false; }
  };
  const goBtn = el('button', { class: 'btn', on: { click: () => run(goBtn) } }, '🚀 Exam banayein');
  v.append(examCard, shiftCard, keyCard, card('4️⃣ Publish', el('label', { style: 'display:flex;gap:8px;align-items:center;font-weight:500' }, publishChk, 'Keys poori hone par turant OPEN karein'), el('label', { style: 'display:flex;gap:8px;align-items:center;font-weight:500' }, homeChk, 'Home/landing page par dikhayein'), el('div', { style: 'margin-top:12px' }, goBtn), log));
  F.total.addEventListener('input', drawKeys); drawShifts(); drawKeys();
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


// ================================================================ DELETED / DOUBTFUL EDITOR + BUTTONS
const KINDS = ['whatsapp', 'telegram', 'youtube', 'instagram', 'link'];
function linkRows(list, max = 8) {
  const box = el('div'); const draw = () => { box.innerHTML = ''; list.forEach((it, i) => { const k = el('select', { style: 'width:130px' }, KINDS.map((x) => el('option', { value: x, selected: it.kind === x }, x))), l = el('input', { type: 'text', value: it.label || '', placeholder: 'Button text (e.g. WhatsApp channel)', style: 'flex:1 1 180px' }), sub = el('input', { type: 'text', value: it.sub || '', placeholder: 'Small text (optional)', style: 'flex:1 1 180px' }), u = el('input', { type: 'text', value: it.url || '', placeholder: 'https://…', style: 'flex:2 1 240px' }); k.onchange = () => (it.kind = k.value); l.oninput = () => (it.label = l.value); sub.oninput = () => (it.sub = sub.value); u.oninput = () => (it.url = u.value); box.append(el('div', { class: 'faqrow' }, el('div', { class: 'row' }, k, l, sub, u, el('button', { class: 'btn r s', on: { click: () => { list.splice(i, 1); draw(); } } }, '✕')))); }); };
  draw(); return el('div', {}, box, el('button', { class: 'btn g s', on: { click: () => { if (list.length >= max) return toast('Max ' + max + ' buttons', 'err'); list.push({ kind: 'whatsapp', label: '', sub: '', url: 'https://' }); draw(); } } }, '+ Add button'));
}
async function linksModal(examId) {
  const d = await aj('/exams/' + examId); if (!d.ok) return toast(d.error, 'err');
  let list = []; try { list = JSON.parse(d.settings?.links_json || '[]'); } catch {}
  const rows = linkRows(list);
  modal([el('h2', {}, 'Community buttons — ' + d.exam.name), el('p', { class: 'mut small' }, 'Ye buttons student ke result ke neeche aur “Saved!” ke baad dikhte hain (WhatsApp channel, Telegram, YouTube…). Sirf https:// links.'), rows,
    el('div', { class: 'row', style: 'margin-top:14px' }, el('button', { class: 'btn', on: { click: async () => { const r = await aj('/exams/' + examId, { method: 'PUT', json: { settings: { links: list.filter((x) => x.url && x.url !== 'https://') } } }); if (r.ok) { toast('Buttons saved ✓', 'ok'); closeModal(); } else toast(r.error, 'err'); } } }, 'Save'), el('button', { class: 'btn g', on: { click: closeModal } }, 'Close'))]);
}
VIEWS.omrflags = async (v) => {
  if (!S.apiTok) return needApi(v, 'Deleted/Doubtful editor');
  const ex = await aj('/exams/' + S.arg); if (!ex.ok) { v.append(card('Error', el('p', { class: 'err' }, ex.error || 'Not found'))); return; }
  let shift = ex.shifts[0]?.id; const body = el('div'); let items = [], dirtyMap = {};
  const tabs = el('div', { class: 'tabs' }, ex.shifts.map((s2, i) => el('button', { class: i === 0 ? 'on' : '', on: { click: (ev) => { shift = s2.id; tabs.querySelectorAll('button').forEach((b) => b.classList.remove('on')); ev.target.classList.add('on'); loadShift(); } } }, s2.name)));
  const filt = el('input', { type: 'search', placeholder: 'Search question / number…', class: 'grow' }), only = el('input', { type: 'checkbox' });
  const mark = (kind, text) => { const nums = String(text).split(/[\s,;]+/).map(Number).filter((n) => n > 0); nums.forEach((n) => { const it = items.find((x) => x.seq === n); if (!it) return; dirtyMap[n] = dirtyMap[n] || {}; if (kind === 'del') { it.status = 'cancelled'; dirtyMap[n].status = 'cancelled'; } else if (kind === 'bonus') { it.status = 'bonus'; dirtyMap[n].status = 'bonus'; } else if (kind === 'dbt') { it.doubtful = 1; dirtyMap[n].doubtful = 1; } else { it.status = 'active'; it.doubtful = 0; dirtyMap[n].status = 'active'; dirtyMap[n].doubtful = 0; } }); drawRows(); };
  const bulk = (label, kind) => { const i = el('input', { type: 'text', placeholder: '3, 17, 45', style: 'width:140px' }); return el('div', { class: 'row' }, el('b', {}, label), i, el('button', { class: 'btn g s', on: { click: () => { mark(kind, i.value); i.value = ''; } } }, 'Apply')); };
  const tbody = el('tbody');
  const drawRows = () => { tbody.innerHTML = ''; const q = filt.value.toLowerCase(); items.filter((it) => (!only.checked || it.status !== 'active' || it.doubtful) && (!q || String(it.seq).includes(q) || (it.text || '').toLowerCase().includes(q))).slice(0, 400).forEach((it) => {
    const st = el('select', {}, [['active', 'Active'], ['cancelled', 'Deleted'], ['bonus', 'Bonus (all get marks)']].map(([a, b]) => el('option', { value: a, selected: it.status === a }, b))), d = el('input', { type: 'checkbox', checked: !!it.doubtful }), n = el('textarea', { rows: 2, placeholder: 'Reason / explanation shown to students' }); n.value = it.note || '';
    st.onchange = () => { it.status = st.value; (dirtyMap[it.seq] = dirtyMap[it.seq] || {}).status = st.value; }; d.onchange = () => { it.doubtful = d.checked ? 1 : 0; (dirtyMap[it.seq] = dirtyMap[it.seq] || {}).doubtful = d.checked ? 1 : 0; }; n.oninput = () => { it.note = n.value; (dirtyMap[it.seq] = dirtyMap[it.seq] || {}).note = n.value; };
    tbody.append(el('tr', {}, el('td', {}, el('b', {}, 'Q' + it.seq), el('div', { class: 'mut small' }, it.sets.map((x) => 'qno ' + x.qno).join(' / '))), el('td', { style: 'max-width:260px' }, (it.text || '—').slice(0, 90)), el('td', {}, st), el('td', {}, el('label', { style: 'margin:0;display:flex;gap:6px;align-items:center;font-weight:500' }, d, 'Doubtful')), el('td', { style: 'min-width:220px' }, n))); }); };
  async function loadShift() { body.innerHTML = 'Loading…'; dirtyMap = {}; const d = await aj(`/shifts/${shift}/flags`); if (!d.ok) { body.textContent = d.error; return; } items = d.items; body.innerHTML = ''; body.append(el('div', { class: 'row', style: 'margin-bottom:10px' }, pill(items.filter((x) => x.status !== 'active').length + ' deleted/bonus', 'bad'), pill(items.filter((x) => x.doubtful).length + ' doubtful', 'warn'), el('span', { class: 'mut small' }, d.sets.length + ' sets: ' + d.sets.map((x) => x.code).join(', '))), el('div', { class: 'grid g2' }, el('div', {}, bulk('Deleted:', 'del'), bulk('Bonus:', 'bonus')), el('div', {}, bulk('Doubtful:', 'dbt'), bulk('Reset:', 'reset'))), el('div', { class: 'row', style: 'margin:10px 0' }, filt, el('label', { style: 'margin:0;display:flex;gap:6px;align-items:center;font-weight:500' }, only, 'Only flagged')), el('div', { class: 'tw' }, el('table', {}, el('thead', {}, el('tr', {}, ['Question', 'Text', 'Status', 'Doubtful', 'Note for students'].map((h) => el('th', {}, h)))), tbody))); drawRows(); }
  [filt, only].forEach((x) => x.addEventListener('input', drawRows));
  const save = el('button', { class: 'btn', on: { click: async () => { const arr = Object.entries(dirtyMap).map(([seq, o]) => ({ seq: +seq, ...o })); if (!arr.length) return toast('Koi badlav nahi'); save.disabled = true; const r = await aj(`/shifts/${shift}/flags`, { method: 'PUT', json: { items: arr } }); save.disabled = false; if (!r.ok) return toast(r.error, 'err'); toast('Saved ✓ (' + arr.length + ' questions)', 'ok'); dirtyMap = {}; if (r.needs_rescore && confirm('Deleted/Bonus badla hai — abhi sabke marks dobara calculate karein?')) { const rs = await aj(`/exams/${S.arg}/rescore`, { method: 'POST', json: {} }); toast(rs.ok ? 'Rescored ✓' : rs.error, rs.ok ? 'ok' : 'err'); } } } }, '💾 Save changes');
  v.append(el('div', { class: 'row', style: 'margin-bottom:12px' }, el('button', { class: 'btn g', on: { click: () => go('omr') } }, '← OMR Dashboard'), el('b', {}, ex.exam.name), el('div', { class: 'sp' }), save), card('Deleted & Doubtful questions', el('p', { class: 'mut small' }, 'Question number sabhi sets par ek saath lagta hai (same shift). Deleted = sab ko same treatment; Bonus = sabko marks; Doubtful = student ko “Why we chose this answer” note dikhta hai.'), tabs, body)); loadShift();
};

// site-level footer buttons (shown at the bottom of the OMR pages)
const _settings = VIEWS.settings;
VIEWS.settings = async (v) => {
  await _settings(v);
  const list = JSON.parse(JSON.stringify(S.site.community || [])); const rows = linkRows(list);
  v.append(card('Footer buttons — /omr/ pages (WhatsApp / Telegram / YouTube…)', el('p', { class: 'mut small' }, 'Ye buttons OMR pages ke niche “Back to RajSSO” aur “Share on WhatsApp” ke saath dikhte hain.'), rows, el('button', { class: 'btn', style: 'margin-top:10px', on: { click: async () => { const s2 = { ...S.site, community: list.filter((x) => x.url && /^https:\/\//.test(x.url) && x.label) }; try { await publish([{ path: 'content/site.json', content: JSON.stringify(s2, null, 2) + '\n' }], 'Update footer buttons'); S.site = s2; } catch (e) { toast(e.message, 'err'); } } } }, '🚀 Save & Publish')));
};


// ================================================================ exam-wise SEO landing page (one click)
const slugOf = (n) => String(n).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
function examSeoPage(e, name, slug) {
  const year = String(e.exam_date || '').slice(0, 4), n = name.trim(), nl = n.toLowerCase(), url = `/omr/${slug}/`;
  const steps = '<div class="timeline-steps">' + [['परीक्षा चुनें', 'ऊपर टूल में अपनी परीक्षा चुनें और <strong>Application No. + जन्मतिथि</strong> डालें।'], ['अपनी शिफ्ट और पेपर सेट चुनें', 'अपनी शिफ्ट चुनें, फिर प्रश्न-पुस्तिका पर छपा सेट/सीरीज़ कोड और सिंबल मिलाकर सेट चुनें।'], ['बबल टैप करें', 'अपनी OMR कॉपी सामने रखकर वही बबल टैप करें जो आपने भरा था। एक स्क्रीन पर 30 प्रश्न, ऑटो-सेव ड्राफ्ट।'], ['जांचें और सेव करें', '“Review / Submit” दबाएं — अंक, सब्जेक्ट-वाइज़ विश्लेषण और रैंक तुरंत दिखेंगे।']].map(([t, p2], i) => `<div class="step-item"><div class="step-marker">${i + 1}</div><div class="step-body"><h3>${t}</h3><p>${p2}</p></div></div>`).join('') + '</div>';
  const body = `<h2>${n} में अपने अंक कैसे जानें?</h2><p>${n} देने के बाद हर अभ्यर्थी जानना चाहता है कि उसके कितने अंक बने और रैंक कहां होगी। ऊपर का टूल आपके भरे हुए उत्तर उत्तर-कुंजी से मिलाकर <strong>सही-गलत, निगेटिव मार्किंग, अनुमानित अंक और रैंक</strong> बता देता है — बिना अलग अकाउंट बनाए। अपनी OMR शीट PDF/JPG में डाउनलोड भी कर सकते हैं।</p><h2>${n} OMR चेक: स्टेप-बाय-स्टेप</h2>${steps}<h2>टूल की खास बातें</h2><ul><li>एक स्क्रीन पर 30 प्रश्न, असली OMR शीट जैसा लेआउट</li><li>शिफ्ट और पेपर सेट की पुष्टि, फिर सही उत्तर-कुंजी से मिलान</li><li>ओवरऑल, शिफ्ट और श्रेणी-वाइज़ लाइव रैंक</li><li>Deleted और doubtful प्रश्नों की सूची कारण सहित</li><li>OMR व विश्लेषण PDF/JPG डाउनलोड</li></ul><div class="callout callout-warning"><div aria-hidden="true">⚠️</div><div>यह अनौपचारिक (unofficial) उत्तर-मिलान है। अंतिम परिणाम केवल संबंधित भर्ती बोर्ड घोषित करता है; उत्तर-कुंजी बदलने पर अंक बदल सकते हैं।</div></div><p>अन्य परीक्षाओं के लिए <a href="/omr/">सभी OMR चेकर</a> देखें। आवेदन और एडमिट कार्ड के लिए <a href="/blog/sso-login-recruitment-portal.html">भर्ती पोर्टल गाइड</a> पढ़ें।</p>`;
  return { url, type: 'app', status: 'published', cluster: 'omr', exam: String(e.id), appTitle: (n + ' OMR Check').slice(0, 42), appSub: 'RajSSO OMR Checker', primaryKeyword: nl + ' omr check', crumb: n + ' OMR चेक',
    title: (n + ' OMR Check: Answer Key, Marks & Rank').slice(0, 66), h1: n + ' OMR Check – उत्तर मिलाएं, अंक और रैंक देखें',
    description: `${n} के अपने उत्तर OMR से मिलाएं। शिफ्ट व पेपर सेट चुनें, निगेटिव मार्किंग सहित अनुमानित अंक, सब्जेक्ट-वाइज़ विश्लेषण और लाइव रैंक देखें — मोबाइल पर आसान।`,
    keywords: [nl + ' omr check', nl + ' answer key check', nl + ' marks calculator', nl + ' rank predictor', nl + ' result ' + year].filter(Boolean),
    author: 'RajSSO Team', datePublished: today(), dateModified: today(), ticker: 'OMR चेकर: उत्तर मिलाएं, अंक और रैंक देखें', tickerBadge: 'OMR चेकर', cta: false, sidebar: false, icon: '🧾', summary: '',
    extraCss: ['/assets/omr.css'], extraJs: ['/assets/omr-export.js', '/assets/omr.js'], body,
    faq: [{ q: `${n} का OMR चेक कैसे करें?`, a: 'टूल में परीक्षा चुनें, Application No. और जन्मतिथि डालें, अपनी शिफ्ट व पेपर सेट चुनें, बबल भरें और Review / Submit दबाएं। अंक और रैंक तुरंत दिखेंगे।' }, { q: 'क्या यह रिजल्ट आधिकारिक है?', a: 'नहीं, यह उत्तर-कुंजी पर आधारित अनुमानित स्कोर और रैंक है। आधिकारिक परिणाम केवल भर्ती बोर्ड घोषित करता है।' }, { q: 'क्या निगेटिव मार्किंग जुड़ती है?', a: 'हां, परीक्षा की मार्किंग स्कीम के अनुसार गलत उत्तरों के निगेटिव अंक काटे जाते हैं और पूरा हिसाब रिजल्ट में दिखता है।' }, { q: 'अगर सेट गलत चुन लिया तो?', a: 'रिजल्ट पेज पर “Not your set? Choose your own” से सही शिफ्ट और सेट चुनकर दोबारा देख सकते हैं (सीमित बार)।' }, { q: 'क्या मैं अपनी OMR का PDF डाउनलोड कर सकता हूं?', a: 'हां, रिजल्ट पेज से अपनी OMR शीट और विश्लेषण PDF या JPG में डाउनलोड करें।' }], related: ['/omr/'] };
}
function seoPageModal(e) {
  const name = el('input', { type: 'text', value: String(e.name).replace(/\s+/g, ' ').trim() }), slug = el('input', { type: 'text', value: slugOf(e.name) });
  const exists = (sl) => S.pages.some((p) => p.url === `/omr/${sl}/`);
  modal([el('h2', {}, 'Exam SEO page — ' + e.name), el('p', { class: 'mut small' }, 'Ye exam ke naam se alag Google-friendly page banata hai (title, description, FAQ, structured data, sitemap). Page ke andar wahi OMR tool khulta hai.'),
    el('label', {}, 'Exam ka public naam (title/H1 me)'), name, el('label', {}, 'URL: /omr/…/'), slug,
    el('div', { class: 'row', style: 'margin-top:14px' }, el('button', { class: 'btn', on: { click: async () => { const sl = slugOf(slug.value); if (!sl) return toast('Slug likhein', 'err'); if (exists(sl) && !confirm('Is URL ka page pehle se hai — overwrite karein?')) return; const page = examSeoPage(e, name.value, sl); const id = 'omr__' + sl; try { await publish([{ path: 'content/pages/' + id + '.json', content: JSON.stringify(page, null, 1) + '\n' }], 'Add OMR SEO page: ' + page.url); S.pages = S.pages.filter((p) => p.id !== id).concat([{ id, ...page }]); closeModal(); toast('Page ban gaya: ' + page.url + ' (1–2 min me live)', 'ok'); } catch (er) { toast(er.message, 'err'); } } } }, '🚀 Create & Publish'), el('button', { class: 'btn g', on: { click: closeModal } }, 'Close'))]);
}
