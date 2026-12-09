// Admin authentication helpers (PBKDF2 passwords, hashed bearer-token sessions stored in D1).
const ITER = 100000, SESSION_DAYS = 7;
const enc = new TextEncoder();
export const randomHex = (n = 32) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => b.toString(16).padStart(2, '0')).join('');
const b64 = (u8) => btoa(String.fromCharCode(...u8));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export async function sha256(v) { return b64(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(v)))); }
export async function hashPassword(pw, salt = randomHex(16)) {
  const key = await crypto.subtle.importKey('raw', enc.encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: ITER, hash: 'SHA-256' }, key, 256);
  return `pbkdf2$${ITER}$${salt}$${b64(new Uint8Array(bits))}`;
}
export async function verifyPassword(pw, stored) {
  try {
    const [alg, it, salt, exp] = String(stored).split('$');
    if (alg !== 'pbkdf2' || Number(it) !== ITER) return false;
    const a = unb64((await hashPassword(pw, salt)).split('$')[3]), b = unb64(exp);
    if (a.length !== b.length) return false;
    let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i];
    return d === 0;
  } catch { return false; }
}
export async function getAdmin(request, env) {
  const h = request.headers.get('Authorization') || ''; const t = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!t || t.length > 200) return null;
  return (await env.DB.prepare(`SELECT users.id, users.name, users.email, users.role FROM admin_sessions JOIN users ON users.id = admin_sessions.user_id WHERE admin_sessions.token_hash = ? AND admin_sessions.expires_at > ? AND users.role = 'admin' AND users.is_active = 1`).bind(await sha256(t), new Date().toISOString()).first()) || null;
}
export async function createSession(env, userId) {
  const token = randomHex(32); const expires = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
  await env.DB.prepare('INSERT INTO admin_sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)').bind(randomHex(16), userId, await sha256(token), expires).run();
  return { token, expires };
}
