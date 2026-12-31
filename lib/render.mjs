// Page renderer (isomorphic). One function turns a content JSON "page" into a complete, SEO-ready HTML document.
import { esc, abs, stripTags, wordCount, hiDate, isoDate } from './util.mjs';
import { normalizeLinks, hardenAnchors, addHeadingIds, autoLink, relatedPages } from './links.mjs';
import { breadcrumbTrail, headHtml } from './seo.mjs';

const readMins = (html) => Math.max(2, Math.round(wordCount(html) / 180));

function topbar(page, ctx) {
  const { site, nav } = ctx;
  const badge = page.tickerBadge || site.tickerBadge || 'ताज़ा अपडेट';
  const text = page.ticker || site.ticker;
  return `<div class="gov-top-bar"><div class="container"><div class="ticker-wrap"><span class="ticker-badge">${esc(badge)}</span><div class="ticker-content">${esc(text)}</div></div><ul class="top-bar-links">${(nav.topbar || []).map((l) => `<li><a href="${esc(l.href)}"${l.external ? ' target="_blank" rel="noopener"' : ''}>${esc(l.label)}</a></li>`).join('')}</ul></div></div>`;
}

function header(page, ctx) {
  const { site, nav } = ctx;
  const links = (nav.header || []).map((l) => `<li><a href="${esc(l.href)}"${page.url === l.href ? ' class="active" aria-current="page"' : ''}>${esc(l.label)}</a></li>`).join('');
  return `<header class="site-header"><div class="container header-inner"><a href="/" class="brand-link" title="${esc(site.name)} - ${esc(site.tagline)}"><img src="/assets/images/rajsso-logo.svg" alt="${esc(site.name)} logo" width="42" height="42"><div><div class="brand-title">Raj<span>SSO</span></div><div class="brand-tagline">${esc(site.tagline)}</div></div></a><nav class="main-nav" id="mainNav" aria-label="मुख्य नेविगेशन"><ul class="nav-links">${links}</ul></nav><div class="header-actions"><button class="theme-toggle-btn" id="themeToggle" type="button" aria-label="डार्क / लाइट मोड बदलें">🌙</button><a href="${esc(site.officialLogin)}" target="_blank" rel="noopener" class="btn btn-primary btn-sm">SSO लॉगिन ↗</a><button class="mobile-menu-toggle" id="mobileMenuToggle" type="button" aria-label="मेन्यू खोलें" aria-expanded="false" aria-controls="mainNav"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button></div></div></header>`;
}

function footer(page, ctx) {
  const { site, nav } = ctx;
  const col = (c) => `<div class="footer-col"><h2 class="footer-h">${esc(c.title)}</h2><ul class="footer-links">${c.links.map((l) => `<li><a href="${esc(l.href)}">${esc(l.label)}</a></li>`).join('')}</ul></div>`;
  return `<footer class="site-footer"><div class="container footer-grid"><div class="footer-brand"><div class="brand-link"><img src="/assets/images/rajsso-logo.svg" alt="" width="36" height="36"><div class="brand-title" style="color:#fff">Raj<span>SSO</span></div></div><p>${esc(site.footerAbout)}</p></div>${(nav.footer || []).map(col).join('')}<div class="footer-col"><h2 class="footer-h">वैधानिक अस्वीकरण</h2><div class="disclaimer-box"><strong>Disclaimer:</strong> ${esc(site.disclaimerShort)}</div></div></div><div class="container footer-bottom"><div>© ${new Date().getFullYear()} ${esc(site.name)} • स्वतंत्र शैक्षिक पोर्टल</div><div><a href="/privacy-policy.html">Privacy Policy</a> | <a href="/disclaimer.html">Disclaimer</a> | <a href="/sitemap.xml">Sitemap</a></div></div></footer>`;
}

function breadcrumbs(trail) {
  if (trail.length < 2) return '';
  return `<nav class="breadcrumbs" aria-label="breadcrumb"><ol>${trail.map((t, i) => (i === trail.length - 1 ? `<li aria-current="page"><span>${esc(t.name)}</span></li>` : `<li><a href="${esc(t.url)}">${esc(t.name)}</a></li>`)).join('')}</ol></nav>`;
}

