#!/usr/bin/env python3
"""Keyword Planner CSV + Search Console exports -> content/keywords.json + seo/ANALYSIS.md"""
import csv, json, re, io, glob, os, collections
W = '/home/claude/work'
raw = open(f'{W}/kw.tsv', encoding='utf-8').read().splitlines()
rows = list(csv.reader(raw[2:], delimiter='\t'))
hdr = rows[0]
def toint(x):
    try: return int(str(x).replace(',', '').strip() or 0)
    except: return 0
kw = []
for r in rows[1:]:
    if len(r) < 3 or not r[0].strip(): continue
    kw.append({'kw': r[0].strip().lower(), 'vol': toint(r[2]), 'comp': r[5] if len(r) > 5 else '', 'yoy': r[4] if len(r) > 4 else '', 'chg3': r[3] if len(r) > 3 else ''})

EXCLUDE = re.compile(r'okta|azure|active directory|saml|jpm|chase|mahindra|udemy|zoho|woocommerce|windows|workplace|\bwp\b|\bva\b|\bup single|gem\b|google sso|max life|ss0 login|learn|wordpress|aws|office 365|sharepoint|salesforce|github|slack|canvas|moodle|ping|oracle|sap\b|adfs|ldap|oauth|openid|kerberos|vpn|provider|platform|integration|server|solutions|authentication|api\b|enterprise|software|app single|web app|use single|use your|username and password|sso is login|sso od|8sso|sipf', re.I)
RAJ = re.compile(r'rajasthan|\braj\b|rajsso|rssb|rsmssb|jda|emitra|e-mitra|janaadhar|jan aadhaar|jaipur|gov in|gov\.in|bhamashah', re.I)
IDINTENT = re.compile(r'^(my |new |log in |login |sign in )?(sso|ssoid|ss0|id sso)( id| login| sign| portal| registration| application| helpdesk| customer| emitra| single| web| in login| dashboard| password| services| login page)?', re.I)

def classify(k):
    if re.search(r'sipf', k): return 'relevant', 'sso sipf = State Insurance & PF portal (Rajasthan govt employees)'
    if EXCLUDE.search(k) and not RAJ.search(k): return 'excluded', 'enterprise/other-brand SSO intent (not Rajasthan SSO)'
    if RAJ.search(k): return 'relevant', 'explicit Rajasthan intent'
    if re.search(r'\b(sso|ssoid|ss0)\b', k) and re.search(r'\bid\b|login|sign in|sign up|registration|portal|helpdesk|customer care|emitra|application|new|ssoid', k):
        return 'relevant', 'generic "SSO ID" intent - Indian traffic is dominated by Rajasthan SSO'
    return 'excluded', 'generic / enterprise SSO or off-topic'

T = {  # target URL map (ordered rules)
 'forgot':  '/p/sso-forget-id.html',
 'register':'/2026/02/sso-id-kaise-banaye-2026.html',
 'help':    '/sso-id-helpdesk-number.html',
 'employee':'/sso-id-employee-login.html',
 'admit':   '/blog/sso-admit-card-download-2026.html',
 'emitra':  '/blog/emitra-sso-login-services.html',
 'janaadhaar':'/blog/link-jan-aadhaar-sso.html',
 'jda':     '/jda-sso-login.html',
 'portal':  '/sso-rajasthan-gov-in.html',
 'rajssogov':'/blog/rajsso-gov-in-login.html',
 'kya':     '/blog/rajasthan-sso-kya-hai.html',
 'update':  '/2026/11/sso-id-new-update-2026.html',
 'problem': '/blog/sso-id-login-problem-solution.html',
 'login':   '/p/sso-login.html',
 'home':    '/',
}
RULES = [
 (r'forgot|forget|password|recover|reset|bhul', 'forgot'),
 (r'regist|sign up|signup|create|application|banaye|new sso|sso id new|new sso id', 'register'),
 (r'helpdesk|customer care|helpline|contact|support', 'help'),
 (r'employee|staff|karmchari|sipf', 'employee'),
 (r'admit|hall ticket', 'admit'),
 (r'emitra|e-mitra|near', 'emitra'),
 (r'janaadhar|jan aadhaar', 'janaadhaar'),
 (r'\bjda\b', 'jda'),
 (r'rajsso\.gov|rajsso gov|rajsso rajasthan gov', 'rajssogov'),
 (r'gov in|gov\.in|https|www', 'portal'),
 (r'single sign|full form|kya hai', 'kya'),
 (r'update|2026|open', 'update'),
 (r'problem|not working|error|nahi', 'problem'),
 (r'^(sso|rajsso|raj sso|sso raj|sso rajasthan|rajasthan sso|ssoid|id sso|ss0 id)$', 'home'),
 (r'rajasthan|\braj\b', 'home'),
 (r'login|log in|sign in|portal', 'login'),
]
def target(k):
    for rx, key in RULES:
        if re.search(rx, k): return key
    return 'home'

