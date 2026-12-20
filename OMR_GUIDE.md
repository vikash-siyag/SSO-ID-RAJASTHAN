# OMR system — admin guide (RAS / CET)

Student page: **/omr/** (sab exams) • **/omr/ras/** • **/omr/cet/** (exam-specific, SEO pages). Purana `/omr/app.html` ab `/omr/` par redirect hota hai.

## Naya exam 3 minute me (Admin → OMR Quick Setup)
1. **Exam details:** preset (RAS / CET / Custom) chunein → naam, date, total questions, marks per correct, negative (`1/3` ya `0.25`), option E (CET me hota hai).
   *Marks/negative apni official notice se jaanch lein — preset sirf naam aur sawal bharta hai.*
2. **Shifts & sets:** har shift ki row me sets likhein `A,B,C,D` (symbol ho to `⭐,▲,●,■`). CET ke liye 6 shifts (1–3 Dec × 2) — “Duplicate” button se tezi se.
3. **Answer keys:** har set ki key paste karein — `ABCDABCD…` (ek line) ya `1-A 2-C 3-B …`. Counter `150/150` hara hone par key poori. Subjects optional: `GK:1-30, Polity:31-60`.
4. **Exam banayein:** keys poori hon to exam turant OPEN ho jata hai aur `/omr/` par dikhta hai. Adhuri keys ho to DRAFT rehta hai.

## Student flow (/omr/, /omr/ras/, /omr/cet/)
Verify (Application No. + DOB) → **shift chunein** → **paper set chunein (series + symbol)** → bubbles (5-5 sawal) → Check & Save → result (marks, ranks, analysis, PDF). Auto-detect ab default nahi; student ke paas chhota link rehta hai “mujhe set yaad nahi”.

## Deleted & Doubtful (Admin → OMR Dashboard → 🚩 Deleted / Doubtful)
Shift chunein → question numbers likh kar Deleted / Bonus / Doubtful lagayein, har doubtful sawal ka “kyun ye answer” note likhein → Save. Student ke result me “Deleted & doubtful” button se ye page khulta hai (har set ka question number ke saath). Deleted/Bonus badalne par “Rescore” poochha jata hai.

## Exam-wise SEO page (Google me exam ke naam se aane ke liye)
Dashboard → exam card → **🔍 SEO page** → naam/slug check karke “Create & Publish” (GitHub connect chahiye). Isse `/omr/<slug>/` par us exam ka alag page banta hai (title, description, FAQ, structured data, sitemap) jisme wahi OMR tool khulta hai. RAS aur CET ke pages pehle se bane hain. Naya exam banate hi ye button daba dein, phir Search Console me us URL par “Request indexing”.

## Download (PDF / JPG)
Student ke “Result PDF/JPG” me uski bhari hui OMR sheet aur “Analysis PDF/JPG” me right/wrong ke saath OMR sheet aati hai — A4 par 6 columns × 25 rows (5-5 ke block), RajSSO logo aur naam ke saath; application number/DOB nahi hota.

## Community buttons
Exam-wise: Dashboard → 🔗 Buttons (WhatsApp / Telegram / YouTube…) — result ke neeche aur save ke baad dikhte hain. Site-wide footer buttons: Settings → Footer buttons.

## Result ke waqt ka kaam (Admin → OMR Dashboard)
| Kaam | Kahan |
|---|---|
| Exam open/close | Dashboard → Status dropdown |
| Home par dikhana/chhupana | Dashboard → checkbox |
| Board ne **final key** badli | Manage / answer key → series → key import (naya CSV) → Dashboard → **Rescore** (sab students ka score apne-aap naya) |
| Kisi sawal ko bonus/cancel | Advanced admin → series → question status |
| CET shift-normalization | Advanced admin → Normalization (preview → apply; revert possible) |
| Sab submissions ka Excel/CSV | Dashboard → Export CSV |
| Ganda/duplicate data | Advanced admin → Duplicates, Audit log |

## Verification (student ki application number kaise check ho)
- **Auto (default):** Application No. + DOB se seedhe entry. Official check nahi hota — koi bhi kisi ka number daal sakta hai (pehle jisne daala uska hi chalta hai).
- **Manual:** admin approve karta hai (verification queue).
- **Official portal captcha (best):** Advanced admin → exam → Verification → *Portal* — official portal ka form/captcha student khud bharta hai (jaise rjexamresults). Iske liye portal form ke field-names admin me bharne hote hain; “trial” button asli jawab dikhata hai. RSSB/RPSC portal par captcha + JS hota hai, isliye field-names khud browser “Inspect” se dekhne honge.

## Privacy / safety
- Application number aur DOB sirf HMAC-hash ke roop me save hote hain; leaderboard me naam masked.
- Same application number se ek hi account; edits ki limit exam-wise (default 3).
- Secrets (`OMR_HASH_SECRET`) kabhi badalna nahi — warna purane verified students match nahi honge.