function faqHtml(faq, heading = 'अक्सर पूछे जाने वाले प्रश्न (FAQ)') {
  if (!faq?.length) return '';
  return `<section class="faq-block" id="faq"><h2>${esc(heading)}</h2>${faq.map((f, i) => `<details class="faq-item"${i === 0 ? ' open' : ''}><summary class="faq-question"><span>${esc(stripTags(f.q))}</span></summary><div class="faq-answer"><p>${f.a}</p></div></details>`).join('')}</section>`;
}

function tocHtml(headings, title = 'विषय सूची (Table of Contents)') {
  if (headings.length < 3) return '';
  return `<nav class="table-of-contents" aria-label="${esc(title)}"><div class="toc-title">${esc(title)}</div><ol class="toc-list">${headings.map((h) => `<li${h.level === 3 ? ' class="toc-sub"' : ''}><a href="#${esc(h.id)}">${esc(h.text)}</a></li>`).join('')}</ol></nav>`;
}

function relatedHtml(items, heading = 'ये गाइड भी पढ़ें') {
  if (!items.length) return '';
  return `<section class="related-section" aria-labelledby="related-h"><h2 id="related-h">${esc(heading)}</h2><ul class="related-grid">${items.map((q) => `<li><a class="related-card" href="${esc(q.url)}"><span class="related-ico" aria-hidden="true">${esc(q.icon || '📄')}</span><span class="related-t">${esc(q.h1 && q.h1.length < 90 ? q.h1 : q.title)}</span><span class="related-d">${esc((q.description || '').slice(0, 110))}…</span></a></li>`).join('')}</ul></section>`;
}

function sidebar(page, ctx) {
  const { site, nav } = ctx;
  const quick = (nav.quick || []).filter((l) => l.href !== page.url).map((l) => `<li><a href="${esc(l.href)}"><span>${esc(l.label)}</span> <span aria-hidden="true">→</span></a></li>`).join('');
  const omr = site.features?.omr && page.url !== '/omr/' ? `<div class="sidebar-widget omr-promo"><div class="widget-title">🧾 OMR Answer Key चेक</div><p>अपना OMR/उत्तर मिलाएं, अनुमानित स्कोर और रैंक तुरंत देखें।</p><a class="btn btn-primary btn-sm" href="/omr/">OMR चेकर खोलें →</a></div>` : '';
  return `<aside class="guide-sidebar" aria-label="साइडबार"><div class="sidebar-widget"><div class="widget-title">त्वरित लिंक्स</div><ul class="quick-links-list">${quick}</ul></div>${omr}<div class="helpline-box"><div class="helpline-h">SSO हेल्पलाइन</div><p>लॉगिन / पासवर्ड समस्या हेतु कॉल करें</p><a class="helpline-number" href="tel:${esc(site.helpline.replace(/[^0-9+]/g, ''))}">${esc(site.helpline)}</a><p class="helpline-mail">${esc(site.helpdeskEmail)}</p></div></aside>`;
}

const ver = (ctx, p) => (ctx.assets.ver && ctx.assets.ver[p] ? `${p}?v=${ctx.assets.ver[p]}` : p);
function scripts(ctx, assets, page) {
  const { site } = ctx;
  return `${(page.extraJs || []).map((p) => `<script src="${ver(ctx, p)}" defer></script>`).join('\n')}<script src="${assets.js}" defer></script>
<script>window.addEventListener('load',function(){var go=function(){${site.ga ? `var s=document.createElement('script');s.async=1;s.src='https://www.googletagmanager.com/gtag/js?id=${site.ga}';document.head.appendChild(s);window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments)};gtag('js',new Date());gtag('config','${site.ga}');` : ''}${site.adsenseEnabled && site.adsense ? `var a=document.createElement('script');a.async=1;a.crossOrigin='anonymous';a.src='https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${site.adsense}';document.head.appendChild(a);` : ''}};('requestIdleCallback' in window)?requestIdleCallback(go,{timeout:3000}):setTimeout(go,1500)});</script>`;
}

function shell(page, ctx, assets, trail, main) {
  return `<!DOCTYPE html>
<html lang="hi" data-theme="light">
<head>
${headHtml(page, ctx, trail, assets)}
${(page.extraCss || []).map((p) => `<link rel="stylesheet" href="${ver(ctx, p)}">`).join('\n')}
</head>
<body>
<a class="skip-link" href="#main">मुख्य सामग्री पर जाएं</a>
${topbar(page, ctx)}
${header(page, ctx)}
${main}
${footer(page, ctx)}
${scripts(ctx, assets, page)}
</body>
</html>
`;
}

