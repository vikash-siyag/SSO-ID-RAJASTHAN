#!/usr/bin/env node
// Static site generator: content/*.json  ->  dist/  (+ worker/generated.js for redirects)
import fs from 'node:fs';
import path from 'node:path';
import { renderPage } from './lib/render.mjs';
import { lazyThirdParty, inlineCss } from './lib/lazy.mjs';
import { linkGraph } from './lib/links.mjs';
import { auditSite } from './lib/audit.mjs';
import { abs, distFile, hash32, isoDate } from './lib/util.mjs';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const R = (...p) => path.join(ROOT, ...p);
const readJson = (f) => JSON.parse(fs.readFileSync(R(f), 'utf8'));
const DIST = R('dist');
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

function copyDir(src, dst) { fs.mkdirSync(dst, { recursive: true }); for (const e of fs.readdirSync(src, { withFileTypes: true })) { const s = path.join(src, e.name), d = path.join(dst, e.name); e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d); } }
function walk(dir, base = dir, out = []) { for (const e of fs.readdirSync(dir, { withFileTypes: true })) { const p = path.join(dir, e.name); e.isDirectory() ? walk(p, base, out) : out.push('/' + path.relative(base, p).split(path.sep).join('/')); } return out; }

// 1. static files + admin sources + shared libs for the in-browser admin preview
copyDir(R('static'), DIST);
copyDir(R('lib'), path.join(DIST, 'admin', 'lib'));
copyDir(R('content'), path.join(DIST, 'admin', 'content-seed'));   // admin can read the current state of content without GitHub
for (const f of ['css/style.css', 'js/main.js']) { /* hashed below */ }

// 2. content
const site = readJson('content/site.json'), nav = readJson('content/nav.json'), redirects = readJson('content/redirects.json'), linkRules = readJson('content/links.json');
const pages = fs.readdirSync(R('content/pages')).filter((f) => f.endsWith('.json')).map((f) => ({ id: f.slice(0, -5), ...readJson('content/pages/' + f) }));
const live = pages.filter((p) => p.status !== 'draft');

const fh = (f) => hash32(fs.readFileSync(path.join(DIST, f), 'utf8'));
const ctx = { site, nav, pages: live, redirects, linkRules, assets: { css: [`/assets/css/style.css?v=${fh('assets/css/style.css')}`, `/assets/css/v2.css?v=${fh('assets/css/v2.css')}`], js: `/assets/js/v2.js?v=${fh('assets/js/v2.js')}`, ver: Object.fromEntries(['/assets/omr.css', '/assets/omr.js', '/assets/omr-export.js'].filter((f) => fs.existsSync(path.join(DIST, f))).map((f) => [f, hash32(fs.readFileSync(path.join(DIST, f), 'utf8'))])) }, staticPaths: new Set(walk(DIST)) };

fs.writeFileSync(path.join(DIST, 'admin', 'content-seed', 'pages', '_index.json'), JSON.stringify(pages.map((p) => p.id + '.json')));

// 3. render
const rendered = {}; const meta = {};
for (const p of live) {
  if (p.legacy) {                                   // ORIGINAL pages: copied byte-for-byte, never re-rendered (protects rankings)
    const src = R('legacy', p.legacyFile); const dst = path.join(DIST, distFile(p.url));
    fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst);
    rendered[p.url] = fs.readFileSync(src, 'utf8'); if (/name="robots" content="noindex/.test(rendered[p.url])) p.noindex = true; meta[p.url] = { autoLinks: [], headings: 0 }; continue;
  }
  const out = renderPage(p, ctx);
  rendered[p.url] = out.html; meta[p.url] = { autoLinks: out.autoLinks || [], headings: (out.headings || []).length };
  const file = path.join(DIST, distFile(p.url));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, lazyThirdParty(out.html));
}

// 4. sitemap / robots / feed of facts for the admin
const indexable = live.filter((p) => !p.noindex && p.type !== 'error');
const prio = (p) => (p.url === '/' ? '1.0' : p.hub ? '0.9' : ['article', 'guide', 'tool'].includes(p.type) ? '0.8' : '0.4');
fs.writeFileSync(path.join(DIST, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${indexable.map((p) => `  <url><loc>${abs(site, p.url)}</loc><lastmod>${isoDate(p.dateModified || p.datePublished)}</lastmod><changefreq>${p.url === '/' ? 'daily' : 'weekly'}</changefreq><priority>${prio(p)}</priority></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(DIST, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/\n\nSitemap: ${abs(site, '/sitemap.xml')}\nSitemap: ${abs(site, '/live-sitemap.xml')}\nSitemap: ${abs(site, '/news-sitemap.xml')}\n`);

// 5. graph + audit
const graph = linkGraph(Object.fromEntries(Object.entries(rendered).filter(([u]) => !live.find((p) => p.url === u)?.noindex)));
const audit = auditSite(live, rendered, ctx, graph);
fs.mkdirSync(path.join(DIST, 'admin', 'data'), { recursive: true });
fs.writeFileSync(path.join(DIST, 'admin', 'data', 'build.json'), JSON.stringify({ built: new Date().toISOString(), pages: live.length, audit, graph, autoLinks: meta }));

// 6. worker-side redirect table (bundled into the Worker)
fs.writeFileSync(R('worker/generated.js'), `// AUTO-GENERATED by build.mjs - do not edit\nexport const REDIRECTS = ${JSON.stringify(redirects, null, 1)};\nexport const SITE_URL = ${JSON.stringify(site.baseUrl)};\n`);

// guards: OMR code stays on /omr/, and FAQ schema must match visible text
const norm = (t) => t.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;|&#39;/g, '').replace(/[\s"']/g, '');
const siteCss = fs.readFileSync('static/assets/css/style.css', 'utf8');
for (const [url] of Object.entries(rendered)) {
  const file = 'dist' + (url.endsWith('/') ? url + 'index.html' : url);
  if (!fs.existsSync(file)) continue;
  const before = fs.readFileSync(file, 'utf8'), after = inlineCss(before, siteCss);
  if (after !== before) fs.writeFileSync(file, after);
}
for (const [url, html] of Object.entries(rendered)) {
  if (!url.startsWith('/omr') && /(?:src|href)="[^"]*(?:omr[\w-]*\.(?:js|css)|views\.js)/.test(html)) audit.errors.push({ url, code: 'omr-leak', msg: 'OMR/admin asset on a guide page' });
  const seen = norm(html.replace(/<script[\s\S]*?<\/script>/g, ''));
  for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    const d = JSON.parse(m[1]);
    for (const n of d['@graph'] || [d]) if (n['@type'] === 'FAQPage') for (const q of n.mainEntity) if (!seen.includes(norm(q.name))) audit.errors.push({ url, code: 'faq-hidden', msg: q.name });
  }
}
const errs = audit.errors;
console.log(`built ${live.length} pages • average SEO score ${audit.avg}/100 • errors ${errs.length} • warnings ${audit.pages.reduce((n, r) => n + r.issues.filter((i) => i.sev === 'warn').length, 0)}`);
for (const e of errs) console.log('  ERROR', e.url || '', e.code, e.msg);
if (process.argv.includes('--strict') && errs.length) process.exit(1);
