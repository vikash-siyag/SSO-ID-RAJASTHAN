# rajsso.in — Search Console + Keyword Planner analysis (data till 8 Dec 2026)

## 1. Kya hua? (Search Console, 60 din ka data)
| Metric | Value |
|---|---|
| Total clicks / impressions | **14,450 / 158,586** |
| Homepage (`/`) ka hissa | **14,338 clicks (99%)** — baaki 14 pages se almost zero traffic |
| Main query | "sso id login rajasthan 2026": 141,569 impressions, 11,650 clicks, avg position **5.6** |
| Rising query | "sso id 2026": 7d me 7,850 impressions, position **3.2** (3m: 4.0) |

**Ranking drop ki asli wajah (important):**
- 21–26 Nov ko demand ka bada spike aaya (26 Nov: 44,834 impressions, 3,019 clicks). 27 Nov se impressions 920 → 99 tak gir gaye.
- Is dauran **position 4.5–7 par stable rahi** (kuch din 2.7–3.4). Yaani zyada tar “ranking loss” nahi, **search-demand ka normal ho jana** tha. Sirf 5 Dec ko position 12.7 gayi (sirf 99 impressions, noise).
- Asli kamzori: **site ek hi keyword aur ek hi page (homepage) par tiki hai.** Year-wale query (“…2026”) ke bharose traffic hai; 2027 me yahi gir jayega.

**Head keywords par site rank hi nahi karti (sabse bada mauka):**
| Query | Avg position |
|---|---|
| sso id | 117 |
| ssoid | 107 |
| sso rajasthan | 35.6 → 55 (7d) |
| sso rajasthan gov in | 40 |
| rajasthan sso | 46.5 → 56 |
| sso | 44 |
| sso id login | 17.7 |
| rajsso (brand) | 9.0 → 14 (7d) |

## 2. Technical SEO problems jo mile
1. **7 pages ko 0 impressions** — do duplicate pages (identical content): `blog/how-to-create-sso-id.html` = `2026/02/sso-id-kaise-banaye-2026.html`, `blog/forgot-sso-id-password-reset.html` = `p/sso-forget-id.html`. → 301 redirect kiye.
2. **Orphan/weak internal links**: kai pages par 0–1 inbound link, CET admit-card page par koi nahi. → hub-and-spoke + auto contextual links (ab har page par ≥ 3 inbound).
3. **Duplicate host**: `rajsso.in/` aur `www.rajsso.in/` dono impressions le rahe the (1,973 impr alag). → Worker me apex → www 301.
4. **Purane Blogger `?m=1` URLs** Google me the (`/p/sso-login.html?m=1`). → Worker me strip + 301.
5. **Thin pages** (~300–450 words) aur FAQ/summary blocks missing → depth + FAQ + “seedha jawab” boxes add.
6. Sitemap me 14 URL, lastmod purana; homepage description me purani date. → auto sitemap + lastmod.
7. Homepage FAQ me galat (Urdu) akshar “کے”; SSO ID checker jo “official rules” ka jhootha daava karta tha; contact form jo kuch bhejta hi nahi tha (sirf “saved” dikhata tha). → teeno fix.

## 3. Keyword Planner (532 keywords)
- **201 relevant** (Rajasthan SSO intent) → 11 clusters me map; **331 excluded** (Okta/Azure/JPM/Mahindra/Udemy… enterprise SSO).
- Har cluster ka **ek target page** (cannibalization se bachne ke liye): `content/keywords.json` + Admin → Keywords & Rankings.

| Cluster | Target page | Naya? |
|---|---|---|
| brand + "rajasthan sso login" (49 kw) | `/` | existing |
| generic "sso login / sso id login" (82 kw) | `/p/sso-login.html` | existing, rewrite |
| sso.rajasthan.gov.in (16 kw) | `/sso-rajasthan-gov-in.html` | **NEW** |
| registration (29 kw) | `/2026/02/sso-id-kaise-banaye-2026.html` | existing, rewrite |
| helpdesk / customer care (6 kw) | `/sso-id-helpdesk-number.html` | **NEW** |
| employee / SIPF (4 kw) | `/sso-id-employee-login.html` | **NEW** |
| JDA (1 kw, 5K) | `/jda-sso-login.html` | **NEW** |
| e-Mitra / near me (5 kw) | `/blog/emitra-sso-login-services.html` | existing |
| single sign on / kya hai (7 kw) | `/blog/rajasthan-sso-kya-hai.html` | existing |
| forgot password | `/p/sso-forget-id.html` | existing |
| OMR / answer key | `/omr/` | **NEW tool** |

## 4. Honest expectation (#1 kaise milega)
- **Koi bhi #1 ki guarantee nahi de sakta.** "sso rajasthan gov in login", "sso id login" jaise **navigational** queries par official portal (`sso.rajasthan.gov.in`) hamesha #1 par rahega. Realistic target: in par **top 3–5**.
- **#1 ke realistic mauke:** "sso id 2026", "sso id new update 2026", "sso id kaise banaye", "rajsso" (brand), "rajsso.gov.in login", "sso id helpdesk number", "forgot sso id password rajasthan", "sso id employee login", "jda sso login" jaise informational/long-tail queries.
- Head terms (sso id / sso rajasthan) par upar aane me **2–4 mahine + backlinks + brand mentions** lagenge; code se sirf neev banti hai.
- **Next steps (code se bahar):** (1) Search Console me sitemap submit + naye pages “Request indexing”; (2) 5–10 quality backlinks (education/jobs blogs, YouTube description, Telegram/WhatsApp channels); (3) har 2–3 din me ek naya update/guide (Admin se); (4) 2027 aate hi year-update (`2027`) pages refresh; (5) 14 din baad Admin → Keywords → “Compare periods” se ranking check.
