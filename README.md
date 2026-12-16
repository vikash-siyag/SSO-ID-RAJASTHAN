# RajSSO — rajsso.in v2

SEO-first static site generator + admin panel + OMR checker, ek hi **Cloudflare Worker** par.

```
legacy/         ← purani site ke ORIGINAL HTML pages (byte-for-byte, kabhi re-render nahi hote)
content/        ← site ka sara content (JSON) — Admin isi ko GitHub me commit karta hai
  pages/*.json  25 pages (existing URLs same rakhe gaye)
  site.json nav.json links.json redirects.json keywords.json
lib/            renderer, JSON-LD, internal-link engine, SEO auditor (Node + browser dono me chalte hain)
build.mjs       content → dist/ (HTML, sitemap.xml, robots.txt, audit)
static/         css, js, images, /admin (panel), assets/omr.js + omr.css (student tool at /omr/)
worker/         index.js (routing, redirects, headers, API), auth.js, omr*.js (OMR engine)
database/       D1 migrations (001 core + OMR 008–011)
tests/          65 tests (OMR engine, Worker routing/auth/contact) + seo-audit
seo/ANALYSIS.md Search Console + Keyword Planner analysis
```

Commands: `npm run build` · `npm test` · `npm run seo` · `npm run deploy`

Deploy steps: **DEPLOY.md** • OMR admin guide: **OMR_GUIDE.md**.

Local OMR testing: `node build.mjs && node scripts/dev-server.mjs` → http://localhost:8788/omr/ (demo RAS + CET exams, real Worker code, in-memory DB). SEO analysis: **seo/ANALYSIS.md**.

## Naya page kaise banayein
Admin → **New Page** → title/description/H1/body → right side me live Google preview + SEO score → **Save & Publish**.
Internal links khud lagte hain (links.json rules + related guides + hub lists).
