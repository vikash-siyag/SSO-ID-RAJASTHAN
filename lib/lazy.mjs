// Loads Google Analytics / AdSense after first interaction (or 3.5s after load) so they don't block rendering.
const RE = /<script\b[^>]*\bsrc="(https:\/\/(?:www\.googletagmanager\.com\/gtag\/js|pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js)[^"]*)"[^>]*><\/script>/g;
export function lazyThirdParty(html) {
  const urls = [];
  const out = html.replace(RE, (_, u) => { urls.push(u); return ''; });
  if (!urls.length) return html;
  const js = `<script>(function(){var u=${JSON.stringify(urls)},d,E=['pointerdown','keydown','scroll','touchstart'];function go(){if(d)return;d=1;u.forEach(function(s){var e=document.createElement('script');e.src=s;e.async=true;if(s.indexOf('adsbygoogle')>0)e.crossOrigin='anonymous';document.head.appendChild(e)})}E.forEach(function(n){addEventListener(n,go,{once:true,passive:true})});addEventListener('load',function(){setTimeout(go,3500)})})();</script>`;
  return out.replace('</body>', () => js + '\n</body>');
}

// Puts the stylesheet inside the page so the first paint does not wait for a second request.
export function inlineCss(html, css) {
  const min = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{};])\s*/g, '$1');
  return html.replace(/<link rel="stylesheet" href="\/?(?:\.\.\/)*assets\/css\/style\.css[^"]*">/, () => `<style>${min}</style>`);
}