function prepareBody(page, ctx, levels) {
  let body = normalizeLinks(page.body || '', page.url, ctx.redirects);
  body = hardenAnchors(body);
  let linked = { html: body, added: [] };
  if (page.autoLink !== false) linked = autoLink(body, page.url, ctx.linkRules || [], { max: page.type === 'home' ? 10 : 6 });
  const { html, headings } = addHeadingIds(linked.html, levels);
  return { html, headings, added: linked.added };
}

export function renderPage(page, ctx) {
  const assets = ctx.assets;
  const trail = breadcrumbTrail(page, ctx);
  if (page.type === 'app') return renderApp(page, ctx, trail);
  let main = '', meta = {};
  if (page.type === 'home') main = homeMain(page, ctx, meta);
  else if (page.type === 'error') main = `<main id="main" class="container error-page"><h1>${esc(page.h1)}</h1>${page.body}<p><a class="btn btn-primary" href="/">होम पेज पर जाएं</a></p></main>`;
  else main = articleMain(page, ctx, trail, meta);
  const html = shell(page, ctx, assets, trail, main);
  return { html, trail, ...meta };
}

function articleMain(page, ctx, trail, meta) {
  const { site } = ctx;
  const { html: body, headings, added } = prepareBody(page, ctx, [2]);
  meta.autoLinks = added; meta.headings = headings;
  const showMeta = page.type === 'article' || page.type === 'guide';
  const rel = showMeta ? relatedPages(page, ctx.pages.filter((p) => p.status !== 'draft'), 6) : [];
  const spokes = page.hub ? ctx.pages.filter((p) => p.cluster === page.cluster && p.url !== page.url && p.status !== 'draft' && ['article', 'guide', 'tool'].includes(p.type)) : [];
  const spokesHtml = spokes.length ? `<section class="spoke-section"><h2>इस विषय की सभी गाइड</h2><ul class="spoke-list">${spokes.map((q) => `<li><a href="${esc(q.url)}">${esc(q.h1 && q.h1.length < 100 ? q.h1 : q.title)}</a></li>`).join('')}</ul></section>` : '';
  const s = ctx.site;
  const facts = (page.type === 'article' || page.type === 'guide') ? `<table class="key-facts"><caption>मुख्य जानकारी</caption><tbody><tr><th scope="row">आधिकारिक पोर्टल</th><td><a href="${esc(s.officialUrl)}" rel="noopener">sso.rajasthan.gov.in</a></td></tr><tr><th scope="row">हेल्पलाइन</th><td><a href="tel:${esc(s.helpline.replace(/-/g, ''))}">${esc(s.helpline)}</a></td></tr><tr><th scope="row">ईमेल</th><td>${esc(s.helpdeskEmail)}</td></tr></tbody></table>` : '';
  const summary = page.summary ? `<div class="callout callout-info answer-box"><div aria-hidden="true">⚡</div><div><strong>सीधा जवाब:</strong> ${page.summary}</div></div>` : '';
  const cta = page.cta === false ? '' : `<div class="cta-box"><a href="${esc(page.ctaHref || site.officialLogin)}" target="_blank" rel="noopener" class="btn btn-primary btn-lg">${esc(page.ctaLabel || '⚡ आधिकारिक SSO Login ↗')}</a><p>केवल आधिकारिक पोर्टल <strong>sso.rajasthan.gov.in</strong> पर ही ID-पासवर्ड डालें।</p></div>`;
  const metaRow = showMeta ? `<div class="article-meta"><span>✍️ <strong>${esc(page.author || site.author)}</strong></span><span>📅 अपडेट: <time datetime="${isoDate(page.dateModified || page.datePublished)}"><strong>${hiDate(page.dateModified || page.datePublished)}</strong></time></span><span>⏱️ ${readMins(page.body)} मिनट का पाठ</span></div>` : '';
  const note = showMeta ? `<p class="indep-note">नोट: यह एक स्वतंत्र गाइड है, राजस्थान सरकार से संबद्ध नहीं। आधिकारिक पोर्टल: <a href="${esc(site.officialUrl)}" target="_blank" rel="noopener">sso.rajasthan.gov.in</a></p>` : '';
  const hasSide = page.sidebar !== false && page.type !== 'legal';
  return `<main id="main" class="guide-content-section"><div class="container content-layout${hasSide ? '' : ' no-sidebar'}"><article class="guide-article${page.type === 'tool' ? ' tool-page' : ''}">${breadcrumbs(trail)}<h1>${esc(page.h1 || page.title)}</h1>${metaRow}${summary}${facts}${showMeta ? tocHtml(headings) : ''}<div class="article-body">${body}</div>${page.type === 'article' || page.type === 'guide' ? cta : ''}${faqHtml(page.faq)}${spokesHtml}${relatedHtml(rel)}${note}</article>${hasSide ? sidebar(page, ctx) : ''}</div></main>`;
}

