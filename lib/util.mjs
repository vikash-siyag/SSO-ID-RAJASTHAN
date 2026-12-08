// Isomorphic helpers (run in Node during the build AND in the admin panel in the browser).
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const stripTags = (h) => String(h ?? '').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
export const wordCount = (h) => { const t = stripTags(h); return t ? t.split(/\s+/).length : 0; };
export const abs = (site, path) => (/^https?:\/\//.test(path) ? path : site.baseUrl.replace(/\/$/, '') + (path.startsWith('/') ? path : '/' + path));
export const isoDate = (d) => String(d || '').slice(0, 10);
export const hiDate = (d) => {
  const m = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
  const [y, mo, da] = isoDate(d).split('-').map(Number);
  return y ? `${da} ${m[mo - 1]} ${y}` : '';
};
export const jsonLdSafe = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, '');
export const cx = (...a) => a.filter(Boolean).join(' ');
export const slugify = (s) => String(s).toLowerCase().trim().replace(/[^a-z0-9\u0900-\u097f]+/g, '-').replace(/^-+|-+$/g, '');
export const pathOf = (url) => { try { return new URL(url, 'https://x.invalid').pathname; } catch { return url; } };
// stable short hash for cache-busting asset URLs
export function hash32(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
// file path inside dist/ for a canonical URL path
export function distFile(url) { if (url === '/') return 'index.html'; if (url.endsWith('/')) return url.slice(1) + 'index.html'; return url.slice(1); }
