# Deploy guide — rajsso.in (Cloudflare Workers + GitHub)

> **v3 note — original pages are protected.** `legacy/` folder me aapki purani site ke HTML pages (home, blogs, guides, about, contact, legal) **byte-for-byte original** hain aur waise hi serve hote hain. Sirf naye pages (`sso-rajasthan-gov-in`, helpdesk, employee, JDA, `/omr/…`) naye template par hain. `legacy/` ki files ko GitHub me hi edit karein.


Aapke Cloudflare account me **`rajsso-db` (D1)** pehle se ban chuka hai (id `wrangler.toml` me likhi hai). Purana `rajasthan-exam-db` touch nahi hua.

## A. GitHub par code daalein
1. Is zip ko apni purani repo (`SSO-ID-RAJASTHAN`) me replace karein (purani files delete karke naya content copy) — ya nayi repo banayein.
2. `git add -A && git commit -m "RajSSO v2" && git push`

## B. Cloudflare par site connect karein (Workers Builds)
1. Cloudflare Dashboard → **Workers & Pages → Create → Import a repository** → GitHub repo chunein.
2. Project/Worker name: **`rajsso`** (wrangler.toml se match hona chahiye).
3. **Build command:** `npm run build`  •  **Deploy command:** `npx wrangler deploy`
4. Deploy ho jane ke baad `https://rajsso.<your-subdomain>.workers.dev` par site test karein.

## C. Database tables (ek hi baar)
Apne computer par (Node 20+):
```bash
npm i -g wrangler && wrangler login
npm run db:migrate          # = wrangler d1 migrations apply rajsso-db --remote
```

## D. Secrets
```bash
npx wrangler secret put OMR_HASH_SECRET   # koi lamba random string (kabhi badalna nahi — verified students ke hash isi se bante hain)
npx wrangler secret put ADMIN_SETUP_KEY   # sirf pehla admin banane ke liye
```
(Dashboard → Worker → Settings → Variables and Secrets se bhi ho sakta hai.)

## E. Pehla admin
`https://www.rajsso.in/admin/` → top-right **API: login** → “Pehli baar? Admin account banayein” → setup key + email + 12+ char password.

## F. Admin se content publish (GitHub token)
GitHub → Settings → Developer settings → **Fine-grained token** → sirf is repo, **Contents: Read and write**. Admin me top-left chip **GitHub** par click karke `username/repo` + token daalein. Ab har “Save & Publish” ek commit banata hai → Cloudflare 1–2 minute me rebuild karke live kar deta hai.

## G. Domain cutover (SEO-safe tareeka)
1. Domain Cloudflare DNS par hona chahiye (Dashboard → Add site).
2. Worker → **Settings → Domains & Routes → Add Custom Domain**: `www.rajsso.in` aur `rajsso.in`. (Purane GitHub Pages ke A/CNAME records hata dein; repo se `CNAME` file pehle hi hata di gayi hai.)
3. Apex → www redirect Worker khud karta hai (301).
4. Cutover ke baad check: `https://www.rajsso.in/p/sso-login.html` (200, `.html` same rahe), `https://rajsso.in/` (301 → www), `/sitemap.xml`, `/api/health`.
5. **Search Console:** www property me sitemap submit karein; homepage + naye 5 pages par “Request indexing”.

> `html_handling = "none"` wrangler.toml me **hataiye mat** — isi se purane `.html` URLs bina badle chalte hain (ranking safe).

## H. OMR chalu karna
Admin → **OMR System** → “Open OMR admin” → exam banayein → shifts/series/answer key import → status `open` → “Show on home/landing” on. Public page: `/omr/`. (Optional) R2 bucket `FILES` bind karein PDF/preview ke liye — `wrangler.toml` me comment hata dein.

## Local testing
```bash
npm run build && npm test && npm run seo
npx wrangler dev          # http://localhost:8787
```