function homeMain(page, ctx, meta) {
  const { site } = ctx; const h = page.home;
  const { html: guide, headings, added } = prepareBody(page, ctx, [2, 3]);
  meta.autoLinks = added; meta.headings = headings;
  const featured = (page.featured || []).map((u) => ctx.pages.find((p) => p.url === u)).filter(Boolean);
  const latest = [...ctx.pages].filter((p) => ['article', 'guide', 'tool'].includes(p.type) && p.status !== 'draft').sort((a, b) => (b.dateModified || '').localeCompare(a.dateModified || '')).slice(0, 6);
  const card = (p, i) => `<article class="article-card"><div class="article-thumb-wrapper" style="background:${['linear-gradient(135deg,#0f2942,#1e3a8a)', 'linear-gradient(135deg,#ea580c,#b45309)', 'linear-gradient(135deg,#047857,#065f46)', 'linear-gradient(135deg,#7c3aed,#5b21b6)', 'linear-gradient(135deg,#0369a1,#075985)', 'linear-gradient(135deg,#be123c,#9f1239)'][i % 6]}"><div class="article-thumb-pattern"></div>${p.badge ? `<span class="article-thumb-badge">${esc(p.badge)}</span>` : ''}<div><div class="article-thumb-icon" aria-hidden="true">${esc(p.icon || '📄')}</div></div></div><div class="article-content"><div class="article-meta"><span>📅 ${hiDate(p.dateModified)}</span><span>⏱️ ${readMins(p.body)} मिनट</span></div><h3 class="article-title"><a href="${esc(p.url)}">${esc(p.h1 && p.h1.length < 100 ? p.h1 : p.title)}</a></h3><p class="article-excerpt">${esc(p.description)}</p><div class="article-footer"><a href="${esc(p.url)}" class="btn btn-outline btn-sm" aria-label="${esc(p.title)} पूरा पढ़ें">पूरा पढ़ें →</a></div></div></article>`;
  const services = (h.services || []).map((s) => `<div class="service-card" data-category="${esc(s.cat)}"><div class="service-card-top"><div class="service-icon-box" aria-hidden="true">${esc(s.icon)}</div><span class="service-category-badge">${esc(s.badge)}</span></div><h3 class="service-title">${esc(s.title)}</h3><div class="service-hindi-title">${esc(s.hi)}</div><p class="service-desc">${esc(s.desc)}</p>${s.href ? `<a href="${esc(s.href.startsWith('http') ? s.href : '/' + s.href.replace(/^\//, ''))}" class="service-link">${esc(s.cta)}</a>` : ''}</div>`).join('');
  const portal = (h.portal || []).map((a) => `<a href="${esc(a.href)}" ${/^https?:/.test(a.href) ? 'target="_blank" rel="noopener"' : ''} class="portal-btn ${a.primary ? 'portal-btn-primary' : 'portal-btn-secondary'}"><span class="portal-btn-icon" aria-hidden="true">${esc(a.icon)}</span><span class="portal-btn-label">${esc(a.label)}</span><span class="portal-btn-sub">${esc(a.sub)}</span></a>`).join('');
  const omr = site.features?.omr ? `<section class="omr-band"><div class="container omr-band-inner"><div><span class="section-tag">नया फीचर</span><h2>OMR Answer Key चेकर &amp; रिजल्ट प्रेडिक्शन</h2><p>परीक्षा के बाद अपना उत्तर मिलाएं — सेट अपने-आप पहचाना जाएगा, अनुमानित स्कोर, सब्जेक्ट-वाइज़ विश्लेषण और रैंक तुरंत।</p></div><a class="btn btn-lg btn-light" href="/omr/">OMR चेकर खोलें →</a></div></section>` : '';
  return `<main id="main"><section class="hero-section"><div class="container hero-grid"><div class="hero-content"><div class="verified-pill"><span aria-hidden="true">✓</span> ${esc(h.pill)}</div><h1 class="hero-title">${h.h1Html}</h1><p class="hero-subtitle">${esc(h.subtitle)}</p><div class="hero-actions"><a href="${esc(site.officialLogin)}" target="_blank" rel="noopener" class="btn btn-primary btn-lg">⚡ SSO Login पोर्टल ↗</a><a href="/2026/02/sso-id-kaise-banaye-2026.html" class="btn btn-outline btn-lg">📖 नया रजिस्ट्रेशन गाइड पढ़ें</a></div><div class="quick-stats-row">${(h.stats || []).map((s) => `<div class="stat-item"><span class="stat-number">${esc(s.n)}</span><span class="stat-label">${esc(s.l)}</span></div>`).join('')}</div></div><div class="portal-card"><div class="portal-card-header"><h2 class="portal-card-title">${esc(h.portalTitle)}</h2><p class="portal-card-desc">${esc(h.portalDesc)}</p></div><div class="direct-buttons-grid">${portal}</div></div></div></section>
<section class="tool-section"><div class="container"><div class="tool-card"><div class="tool-header"><span class="section-tag">ऑनलाइन टूल</span><h2>SSO ID फॉर्मेट चेकर</h2><p>अपनी SSO ID में कोई गलत अक्षर/स्पेस तो नहीं — यह सिर्फ सामान्य फॉर्मेट जांच है। ID की असली मान्यता केवल आधिकारिक पोर्टल पर होती है।</p></div><div class="tool-input-group"><label for="ssoCheckInput" class="sr-only">SSO ID दर्ज करें</label><input type="text" id="ssoCheckInput" class="tool-input" placeholder="उदाहरण: rahul.sharma99" autocomplete="off"><button id="checkSsoBtn" type="button" class="btn btn-primary">जांचें</button></div><div id="ssoCheckResult" class="tool-result" role="status" aria-live="polite"></div></div><div class="tool-card omr-promo"><div class="tool-header"><span class="section-tag">नया ऑनलाइन टूल</span><h2>OMR Answer Key चेकर</h2><p>RAS Pre और CET के अपने उत्तर मिलाएं — अनुमानित अंक, निगेटिव मार्किंग और लाइव रैंक एक मिनट में।</p></div><div class="omr-promo-btns"><a class="btn btn-primary" href="/omr/ras/">RAS Pre OMR चेक</a><a class="btn btn-primary" href="/omr/cet/">CET OMR चेक</a><a class="omr-promo-all" href="/omr/">सभी परीक्षाएं →</a></div></div></div></section>
<section class="articles-section" id="articles"><div class="container"><div class="section-head"><span class="section-tag">नवीनतम लेख एवं मार्गदर्शन</span><h2>राजस्थान SSO की जरूरी गाइड (2026)</h2><p>लॉगिन, रजिस्ट्रेशन, पासवर्ड रीसेट, भर्ती पोर्टल और एडमिट कार्ड की चरणबद्ध जानकारी।</p></div><div class="articles-grid">${featured.map(card).join('')}</div></div></section>
${omr}
<section class="services-section" id="services"><div class="container"><div class="section-head"><span class="section-tag">सेवा निर्देशिका</span><h2>राजस्थान SSO से मिलने वाली मुख्य सेवाएं</h2><p>अपनी जरूरत की सेवा चुनें और सीधे संबंधित गाइड/पोर्टल पर पहुंचें।</p></div><div class="services-filter-bar" role="group" aria-label="सेवा फ़िल्टर"><button class="filter-btn active" data-filter="all" type="button">सभी सेवाएं</button><button class="filter-btn" data-filter="recruitment" type="button">भर्ती & परीक्षाएं</button><button class="filter-btn" data-filter="citizen" type="button">नागरिक सेवाएं</button><button class="filter-btn" data-filter="business" type="button">उद्योग एवं व्यापार</button><button class="filter-btn" data-filter="employee" type="button">राजकीय कर्मचारी</button></div><div class="services-grid" id="servicesGrid">${services}</div></div></section>
<section class="guide-content-section"><div class="container content-layout"><article class="guide-article">${tocHtml(headings.filter((x) => x.level === 3 || x.level === 2), 'विषय सूची (Table of Contents)')}<div class="article-body">${guide}</div></article>${sidebar(page, ctx)}</div></section>
<section class="articles-section" id="latest"><div class="container"><div class="section-head"><h2>ताज़ा अपडेटेड गाइड</h2></div><div class="articles-grid">${latest.map(card).join('')}</div></div></section>
<section class="faq-section"><div class="container faq-container">${faqHtml(page.faq, 'राजस्थान SSO से संबंधित अक्सर पूछे जाने वाले प्रश्न (FAQ)')}</div></section></main>`;
}

