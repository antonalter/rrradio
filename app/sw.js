/* rrradio service worker · 09.12.2026
   Installable PWA + instant second start. Caches the shell (html, css, js, icons, halls, fonts).
   Never caches the API, audio, covers or the players (YouTube / Apple): those must stay live. */
const V = 'rr-shell-648';
const CORE = ['index.html', 'feed.html', 'app.css', 'feed.css', 'shell.css', 'shell.js', 'app.js', 'rrident.js', 'rrsupport.js', 'rrduty.js', 'rrbuild.js', 'feed.js', 'players.js', 'rrvis.js', 'rrmetro.css', 'rrline.css', 'rrcolor.js', 'rrgrow.js', 'rrcity.js', 'rrmetro.js', 'rrline.js', 'rrplaces.js', 'rrscene.js', 'rrmove.js', 'rrcast.js', 'rrband.js', 'rrmime.js', 'rrfolk.js', 'rrcrowd.js', 'rrstops.js', 'rrsites.js', 'rrsites_out.js', 'rrsites_fresh.js', 'rrsites_global.js', 'rrsites_club.js', 'rrsites_cellar.js', 'rrsites_tube.js', 'rrsites_clock.js', 'rrsites_taste.js', 'rrturns.js', 'rrroom.js', 'rooms.js', 'rooms.css', 'rrstage.js', 'logo.svg', 'icon.svg', 'icon.png', 'app.webmanifest'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE.map(u => new Request(u, { cache: 'reload' }))).catch(() => { })).then(() => self.skipWaiting())) });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())) });
const live = u => /\/api\/|\/stream\/|\.mp3|workers\.dev|youtube|ytimg|googlevideo|spotify|scdn|apple|mzstatic|telegram\.org/.test(u);
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || live(r.url)) return;
  const u = new URL(r.url), own = u.origin === location.origin, fonts = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!own && !fonts) return;
  if (r.mode === 'navigate') {   /* pages: network first so a new version shows at once, cache when offline or slow */
    e.respondWith(fetch(r).then(res => { const cp = res.clone(); caches.open(V).then(c => c.put(r, cp)); return res }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match('index.html'))));
    return;
  }
  /* everything else: stale-while-revalidate (files carry ?v= so a new version is a new URL) */
  e.respondWith(caches.open(V).then(c => c.match(r).then(m => {
    const net = fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res }).catch(() => m);
    return m || net;
  })));
});
