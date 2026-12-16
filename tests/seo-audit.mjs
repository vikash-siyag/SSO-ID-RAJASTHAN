// Post-build crawl of dist/: node tests/seo-audit.mjs   (exit 1 on any failure)
import fs from 'node:fs'; import path from 'node:path';
const DIST = new URL('../dist/', import.meta.url).pathname; const BASE = 'https://www.rajsso.in';
const LEGACY = new Set(fs.readdirSync(new URL('../content/pages/', import.meta.url)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(new URL('../content/pages/' + f, import.meta.url), 'utf8'))).filter((p) => p.legacy).map((p) => p.url));
const files = []; (function w(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); e.isDirectory() ? (!p.includes('/admin') && w(p)) : p.endsWith('.html') && files.push(p); } })(DIST);
const urlOf = (f) => '/' + path.relative(DIST, f).replace(/index\.html$/, '');
let fail = 0; const bad = (m) => { fail++; console.log('✗', m); };
const sm = fs.readFileSync(DIST + 'sitemap.xml', 'utf8'); const inMap = new Set([...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
const titles = new Map(); const exists = (u) => fs.existsSync(DIST + (u.endsWith('/') ? u.slice(1) + 'index.html' : u.slice(1)));
let checked = 0;
for (const f of files) {
  const u = urlOf(f); const h = fs.readFileSync(f, 'utf8'); checked++;
  if (LEGACY.has(u)) { const ni = /name="robots" content="noindex/.test(h); if (ni && inMap.has(BASE + u)) bad(`${u}: noindex page in sitemap`); if (!ni && !inMap.has(BASE + u)) bad(`${u}: missing from sitemap`); continue; }
  const noindex = /name="robots" content="noindex/.test(h);
  const canon = (h.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  if (!noindex && canon !== BASE + u) bad(`${u}: canonical ${canon}`);
  if (!noindex && !inMap.has(BASE + u)) bad(`${u}: missing from sitemap`);
  if (noindex && inMap.has(BASE + u)) bad(`${u}: noindex page in sitemap`);
  const t = (h.match(/<title>([^<]+)/) || [])[1]; if (!t) bad(`${u}: no title`); else if (!noindex) { if (titles.has(t)) bad(`${u}: duplicate title with ${titles.get(t)}`); titles.set(t, u); }
  if ((h.match(/<h1[ >]/g) || []).length !== 1) bad(`${u}: h1 count`);
  if (!/<meta name="description" content="[^"]{70,170}"/.test(h)) bad(`${u}: description length`);
  if (!/<html lang="hi"/.test(h)) bad(`${u}: lang`);
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]); } catch { bad(`${u}: bad JSON-LD`); }
  for (const m of h.matchAll(/\b(?:href|src)="(\/[^"#?]*)/g)) if (!/^\/(api|admin)/.test(m[1]) && !exists(m[1])) bad(`${u}: broken link ${m[1]}`);
  for (const a of h.match(/<a\b[^>]*>/g) || []) if (/target="_blank"/.test(a) && !/rel="[^"]*noopener/.test(a)) bad(`${u}: target=_blank without rel=noopener`);
  if (/<img(?![^>]*alt=)/.test(h)) bad(`${u}: img without alt`);
  if (/[\u0600-\u06ff]/.test(h)) bad(`${u}: stray Arabic/Urdu characters`);
}
for (const u of inMap) if (!exists(new URL(u).pathname)) bad(`sitemap URL missing file: ${u}`);
console.log(fail ? `\nFAILED: ${fail} problem(s)` : `\n✓ SEO audit passed: ${checked} pages, ${inMap.size} sitemap URLs`);
process.exit(fail ? 1 : 0);
