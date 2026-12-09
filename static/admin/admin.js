// RajSSO Admin boot
import { S, VIEWS, $, load, draw, renderNav } from './core.js';
import './views.js';
$('#menu').onclick = () => $('#side').classList.toggle('open');
$('#theme').onclick = () => { const t = document.documentElement.dataset.t === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.t = t; localStorage.setItem('rajsso_admin_theme', t); };
try { await load(); } catch (e) { $('#view').textContent = 'Load error: ' + e.message; throw e; }
const h = decodeURIComponent(location.hash.slice(1)).split('/'); if (VIEWS[h[0]]) { S.route = h[0]; S.arg = h.slice(1).join('/') || null; }
window.__admin.loadMsgs(); draw();
