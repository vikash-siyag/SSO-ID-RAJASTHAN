#!/usr/bin/env python3
"""One-time migration: old hand-written HTML pages -> content/pages/*.json (keeps every URL identical)."""
import re, json, glob, os, sys, html
OLD = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/old-site'
OUT = sys.argv[2] if len(sys.argv) > 2 else 'content/pages'
os.makedirs(OUT, exist_ok=True)

def meta(s, name, attr='name'):
    m = re.search(r'<meta\s+%s="%s"\s+content="([^"]*)"' % (attr, re.escape(name)), s)
    return html.unescape(m.group(1)).strip() if m else ''

def jsonld(s):
    out = []
    for m in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
        try: out.append(json.loads(m.group(1)))
        except Exception: pass
    return out

def flat(ld):
    for x in ld:
        if isinstance(x, dict) and '@graph' in x:
            for g in x['@graph']: yield g
        else: yield x

def clean(h):
    h = re.sub(r'<!--.*?-->', '', h, flags=re.S)
    h = h.replace('\u06a9\u06d2', 'के')            # stray Urdu glyphs found in the old homepage
    return h.strip()

def split_faq(body):
    """Pull a trailing FAQ block (h2 containing FAQ/प्रश्न followed by h3+p pairs) out of the body."""
    m = re.search(r'<h2[^>]*>[^<]*(FAQ|प्रश्न|सवाल)[^<]*</h2>', body)
    if not m: return body, []
    tail = body[m.end():]
    pairs = re.findall(r'<h3[^>]*>(.*?)</h3>\s*<p>(.*?)</p>', tail, re.S)
    if len(pairs) < 2: return body, []
    faq = [{'q': re.sub(r'<[^>]+>', '', q).strip(), 'a': a.strip()} for q, a in pairs]
    return body[:m.start()].rstrip(), faq

def ticker(s):
    m = re.search(r'<div class="ticker-content">\s*(.*?)\s*</div>', s, re.S)
    return re.sub(r'<!--.*?-->', '', m.group(1)).strip() if m else ''
def badge(s):
    m = re.search(r'<span class="ticker-badge">(.*?)</span>', s)
    return m.group(1).strip() if m else ''

pages = [p for p in glob.glob(OLD + '/**/*.html', recursive=True) if '/admin/' not in p]
for p in sorted(pages):
    rel = os.path.relpath(p, OLD)
    s = open(p, encoding='utf-8').read()
    url = '/' if rel == 'index.html' else '/' + rel
    title = html.unescape(re.search(r'<title>(.*?)</title>', s, re.S).group(1)).strip()
    ld = list(flat(jsonld(s)))
    art = next((g for g in ld if g.get('@type') in ('BlogPosting', 'Article')), {})
    page = {
        'url': url, 'status': 'published', 'title': title,
        'description': meta(s, 'description'),
        'keywords': [k.strip() for k in meta(s, 'keywords').split(',') if k.strip()],
        'datePublished': (art.get('datePublished') or '2026-11-21')[:10],
        'dateModified': (art.get('dateModified') or art.get('datePublished') or '2026-11-21')[:10],
        'author': 'RajSSO Team',
        'ticker': ticker(s), 'tickerBadge': badge(s),
    }
    if rel == 'index.html': page['type'] = 'home'
    elif rel.startswith('p/'): page['type'] = 'guide'
    elif rel.startswith(('blog/', '2026/')): page['type'] = 'article'
    elif rel in ('privacy-policy.html', 'disclaimer.html'): page['type'] = 'legal'
    elif rel == '404.html': page['type'] = 'error'
    else: page['type'] = 'page'
    h1 = re.search(r'<h1[^>]*>(.*?)</h1>', s, re.S)
    page['h1'] = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', h1.group(1))).strip() if h1 else title
    m = re.search(r'<!--CONTENT_START-->(.*?)<!--CONTENT_END-->', s, re.S)
    if not m and page['type'] != 'home':
        a = re.search(r'<article class="guide-article">(.*?)</article>', s, re.S) or re.search(r'<main[^>]*>(.*?)</main>', s, re.S)
        if a:
            body = a.group(1)
            body = re.sub(r'^\s*<div style="font-size:0\.85rem[^>]*>.*?</div>', '', body, count=1, flags=re.S)   # breadcrumb
            body = re.sub(r'<h1[^>]*>.*?</h1>', '', body, count=1, flags=re.S)
            body = re.sub(r'<div class="article-meta"[^>]*>.*?</div>', '', body, count=1, flags=re.S)
            body = re.sub(r'^\s*<div style="display: ?flex;[^>]*>.*?</div>', '', body, count=1, flags=re.S)       # inline meta row
            body = re.sub(r'<p[^>]*>\s*(नोट|Note)\s*:[^<]*(?:<a[^>]*>[^<]*</a>)?[^<]*</p>\s*$', '', body.strip(), flags=re.S)
            m = re.match(r'(.*)', body, re.S)
    if m:
        body, faq = split_faq(clean(m.group(1)))
        page['body'] = body; page['faq'] = faq
    elif page['type'] == 'home':
        page['body'] = ''; page['faq'] = []
    name = 'index' if rel == 'index.html' else rel[:-5].replace('/', '__')
    json.dump(page, open(f'{OUT}/{name}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f"{name:55s} {page['type']:8s} body={len(page.get('body',''))/1000:5.1f}KB faq={len(page.get('faq',[]))} {page['dateModified']}")
