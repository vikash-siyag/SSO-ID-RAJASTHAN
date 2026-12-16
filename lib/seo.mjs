// <head> meta + JSON-LD builders (isomorphic).
import { esc, abs, jsonLdSafe, stripTags, isoDate } from './util.mjs';

export function breadcrumbTrail(page, ctx) {
  const trail = [{ name: 'होम', url: '/' }];
  if (page.url === '/') return trail;
  const hub = ctx.pages.find((p) => p.hub && p.cluster === page.cluster && p.url !== page.url && p.status !== 'draft');
  if (hub && page.type !== 'legal' && page.type !== 'page') trail.push({ name: hub.crumb || hub.h1 || hub.title, url: hub.url });
  trail.push({ name: page.crumb || page.h1 || page.title, url: page.url });
  return trail;
}

export function jsonLd(page, ctx, trail) {
  const { site } = ctx; const url = abs(site, page.url);
  const orgId = abs(site, '/#organization'), siteId = abs(site, '/#website');
  const graph = [
    { '@type': 'Organization', '@id': orgId, name: site.name, url: abs(site, '/'), logo: { '@type': 'ImageObject', url: abs(site, site.logo || '/assets/images/logo.png'), width: 192, height: 192 }, description: site.description, ...(site.social?.length ? { sameAs: site.social } : {}) },
    { '@type': 'WebSite', '@id': siteId, url: abs(site, '/'), name: site.name, alternateName: site.alternateNames || [], description: site.description, inLanguage: ['hi-IN', 'en-IN'], publisher: { '@id': orgId } },
  ];
  const image = abs(site, page.image || site.ogImage);
  const base = { '@id': url + '#webpage', url, name: page.title, description: page.description, inLanguage: 'hi-IN', isPartOf: { '@id': siteId }, primaryImageOfPage: { '@type': 'ImageObject', url: image }, breadcrumb: { '@id': url + '#breadcrumb' }, datePublished: isoDate(page.datePublished), dateModified: isoDate(page.dateModified || page.datePublished) };
  if (page.type === 'home') graph.push({ '@type': 'WebPage', ...base, about: { '@type': 'Thing', name: 'Rajasthan Single Sign-On (SSO ID)', sameAs: site.officialUrl } });
  else if (page.type === 'article' || page.type === 'guide') {
    graph.push({ '@type': 'WebPage', ...base });
    graph.push({ '@type': 'Article', '@id': url + '#article', headline: (page.h1 || page.title).slice(0, 110), description: page.description, image: [image], datePublished: isoDate(page.datePublished), dateModified: isoDate(page.dateModified || page.datePublished), author: { '@type': 'Organization', name: page.author || site.author, url: abs(site, '/about.html') }, publisher: { '@id': orgId }, mainEntityOfPage: { '@id': url + '#webpage' }, inLanguage: 'hi-IN', keywords: (page.keywords || []).join(', '), isAccessibleForFree: true });
  } else if (page.type === 'tool' || page.type === 'app') {
    graph.push({ '@type': 'WebPage', ...base });
    graph.push({ '@type': 'WebApplication', name: page.h1 || page.title, url, applicationCategory: 'EducationalApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript', inLanguage: 'hi-IN', offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' }, publisher: { '@id': orgId } });
  } else {
    const t = page.url === '/about.html' ? 'AboutPage' : page.url === '/contact.html' ? 'ContactPage' : 'WebPage';
    graph.push({ '@type': t, ...base });
  }
  graph.push({ '@type': 'BreadcrumbList', '@id': url + '#breadcrumb', itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: abs(site, t.url) })) });
  if (page.faq?.length) graph.push({ '@type': 'FAQPage', '@id': url + '#faq', mainEntity: page.faq.map((f) => ({ '@type': 'Question', name: stripTags(f.q), acceptedAnswer: { '@type': 'Answer', text: stripTags(f.a) } })) });
  return { '@context': 'https://schema.org', '@graph': graph };
}

export function headHtml(page, ctx, trail, assets) {
  const { site } = ctx; const url = abs(site, page.url);
  const robots = page.noindex ? 'noindex, follow' : 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1';
  const img = abs(site, page.image || site.ogImage);
  const isArticle = page.type === 'article' || page.type === 'guide';
  const ogTitle = page.ogTitle || page.title;
  const ld = jsonLdSafe(jsonLd(page, ctx, trail));
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.description)}">
<meta name="robots" content="${robots}">
<link rel="canonical" href="${esc(url)}">
<link rel="alternate" hreflang="hi-IN" href="${esc(url)}">
<link rel="alternate" hreflang="x-default" href="${esc(url)}">
<meta name="author" content="${esc(page.author || site.author)}">
<meta name="theme-color" content="${esc(site.themeColor)}">
${site.verification?.google ? `<meta name="google-site-verification" content="${esc(site.verification.google)}">\n` : ''}${site.verification?.bing ? `<meta name="msvalidate.01" content="${esc(site.verification.bing)}">\n` : ''}<meta property="og:type" content="${isArticle ? 'article' : 'website'}">
<meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:locale" content="hi_IN">
<meta property="og:title" content="${esc(ogTitle)}">
<meta property="og:description" content="${esc(page.description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(img)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(page.h1 || page.title)}">
${isArticle ? `<meta property="article:published_time" content="${isoDate(page.datePublished)}">\n<meta property="article:modified_time" content="${isoDate(page.dateModified || page.datePublished)}">\n` : ''}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(ogTitle)}">
<meta name="twitter:description" content="${esc(page.description)}">
<meta name="twitter:image" content="${esc(img)}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/assets/images/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/favicon.png">
<link rel="manifest" href="/manifest.webmanifest">
<link rel="sitemap" type="application/xml" href="/sitemap.xml">
${[].concat(assets.css).map((h) => `<link rel="stylesheet" href="${h}">`).join('\n')}
<script>try{document.documentElement.setAttribute('data-theme',localStorage.getItem('theme')||'light')}catch(e){}</script>
<script type="application/ld+json">${ld}</script>`;
}
