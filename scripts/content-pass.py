#!/usr/bin/env python3
"""Depth pass on thin pages: adds useful sections, FAQs, summaries and tighter titles/descriptions. Idempotent (marker based)."""
import json
D='content/pages'
def L(n): return json.load(open(f'{D}/{n}.json',encoding='utf-8'))
def S(n,d): json.dump(d,open(f'{D}/{n}.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
def add(n, html=None, faq=None, **kw):
    d=L(n)
    if html and '<!--v2-->' not in d['body']: d['body']=d['body'].rstrip()+'\n<!--v2-->'+html
    if faq:
        have={f['q'] for f in d.get('faq',[])}
        d['faq']=d.get('faq',[])+[f for f in faq if f['q'] not in have]
    d.update(kw); d['dateModified']='2026-12-08'; S(n,d)

add('blog__rajasthan-sso-kya-hai','''<h2>SSO कैसे काम करता है? (आसान भाषा में)</h2>
<p>सोचिए हर सरकारी विभाग की अपनी अलग चाबी होती। SSO में एक “मास्टर चाबी” (आपकी SSO ID) बन जाती है। आप एक बार <a href="/p/sso-login.html">SSO लॉगिन</a> करते हैं और डैशबोर्ड पर दिख रहे ऐप (ई-मित्र, भर्ती, छात्रवृत्ति आदि) बिना दोबारा पासवर्ड डाले खुल जाते हैं।</p>
<h2>SSO ID का Full Form और अर्थ</h2>
<p>SSO का Full Form है <strong>Single Sign-On</strong> — यानी “एक बार साइन-इन, कई सेवाएं”। राजस्थान में इसका संचालन सूचना प्रौद्योगिकी एवं संचार विभाग (DoIT&amp;C) करता है और आधिकारिक पता <a href="/sso-rajasthan-gov-in.html">sso.rajasthan.gov.in</a> है।</p>
<h2>किसे SSO ID की जरूरत पड़ती है?</h2>
<ul><li><strong>परीक्षार्थी:</strong> RPSC, RSSB, CET जैसी परीक्षाओं के फॉर्म और एडमिट कार्ड के लिए — <a href="/blog/sso-login-recruitment-portal.html">भर्ती पोर्टल गाइड</a></li><li><strong>विद्यार्थी:</strong> छात्रवृत्ति आवेदन व स्टेटस के लिए — <a href="/blog/rajasthan-scholarship-sso.html">छात्रवृत्ति गाइड</a></li><li><strong>आम नागरिक:</strong> ई-मित्र की सेवाओं के लिए — <a href="/blog/emitra-sso-login-services.html">ई-मित्र गाइड</a></li><li><strong>कर्मचारी:</strong> विभागीय ऐप्स के लिए — <a href="/sso-id-employee-login.html">कर्मचारी SSO</a></li><li><strong>उद्यमी:</strong> उद्योग/व्यापार सेवाओं के लिए Udyog ID</li></ul>
<h2>SSO शुरू करने की सही क्रम</h2>
<ol><li><a href="/2026/02/sso-id-kaise-banaye-2026.html">SSO ID बनाएं</a> (जन आधार या Google से)</li><li><a href="/blog/link-jan-aadhaar-sso.html">जन आधार लिंक</a> करें और मोबाइल/ईमेल अपडेट रखें</li><li>जरूरत की सेवा का ऐप डैशबोर्ड से खोलें</li><li>पासवर्ड भूलें तो <a href="/p/sso-forget-id.html">रीसेट गाइड</a> अपनाएं</li></ol>
<h2>सुरक्षा के 4 नियम</h2>
<ul><li>लॉगिन केवल <code>.gov.in</code> वाले आधिकारिक पते पर करें।</li><li>OTP/पासवर्ड किसी को न बताएं — हेल्पडेस्क भी नहीं मांगता।</li><li>साझा कंप्यूटर पर लॉगआउट करना न भूलें।</li><li>एक ही SSO ID रखें; दो हों तो <a href="/blog/sso-id-merge-deactivate-delete.html">मर्ज</a> करें।</li></ul>''',
 faq=[{'q':'SSO ID बनाना फ्री है या पैसे लगते हैं?','a':'SSO ID बनाना और लॉगिन करना फ्री है। पैसे मांगने वाली साइट से सावधान रहें।'},{'q':'SSO और जन आधार में क्या फर्क है?','a':'जन आधार परिवार-आधारित पहचान है, जबकि SSO ID लॉगिन की डिजिटल पहचान है। Citizen SSO ID जन आधार से बनाई/जोड़ी जा सकती है।'}],
 title='Rajasthan SSO क्या है? SSO Full Form, Single Sign-On व ID के प्रकार')

add('blog__rajsso-gov-in-login','''<h2>rajsso.gov.in नाम से भ्रम क्यों होता है?</h2>
<p>राजस्थान SSO को लोग बोलचाल में “Raj SSO” कहते हैं, इसलिए सर्च में <em>rajsso.gov.in</em>, <em>rajsso login</em> या <em>raj sso id</em> जैसे शब्द चलते हैं। लेकिन लॉगिन का असली पता <strong>sso.rajasthan.gov.in</strong> ही है। “rajsso.in” जैसे नाम स्वतंत्र वेबसाइट हो सकते हैं — जैसे यही गाइड-साइट — जहां कभी SSO ID-पासवर्ड नहीं डालना चाहिए।</p>
<h2>लॉगिन से पहले 5 सेकंड की जांच</h2>
<div class="responsive-table"><table><thead><tr><th>जांचें</th><th>सही संकेत</th><th>खतरे का संकेत</th></tr></thead><tbody><tr><td>डोमेन</td><td>sso.rajasthan.gov.in</td><td>rajsso-login.com, sso-raj.in आदि</td></tr><tr><td>कनेक्शन</td><td>HTTPS (ताला)</td><td>सिर्फ http या चेतावनी</td></tr><tr><td>मांग</td><td>केवल ID, पासवर्ड, कैप्चा, OTP</td><td>फीस, बैंक/कार्ड डिटेल</td></tr><tr><td>स्रोत</td><td>खुद टाइप किया पता</td><td>WhatsApp/SMS का लिंक</td></tr></tbody></table></div>
<h2>आगे क्या करें?</h2>
<ul><li>लॉगिन स्टेप: <a href="/p/sso-login.html">SSO Login गाइड</a></li><li>पोर्टल की जानकारी: <a href="/sso-rajasthan-gov-in.html">sso.rajasthan.gov.in क्या है</a></li><li>लॉगिन नहीं हो रहा: <a href="/blog/sso-id-login-problem-solution.html">समस्या और समाधान</a></li><li>संपर्क: <a href="/sso-id-helpdesk-number.html">हेल्पडेस्क नंबर</a></li></ul>''',
 title='rajsso.gov.in Login: सही वेबसाइट कौन-सी है? (SSO Rajasthan 2026)', description='rajsso.gov.in login सर्च कर रहे हैं? राजस्थान SSO का आधिकारिक पता sso.rajasthan.gov.in है। सही-गलत साइट की पहचान और सुरक्षित लॉगिन के स्टेप यहां।')

add('blog__sso-admit-card-download-2026','''<h2>एडमिट कार्ड में क्या-क्या जांचें?</h2>
<ul><li>नाम, पिता का नाम, जन्मतिथि और श्रेणी — आवेदन से मेल खाएं</li><li>परीक्षा की तारीख, शिफ्ट और रिपोर्टिंग समय</li><li>परीक्षा केंद्र का पूरा पता</li><li>फोटो और हस्ताक्षर साफ दिख रहे हों</li><li>निर्देश: साथ ले जाने वाला फोटो-ID आदि</li></ul>
<p>कोई जानकारी गलत लगे तो परीक्षा आयोजक बोर्ड की आधिकारिक सूचना/हेल्पडेस्क से तुरंत संपर्क करें।</p>
<h2>Exam City Slip और Admit Card — क्या फर्क है?</h2>
<div class="responsive-table"><table><thead><tr><th></th><th>Exam City Slip</th><th>Admit Card</th></tr></thead><tbody><tr><td>क्या बताता है</td><td>परीक्षा का शहर</td><td>केंद्र, शिफ्ट, समय सहित पूरा प्रवेश पत्र</td></tr><tr><td>कब आता है</td><td>पहले</td><td>परीक्षा के नजदीक</td></tr><tr><td>परीक्षा में मान्य?</td><td>नहीं</td><td>हां (प्रिंट/PDF के साथ)</td></tr></tbody></table></div>
<h2>एडमिट कार्ड के बाद क्या करें?</h2>
<p>परीक्षा के बाद अपने उत्तर उत्तर-कुंजी से मिलाने के लिए हमारा <a href="/omr/">OMR Answer Key चेकर</a> इस्तेमाल करें — अनुमानित स्कोर और रैंक मिलती है। CET के लिए विशेष गाइड: <a href="/blog/rajasthan-cet-12th-level-admit-card-2026-sso.html">CET 12th Level एडमिट कार्ड</a>।</p>''',
 title='SSO ID से एडमिट कार्ड डाउनलोड 2026: Recruitment Portal स्टेप्स', description='SSO ID से एडमिट कार्ड कैसे डाउनलोड करें? Recruitment Portal में लॉगिन, My Applications, Get Admit Card के स्टेप और Invalid Credentials का समाधान।',
 faq=[{'q':'एडमिट कार्ड डाउनलोड के बाद क्या जांचना चाहिए?','a':'नाम, जन्मतिथि, श्रेणी, परीक्षा तारीख-शिफ्ट, केंद्र का पता और फोटो-हस्ताक्षर। गलती हो तो बोर्ड की सूचना के अनुसार संपर्क करें।'}])

add('blog__sso-id-login-problem-solution','''<h2>एरर मैसेज के अनुसार तुरंत समाधान</h2>
<div class="responsive-table"><table><thead><tr><th>एरर / स्थिति</th><th>सबसे संभावित कारण</th><th>क्या करें</th></tr></thead><tbody>
<tr><td>Invalid credentials</td><td>गलत ID/पासवर्ड या दूसरी SSO ID</td><td><a href="/p/sso-forget-id.html">पासवर्ड रीसेट</a>; सही ID जांचें</td></tr>
<tr><td>Invalid captcha</td><td>कैप्चा गलत टाइप</td><td>कैप्चा रीफ्रेश कर दोबारा भरें</td></tr>
<tr><td>OTP नहीं आया</td><td>नेटवर्क देरी या पुराना नंबर</td><td>2–3 मिनट रुकें; नंबर अपडेट कराएं</td></tr>
<tr><td>Password expired</td><td>पासवर्ड की अवधि पूरी</td><td>Continue दबाकर OTP से नया पासवर्ड बनाएं</td></tr>
<tr><td>पेज खुल नहीं रहा</td><td>सर्वर व्यस्त/कैश</td><td>कैश साफ करें, दूसरा ब्राउज़र या कम भीड़ का समय</td></tr></tbody></table></div>
<h2>मोबाइल से लॉगिन करते समय ध्यान दें</h2>
<ul><li>डेस्कटॉप साइट मोड खोलकर देखें — कभी-कभी मोबाइल व्यू में बटन छिप जाते हैं।</li><li>ऑटो-फिल पासवर्ड पुराना हो सकता है; हाथ से टाइप करें।</li><li>VPN बंद करके कोशिश करें।</li></ul>
<h2>कब हेल्पडेस्क से संपर्क करें?</h2>
<p>ऊपर के सभी उपाय आजमाने के बाद भी समस्या रहे तो <a href="/sso-id-helpdesk-number.html">SSO हेल्पडेस्क</a> से संपर्क करें। नाम/जन्मतिथि/मोबाइल बदलवाने जैसे मामलों में जन आधार या ई-मित्र से अपडेट कराना पड़ सकता है।</p>''',
 title='SSO ID Login नहीं हो रहा? 8 कारण और समाधान (Rajasthan SSO)',
 faq=[{'q':'OTP नहीं आ रहा तो क्या करें?','a':'नेटवर्क जांचें, 2–3 मिनट बाद दोबारा मंगाएं। फिर भी न आए तो रजिस्टर्ड मोबाइल नंबर पुराना/बंद हो सकता है; जन आधार में नया नंबर अपडेट कराएं।'}])

add('2026__11__sso-id-new-update-2026','''<h2>नया अपडेट आने पर क्या देखें?</h2>
<ul><li>लॉगिन पेज पर नए बटन या विकल्प</li><li>डैशबोर्ड में नए/हटे हुए ऐप</li><li>प्रोफाइल में e-KYC या जन आधार से जुड़ी मांग</li><li>पासवर्ड नीति में बदलाव (लंबाई, एक्सपायरी)</li></ul>
<h2>आपकी ID के लिए 5-मिनट का हेल्थ-चेक</h2>
''' + '<div class="timeline-steps">'+''.join(f'<div class="step-item"><div class="step-marker">{i}</div><div class="step-body"><h3>{t}</h3><p>{p}</p></div></div>' for i,(t,p) in enumerate([('लॉगिन करके देखें','<a href="/p/sso-login.html">SSO Login</a> करें और डैशबोर्ड सामान्य खुलता है या नहीं जांचें।'),('मोबाइल/ईमेल जांचें','प्रोफाइल में दर्ज नंबर चालू है या नहीं; OTP इन्हीं पर आता है।'),('जन आधार लिंक देखें','लिंक न हो तो <a href="/blog/link-jan-aadhaar-sso.html">जन आधार लिंक</a> करें।'),('दूसरी ID तो नहीं?','दो ID हों तो <a href="/blog/sso-id-merge-deactivate-delete.html">मर्ज</a> कराएं।'),('पासवर्ड मजबूत करें','पुराना/आसान हो तो नया बनाएं — <a href="/p/sso-forget-id.html">पासवर्ड रीसेट</a>।')],1))+'</div>'+'''
<p>भर्ती से जुड़े अपडेट के लिए <a href="/blog/sso-login-recruitment-portal.html">भर्ती पोर्टल गाइड</a> भी देखें।</p>''')

add('blog__rajasthan-scholarship-sso',faq=[{'q':'छात्रवृत्ति फॉर्म किस ऐप से भरा जाता है?','a':'SSO ID से लॉगिन करके डैशबोर्ड पर Scholarship (SJE) ऐप खोलें और स्टूडेंट प्रोफाइल बनाकर आवेदन करें।'},{'q':'जन आधार में बैंक खाता लिंक होना क्यों जरूरी है?','a':'छात्रवृत्ति राशि जन आधार से जुड़े विद्यार्थी के अपने बैंक खाते में भेजी जाती है, इसलिए खाता लिंक होना जरूरी बताया गया है।'}],
 summary='SSO ID से लॉगिन → Scholarship (SJE) ऐप → स्टूडेंट प्रोफाइल जांचें → संस्थान/कोर्स व फीस भरें → दस्तावेज अपलोड कर फाइनल सबमिट करें और एप्लीकेशन नंबर सुरक्षित रखें।')
add('blog__emitra-sso-login-services',faq=[{'q':'ई-मित्र में लॉगिन के लिए क्या चाहिए?','a':'आपकी SSO ID और पासवर्ड। कियोस्क संचालकों के लिए अलग Kiosk SSO ID होती है।'},{'q':'क्या घर बैठे ई-मित्र सेवाएं ले सकते हैं?','a':'हां, Citizen मोड में अपनी SSO ID से लॉगिन करके उपलब्ध सेवाएं ली जा सकती हैं।'}],
 summary='SSO लॉगिन → डैशबोर्ड पर Citizen/Government Apps (G2C) → <strong>E-MITRA</strong> आइकन → शर्तें स्वीकार करें। आम नागरिक को कियोस्क लाइसेंस नहीं चाहिए; कियोस्क संचालक की अलग ID होती है।',
 title='E-Mitra SSO Login 2026: Citizen व Kiosk लॉगिन गाइड', primaryKeyword='emitra sso login', h1='E-Mitra SSO Login 2026: कियोस्क व सिटिजन लॉगिन गाइड')
add('blog__link-jan-aadhaar-sso',faq=[{'q':'जन आधार SSO से लिंक न हो तो क्या दिक्कत आती है?','a':'छात्रवृत्ति, भर्ती फॉर्म और कुछ सेवाओं में आवेदन अटक सकता है, या आरक्षण/छूट का लाभ नहीं मिल पाता।'},{'q':'Google से बनी SSO ID में जन आधार जोड़ सकते हैं?','a':'हां, लॉगिन के बाद प्रोफाइल/e-KYC में जन आधार नंबर डालकर OTP से लिंक किया जा सकता है।'}],
 title='SSO ID में Jan Aadhaar कैसे लिंक करें? e-KYC गाइड 2026', primaryKeyword='janaadhar sso id link', h1='SSO ID में Jan Aadhaar Card कैसे लिंक करें? (SSO ID Link) e-KYC गाइड 2026')
add('blog__sso-id-merge-deactivate-delete',faq=[{'q':'दो SSO ID हों तो कौन-सी रखनी चाहिए?','a':'जन आधार से जुड़ी प्राथमिक ID रखें और दूसरी को मर्ज/डीएक्टिवेट करें।'},{'q':'“Jan Aadhaar already mapped” एरर क्यों आता है?','a':'क्योंकि वही जन आधार दूसरी SSO ID से पहले ही जुड़ चुका है। उसी पुरानी ID का उपयोग करें या मर्ज कराएं।'}],
 summary='नियम: एक नागरिक की <strong>एक ही SSO ID</strong> मान्य है। जन आधार वाली प्राथमिक ID रखें और दूसरी को पोर्टल के मर्ज/डीएक्टिवेट विकल्प से जोड़ें या हटवाएं।')
add('blog__sso-login-recruitment-portal',faq=[{'q':'भर्ती फॉर्म किस पोर्टल पर भरे जाते हैं?','a':'SSO ID से लॉगिन के बाद Recruitment Portal ऐप पर।'},{'q':'एडमिट कार्ड कहां मिलता है?','a':'Recruitment Portal में Get Admit Card या My Applications से, जारी होने पर।'}])
add('blog__rajasthan-cet-12th-level-admit-card-2026-sso',summary='CET एडमिट कार्ड अपनी SSO ID से <strong>Recruitment Portal</strong> में लॉगिन करके ही डाउनलोड होता है। Exam City Slip और Admit Card अलग होते हैं; दोनों की सूचना आधिकारिक नोटिस से देखें।',
 title='Rajasthan CET 12th Level Admit Card 2026: SSO से डाउनलोड', description='Rajasthan CET 12th Level Admit Card 2026 SSO ID से कैसे डाउनलोड करें? स्टेप-बाय-स्टेप गाइड, जरूरी बातें और आम समस्याओं के समाधान।')
add('about',description='RajSSO राजस्थान SSO, ई-मित्र, जन आधार और भर्ती परीक्षाओं की स्वतंत्र हिंदी गाइड है। जानें हमारा उद्देश्य, संपादकीय प्रक्रिया और संपर्क।')
add('contact',title='संपर्क करें | RajSSO – SSO हेल्पडेस्क व फीडबैक')
add('404',description='यह पेज उपलब्ध नहीं है या हटा दिया गया है। RajSSO की मुख्य SSO गाइड, लॉगिन और रजिस्ट्रेशन पेज पर जाएं।')
add('omr',title='Rajasthan OMR Answer Key Check 2026: स्कोर व रैंक चेकर')
d=L('index'); d['title']='SSO ID Login Rajasthan 2026 | Registration, Forgot Password'; S('index',d)
print('content pass done')