# ---- Search Console (3 months) ----
def gsc(path):
    out = {}
    for r in csv.DictReader(open(path, encoding='utf-8')):
        q = r['Top queries'].strip().lower()
        pos = float(r['Position'] or 0)
        out[q] = {'clicks': toint(r['Clicks']), 'impr': toint(r['Impressions']), 'pos': round(pos, 1)}
    return out
g3 = gsc(f'{W}/rajsso_in-Performance-on-Search-2026-12-08__3_/Queries.csv')
g7 = gsc(f'{W}/rajsso_in-Performance-on-Search-2026-12-08__1_/Queries.csv')
g28 = gsc(f'{W}/rajsso_in-Performance-on-Search-2026-12-08__2_/Queries.csv')

items = []
for k in kw:
    cls, why = classify(k['kw'])
    k['class'] = cls; k['why'] = why
    if cls == 'relevant':
        key = target(k['kw']); k['target'] = T[key]; k['cluster'] = key
        k['gsc'] = g3.get(k['kw'])
        pos = (k['gsc'] or {}).get('pos') or 100
        k['opportunity'] = round(k['vol'] / max(pos, 1) ** 0.5)  # simple: volume tier discounted by current position
    items.append(k)
rel = [k for k in items if k['class'] == 'relevant']
exc = [k for k in items if k['class'] == 'excluded']
rel.sort(key=lambda k: (-k['vol'], k['kw']))

# ---- cluster summary ----
clusters = collections.OrderedDict()
for k in rel:
    c = clusters.setdefault(k['cluster'], {'id': k['cluster'], 'target': k['target'], 'keywords': 0, 'volTierSum': 0, 'top': []})
    c['keywords'] += 1; c['volTierSum'] += k['vol']
    if len(c['top']) < 8: c['top'].append({'kw': k['kw'], 'vol': k['vol'], 'gsc': k['gsc']})
# ---- GSC movements (28d vs 7d) : demand vs rank ----
moves = []
for q, a in g3.items():
    b = g7.get(q)
    moves.append({'q': q, 'impr3m': a['impr'], 'pos3m': a['pos'], 'impr7d': (b or {}).get('impr', 0), 'pos7d': (b or {}).get('pos'), 'clicks3m': a['clicks']})
json.dump({
  'generated': '2026-12-08',
  'source': {'keywordPlanner': 'Keyword_Stats_2026-12-07 (Nov 2025 - Oct 2026)', 'gsc': 'Search Console exports 24h / 7d / 28d / 3 months (to 2026-12-08)'},
  'clusters': list(clusters.values()),
  'keywords': rel,
  'excluded': [{'kw': k['kw'], 'vol': k['vol'], 'why': k['why']} for k in exc],
  'gscQueries': [{'q': q, **v} for q, v in sorted(g3.items(), key=lambda x: -x[1]['impr'])],
  'targets': T,
}, open('content/keywords.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('keywords total', len(items), 'relevant', len(rel), 'excluded', len(exc))
print({c['id']: (c['keywords'], c['target']) for c in clusters.values()})
print('--- high-volume relevant keywords where we rank >10 or not at all (3m GSC) ---')
for k in rel[:40]:
    g = k['gsc']; print(f"{k['vol']:>8} {k['kw']:38s} -> {k['target']:45s} gsc={g}")
print('--- excluded sample:', [k['kw'] for k in exc[:25]])
