// Internal-link engine: URL normalisation, heading ids/TOC, contextual auto-links, related-page scoring.
import { stripTags, esc } from './util.mjs';

const SKIP_TAGS = new Set(['a', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'button', 'script', 'style', 'code', 'pre', 'summary', 'label', 'textarea', 'select', 'option', 'svg', 'noscript']);
const VOID = new Set(['br', 'img', 'hr', 'input', 'meta', 'link', 'source', 'wbr']);

/** Resolve relative hrefs/srcs against the page URL, collapse ?m=1, and rewrite links that point at redirected URLs. */
export function normalizeLinks(html, pageUrl, redirects = {}) {
  const base = new URL(pageUrl, 'https://x.invalid');
  return html.replace(/\b(href|src|poster|action)="([^"]*)"/gi, (m, attr, val) => {
    const v = val.trim();
    if (!v || /^(https?:|mailto:|tel:|sms:|data:|javascript:|\/\/)/i.test(v)) return `${attr}="${val}"`;
    if (v.startsWith('#')) return `${attr}="${v}"`;
    let u;
    try { u = new URL(v, base); } catch { return `${attr}="${val}"`; }
    let p = u.pathname.replace(/\/index\.html$/, '/');
    if (attr.toLowerCase() === 'href' && redirects[p]) p = redirects[p];
    const q = u.searchParams; q.delete('m'); q.delete('amp');
    const qs = q.toString();
    return `${attr}="${p}${qs ? '?' + qs : ''}${u.hash}"`;
  });
}

/** Make sure every <a target=_blank> has rel=noopener and every external link is explicit. */
export function hardenAnchors(html) {
  return html.replace(/<a\b([^>]*)>/gi, (m, attrs) => {
    if (/target="_blank"/i.test(attrs) && !/\brel=/i.test(attrs)) return `<a${attrs} rel="noopener">`;
    if (/target="_blank"/i.test(attrs) && /\brel="([^"]*)"/i.test(attrs) && !/noopener/.test(attrs)) return m.replace(/rel="([^"]*)"/i, 'rel="$1 noopener"');
    return m;
  });
}

/** Give every h2/h3 a stable id; returns the new html plus the heading list for the TOC. */
export function addHeadingIds(html, levels = [2]) {
  const headings = []; let n = 0; const used = new Set();
  (html.match(/\sid="([^"]+)"/g) || []).forEach((x) => used.add(x.slice(5, -1)));
  const out = html.replace(/<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/gi, (m, lvl, attrs, inner) => {
    const L = Number(lvl);
    let id = (attrs.match(/\bid="([^"]+)"/) || [])[1];
    if (!id && (L === 2 || L === 3)) { do { id = 'sec-' + (++n); } while (used.has(id)); used.add(id); attrs += ` id="${id}"`; }
    if (id && levels.includes(L)) headings.push({ level: L, id, text: stripTags(inner) });
    return `<h${L}${attrs}>${inner}</h${L}>`;
  });
  return { html: out, headings };
}

/**
 * Wrap the first occurrence of each rule's anchor phrase in a link, only inside plain paragraph/list text.
 * rules: [{url, anchors:[...], priority}]  — at most `max` links per page, one per target, never self, never duplicate an existing link.
 */
export function autoLink(html, selfUrl, rules, { max = 8, perTarget = 1 } = {}) {
  const existing = new Set((html.match(/href="([^"#?]+)/g) || []).map((x) => x.slice(6)));
  const parts = html.split(/(<[^>]+>)/g);
  const stack = []; let added = 0; const added_links = [];
  const todo = [...rules].filter((r) => r.url !== selfUrl && !existing.has(r.url)).sort((a, b) => (b.priority || 0) - (a.priority || 0));
  const done = new Map();
  for (let i = 0; i < parts.length && added < max; i++) {
    const tok = parts[i];
    if (tok.startsWith('<')) {
      const m = tok.match(/^<\s*(\/)?\s*([a-zA-Z0-9]+)/);
      if (!m) continue;
      const name = m[2].toLowerCase();
      if (m[1]) { const k = stack.lastIndexOf(name); if (k >= 0) stack.length = k; }
      else if (!VOID.has(name) && !tok.endsWith('/>') && SKIP_TAGS.has(name)) stack.push(name);
      continue;
    }
    if (stack.length || !tok.trim() || tok.length < 12) continue;
    let text = tok;
    for (const r of todo) {
      if (added >= max) break;
      if ((done.get(r.url) || 0) >= perTarget) continue;
      for (const a of r.anchors) {
        const idx = /[A-Za-z]/.test(a) ? text.toLowerCase().indexOf(a.toLowerCase()) : text.indexOf(a);
        if (idx < 0) continue;
        // don't cut inside a word for latin anchors
        if (/^[A-Za-z]/.test(a) && idx > 0 && /[A-Za-z0-9]/.test(text[idx - 1])) continue;
        const end = idx + a.length;
        if (/^[A-Za-z]/.test(a) && /[A-Za-z0-9]/.test(text[end] || ' ')) continue;
        const label = text.slice(idx, end);
        text = text.slice(0, idx) + `<a href="${r.url}">${label}</a>` + text.slice(end);
        done.set(r.url, (done.get(r.url) || 0) + 1); added++; added_links.push({ url: r.url, anchor: label });
        break;
      }
    }
    parts[i] = text;
  }
  return { html: parts.join(''), added: added_links };
}

const tokens = (p) => new Set((`${p.title} ${(p.keywords || []).join(' ')} ${p.primaryKeyword || ''}`).toLowerCase().split(/[^a-z0-9\u0900-\u097f]+/).filter((w) => w.length > 2 && !['sso', 'id', '2026', 'rajasthan', 'login', 'कैसे', 'करें'].includes(w)));
export function relatedPages(page, pages, n = 6) {
  const pt = tokens(page);
  const cand = pages.filter((q) => q.url !== page.url && q.status !== 'draft' && !q.noindex && ['article', 'guide', 'tool', 'home'].includes(q.type) && q.type !== 'home');
  const scored = cand.map((q) => {
    const qt = tokens(q); let inter = 0; pt.forEach((w) => qt.has(w) && inter++);
    const jac = inter / (pt.size + qt.size - inter || 1);
    let s = jac * 12;
    if ((page.related || []).includes(q.url)) s += 100;
    if (page.cluster && q.cluster === page.cluster) s += 6;
    if (q.hub && q.cluster === page.cluster) s += 3;
    if ((q.related || []).includes(page.url)) s += 2;
    return { q, s };
  }).sort((a, b) => b.s - a.s || (b.q.dateModified || '').localeCompare(a.q.dateModified || ''));
  const out = []; let same = 0;
  for (const { q } of scored) { if (out.length >= n) break; if (q.cluster === page.cluster) { if (same >= 4) continue; same++; } out.push(q); }
  for (const { q } of scored) { if (out.length >= n) break; if (!out.includes(q)) out.push(q); }
  return out;
}

/** Link graph from rendered pages: outbound/inbound internal link counts. */
export function linkGraph(rendered) {
  const inbound = {}; const outbound = {};
  for (const [url, html] of Object.entries(rendered)) {
    const set = new Set();
    for (const m of html.matchAll(/<a\b[^>]*\bhref="(\/[^"#?]*)/gi)) set.add(m[1]);
    outbound[url] = [...set].filter((u) => u !== url);
    for (const u of outbound[url]) (inbound[u] ||= new Set()).add(url);
  }
  return { inbound: Object.fromEntries(Object.entries(inbound).map(([k, v]) => [k, [...v]])), outbound };
}
export { esc };
