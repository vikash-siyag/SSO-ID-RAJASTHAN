#!/usr/bin/env python3
"""Creates the new high-volume keyword landing pages (content/pages/*.json)."""
import json
D='content/pages'
def save(name, d):
    d.setdefault('status','published'); d.setdefault('author','RajSSO Team'); d.setdefault('datePublished','2026-12-08'); d.setdefault('dateModified','2026-12-08')
    d.setdefault('ticker',''); d.setdefault('tickerBadge','')
    json.dump(d, open(f'{D}/{name}.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)
def steps(items):
    return '<div class="timeline-steps">' + ''.join(f'<div class="step-item"><div class="step-marker">{i}</div><div class="step-body"><h3>{t}</h3><p>{p}</p></div></div>' for i,(t,p) in enumerate(items,1)) + '</div>'

# ------------------------------------------------------------------ 1. sso.rajasthan.gov.in
save('sso-rajasthan-gov-in', dict(
 url='/sso-rajasthan-gov-in.html', type='guide', cluster='login', icon='🌐', primaryKeyword='sso rajasthan gov in', crumb='sso.rajasthan.gov.in गाइड', badge='आधिकारिक पोर्टल',
 title='sso.rajasthan.gov.in: SSO Login, Register और सेवाएं (2026 गाइड)',
 h1='sso.rajasthan.gov.in – राजस्थान SSO पोर्टल: लॉगिन, रजिस्ट्रेशन और सेवाएं',
 description='sso.rajasthan.gov.in राजस्थान सरकार का आधिकारिक SSO पोर्टल है। जानें सही लॉगिन व रजिस्ट्रेशन का तरीका, ID के प्रकार, असली-नकली साइट की पहचान और हेल्पडेस्क।',
 keywords=['sso rajasthan gov in','sso.rajasthan.gov.in login','https sso rajasthan gov in login','sso rajasthan gov in register','rajasthan sso portal'],
 ticker='आधिकारिक पता: sso.rajasthan.gov.in • हमेशा .gov.in और HTTPS जांचकर ही लॉगिन करें', tickerBadge='आधिकारिक पता',
 summary='<code>sso.rajasthan.gov.in</code> राजस्थान सरकार (DoIT&C) का आधिकारिक Single Sign-On पोर्टल है। यहीं से SSO ID <a href="/p/sso-login.html">लॉगिन</a>, <a href="/2026/02/sso-id-kaise-banaye-2026.html">रजिस्ट्रेशन</a> और <a href="/p/sso-forget-id.html">पासवर्ड रीसेट</a> होता है — सब कुछ फ्री है।',
 body='''<p>अगर आप <strong>sso.rajasthan.gov.in</strong> सर्च करके यहां पहुंचे हैं, तो सबसे पहले एक बात साफ कर दें: यह पेज एक स्वतंत्र गाइड है। आपका लॉगिन, पासवर्ड और OTP केवल आधिकारिक पोर्टल पर ही दर्ज होना चाहिए। नीचे बताया गया है कि पोर्टल क्या है, उस पर क्या-क्या होता है और असली साइट को कैसे पहचानें।</p>
<h2>sso.rajasthan.gov.in क्या है?</h2>
<p>यह राजस्थान सरकार के सूचना प्रौद्योगिकी एवं संचार विभाग (DoIT&amp;C) द्वारा संचालित <a href="/blog/rajasthan-sso-kya-hai.html">Single Sign-On (SSO)</a> पोर्टल है। एक ही SSO ID और पासवर्ड से आप अलग-अलग विभागों के ऐप खोल सकते हैं, इसलिए हर सेवा के लिए नया यूजरनेम बनाने की जरूरत नहीं पड़ती।</p>
<h2>आधिकारिक पोर्टल पर आप क्या कर सकते हैं?</h2>
<ul>
<li><strong>Sign In (लॉगिन):</strong> SSO ID, पासवर्ड और कैप्चा से डैशबोर्ड खोलना — <a href="/p/sso-login.html">पूरी लॉगिन गाइड</a>।</li>
<li><strong>Registration:</strong> जन आधार या Google खाते से नई ID बनाना — <a href="/2026/02/sso-id-kaise-banaye-2026.html">रजिस्ट्रेशन गाइड</a>।</li>
<li><strong>पासवर्ड / ID रिकवरी:</strong> OTP या SMS से — <a href="/p/sso-forget-id.html">रीसेट गाइड</a>।</li>
<li><strong>डैशबोर्ड ऐप्स:</strong> ई-मित्र, Recruitment Portal, छात्रवृत्ति (SJE) जैसे विभागीय ऐप — <a href="/blog/emitra-sso-login-services.html">ई-मित्र</a>, <a href="/blog/sso-login-recruitment-portal.html">भर्ती पोर्टल</a>, <a href="/blog/rajasthan-scholarship-sso.html">छात्रवृत्ति</a>।</li>
<li><strong>प्रोफाइल अपडेट:</strong> मोबाइल/ईमेल बदलना, <a href="/blog/link-jan-aadhaar-sso.html">जन आधार लिंक करना</a>।</li>
</ul>
<h2>sso.rajasthan.gov.in पर लॉगिन के 4 स्टेप</h2>
''' + steps([('सही पता खोलें','ब्राउज़र में खुद <code>sso.rajasthan.gov.in</code> टाइप करें। WhatsApp या विज्ञापन के लिंक से लॉगिन न करें।'),('SSO ID और पासवर्ड भरें','रजिस्ट्रेशन के समय बनाई गई यूजर आईडी और पासवर्ड (Case Sensitive) दर्ज करें।'),('कैप्चा भरें','स्क्रीन पर दिख रहा कैप्चा सही-सही लिखें; पढ़ने में दिक्कत हो तो रीफ्रेश करें।'),('Login दबाएं','सफल होने पर आपका डैशबोर्ड और विभागीय ऐप दिखेंगे। दिक्कत हो तो <a href="/blog/sso-id-login-problem-solution.html">लॉगिन समस्या गाइड</a> देखें।')]) + '''
<h2>असली और नकली वेबसाइट कैसे पहचानें?</h2>
<div class="callout callout-warning"><div aria-hidden="true">🔒</div><div><strong>सुरक्षा चेकलिस्ट:</strong> पता <code>.gov.in</code> पर खत्म हो • ब्राउज़र में HTTPS (ताला) दिखे • कोई साइट ID बनाने/लॉगिन के पैसे मांगे तो दूर रहें • OTP या पासवर्ड कभी किसी को फोन/WhatsApp पर न बताएं।</div></div>
<p>कई लोग “rajsso.gov.in” खोजते हैं, जबकि आधिकारिक पता <strong>sso.rajasthan.gov.in</strong> है — विस्तार से: <a href="/blog/rajsso-gov-in-login.html">rajsso.gov.in क्या है?</a></p>
<h2>SSO ID के प्रकार</h2>
<div class="responsive-table"><table><thead><tr><th>प्रकार</th><th>किसके लिए</th><th>कैसे बनती है</th></tr></thead><tbody>
<tr><td>Citizen (नागरिक)</td><td>आम नागरिक, परीक्षार्थी, विद्यार्थी</td><td>जन आधार या Google ID से</td></tr>
<tr><td>Udyog</td><td>व्यापार / उद्योग</td><td>BRN या उद्योग आधार से</td></tr>
<tr><td>Govt Employee</td><td>राजकीय कर्मचारी</td><td>SIPF नंबर से — <a href="/sso-id-employee-login.html">कर्मचारी लॉगिन गाइड</a></td></tr>
</tbody></table></div>
<h2>पोर्टल नहीं खुल रहा या धीमा है तो?</h2>
<p>भर्ती परीक्षाओं और परिणाम के समय ट्रैफिक बढ़ने से पोर्टल धीमा हो सकता है। सुबह जल्दी या रात में कोशिश करें, ब्राउज़र कैश साफ करें या दूसरा ब्राउज़र/इनकॉग्निटो आजमाएं। फिर भी न चले तो <a href="/sso-id-helpdesk-number.html">SSO हेल्पडेस्क</a> से संपर्क करें।</p>''',
 faq=[{'q':'क्या sso.rajasthan.gov.in सरकारी वेबसाइट है?','a':'हां, यह राजस्थान सरकार (DoIT&amp;C) का आधिकारिक Single Sign-On पोर्टल है। RajSSO.in एक स्वतंत्र गाइड वेबसाइट है, सरकारी पोर्टल नहीं।'},
      {'q':'sso.rajasthan.gov.in पर रजिस्ट्रेशन के पैसे लगते हैं?','a':'नहीं, SSO ID बनाना और लॉगिन करना फ्री है। पैसे मांगने वाली साइट से सावधान रहें।'},
      {'q':'sso.rajasthan.gov.in login के लिए क्या चाहिए?','a':'आपकी SSO ID (यूजरनेम), पासवर्ड और स्क्रीन पर दिखने वाला कैप्चा। ID न हो तो पहले रजिस्ट्रेशन करें।'},
      {'q':'एक आदमी कितनी SSO ID रख सकता है?','a':'नियमानुसार एक ही प्राथमिक SSO ID होनी चाहिए। दो ID हों तो मर्ज गाइड से ठीक करें।'}],
 related=['/p/sso-login.html','/2026/02/sso-id-kaise-banaye-2026.html','/blog/rajsso-gov-in-login.html','/sso-id-helpdesk-number.html']))

# ------------------------------------------------------------------ 2. helpdesk
save('sso-id-helpdesk-number', dict(
 url='/sso-id-helpdesk-number.html', type='guide', cluster='about', icon='📞', primaryKeyword='sso id helpdesk', crumb='SSO हेल्पडेस्क नंबर', badge='हेल्पलाइन',
 title='SSO ID Helpdesk Number Rajasthan: हेल्पलाइन, ईमेल व SMS सेवा',
 h1='SSO ID Helpdesk & Customer Care Number Rajasthan (2026)',
 description='SSO ID हेल्पडेस्क नंबर 0141-5123717, ईमेल helpdesk.sso@rajasthan.gov.in और SMS से ID पाने की सुविधा। कब किससे संपर्क करें, कौन-से डिटेल्स तैयार रखें — पूरी जानकारी।',
 keywords=['sso id helpdesk','sso id customer care number','rajsso helpdesk','helpdesk sso rajasthan gov in','sso helpline number rajasthan'],
 ticker='SSO हेल्पलाइन: 0141-5123717 / 0141-5153222 • ईमेल: helpdesk.sso@rajasthan.gov.in', tickerBadge='हेल्पडेस्क',
 summary='SSO हेल्पडेस्क: <strong>0141-5123717</strong> / 0141-5153222, ईमेल <strong>helpdesk.sso@rajasthan.gov.in</strong>, समय सोमवार–शुक्रवार सुबह 9:30 से शाम 6:00। ID भूल गए हों तो रजिस्टर्ड मोबाइल से <code>RJ SSO</code> लिखकर 9223166166 पर SMS भेजें।',
 body='''<p>SSO ID में लॉगिन, OTP या पासवर्ड की दिक्कत हो तो गलत नंबर पर समय खराब करने की जगह सही चैनल से संपर्क करें। नीचे वही संपर्क दिए हैं जो आधिकारिक DoIT&amp;C हेल्पडेस्क के रूप में हमारे <a href="/contact.html">संपर्क पेज</a> पर भी सूचीबद्ध हैं।</p>
<h2>SSO हेल्पडेस्क संपर्क विवरण</h2>
<div class="responsive-table"><table><thead><tr><th>माध्यम</th><th>विवरण</th></tr></thead><tbody>
<tr><td>फोन</td><td><a href="tel:01415123717">0141-5123717</a> / <a href="tel:01415153222">0141-5153222</a></td></tr>
<tr><td>ईमेल</td><td>helpdesk.sso@rajasthan.gov.in</td></tr>
<tr><td>कार्य समय</td><td>सोमवार से शुक्रवार, सुबह 9:30 से शाम 6:00 बजे तक</td></tr>
<tr><td>पता</td><td>DoIT&amp;C, योजना भवन, तिलक मार्ग, सी-स्कीम, जयपुर – 302005</td></tr>
<tr><td>SMS से SSO ID</td><td>रजिस्टर्ड मोबाइल से <code>RJ SSO</code> लिखकर <strong>9223166166</strong> पर भेजें</td></tr>
<tr><td>शिकायत (सरकारी सेवा में देरी)</td><td>राजस्थान संपर्क हेल्पलाइन <strong>181</strong> (टोल-फ्री)</td></tr>
</tbody></table></div>
<div class="callout callout-info"><div aria-hidden="true">ℹ️</div><div>नंबर/समय बदल सकते हैं। अंतिम पुष्टि के लिए आधिकारिक पोर्टल <a href="https://sso.rajasthan.gov.in" target="_blank" rel="noopener">sso.rajasthan.gov.in</a> देखें।</div></div>
<h2>कॉल करने से पहले ये चीजें तैयार रखें</h2>
<ul><li>अपनी SSO ID (यूजरनेम) या कम से कम रजिस्टर्ड मोबाइल नंबर/जन आधार नंबर</li><li>स्क्रीन पर दिख रहा एरर मैसेज (स्क्रीनशॉट हो तो बेहतर)</li><li>समस्या कब से है और कौन-सा ऐप (Recruitment, ई-मित्र आदि) खोलते समय आ रही है</li></ul>
<h2>पहले खुद ये समाधान आजमाएं</h2>
<ul>
<li>पासवर्ड गलत/भूल गए: <a href="/p/sso-forget-id.html">पासवर्ड रीसेट गाइड</a></li>
<li>OTP नहीं आ रहा या लॉगिन फेल: <a href="/blog/sso-id-login-problem-solution.html">8 कारण और समाधान</a></li>
<li>दो SSO ID बन गई हैं: <a href="/blog/sso-id-merge-deactivate-delete.html">मर्ज गाइड</a></li>
<li>मोबाइल नंबर बंद हो गया: जन आधार में नया नंबर अपडेट कराएं (नजदीकी ई-मित्र पर)</li>
</ul>
<h2>फर्जी हेल्पलाइन नंबर से बचें</h2>
<p>इंटरनेट पर कई फर्जी “SSO customer care” नंबर घूमते हैं। हेल्पडेस्क कभी आपका OTP, पासवर्ड या बैंक डिटेल नहीं मांगता। कोई ऐसा मांगे तो कॉल काट दें। नंबर हमेशा आधिकारिक पोर्टल या सरकारी स्रोत से मिलाकर ही इस्तेमाल करें।</p>''',
 faq=[{'q':'SSO ID हेल्पडेस्क नंबर क्या है?','a':'हमारे संपर्क पेज के अनुसार DoIT&amp;C का SSO हेल्पडेस्क नंबर 0141-5123717 / 0141-5153222 है। पुष्टि आधिकारिक पोर्टल पर कर लें।'},
      {'q':'SSO ID भूल जाने पर बिना इंटरनेट कैसे पता करें?','a':'रजिस्टर्ड मोबाइल नंबर से <code>RJ SSO</code> लिखकर 9223166166 पर SMS भेजें; जवाब में SSO ID का संदेश आ जाता है।'},
      {'q':'क्या हेल्पडेस्क 24 घंटे चलता है?','a':'सामान्यतः सोमवार से शुक्रवार सुबह 9:30 से शाम 6:00 बजे तक। सरकारी शिकायत के लिए 181 हेल्पलाइन 24x7 उपलब्ध बताई जाती है।'}],
 related=['/p/sso-forget-id.html','/blog/sso-id-login-problem-solution.html','/contact.html']))

# ------------------------------------------------------------------ 3. employee login
save('sso-id-employee-login', dict(
 url='/sso-id-employee-login.html', type='guide', cluster='services', icon='🧑‍💼', primaryKeyword='sso id rajasthan employee', crumb='कर्मचारी SSO लॉगिन',
 title='SSO ID Rajasthan Employee Login: Govt Employee SSO गाइड 2026',
 h1='SSO ID Rajasthan Employee Login – राजकीय कर्मचारी (Govt Employee) गाइड',
 description='राजकीय कर्मचारियों के लिए Govt Employee SSO ID क्या है, SIPF नंबर से कैसे बनती है, लॉगिन कैसे करें और आम समस्याओं में क्या करें — 2026 की सरल गाइड।',
 keywords=['sso id rajasthan employee','sso employee login rajasthan','govt employee sso id','sso sipf login'],
 summary='राजकीय कर्मचारियों के लिए SSO पोर्टल पर अलग <strong>Govt Employee</strong> प्रकार की ID होती है, जो SIPF नंबर से जुड़ी होती है। लॉगिन उसी पोर्टल <code>sso.rajasthan.gov.in</code> से होता है।',
 body='''<p>राजस्थान SSO पोर्टल पर तीन तरह की ID होती है — Citizen, Udyog और <strong>Govt Employee</strong>। नागरिक वाली ID और कर्मचारी वाली ID अलग हैं, इसलिए कर्मचारी साथी अक्सर गलत विकल्प चुनकर परेशान हो जाते हैं। यह गाइड उसी भ्रम को दूर करती है।</p>
<div class="callout callout-info"><div aria-hidden="true">ℹ️</div><div>विभागीय प्रक्रिया और ऐप्स समय-समय पर बदलते हैं। कर्मचारी-विशेष समस्या के लिए अपने विभाग/DDO या <a href="/sso-id-helpdesk-number.html">SSO हेल्पडेस्क</a> से पुष्टि जरूर करें।</div></div>
<h2>Govt Employee SSO ID क्या है?</h2>
<p>यह राजकीय कर्मचारियों के लिए बनी SSO पहचान है जो SIPF नंबर से बनती है (देखें <a href="/blog/rajasthan-sso-kya-hai.html">SSO के प्रकार</a>)। इसी से विभागीय ऐप्स डैशबोर्ड पर खुलते हैं। नागरिक सेवाओं (भर्ती फॉर्म, छात्रवृत्ति आदि) के लिए आम तौर पर आपकी अलग Citizen ID इस्तेमाल होती है।</p>
<h2>Employee लॉगिन कैसे करें?</h2>
''' + steps([('पोर्टल खोलें','<code>sso.rajasthan.gov.in</code> खोलकर Sign In चुनें।'),('कर्मचारी ID डालें','अपनी Govt Employee SSO ID/यूजरनेम और पासवर्ड भरें।'),('कैप्चा और Login','कैप्चा भरकर Login दबाएं; डैशबोर्ड पर आपके विभाग के ऐप दिखेंगे।'),('पासवर्ड भूल गए?','लॉगिन पेज पर “I Forgot My Password” से OTP द्वारा रीसेट करें — <a href="/p/sso-forget-id.html">पूरी गाइड</a>।')]) + '''
<h2>Citizen ID और Employee ID में फर्क</h2>
<div class="responsive-table"><table><thead><tr><th>बिंदु</th><th>Citizen ID</th><th>Govt Employee ID</th></tr></thead><tbody>
<tr><td>किसके लिए</td><td>नागरिक / परीक्षार्थी / विद्यार्थी</td><td>राजकीय कर्मचारी</td></tr>
<tr><td>आधार</td><td>जन आधार या Google</td><td>SIPF नंबर</td></tr>
<tr><td>उपयोग</td><td><a href="/blog/sso-login-recruitment-portal.html">भर्ती</a>, <a href="/blog/rajasthan-scholarship-sso.html">छात्रवृत्ति</a>, <a href="/blog/emitra-sso-login-services.html">ई-मित्र</a></td><td>विभागीय कर्मचारी ऐप्स</td></tr>
</tbody></table></div>
<h2>आम समस्याएं और समाधान</h2>
<ul><li><strong>Invalid credentials:</strong> शायद आप Citizen ID डालकर Employee ऐप खोल रहे हैं (या उल्टा) — सही ID इस्तेमाल करें।</li><li><strong>OTP नहीं आ रहा:</strong> रजिस्टर्ड मोबाइल/ईमेल पुराना हो सकता है; अपडेट के लिए विभागीय प्रक्रिया या हेल्पडेस्क से संपर्क करें।</li><li><strong>ऐप नहीं दिख रहा:</strong> आपके विभाग द्वारा ऐप मैप न होने पर ऐसा होता है; अपने DDO से कहें।</li></ul>''',
 faq=[{'q':'क्या कर्मचारी Citizen SSO ID भी रख सकते हैं?','a':'कई कर्मचारी भर्ती/छात्रवृत्ति जैसे नागरिक कार्यों के लिए अलग Citizen ID इस्तेमाल करते हैं। अपने मामले में निश्चित होने के लिए हेल्पडेस्क से पुष्टि करें।'},
      {'q':'Govt Employee SSO ID किस नंबर से बनती है?','a':'SSO के प्रकारों के अनुसार Govt Employee ID SIPF नंबर से बनती है।'}],
 related=['/blog/rajasthan-sso-kya-hai.html','/p/sso-forget-id.html','/sso-id-helpdesk-number.html']))

# ------------------------------------------------------------------ 4. JDA
save('jda-sso-login', dict(
 url='/jda-sso-login.html', type='guide', cluster='services', icon='🏛️', primaryKeyword='jda sso login', crumb='JDA SSO लॉगिन',
 title='JDA SSO Login: जयपुर विकास प्राधिकरण में SSO ID से लॉगिन',
 h1='JDA SSO Login – जयपुर विकास प्राधिकरण (JDA) की सेवाओं में SSO ID से लॉगिन',
 description='JDA SSO Login कैसे करें? जयपुर विकास प्राधिकरण की ऑनलाइन सेवाओं के लिए SSO ID से लॉगिन की सरल प्रक्रिया, जरूरी तैयारी और लॉगिन न होने पर समाधान।',
 keywords=['jda sso login','jda login sso id','jaipur development authority sso'],
 summary='JDA की ऑनलाइन सेवाओं के लिए आधिकारिक JDA पोर्टल खोलें, लॉगिन विकल्प में <strong>SSO</strong> चुनें और अपनी SSO ID-पासवर्ड से साइन-इन करें। ID न हो तो पहले <a href="/2026/02/sso-id-kaise-banaye-2026.html">SSO ID बनाएं</a>।',
 body='''<p>जयपुर विकास प्राधिकरण (JDA) की कई ऑनलाइन सेवाओं में नागरिक लॉगिन के लिए राजस्थान की SSO ID का उपयोग होता है। यानी अलग से JDA का नया पासवर्ड बनाने की जरूरत नहीं — वही SSO ID काम आती है।</p>
<div class="callout callout-warning"><div aria-hidden="true">⚠️</div><div>JDA पोर्टल का इंटरफेस और विकल्पों के नाम बदलते रहते हैं। नीचे दिए स्टेप सामान्य प्रक्रिया हैं; स्क्रीन पर जो विकल्प दिखे वही अंतिम माने जाएं और लॉगिन केवल आधिकारिक <code>.gov.in</code> साइट पर करें।</div></div>
<h2>JDA में SSO Login के सामान्य स्टेप</h2>
''' + steps([('पहले SSO ID तैयार रखें','अगर ID नहीं है तो <a href="/2026/02/sso-id-kaise-banaye-2026.html">नई SSO ID बनाएं</a>; पासवर्ड याद न हो तो <a href="/p/sso-forget-id.html">रीसेट करें</a>।'),('JDA का आधिकारिक पोर्टल खोलें','ब्राउज़र में खुद JDA की आधिकारिक वेबसाइट का पता टाइप करें (.gov.in)।'),('Login / Citizen Login चुनें','लॉगिन विकल्पों में SSO से साइन-इन का विकल्प चुनें।'),('SSO ID और पासवर्ड डालें','आप SSO पोर्टल पर पहुंचेंगे; वहां ID, पासवर्ड और कैप्चा भरें, फिर अनुमति (Allow) देकर JDA सेवाओं पर लौटें।')]) + '''
<h2>लॉगिन में दिक्कत आए तो</h2>
<ul><li>गलत ID/पासवर्ड या कैप्चा — <a href="/blog/sso-id-login-problem-solution.html">लॉगिन समस्या गाइड</a></li><li>दो SSO ID होने पर गलत ID से लॉगिन — <a href="/blog/sso-id-merge-deactivate-delete.html">मर्ज गाइड</a></li><li>OTP/मोबाइल की समस्या — <a href="/sso-id-helpdesk-number.html">हेल्पडेस्क</a></li></ul>''',
 faq=[{'q':'क्या JDA के लिए अलग ID बनानी पड़ती है?','a':'JDA की कई ऑनलाइन सेवाओं में SSO ID से लॉगिन होता है, इसलिए अलग पासवर्ड की जरूरत नहीं पड़ती। विकल्प स्क्रीन पर देखकर ही आगे बढ़ें।'},
      {'q':'JDA SSO लॉगिन फ्री है?','a':'SSO ID बनाना और लॉगिन फ्री है। सेवा-शुल्क संबंधित सेवा के अनुसार अलग हो सकता है।'}],
 related=['/p/sso-login.html','/sso-rajasthan-gov-in.html','/blog/emitra-sso-login-services.html']))

# ------------------------------------------------------------------ 5. OMR landing (tool)
save('omr', dict(
 url='/omr/', type='tool', cluster='omr', hub=True, icon='🧾', primaryKeyword='rajasthan omr answer key check', crumb='OMR चेकर', badge='नया टूल',
 title='Rajasthan OMR Answer Key Check 2026: स्कोर, रैंक व रिजल्ट प्रेडिक्शन',
 h1='OMR Answer Key चेकर – अपना स्कोर, रैंक और रिजल्ट अनुमान (राजस्थान भर्ती परीक्षाएं)',
 description='राजस्थान भर्ती परीक्षा के OMR/उत्तर मिलाकर अनुमानित स्कोर, सब्जेक्ट-वाइज़ विश्लेषण और रैंक तुरंत देखें। सेट अपने-आप पहचाना जाता है। लॉगिन की जरूरत नहीं।',
 keywords=['omr answer key check','rssb omr sheet check','rajasthan exam answer key matching','result prediction rajasthan','omr score calculator'],
 ticker='OMR चेकर: उत्तर मिलाएं, अनुमानित स्कोर और रैंक देखें • लॉगिन की जरूरत नहीं', tickerBadge='नया टूल',
 cta=False, sidebar=True,
 summary='अपनी परीक्षा चुनें → आवेदन संख्या व जन्मतिथि से सत्यापन → उत्तर भरें → <strong>अनुमानित स्कोर, सब्जेक्ट-वाइज़ विश्लेषण और रैंक</strong> देखें। परिणाम अनुमानित है, आधिकारिक रिजल्ट नहीं।',
 body='''<div class="omr-launch"><div id="omrExams" class="omr-exams" aria-live="polite"><p>चालू परीक्षाओं की सूची लोड हो रही है…</p></div><a class="btn btn-primary btn-lg" href="/omr/app.html">OMR चेकर शुरू करें →</a><p class="omr-launch-note">अभी कोई परीक्षा सूचीबद्ध नहीं दिखे तो भी टूल खोलकर देख सकते हैं — परीक्षा जुड़ते ही यहां दिखेगी।</p></div>
<h2>यह OMR चेकर क्या करता है?</h2>
<p>परीक्षा के बाद अभ्यर्थी अपने उत्तर आधिकारिक/जारी उत्तर कुंजी से मिलाकर यह जानना चाहते हैं कि उनके अंक कितने बने और रैंक कहां है। यह टूल वही काम सरल तरीके से करता है — मोबाइल पर भी आसानी से।</p>
<ul><li><strong>सेट की स्वतः पहचान:</strong> आपके उत्तरों से पेपर सीरीज/सेट अपने-आप मैच होता है; गलत लगे तो खुद सेट बदल सकते हैं।</li><li><strong>सही मार्किंग नियम:</strong> प्रत्येक सही उत्तर के अंक, निगेटिव मार्किंग (जैसे 1/3), अनुत्तरित प्रश्न — हर परीक्षा के नियम के अनुसार।</li><li><strong>सब्जेक्ट-वाइज़ विश्लेषण:</strong> किस विषय में कितने सही-गलत, ताकि कमजोर हिस्से पता चलें।</li><li><strong>रैंक व नॉर्मलाइजेशन:</strong> शिफ्ट/श्रेणी के अनुसार लाइव रैंक और (जहां लागू हो) नॉर्मलाइज्ड स्कोर।</li><li><strong>PDF/JPG डाउनलोड:</strong> अपना परिणाम विश्लेषण सेव और शेयर करें।</li></ul>
<h2>कैसे इस्तेमाल करें?</h2>
''' + steps([('परीक्षा चुनें','ऊपर की सूची या टूल में अपनी परीक्षा/शिफ्ट चुनें।'),('सत्यापन','आवेदन संख्या और जन्मतिथि दर्ज करें। हम इन्हें सुरक्षित (hash) रूप में ही रखते हैं।'),('उत्तर भरें','प्रश्न-वार या बबल-वार अपने उत्तर भरें; ड्राफ्ट अपने-आप सेव होता रहता है।'),('सबमिट करें','समीक्षा के बाद सबमिट करें — स्कोर, विश्लेषण और रैंक तुरंत दिखेंगे।')]) + '''
<h2>जरूरी बातें</h2>
<div class="callout callout-warning"><div aria-hidden="true">⚠️</div><div>यह टूल अनुमानित परिणाम बताता है। अंतिम और आधिकारिक परिणाम केवल संबंधित भर्ती बोर्ड (RSSB/RPSC आदि) द्वारा घोषित होता है। उत्तर कुंजी बदलने पर अंक बदल सकते हैं।</div></div>
<p>परीक्षा से जुड़े आवेदन और एडमिट कार्ड के लिए <a href="/blog/sso-login-recruitment-portal.html">भर्ती पोर्टल गाइड</a> देखें। एडमिट कार्ड में दिक्कत हो तो <a href="/blog/sso-admit-card-download-2026.html">एडमिट कार्ड गाइड</a> पढ़ें।</p>''',
 faq=[{'q':'क्या OMR चेकर के लिए लॉगिन करना पड़ता है?','a':'नहीं। आवेदन संख्या और जन्मतिथि से सत्यापन होता है; अलग अकाउंट बनाने की जरूरत नहीं।'},
      {'q':'क्या यह रिजल्ट आधिकारिक है?','a':'नहीं, यह उत्तर कुंजी के आधार पर अनुमानित स्कोर और रैंक है। आधिकारिक परिणाम केवल भर्ती बोर्ड घोषित करता है।'},
      {'q':'मेरा सेट गलत पहचाना गया तो?','a':'“अपना सेट खुद चुनें” विकल्प से सही सेट चुनकर दोबारा देख सकते हैं।'},
      {'q':'मेरी जानकारी कितनी सुरक्षित है?','a':'आवेदन संख्या और जन्मतिथि को सुरक्षित hash रूप में रखा जाता है और रैंक सूची में नाम मास्क किए जाते हैं।'}],
 related=['/blog/sso-login-recruitment-portal.html','/blog/sso-admit-card-download-2026.html','/blog/rajasthan-cet-12th-level-admit-card-2026-sso.html']))
print('new pages written')
