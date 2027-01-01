// Live blog: server-rendered pages, LiveBlogPosting schema, news sitemap, admin API (D1).
const SITE = 'https://www.rajsso.in', IMG = SITE + '/assets/images/og-image.png';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const when = (t) => new Intl.DateTimeFormat('hi-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(t));
const out = (body, type = 'text/html', status = 200) => new Response(body, { status, headers: { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': status === 200 ? 'public, max-age=0, must-revalidate' : 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'SAMEORIGIN', 'Referrer-Policy': 'strict-origin-when-cross-origin' } });
let ready;
const init = (DB) => ready?.db === DB ? ready.p : (ready = { db: DB, p: DB.batch([
  DB.prepare('CREATE TABLE IF NOT EXISTS live_blogs(id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT UNIQUE, title TEXT, summary TEXT, image TEXT, status TEXT, created_at TEXT, updated_at TEXT)'),
  DB.prepare('CREATE TABLE IF NOT EXISTS live_updates(id INTEGER PRIMARY KEY AUTOINCREMENT, blog_id INTEGER, title TEXT, body TEXT, link TEXT, created_at TEXT)')]) }).p;
const all = async (DB, q, ...a) => (await DB.prepare(q).bind(...a).all()).results;
const updatesOf = (DB, id) => all(DB, 'SELECT * FROM live_updates WHERE blog_id=? ORDER BY id DESC LIMIT 200', id);

const shell = (title, desc, url, image, schema, main) => `<!doctype html><html lang="hi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><link rel="canonical" href="${url}"><meta name="robots" content="index,follow,max-image-preview:large">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${esc(image)}"><meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/rss+xml" title="RajSSO Live" href="/live/feed.xml">${schema}
<style>body{margin:0;font:16px/1.6 system-ui,sans-serif;background:#f8fafc;color:#0f172a}header,main,footer{max-width:760px;margin:auto;padding:14px 16px}a{color:#1e40af}img{width:100%;height:auto;border-radius:12px}h1{line-height:1.3;font-size:1.6rem}
.live{display:inline-block;background:#b91c1c;color:#fff;font-weight:700;border-radius:6px;padding:2px 10px}.live:before{content:"● ";animation:b 1s infinite}@keyframes b{50%{opacity:.2}}@media(prefers-reduced-motion:reduce){.live:before{animation:none}}
.u{background:#fff;border-left:4px solid #c2410c;border-radius:8px;padding:12px 14px;margin:12px 0;box-shadow:0 1px 4px #0001}.u h2{font-size:1.1rem;margin:.2em 0}time{color:#475569;font-size:.85rem}.body{white-space:pre-line}button{padding:10px 16px;border:0;border-radius:8px;background:#c2410c;color:#fff;font-weight:700}
@media(prefers-color-scheme:dark){body{background:#0b0f17;color:#e2e8f0}.u{background:#151e2c}a{color:#93c5fd}time{color:#94a3b8}}</style></head><body>
<header><a href="/"><strong>RajSSO</strong></a> · <a href="/live/">Live Updates</a></header><main>${main}</main>
<footer><p>RajSSO एक स्वतंत्र शैक्षिक पोर्टल है, सरकारी वेबसाइट नहीं। आधिकारिक सूचना संबंधित विभाग की वेबसाइट पर जांचें।</p><a href="/about.html">About</a> · <a href="/contact.html">Contact</a> · <a href="/privacy-policy.html">Privacy</a> · <a href="/disclaimer.html">Disclaimer</a></footer></body></html>`;

function blogPage(b, ups) {
  const url = `${SITE}/live/${b.slug}`, image = b.image || IMG, ended = b.status === 'ended';
  const org = { '@type': 'Organization', name: 'RajSSO', url: SITE, logo: { '@type': 'ImageObject', url: SITE + '/assets/images/logo.png' } };
  const schema = ld({ '@context': 'https://schema.org', '@type': 'LiveBlogPosting', headline: b.title.slice(0, 110), description: b.summary, url, mainEntityOfPage: url, image: [image], inLanguage: 'hi',
    datePublished: b.created_at, dateModified: b.updated_at, coverageStartTime: b.created_at, ...(ended ? { coverageEndTime: b.updated_at } : {}), author: org, publisher: org,
    liveBlogUpdate: ups.map((u) => ({ '@type': 'BlogPosting', headline: u.title.slice(0, 110), articleBody: u.body, datePublished: u.created_at, url: `${url}#u${u.id}`, author: org, image })) })
    + ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', SITE + '/'], ['Live', SITE + '/live/'], [b.title, url]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
  const list = ups.map((u) => `<article class="u" id="u${u.id}"><time datetime="${u.created_at}">${when(u.created_at)}</time><h2>${esc(u.title)}</h2><p class="body">${esc(u.body)}</p>${u.link ? `<p><a href="${esc(u.link)}" rel="noopener" target="_blank">लिंक खोलें →</a></p>` : ''}</article>`).join('') || '<p>पहला अपडेट जल्द आएगा।</p>';
  const main = `${ended ? '<strong>कवरेज समाप्त</strong>' : '<span class="live">LIVE</span>'}<h1>${esc(b.title)}</h1><p>${esc(b.summary)}</p><p><time datetime="${b.updated_at}">अंतिम अपडेट: ${when(b.updated_at)}</time></p>${b.image ? `<img src="${esc(b.image)}" alt="${esc(b.title)}" width="1200" height="675">` : ''}
<p><button id="share">शेयर करें</button></p><p id="new" role="status"></p><div id="list">${list}</div>
<script>document.getElementById('share').onclick=function(){var d={title:document.title,url:location.href};if(navigator.share)navigator.share(d).catch(function(){});else open('https://wa.me/?text='+encodeURIComponent(d.title+' '+d.url))};
${ended ? '' : `setInterval(function(){if(document.hidden)return;fetch(location.pathname,{cache:'no-store'}).then(function(r){return r.text()}).then(function(t){var n=new DOMParser().parseFromString(t,'text/html').getElementById('list'),o=document.getElementById('list');if(n&&n.innerHTML!==o.innerHTML){o.innerHTML=n.innerHTML;document.getElementById('new').textContent='🔔 नया अपडेट आ गया है'}}).catch(function(){})},30000);`}</script>`;
  return shell(b.title, b.summary, url, image, schema, main);
}

export async function handleLive(request, env, url, { getAdmin }) {
  const p = url.pathname, m = request.method;
  if (!(p === '/live' || p.startsWith('/live/') || p.startsWith('/api/live') || p === '/news-sitemap.xml' || p === '/live-sitemap.xml')) return null;
  if (!env.DB) return out('Live blog database is not configured', 'text/plain', 503);
  await init(env.DB); const DB = env.DB;

  if (p.startsWith('/api/live')) {
    const json = (d, s = 200) => out(JSON.stringify(d), 'application/json', s);
    if (!(await getAdmin(request, env))) return json({ ok: false, error: 'Unauthorized' }, 401);
    if (m === 'GET') { const id = url.searchParams.get('id'); return json({ ok: true, blogs: await all(DB, 'SELECT * FROM live_blogs ORDER BY id DESC LIMIT 50'), updates: id ? await updatesOf(DB, id) : [] }); }
    let d; try { d = await request.json(); } catch { return json({ ok: false, error: 'Invalid JSON' }, 400); }
    const s = (v, n) => String(v || '').trim().slice(0, n), now = new Date().toISOString();
    const link = s(d.link, 500), image = s(d.image, 500);
    if ((link && !/^(https:\/\/|\/(?!\/))/.test(link)) || (image && !image.startsWith('https://'))) return json({ ok: false, error: 'Link/image must start with https://' }, 400);
    if (d.action === 'create') {
      if (!s(d.title, 110) || !s(d.summary, 300)) return json({ ok: false, error: 'Title and summary required' }, 400);
      const slug = (s(d.slug, 70).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'update') + '-' + Date.now().toString(36);
      await DB.prepare("INSERT INTO live_blogs(slug,title,summary,image,status,created_at,updated_at) VALUES(?,?,?,?,'live',?,?)").bind(slug, s(d.title, 110), s(d.summary, 300), image, now, now).run();
      return json({ ok: true, slug });
    }
    if (d.action === 'update') {
      const b = await DB.prepare("SELECT id FROM live_blogs WHERE id=? AND status='live'").bind(Number(d.id)).first();
      if (!b || !s(d.title, 150) || !s(d.body, 3000)) return json({ ok: false, error: 'Choose a live blog, add heading and text' }, 400);
      await DB.prepare('INSERT INTO live_updates(blog_id,title,body,link,created_at) VALUES(?,?,?,?,?)').bind(b.id, s(d.title, 150), s(d.body, 3000), link, now).run();
      await DB.prepare('UPDATE live_blogs SET updated_at=? WHERE id=?').bind(now, b.id).run(); return json({ ok: true });
    }
    if (d.action === 'end') { await DB.prepare("UPDATE live_blogs SET status='ended', updated_at=? WHERE id=?").bind(now, Number(d.id)).run(); return json({ ok: true }); }
    if (d.action === 'delete') { await DB.prepare('DELETE FROM live_updates WHERE id=?').bind(Number(d.update_id)).run(); await DB.prepare('UPDATE live_blogs SET updated_at=? WHERE id=?').bind(now, Number(d.id)).run(); return json({ ok: true }); }
    return json({ ok: false, error: 'Unknown action' }, 400);
  }
  if (p === '/live') return new Response(null, { status: 301, headers: { Location: '/live/' } });
  const blogs = await all(DB, 'SELECT * FROM live_blogs ORDER BY updated_at DESC LIMIT 500');
  const xml = (inner, ns) => out(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"${ns}>${inner}</urlset>`, 'application/xml');
  if (p === '/live-sitemap.xml') return xml(blogs.map((b) => `<url><loc>${SITE}/live/${b.slug}</loc><lastmod>${b.updated_at}</lastmod></url>`).join(''), '');
  if (p === '/news-sitemap.xml') return xml(blogs.filter((b) => Date.now() - Date.parse(b.created_at) < 172800000).map((b) => `<url><loc>${SITE}/live/${b.slug}</loc><news:news><news:publication><news:name>RajSSO</news:name><news:language>hi</news:language></news:publication><news:publication_date>${b.created_at}</news:publication_date><news:title>${esc(b.title)}</news:title></news:news></url>`).join(''), ' xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"');
  if (p === '/live/feed.xml') return out(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>RajSSO Live</title><link>${SITE}/live/</link><description>Rajasthan SSO, admit card, result updates</description>${blogs.slice(0, 30).map((b) => `<item><title>${esc(b.title)}</title><link>${SITE}/live/${b.slug}</link><guid>${SITE}/live/${b.slug}</guid><pubDate>${new Date(b.created_at).toUTCString()}</pubDate><description>${esc(b.summary)}</description></item>`).join('')}</channel></rss>`, 'application/rss+xml');
  if (p === '/live/') return out(shell('RajSSO Live Updates: Admit Card, Result और SSO News', 'राजस्थान SSO, admit card और result से जुड़े live updates।', SITE + '/live/', IMG, '', `<h1>Live Updates</h1>${blogs.map((b) => `<article class="u">${b.status === 'live' ? '<span class="live">LIVE</span>' : ''}<h2><a href="/live/${b.slug}">${esc(b.title)}</a></h2><p>${esc(b.summary)}</p><time datetime="${b.updated_at}">${when(b.updated_at)}</time></article>`).join('') || '<p>अभी कोई live update नहीं है।</p>'}`));
  const b = blogs.find((x) => '/live/' + x.slug === p);
  return b ? out(blogPage(b, await updatesOf(DB, b.id))) : out(shell('Page not found', '', SITE + '/live/', IMG, '', '<h1>पेज नहीं मिला</h1>'), 'text/html', 404);
}