// ---------------------------------------------------------------------------------------------
// Full-screen tool page (OMR checker): own header, the app (hydrated by /assets/omr.js), SEO text below, footer buttons.
function renderApp(page, ctx, trail) {
  const { site } = ctx; const assets = ctx.assets;
  const { html: body, headings } = prepareBody(page, ctx, [2]);
  const rel = relatedPages(page, ctx.pages.filter((p) => p.status !== 'draft'), 6);
  const url = abs(site, page.url);
  const wa = `https://wa.me/?text=${encodeURIComponent((page.appTitle || page.h1) + ' – ' + url)}`;
  const btn = (b) => `<a class="of-btn of-${esc(b.kind || 'link')}" href="${esc(b.url)}" target="_blank" rel="noopener"><span class="of-ico" aria-hidden="true">${{ whatsapp: '💬', telegram: '✈️', youtube: '▶️', instagram: '📷' }[b.kind] || '🔗'}</span><span><b>${esc(b.label)}</b>${b.sub ? `<small>${esc(b.sub)}</small>` : ''}</span></a>`;
  const community = (site.community || []).map(btn).join('');
  const tools = (ctx.pages || []).filter((p) => p.cluster === 'omr' && p.url !== page.url && p.status !== 'draft').map((p) => `<a class="of-chip" href="${esc(p.url)}">${esc(p.crumb || p.title)}</a>`).join('');
  const main = `<div id="omr-app" class="omr o-app"${page.exam ? ` data-exam="${esc(page.exam)}"` : ''}>
<header class="o-hd"><a class="o-logo" href="/" aria-label="RajSSO – होम पर जाएं">R</a><div class="o-ttl"><h1>${esc(page.appTitle || page.h1)}</h1><span class="o-sub">${esc(page.appSub || 'RajSSO · उत्तर भरें, अंक व रैंक देखें')}</span></div>
<div class="o-hr"><button class="o-out" id="omr-out" type="button" style="display:none">Sign out</button></div>
<div class="o-hr2"><span class="o-livepill"><i></i><span>Live data</span></span><div id="livep" class="o-sheets"></div><div class="o-lang" id="omr-lang" role="group" aria-label="Language"><button type="button" data-l="en">English</button><button type="button" data-l="hi">हिन्दी</button></div></div></header>
<main id="omr-v" class="o-main" aria-live="polite"><p class="muted">Loading…</p><noscript><p class="err">इस टूल के लिए JavaScript चालू करना जरूरी है।</p></noscript></main>
</div>
<section class="o-about"><div class="o-about-in">${breadcrumbs(trail)}<div class="article-body">${body}</div>${faqHtml(page.faq)}${relatedHtml(rel)}</div></section>
<footer class="o-foot"><div class="o-foot-in"><a class="of-back" href="/">← Back to RajSSO <small>SSO · भर्ती गाइड</small></a><a class="of-btn of-whatsapp" href="${esc(wa)}" target="_blank" rel="noopener"><span class="of-ico" aria-hidden="true">💬</span><span><b>Share on WhatsApp</b><small>दोस्तों को भेजें</small></span></a>${community}<div class="of-chips">${tools}<a class="of-chip" href="/sso-id-helpdesk-number.html">SSO हेल्पडेस्क</a></div><p class="of-note">Unofficial answer check — only the recruiting board publishes the official result. यह अनौपचारिक जाँच है।<br><a href="/privacy-policy.html">Privacy</a> · <a href="/disclaimer.html">Disclaimer</a> · <a href="/contact.html">Contact</a></p></div></footer>`;
  const html = `<!DOCTYPE html>
<html lang="hi" data-theme="light">
<head>
${headHtml(page, ctx, trail, assets)}
${(page.extraCss || []).map((p) => `<link rel="stylesheet" href="${ver(ctx, p)}">`).join('\n')}
</head>
<body class="omr-page">
${main}
${scripts(ctx, assets, page)}
</body>
</html>
`;
  return { html, trail, headings, autoLinks: [] };
}
