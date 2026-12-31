// SEO audit rules (isomorphic): used by the build (fails on errors) and by the admin panel (live score).
import { stripTags, wordCount } from './util.mjs';

export function auditPage(page, html, ctx, graph = null) {
  const issues = []; const add = (sev, code, msg) => issues.push({ sev, code, msg });
  const indexable = !page.noindex && page.type !== 'error';
  const title = page.title || '', desc = page.description || '';
  if (!title) add('error', 'title-missing', 'Title missing');
  else { if (title.length > 65) add('warn', 'title-long', `Title ${title.length} chars (keep ≤ 65)`); if (title.length < 25) add('warn', 'title-short', `Title only ${title.length} chars`); }
  if (!desc) add('error', 'desc-missing', 'Meta description missing');
  else { if (desc.length > 165) add('warn', 'desc-long', `Description ${desc.length} chars (keep ≤ 160)`); if (desc.length < 70) add('warn', 'desc-short', `Description only ${desc.length} chars`); }
  const h1s = (html.match(/<h1[\s>]/g) || []).length;
  if (h1s !== 1) add('error', 'h1-count', `Found ${h1s} <h1> (need exactly 1)`);
  if (!/<link rel="canonical" href="https:\/\/[^"]+"/.test(html)) add('error', 'canonical', 'Canonical missing/not absolute');
  if (!/<html lang="hi"/.test(html)) add('error', 'lang', 'html lang missing');
  if (!/name="viewport"/.test(html)) add('error', 'viewport', 'viewport missing');
  for (const m of html.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt=/.test(m[0])) add('error', 'img-alt', 'Image without alt: ' + m[0].slice(0, 60));
    if (!/\bwidth=/.test(m[0]) || !/\bheight=/.test(m[0])) add('warn', 'img-size', 'Image without width/height (CLS)');
  }
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) { try { JSON.parse(m[1]); } catch { add('error', 'jsonld', 'Invalid JSON-LD'); } }
  if (indexable) {
    const wc = wordCount(page.body || '');
    if (['article', 'guide'].includes(page.type) && wc < 350) add('warn', 'thin', `Only ${wc} words in body — add depth (target 600+)`);
    if (['article', 'guide'].includes(page.type) && !page.faq?.length) add('warn', 'faq', 'No FAQ block (helps readers; Google no longer shows FAQ rich results)');
    if (['article', 'guide'].includes(page.type) && !page.summary) add('warn', 'summary', 'No direct-answer summary box');
    if (page.primaryKeyword) {
      const k = page.primaryKeyword.toLowerCase().split(' ').filter((w) => w.length > 2);
      const hay = (title + ' ' + (page.h1 || '')).toLowerCase();
      if (k.length && !k.every((w) => hay.includes(w))) add('warn', 'kw-title', `Primary keyword “${page.primaryKeyword}” not fully in title/H1`);
    }
    if (graph) {
      const inb = (graph.inbound[page.url] || []).length, out = (graph.outbound[page.url] || []).length;
      if (page.url !== '/' && inb < 3) add('error', 'inbound', `Only ${inb} internal links point here (need ≥ 3)`);
      if (out < 5) add('warn', 'outbound', `Only ${out} internal links out`);
    }
  }
  const score = Math.max(0, 100 - issues.reduce((s, i) => s + (i.sev === 'error' ? 15 : 4), 0));
  return { url: page.url, score, issues };
}

export function auditSite(pages, rendered, ctx, graph) {
  const res = pages.filter((p) => p.status !== 'draft' && !p.legacy).map((p) => auditPage(p, rendered[p.url], ctx, graph));
  const site = [];
  const byTitle = {}, byDesc = {};
  for (const p of pages.filter((x) => x.status !== 'draft' && !x.noindex && !x.legacy)) { (byTitle[p.title] ||= []).push(p.url); (byDesc[p.description] ||= []).push(p.url); }
  for (const [t, u] of Object.entries(byTitle)) if (u.length > 1) site.push({ sev: 'error', code: 'dup-title', msg: `Duplicate title on ${u.join(', ')}` });
  for (const [t, u] of Object.entries(byDesc)) if (u.length > 1) site.push({ sev: 'error', code: 'dup-desc', msg: `Duplicate description on ${u.join(', ')}` });
  const known = new Set(pages.filter((p) => p.status !== 'draft').map((p) => p.url));
  const staticOk = (u) => ctx.staticPaths?.has(u) || /^\/(assets|admin|api)/.test(u) || ['/sitemap.xml', '/robots.txt', '/favicon.ico', '/favicon.png', '/manifest.webmanifest', '/ads.txt'].includes(u);
  for (const [url, html] of Object.entries(rendered)) if (!pages.find((p) => p.url === url)?.legacy) for (const m of html.matchAll(/<a\b[^>]*\bhref="(\/[^"#?]*)/gi)) {
    if (!known.has(m[1]) && !staticOk(m[1])) site.push({ sev: 'error', code: 'broken-link', msg: `Broken internal link ${m[1]} on ${url}` });
    if (ctx.redirects[m[1]]) site.push({ sev: 'error', code: 'redirect-link', msg: `Internal link to redirected URL ${m[1]} on ${url}` });
  }
  const avg = res.length ? Math.round(res.reduce((s, r) => s + r.score, 0) / res.length) : 0;
  return { pages: res, site, avg, errors: res.flatMap((r) => r.issues.filter((i) => i.sev === 'error').map((i) => ({ url: r.url, ...i }))).concat(site.filter((s) => s.sev === 'error')) };
}
