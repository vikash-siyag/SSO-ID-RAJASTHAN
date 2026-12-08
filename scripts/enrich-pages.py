#!/usr/bin/env python3
"""Adds SEO metadata (cluster/hub/summary/primary keyword/improved titles) to the extracted pages. Idempotent."""
import json, os
D = 'content/pages'
def load(n): return json.load(open(f'{D}/{n}.json', encoding='utf-8'))
def save(n, d): json.dump(d, open(f'{D}/{n}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

E = {
 'index': dict(cluster='login', primaryKeyword='sso id login rajasthan', title='SSO ID Login Rajasthan 2026 | Registration, Forgot Password, New Update',
   description='SSO ID Login Rajasthan 2026: sso.rajasthan.gov.in पर लॉगिन, नया SSO रजिस्ट्रेशन, पासवर्ड/ID रिकवरी, भर्ती एडमिट कार्ड और OMR चेकर की सरल स्वतंत्र हिंदी गाइड।',
   featured=['/p/sso-login.html', '/2026/02/sso-id-kaise-banaye-2026.html', '/p/sso-forget-id.html', '/2026/11/sso-id-new-update-2026.html', '/blog/sso-login-recruitment-portal.html', '/omr/'], icon='🏠'),
 'p__sso-login': dict(cluster='login', hub=True, icon='🔐', primaryKeyword='sso login', crumb='SSO Login गाइड', badge='सर्वाधिक पढ़ी गई',
   title='SSO Login Rajasthan 2026: SSO ID Login कैसे करें (Official Link)',
   description='SSO ID Login कैसे करें? sso.rajasthan.gov.in खोलें, SSO ID-पासवर्ड व कैप्चा भरें और Login दबाएं। स्टेप-बाय-स्टेप गाइड और आम समस्याओं के हल।',
   summary='<code>sso.rajasthan.gov.in</code> खोलें → SSO ID व पासवर्ड डालें → कैप्चा भरें → <strong>Login</strong> दबाएं। पासवर्ड भूले हों तो <a href="/p/sso-forget-id.html">यहां रीसेट करें</a>।'),
 'p__sso-forget-id': dict(cluster='recovery', hub=True, icon='🔑', primaryKeyword='forgot sso id password', crumb='पासवर्ड / ID रिकवरी', badge='रिकवरी',
   title='Forgot SSO ID & Password Rajasthan 2026: रीसेट व रिकवरी गाइड',
   description='SSO ID या पासवर्ड भूल गए? लॉगिन पेज पर “I Forgot My Password” से OTP द्वारा रीसेट करें, या RJ SSO लिखकर SMS भेजकर ID पाएं। पूरी प्रक्रिया यहां।',
   summary='लॉगिन पेज पर <strong>I Forgot My Password</strong> दबाएं → SSO ID डालें → मोबाइल/ईमेल/जन आधार पर आया OTP भरें → नया पासवर्ड बनाएं। ID याद न हो तो रजिस्टर्ड मोबाइल से <code>RJ SSO</code> लिखकर 9223166166 पर SMS भेजें।'),
 '2026__02__sso-id-kaise-banaye-2026': dict(cluster='register', hub=True, icon='🆔', primaryKeyword='sso id registration rajasthan', crumb='SSO ID रजिस्ट्रेशन', badge='सर्वाधिक लोकप्रिय',
   title='SSO ID Registration Rajasthan 2026: SSO ID कैसे बनाएं',
   description='SSO ID कैसे बनाएं? जन आधार या Google (Gmail) से राजस्थान SSO ID रजिस्ट्रेशन की पूरी प्रक्रिया, जरूरी दस्तावेज और आम गलतियां। स्टेप-बाय-स्टेप 2026 गाइड।',
   summary='<code>sso.rajasthan.gov.in</code> → <strong>Registration</strong> → <strong>Citizen</strong> → जन आधार (या Google) चुनें → OTP सत्यापित करें → यूजरनेम व पासवर्ड बनाकर Register दबाएं। रजिस्ट्रेशन फ्री है।'),
 '2026__11__sso-id-new-update-2026': dict(cluster='about', icon='📢', primaryKeyword='sso id new update 2026', crumb='SSO नया अपडेट 2026', badge='नया अपडेट',
   description='SSO ID New Update 2026: राजस्थान SSO पोर्टल में नया क्या है? लॉगिन विकल्प, प्रोफाइल अपडेट और आपकी SSO ID के लिए जरूरी चेकलिस्ट एक जगह।',
   summary='नए बदलावों की अंतिम पुष्टि हमेशा <strong>sso.rajasthan.gov.in</strong> पर करें। अपना मोबाइल/ईमेल अपडेट रखें, जन आधार लिंक करें और केवल एक SSO ID रखें।'),
 'blog__sso-id-login-problem-solution': dict(cluster='login', icon='🛠️', primaryKeyword='sso id login problem', crumb='लॉगिन समस्या', related=['/p/sso-forget-id.html', '/blog/sso-id-merge-deactivate-delete.html', '/sso-id-helpdesk-number.html'],
   summary='ज्यादातर समस्या गलत पासवर्ड/कैप्चा, OTP देरी, ब्राउज़र कैश या दो SSO ID की वजह से होती है। नीचे 8 कारण और समाधान एक-एक करके जांचें।'),
 'blog__rajsso-gov-in-login': dict(cluster='login', icon='🌐', primaryKeyword='rajsso.gov.in login', crumb='rajsso.gov.in क्या है',
   summary='सही और आधिकारिक वेबसाइट <strong>sso.rajasthan.gov.in</strong> है। “rajsso.gov.in” नाम से कोई अलग सरकारी लॉगिन नहीं है — पासवर्ड डालने से पहले address bar में <code>.gov.in</code> जरूर जांचें।'),
 'blog__rajasthan-sso-kya-hai': dict(cluster='about', hub=True, icon='❓', primaryKeyword='rajasthan single sign on', crumb='SSO क्या है',
   title='Rajasthan SSO क्या है? Full Form, Single Sign-On और ID के प्रकार',
   summary='SSO = <strong>Single Sign-On</strong>: एक ही यूजरनेम-पासवर्ड से राजस्थान सरकार की कई सेवाओं (ई-मित्र, भर्ती, छात्रवृत्ति आदि) में लॉगिन। ID तीन प्रकार की: Citizen, Udyog, Govt Employee।'),
 'blog__sso-admit-card-download-2026': dict(cluster='recruitment', icon='🎫', primaryKeyword='sso id admit card', crumb='एडमिट कार्ड डाउनलोड',
   summary='SSO ID से लॉगिन → <strong>Recruitment Portal</strong> → My Applications → आवेदन चुनें → <strong>Get Admit Card</strong> (जारी होने पर) → PDF सेव करें। Exam City Slip और Admit Card अलग-अलग होते हैं।'),
 'blog__sso-login-recruitment-portal': dict(cluster='recruitment', hub=True, icon='📜', primaryKeyword='sso recruitment portal', crumb='भर्ती पोर्टल', badge='भर्ती अपडेट',
   summary='RPSC/RSSB/CET जैसी परीक्षाओं के आवेदन और एडमिट कार्ड <strong>Recruitment Portal</strong> पर SSO ID से लॉगिन के बाद ही मिलते हैं। फॉर्म भरने से पहले प्रोफाइल व जन आधार लिंक जांच लें।'),
 'blog__rajasthan-cet-12th-level-admit-card-2026-sso': dict(cluster='recruitment', icon='🎓', primaryKeyword='rajasthan cet admit card 2026', crumb='CET 12th Level एडमिट कार्ड', related=['/blog/sso-admit-card-download-2026.html', '/omr/']),
 'blog__link-jan-aadhaar-sso': dict(cluster='register', icon='🪪', primaryKeyword='janaadhar sso id link', crumb='जन आधार लिंक',
   summary='SSO में लॉगिन → प्रोफाइल/e-KYC → <strong>Jan Aadhaar</strong> विकल्प → जन आधार नंबर डालकर OTP सत्यापित करें। जन आधार लिंक न होने पर छात्रवृत्ति/भर्ती फॉर्म में दिक्कत आ सकती है।'),
 'blog__sso-id-merge-deactivate-delete': dict(cluster='register', icon='🔀', primaryKeyword='sso id merge', crumb='SSO ID मर्ज / डिलीट'),
 'blog__emitra-sso-login-services': dict(cluster='services', hub=True, icon='💻', primaryKeyword='emitra sso id', crumb='ई-मित्र SSO सेवाएं'),
 'blog__rajasthan-scholarship-sso': dict(cluster='services', icon='🎓', primaryKeyword='rajasthan scholarship sso', crumb='छात्रवृत्ति'),
 'about': dict(cluster='site', icon='ℹ️'), 'contact': dict(cluster='site', icon='✉️'),
 'privacy-policy': dict(cluster='site'), 'disclaimer': dict(cluster='site'),
 '404': dict(cluster='site', noindex=True, title='पेज नहीं मिला (404) | RajSSO', description='यह पेज उपलब्ध नहीं है। RajSSO की मुख्य SSO गाइड पर जाएं।'),
}
for n, upd in E.items():
    d = load(n); d.update(upd); d['dateModified'] = '2026-12-08' if n in ('index',) else d.get('dateModified'); save(n, d)

# home extras
h = load('index'); h['home']['h1Html'] = 'Rajasthan <span class="highlight">SSO ID</span> Login & New Registration 2026'; save('index', h)
# remove duplicate pages from content (they are 301-redirected now)
for dup in ('blog__how-to-create-sso-id', 'blog__forgot-sso-id-password-reset'):
    p = f'{D}/{dup}.json'
    if os.path.exists(p): os.remove(p)
print('enriched', len(E))
