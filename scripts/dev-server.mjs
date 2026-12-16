#!/usr/bin/env node
// Local test server: the REAL Worker + in-memory SQLite (D1 shim) + dist/ as static assets + demo exams.
// Used for end-to-end browser testing:  node build.mjs && node scripts/dev-server.mjs   ->  http://localhost:8788
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import worker from '../worker/index.js';
import { makeDB, makeR2 } from '../tests/d1-shim.mjs';
const PORT = Number(process.env.PORT || 8788), DIST = new URL('../dist/', import.meta.url).pathname;
const SITE = `http://localhost:${PORT}`;
const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.csv': 'text/csv' };
const db = makeDB(); db.raw.exec("CREATE TABLE contact_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL, district TEXT, category TEXT, message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)");
const env = { DB: db, FILES: makeR2(), OMR_HASH_SECRET: 'dev-secret-0123456789abcdef', ADMIN_SETUP_KEY: 'dev', ALLOWED_ORIGINS: SITE,
  ASSETS: { async fetch(req) { const p = decodeURIComponent(new URL(req.url).pathname); const f = path.join(DIST, p); if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response('nf', { status: 404 }); return new Response(fs.readFileSync(f), { headers: { 'Content-Type': mime[path.extname(f)] || 'application/octet-stream' } }); } } };
const sha = (t) => crypto.createHash('sha256').update(t).digest('base64');
export const ADMIN_TOKEN = 'dev-admin-token-' + 'z'.repeat(24);
db.raw.prepare("INSERT INTO users(id,name,email,password_hash,role) VALUES('adm','Admin','a@dev.in','x','admin')").run();
db.raw.prepare("INSERT INTO admin_sessions(id,user_id,token_hash,expires_at) VALUES('sa','adm',?,?)").run(sha(ADMIN_TOKEN), '2999-01-01T00:00:00Z');
const A = async (m, p, b) => { const r = await worker.fetch(new Request(SITE + '/api/admin/omr' + p, { method: m, headers: { Origin: SITE, Authorization: 'Bearer ' + ADMIN_TOKEN, 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined }), env); const j = await r.json(); if (!j.ok && r.status >= 400) throw new Error(m + ' ' + p + ' ' + r.status + ' ' + JSON.stringify(j)); return j; };

export async function seed() {
  const subjects = ['Rajasthan GK', 'Indian History', 'Polity', 'Science', 'Reasoning', 'Maths'];
  for (const [name, total, date, e] of [['RAS Pre 2026', 150, '2026-12-06', false], ['CET 2026 Senior Secondary', 150, '2026-12-01', true]]) {
    const ex = await A('POST', '/exams', { name, exam_date: date, total_questions: total, max_marks: total, correct_marks: 1, negative: '1/3', unattempted_marks: 0, has_option_e: e, e_marks: 0, qualify_percent: 40, verification_mode: 'auto', max_submissions: 3, result_visibility: 'full' });
    const id = ex.id; const shifts = [];
    for (const [sn, codes] of [['Shift 1 - Morning', [['A', '⭐'], ['B', '▲']]], ['Shift 2 - Afternoon', [['C', '●'], ['D', '■']]]]) {
      const sh = (await A('POST', `/exams/${id}/shifts`, { name: sn, shift_date: date })).id; shifts.push(sh);
      for (const [code, symbol] of codes) {
        const se = (await A('POST', `/shifts/${sh}/series`, { code, symbol })).id;
        const rnd = crypto.createHash('sha256').update(name + code).digest();
        let csv = 'qno,seq,series_code,question,option_a,option_b,option_c,option_d,correct,subject,topic\n';
        for (let q = 1; q <= total; q++) { const k = 'ABCD'[rnd[q % 32] % 4]; csv += `${q},${q},${code},"Question ${q}",a,b,c,d,${k},${subjects[Math.floor((q - 1) / (total / subjects.length))]},\n`; }
        await A('POST', `/series/${se}/import`, { format: 'csv', data: csv, commit: true });
      }
    }
    await A('PUT', `/exams/${id}`, { settings: { show_on_home: true, home_title: name, links: [{ label: 'WhatsApp channel', sub: 'Answer keys & result updates first', url: 'https://whatsapp.com/channel/demo', kind: 'whatsapp' }, { label: 'Telegram', sub: 'All Rajasthan exam news', url: 'https://t.me/demo', kind: 'telegram' }] } });
    if (id === 2) await A('PUT', `/shifts/${shifts[0] || 3}/flags`, { items: [{ seq: 3, status: 'cancelled', note: 'Question printed with a missing option — treated as deleted for everyone.' }, { seq: 5, doubtful: true, note: 'Two options are defensible. We marked the most likely one; if the board key differs, marks are recalculated automatically.' }] });
    await A('PUT', `/exams/${id}/status`, { status: 'open' });
  }
}
if (process.argv[1] && process.argv[1].endsWith('dev-server.mjs')) {
  await seed();
  http.createServer(async (rq, rs) => {
    const chunks = []; for await (const c of rq) chunks.push(c); const body = Buffer.concat(chunks);
    const res = await worker.fetch(new Request(SITE + rq.url, { method: rq.method, headers: { ...rq.headers, 'cf-connecting-ip': '10.0.0.' + (rq.socket.remotePort % 250) }, body: ['GET', 'HEAD'].includes(rq.method) ? undefined : body, redirect: 'manual' }), env);
    const h = {}; res.headers.forEach((v, k) => (h[k] = v)); rs.writeHead(res.status, h); rs.end(Buffer.from(await res.arrayBuffer()));
  }).listen(PORT, () => console.log('dev server', SITE, '| admin token:', ADMIN_TOKEN));
}
