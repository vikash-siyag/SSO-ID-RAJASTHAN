/* RajSSO – tiny vanilla JS (no dependencies). Theme, mobile menu, services filter, SSO ID format checker, OMR exam list. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  // Theme toggle
  var tt = $('#themeToggle');
  function icon(t) { if (tt) tt.textContent = t === 'dark' ? '☀️' : '🌙'; }
  icon(document.documentElement.getAttribute('data-theme'));
  if (tt) tt.addEventListener('click', function () {
    var n = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', n);
    try { localStorage.setItem('theme', n); } catch (e) {}
    icon(n);
  });

  // Mobile menu
  var btn = $('#mobileMenuToggle'), nav = $('#mainNav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') === 'true';
      btn.setAttribute('aria-expanded', String(!open)); nav.classList.toggle('show', !open);
    });
    document.addEventListener('click', function (e) {
      if (nav.classList.contains('show') && !nav.contains(e.target) && !btn.contains(e.target)) { nav.classList.remove('show'); btn.setAttribute('aria-expanded', 'false'); }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('show')) { nav.classList.remove('show'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); } });
  }

  // Services filter
  var fb = $$('.filter-btn'), cards = $$('.service-card');
  fb.forEach(function (b) {
    b.addEventListener('click', function () {
      fb.forEach(function (x) { x.classList.remove('active'); }); b.classList.add('active');
      var f = b.getAttribute('data-filter');
      cards.forEach(function (c) { c.style.display = (f === 'all' || c.getAttribute('data-category') === f) ? 'flex' : 'none'; });
    });
  });

  // SSO ID format checker (general format check only; real validity is decided by the official portal)
  var cb = $('#checkSsoBtn'), inp = $('#ssoCheckInput'), out = $('#ssoCheckResult');
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function check() {
    var v = inp.value.trim(); out.className = 'tool-result show';
    if (!v) { out.classList.add('invalid'); out.textContent = '⚠️ कृपया अपनी SSO ID दर्ज करें।'; return; }
    if (/\s/.test(v)) { out.classList.add('invalid'); out.textContent = '❌ SSO ID में स्पेस नहीं होना चाहिए।'; return; }
    if (/[^a-zA-Z0-9._-]/.test(v)) { out.classList.add('invalid'); out.textContent = '❌ सामान्यतः केवल अक्षर, अंक, डॉट (.), अंडरस्कोर (_) और हाइफन (-) ही रखे जाते हैं।'; return; }
    out.classList.add('valid');
    out.innerHTML = '✅ फॉर्मेट सामान्य दिखता है: <code>' + esc(v) + '</code><br><small>यह केवल फॉर्मेट जांच है। ID सही है या नहीं, यह <a href="https://sso.rajasthan.gov.in" target="_blank" rel="noopener">आधिकारिक पोर्टल</a> पर लॉगिन से ही पता चलेगा। ID भूल गए हों तो <a href="/p/sso-forget-id.html">रिकवरी गाइड</a> देखें।</small>';
  }
  if (cb && inp && out) { cb.addEventListener('click', check); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); }); }

  // OMR landing: list exams the admin chose to show (no login needed)
  var ex = $('#omrExams');
  if (ex && window.fetch) {
    fetch('/api/omr/public', { headers: { Accept: 'application/json' } }).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || !d.ok || !d.exams || !d.exams.length) { ex.innerHTML = ''; return; }
      ex.innerHTML = d.exams.map(function (e) { return '<a class="omr-exam-chip" href="/omr/app.html?exam=' + encodeURIComponent(e.id) + '">' + esc(e.title || e.name) + '</a>'; }).join('');
    }).catch(function () { ex.innerHTML = ''; });
  }

  // Contact form -> real backend (/api/contact). Messages appear in Admin > Messages.
  window.handleContactSubmit = function (e) {
    e.preventDefault();
    var st = $('#formStatus'), f = $('#contactForm'); if (!st || !f) return;
    var btn = f.querySelector('button[type=submit],button:not([type])'); if (btn) btn.disabled = true;
    var body = { name: $('#userName').value, email: $('#userEmail').value, district: ($('#userDistrict') || {}).value || '', category: ($('#queryType') || {}).value || '', message: $('#userMessage').value, website: (f.querySelector('[name=website]') || {}).value || '' };
    st.style.display = 'block';
    fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok && d.ok, d: d }; }); })
      .then(function (x) {
        st.style.cssText = 'display:block;padding:.9rem;border-radius:8px;' + (x.ok ? 'background:#dcfce7;color:#15803d;border:1px solid #86efac' : 'background:#fee2e2;color:#b91c1c;border:1px solid #fca5a5');
        st.textContent = x.ok ? '✅ धन्यवाद! आपका संदेश दर्ज हो गया है। हम 24–48 घंटे में जवाब देने की कोशिश करेंगे।' : '❌ ' + ((x.d && x.d.error) || 'संदेश भेजा नहीं जा सका, कृपया बाद में कोशिश करें।');
        if (x.ok) f.reset();
      })
      .catch(function () { st.style.cssText = 'display:block;padding:.9rem;border-radius:8px;background:#fee2e2;color:#b91c1c'; st.textContent = '❌ नेटवर्क समस्या — कृपया दोबारा कोशिश करें।'; })
      .then(function () { if (btn) btn.disabled = false; });
  };
})();
