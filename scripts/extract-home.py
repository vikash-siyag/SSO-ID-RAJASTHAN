#!/usr/bin/env python3
import json, re, html
from bs4 import BeautifulSoup
OLD='/home/claude/old-site/index.html'
s=open(OLD,encoding='utf-8').read().replace('\u06a9\u06d2','के')
soup=BeautifulSoup(s,'lxml')
page=json.load(open('content/pages/index.json',encoding='utf-8'))
def inner(el): return ''.join(str(c) for c in el.contents).strip()
def txt(el): return re.sub(r'\s+',' ',el.get_text(' ',strip=True)) if el else ''

hero=soup.select_one('.hero-section')
home={}
home['pill']=txt(hero.select_one('.verified-pill')).lstrip('✓ ').strip()
home['h1Html']=re.sub(r'\s+',' ',inner(hero.select_one('h1'))).strip()
home['subtitle']=txt(hero.select_one('.hero-subtitle'))
home['stats']=[{'n':txt(x.select_one('.stat-number')),'l':txt(x.select_one('.stat-label'))} for x in hero.select('.stat-item')]
home['portalTitle']=txt(hero.select_one('.portal-card-title')); home['portalDesc']=txt(hero.select_one('.portal-card-desc'))
home['portal']=[{'icon':txt(a.select_one('.portal-btn-icon')),'label':txt(a.select_one('.portal-btn-label')),'sub':txt(a.select_one('.portal-btn-sub')),'href':a.get('href'),'primary':'portal-btn-primary' in a.get('class',[])} for a in hero.select('a.portal-btn')]
home['services']=[]
for c in soup.select('#servicesGrid .service-card'):
    a=c.select_one('a.service-link')
    home['services'].append({'cat':c.get('data-category'),'icon':txt(c.select_one('.service-icon-box')),'badge':txt(c.select_one('.service-category-badge')),'title':txt(c.select_one('.service-title')),'hi':txt(c.select_one('.service-hindi-title')),'desc':txt(c.select_one('.service-desc')),'href':a.get('href') if a else '','cta':txt(a)})
g=soup.select_one('.guide-content-section article.guide-article')
for t in g.select('.table-of-contents'): t.decompose()   # regenerated automatically
page['body']=inner(g)
page['faq']=[]
for it in soup.select('.faq-item'):
    q=txt(it.select_one('.faq-question span')); q=re.sub(r'^\d+\.\s*','',q)
    page['faq'].append({'q':q,'a':inner(it.select_one('.faq-answer')).replace('<p>','').replace('</p>','').strip()})
page['home']=home
page['h1']='Rajasthan SSO ID Login & New Registration 2026'
json.dump(page,open('content/pages/index.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(len(home['services']),'services',len(page['faq']),'faq',len(page['body']),'chars guide', [h.get('id') for h in g.select('[id]')])
print(home['portal'][:2])
