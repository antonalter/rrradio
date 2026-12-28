/* sw.js (v32, Anton 26 Dec: "собирай" the installable mini-app). The game installs from the browser to the home screen or the dock and
   opens again at once. It keeps the game's own files (pages, scripts, pictures, the lists of the stations) and shows the last ones it has
   when the network is slow or gone; the next start brings the new ones. Never kept: YouTube and everything it plays, the radio server, the
   weather, the payments. The scope is the game's folder, so the rest of the site is not touched */
const V = 'rr-game-next-382', CORE = ['./', './index.html', './app.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))).catch(() => { })).then(() => self.skipWaiting())) });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(K => Promise.all(K.filter(k => k.startsWith('rr-game-') && k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())) });
const live = u => /\/api\/|\/stream\/|workers\.dev|trycloudflare|youtube|ytimg|googlevideo|open-meteo|lemonsqueezy|telegram\.org/.test(u);
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || live(r.url)) return;
  const u = new URL(r.url), own = u.origin === location.origin && u.pathname.startsWith('/rrradio/'), fonts = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!own && !fonts) return;
  if (r.mode === 'navigate') {   /* the page: the network first, so a new version shows at once; the kept one when there is no network */
    e.respondWith(fetch(r).then(res => { if (res.ok) { const cp = res.clone(); caches.open(V).then(c => c.put('./index.html', cp)) } return res }).catch(() => caches.match('./index.html')));
    return;
  }
  /* the rest: what is kept answers at once, and the network refreshes it for next time (the files carry ?v=, so a new version is a new address) */
  e.respondWith(caches.open(V).then(c => c.match(r).then(m => { const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res }).catch(() => m); return m || net })));
});
