// King Yazboz · © 2026 Senova Games — çevrimdışı çalışma
const V = 'king-yazboz-1.12';
const FONTS = 'king-yazboz-fonts-2';
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@800&family=Outfit:wght@400;500;600;700;800&display=swap';
const CORE = ['./', './index.html', './manifest.webmanifest',
  './assets/senova-splash.jpg', './assets/senova-mark.jpg',
  './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/favicon-32.png'];

// yazı tipleri de ilk açılışta saklanır; inmezse kurulum yine sürer
async function fonts() {
  try {
    const c = await caches.open(FONTS), r = await fetch(FONT_CSS);
    if (!r.ok) return;
    const css = await r.clone().text();
    await c.put(FONT_CSS, r);
    const urls = [...new Set(css.match(/https:[^)]+[.]woff2/g) || [])];
    await Promise.all(urls.map(u => fetch(u).then(f => f.ok && c.put(u, f))));
  } catch (err) {}
}
self.addEventListener('install', e => {
  e.waitUntil(Promise.all([caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, {cache: 'reload'})))), fonts()]).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== V && k !== FONTS).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// önce en yeni sayfa; ağ yoksa ya da 5 saniyede gelmezse saklanan sayfa
async function sayfa() {
  const sakli = () => caches.match('./index.html', {ignoreSearch: true});
  const ag = fetch('./index.html?' + Date.now(), {cache: 'no-store'}).then(async res => {
    if (!res.ok) throw new Error('sayfa');
    const c = await caches.open(V); await c.put('./index.html', res.clone());
    return res;
  });
  ag.catch(() => {});
  try {
    const res = await Promise.race([ag, new Promise(ok => setTimeout(ok, 5000))]);
    return res || (await sakli()) || await ag;
  } catch (err) { return (await sakli()) || Response.error(); }
}
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin === location.origin) {
    if (u.pathname.endsWith('/surum.json')) return;
    if (r.mode === 'navigate') { e.respondWith(sayfa()); return; }
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); }
      return res;
    })));
    return;
  }
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open(FONTS).then(c => c.match(r, {ignoreVary: true}).then(m => m || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') c.put(r, res.clone());
      return res;
    }))));
  }
});
