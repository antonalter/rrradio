/* rrradio app · prototype 1 (08.12.2026)
   One shell for the site, Telegram and (later) the extension. Plain JS, no build step, no patches.
   Sections: config · state · radio data · sound · station and track · chrome · gestures · ride · visuals · map · sheets · first run · start */
'use strict';

/* ================= config ================= */
const API = 'https://rrradio-radio.rrradio.workers.dev';
const LANDING = 'https://antonalter.github.io/rrradio/';
/* the city: the line order, and where each station sits on the depth rings (r: 0 centre … 1 Void) */
const ST = {
  fresh:  { name: 'Arrivals Hall',        short: 'Arrivals',   c: '#3cc8ff', hall: 'fresh-1-carousel',     pat: 'runway',  r: .95, a: 315, mood: 'everything new, fresh arrivals',   lv: 'point of arrival' },
  clock:  { name: 'State Library',        short: 'Library',    c: '#34d98a', hall: 'clock-1-reading-room', pat: 'arches',  r: .55, a: 50,   mood: 'quiet, attentive',    lv: 'orbit' },
  global: { name: 'Global Groove Center', short: 'GGC',        c: '#ffb12b', hall: 'global-2-avenue',      pat: 'lattice', r: .55, a: 300, mood: 'the whole world',             lv: 'orbit' },
  club:   { name: 'Dance Union Square',   short: 'Union Sq',   c: '#ff4fa6', hall: 'club-1-platform',      pat: 'squares', r: 0,   a: 0,   mood: 'to dance',            lv: 'city centre' },
  cellar: { name: 'Haunted Powerhouse',   short: 'Powerhouse', c: '#a98bff', hall: 'cellar-1-boiler-hall', pat: 'scan',    r: .55, a: 220, mood: 'dark and loud',       lv: 'orbit' },
  tube:   { name: 'Lakefield',            short: 'Lakefield',  c: '#6f8dff', hall: 'tube-1-pier',          pat: 'waves',   r: .55, a: 130,  mood: 'water, guitars, air', lv: 'orbit' },
  taste:  { name: 'Deepot',               short: 'Deepot',     c: '#e0673c', hall: 'taste-1-nave',         pat: 'vault',   r: .95, a: 135, mood: 'the diggers’ depth',     lv: 'Void · depot' }
};
const LINE = ['fresh', 'clock', 'global', 'club', 'cellar', 'tube', 'taste'];
const DEPTHS = [['Core', .25, 'your core'], ['Orbit', .55, 'neighbours in the scene'], ['Drift', .76, 'far connections'], ['Void', .95, 'what nobody talks about']];

/* ================= state ================= */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const app = $('#app');
const store = {
  get(k, d) { try { const v = localStorage.getItem('rr-app-' + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } },
  set(k, v) { try { localStorage.setItem('rr-app-' + k, JSON.stringify(v)) } catch (e) { } }
};
const S = { data: null, ch: null, on: false, peek: 0, ride: null, depth: store.get('depth', 'Core'), vis: store.get('vis', true), doors: store.get('doors', true), admin: /admin/.test(location.hash) };
const TG = window.Telegram && Telegram.WebApp && Telegram.WebApp.platform && Telegram.WebApp.platform !== 'unknown' ? Telegram.WebApp : null;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const mmss = x => { x = Math.max(0, Math.round(x)); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0') };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})` };
const mix = (a, b, t) => { const p = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] }, A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') };
const theme = () => document.body.dataset.t || '';
const col = k => { const c = ST[k].c; return theme() === 'paper' ? mix(c, '#121a38', .38) : theme() === 'blue' ? mix(c, '#ffffff', .15) : c };
const cssv = n => getComputedStyle(document.body).getPropertyValue(n).trim();
const station = k => S.data && S.data.stations.find(s => s.id === (k || S.ch));
const step = n => LINE[(LINE.indexOf(S.ch) + n + LINE.length) % LINE.length];

/* ================= radio data ================= */
async function poll() {
  try {
    const d = await fetch(API + '/api/stations', { cache: 'no-store' }).then(r => r.json());
    const before = station() && station().now && station().now.id;
    S.data = d;
    if (!S.ch) { setStation(firstStation()); return }
    const now = station().now;
    if (now && now.id !== before) { if (before) heard(true); showTrack() }
  } catch (e) { $('.here .nm').textContent = 'radio unavailable' }
}
function firstStation() {
  const last = store.get('ch', null); if (ST[last]) return last;
  const h = new Date().getHours(), part = h < 6 ? 'night' : h < 11 ? 'morning' : h < 17 ? 'day' : h < 22 ? 'evening' : 'night';
  const s = S.data && S.data.stations.find(x => x.part === part); return s ? s.id : 'club';
}
function upcoming(k) {
  const s = station(k); if (!s || !s.now) return [];
  let acc = Math.max(0, s.now.started + s.now.dur - Date.now() / 1e3);
  return (s.next || []).map(t => { const e = acc; acc += t.dur || 0; return { ...t, eta: e } });
}

/* ================= sound ================= */
const au = new Audio(); au.crossOrigin = 'anonymous'; au.preload = 'none';
let actx = null, an = null; const fb = new Uint8Array(128);
function graph() {
  if (actx) return;
  try { actx = new (window.AudioContext || window.webkitAudioContext)(); const src = actx.createMediaElementSource(au); an = actx.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .7; src.connect(an); an.connect(actx.destination) } catch (e) { }
}
function listen() {
  if (!S.ch) return;
  au.src = `${API}/stream/${S.ch}.mp3?t=${Date.now()}`; graph(); actx && actx.resume();
  au.play().catch(() => toast('Tap again to turn the sound on'));
  S.on = true; S.t0 = Date.now(); ppIcon(); calmSoon();
  if (TG) try { TG.HapticFeedback.impactOccurred('light') } catch (e) { }
}
function stop() { au.pause(); au.removeAttribute('src'); au.load(); S.on = false; ppIcon(); wake() }
function ppIcon() { $('.pp').innerHTML = S.on ? '<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>' }

/* ================= signals for the algorithm ================= */
function signal(kind, extra) {
  const n = station() && station().now; const L = store.get('signals', []);
  L.push({ t: Date.now(), st: S.ch, id: n && n.id, artist: n && n.artist, title: n && n.title, kind, depth: S.depth, ...extra });
  store.set('signals', L.slice(-800));
}
function heard(done) { if (!S.on) return; signal('heard', { done: !!done, sec: Math.round((Date.now() - (S.t0 || Date.now())) / 1000) }); S.t0 = Date.now() }

/* ================= station and track ================= */
const lineEl = $('.line');
LINE.forEach((k, i) => { const b = document.createElement('button'); b.className = 'nd'; b.dataset.k = k; b.style.left = (i / 6 * 100) + '%'; b.title = ST[k].name; b.innerHTML = '<i></i>'; b.onclick = e => { e.stopPropagation(); go(k) }; lineEl.appendChild(b) });
let locFlip = 0;
function setStation(k) {
  S.ch = k; store.set('ch', k); S.peek = 0; app.classList.remove('peeking');
  const seen = new Set(store.get('seen', [])); seen.add(k); store.set('seen', [...seen]);
  const imgs = $$('.loc img'); locFlip ^= 1; const im = imgs[locFlip], old = imgs[locFlip ^ 1];
  im.onload = () => { im.classList.add('on'); old.classList.remove('on') }; im.src = 'halls/' + ST[k].hall + '.svg';
  LINE.forEach(x => { if (x !== k) { const p = new Image(); p.src = 'halls/' + ST[x].hall + '.svg' } });
  paint(); showTrack(true);
}
function paint() {
  document.body.style.setProperty('--acc', col(S.ch));
  $('.here .nm').textContent = ST[S.ch].name;
  $$('.line .nd').forEach(n => { n.style.setProperty('--h', col(n.dataset.k)); n.classList.toggle('on', n.dataset.k === S.ch) });
  const p = step(-1), n = step(1);
  $('.hu').innerHTML = `<span>↓</span><b>${ST[p].short}</b>`; $('.hu').style.setProperty('--h', col(p));
  $('.hd').innerHTML = `<b>${ST[n].short}</b><span>↑</span>`; $('.hd').style.setProperty('--h', col(n));
  $('.hl').textContent = S.peek ? 'now' : ''; $('.hr').textContent = 'coming up';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = cssv('--bg') || '#060607';
  if (TG) try { TG.setHeaderColor(cssv('--bg')); TG.setBackgroundColor(cssv('--bg')) } catch (e) { }
}
let shown = null;
function showTrack(force) {
  const s = station(), n = s && s.now; if (!n) return;
  if (n.id === shown && !force) return; shown = n.id;
  const ti = $('.ti'); ti.textContent = n.title || ''; ti.style.animation = 'none'; void ti.offsetWidth; ti.style.animation = '';
  $('.an').textContent = n.artist || '';
  cover(n); tags(n); $('.lk').classList.remove('on'); progress();
}
function cover(n) {
  const c = $('.art canvas'), x = c.getContext('2d'), W = c.width, bg = cssv('--bg2') || '#0f0f12', fg = cssv('--fg') || '#efebe2';
  x.fillStyle = bg; x.fillRect(0, 0, W, W);
  for (let i = 0; i < 30; i++) { x.beginPath(); for (let j = 0; j < 60; j++) { const p = linPt(ST[S.ch].pat, i, j, W, W, 0); j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]) } x.strokeStyle = i % 6 === 2 ? rgba(col(S.ch), .9) : rgba(fg, .3); x.lineWidth = 1.3; x.stroke() }
  x.fillStyle = bg; x.fillRect(0, W * .74, W, W * .26); x.fillStyle = col(S.ch); x.font = "800 52px 'Roboto Flex'"; x.fillText((n.artist || 'rrradio').slice(0, 18), 30, W * .88);
  const im = $('.art img'); im.classList.remove('on');
  if (n.cover) { im.onload = () => im.classList.add('on'); im.onerror = () => im.classList.remove('on'); im.src = `${API}/api/cover/${n.id}` } else im.removeAttribute('src');
}
function progress() {
  const n = station() && station().now; if (!n) return;
  const el = Date.now() / 1e3 - n.started;
  $('.prog b').style.width = clamp(el / n.dur) * 100 + '%'; $('.p0').textContent = mmss(el); $('.p1').textContent = mmss(n.dur);
}

/* tags: small reasons to stay curious */
const mbCache = store.get('mb', {});
function tags(n) {
  const box = $('.tags'), L = [];
  const heardArtists = new Set(store.get('artists', []));
  if (S.ch === 'fresh') L.push(['arrival', 'hot']);
  if (S.ch === 'taste') L.push(['digger pick', 'deep']);
  L.push(heardArtists.has(n.artist) ? ['back again', ''] : ['new to you', 'hot']);
  if (n.dur > 420) L.push(['long track', '']);
  heardArtists.add(n.artist); store.set('artists', [...heardArtists].slice(-2000));
  const draw = extra => { box.innerHTML = L.concat(extra.map(t => [t, ''])).slice(0, 4).map(([t, c]) => `<button class="tag ${c}" data-tag="${esc(t)}">${esc(t)}</button>`).join('') };
  draw([]);
  mbTags(n.artist).then(t => { if (station().now.id === n.id) draw(t.slice(0, 2)) });
}
async function mbTags(artist) {
  if (!artist) return []; if (mbCache[artist]) return mbCache[artist];
  try {
    const r = await fetch(`https://musicbrainz.org/ws/2/artist/?query=${encodeURIComponent('artist:"' + artist + '"')}&fmt=json&limit=1`).then(r => r.json());
    const t = ((r.artists && r.artists[0] && r.artists[0].tags) || []).sort((a, b) => b.count - a.count).map(x => x.name).slice(0, 3);
    mbCache[artist] = t; store.set('mb', Object.fromEntries(Object.entries(mbCache).slice(-300))); return t;
  } catch (e) { return [] }
}

/* ================= chrome: shows on touch, rests while you listen ================= */
let calmT = 0;
function wake() { app.classList.remove('calm'); calmSoon() }
function calmSoon() { clearTimeout(calmT); calmT = setTimeout(() => { if (S.on && !S.ride && !$('.sheet.on') && !$('.map.on')) app.classList.add('calm') }, 4500) }
let toastT = 0;
function toast(t) { const e = $('.toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1900) }

/* ================= gestures ================= */
let p0 = null;
app.addEventListener('pointerdown', e => {
  if (e.target.closest('button,a,input,.sheet,.map,.first,.info')) { wake(); return }
  p0 = [e.clientX, e.clientY, Date.now(), app.classList.contains('calm')]; paint(); app.classList.add('touch');
});
addEventListener('pointermove', e => { if (!p0) return; if (Math.hypot(e.clientX - p0[0], e.clientY - p0[1]) > 10) app.classList.remove('calm') });
addEventListener('pointerup', e => {
  app.classList.remove('touch'); if (!p0) return;
  const dx = e.clientX - p0[0], dy = e.clientY - p0[1], dt = Date.now() - p0[2], wasCalm = p0[3]; p0 = null;
  if (Math.hypot(dx, dy) < 12 && dt < 450) { if (!S.on) listen(); else if (wasCalm) wake(); else app.classList.add('calm'); return }
  wake();
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 44 || dt > 900) return;
  if (Math.abs(dx) > Math.abs(dy) * 1.2) peek(dx < 0 ? 1 : -1);
  else if (Math.abs(dy) > Math.abs(dx) * 1.2) go(step(dy < 0 ? 1 : -1));
});
addEventListener('pointercancel', () => { p0 = null; app.classList.remove('touch') });
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input')) return;
  const k = e.key; wake();
  if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); peek(k === 'ArrowRight' ? 1 : -1) }
  else if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); go(step(k === 'ArrowDown' ? 1 : -1)) }
  else if (k === ' ') { e.preventDefault(); S.on ? stop() : listen() }
  else if (k === 'm') openMap(); else if (k === 'Escape') { closeInfo(); closeSheet(); closeMap() } else if (k === 'i') sheetRead()
});
/* left and right: the live stream has no skip, so you look ahead at what is coming */
function peek(dir) {
  if (S.ride) return;
  const L = upcoming().slice(0, 3), n = clamp(S.peek + dir, 0, L.length);
  if (n === S.peek) { $('.art').animate([{ translate: '0 0' }, { translate: (dir > 0 ? -14 : 14) + 'px 0' }, { translate: '0 0' }], { duration: 240 }); return }
  S.peek = n;
  if (n) { const t = L[n - 1]; $('.peek .k').textContent = (n === 1 ? 'next' : 'later') + ' · in ' + mmss(t.eta); $('.peek .t').textContent = t.title; $('.peek .a').textContent = t.artist; $('.peek').animate([{ translate: (dir * 110) + '% 0', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' }) }
  app.classList.toggle('peeking', !!n); paint();
}

/* ================= buttons ================= */
const ACT = {
  play: () => S.on ? stop() : listen(),
  like: () => { const b = $('.lk'); b.classList.toggle('on'); const on = b.classList.contains('on'); signal(on ? 'like' : 'unlike'); if (on) toast('♥ Kept · the station will remember'); if (TG && on) try { TG.HapticFeedback.notificationOccurred('success') } catch (e) { } },
  notvibe: () => { signal('notvibe'); toast('Less of this on ' + ST[S.ch].short); S.nv = (S.nv || 0) + 1; if (S.nv === 3) setTimeout(() => sheetDeepot('Want the station to tune itself to you?'), 700) },
  flag: () => sheet(`<h3>What’s wrong?</h3>${['Wrong song', 'Bad sound', 'Wrong station for it', 'Repeats'].map(x => `<button class="row" data-flag="${x}">${x}</button>`).join('')}`),
  queue: sheetQueue, read: sheetRead, map: openMap, mapclose: closeMap, settings: sheetSettings, close: closeSheet,
  about: () => sheetDeepot(), help: () => firstRun(true), readclose: closeInfo, admin: () => sheetAdmin()
};
app.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (a) { ACT[a.dataset.act] && ACT[a.dataset.act](); return }
  const f = e.target.closest('[data-flag]'); if (f) { signal('flag', { why: f.dataset.flag }); closeSheet(); toast('Flag: ' + f.dataset.flag.toLowerCase()); return }
  const g = e.target.closest('[data-go]'); if (g) { closeSheet(); closeMap(); go(g.dataset.go); return }
  const t = e.target.closest('[data-tag]'); if (t) { signal('tag', { tag: t.dataset.tag }); toast(`«${t.dataset.tag}» — noted, digging that way`); return }
  const th = e.target.closest('[data-theme]'); if (th) { document.body.dataset.t = th.dataset.theme; store.set('theme', th.dataset.theme); paint(); showTrack(true); sheetSettings(); return }
  const tg = e.target.closest('[data-tog]'); if (tg) { const k = tg.dataset.tog; S[k] = !S[k]; store.set(k, S[k]); document.body.classList.toggle('novis', !S.vis); sheetSettings(); return }
  const d = e.target.closest('[data-depth]'); if (d) { pickDepth(d.dataset.depth); return }
});

/* ================= the ride: doors close, the train runs, doors open ================= */
function go(k) {
  if (!k || k === S.ch || S.ride) return;
  heard(false); closeSheet();
  const from = S.ch; S.ride = { from, to: k, t0: performance.now() };
  if (S.on) { S.ch = k; listen(); S.ch = from }                         /* the sound changes at once */
  if (TG) try { TG.HapticFeedback.selectionChanged() } catch (e) { }
  app.classList.add('riding'); if (S.doors) app.classList.add('shut');
  const sw = $('.sweep'); sw.textContent = ST[k].name; sw.style.color = col(k); sw.classList.remove('fly'); void sw.offsetWidth; sw.classList.add('fly');
  setTimeout(() => setStation(k), S.doors ? 330 : 450);
  setTimeout(() => app.classList.remove('shut'), 900);
  setTimeout(() => {
    app.classList.remove('riding'); S.ride = null; calmSoon();
    const rode = store.get('rode', 0); store.set('rode', rode + 1);
    if (!rode) phrase('take a rrride'); else if (k === 'fresh') phrase('frrresh off the train'); else if (k === 'taste') phrase('welcome back on boarrrd');
  }, 1150);
}
function phrase(t) { let i = 0; const el = $('.phrase'), iv = setInterval(() => { i++; el.textContent = t.slice(0, i); if (i >= t.length) { clearInterval(iv); setTimeout(() => el.textContent = '', 2400) } }, 70) }
$('.rrr').innerHTML = '<span>r</span>'.repeat(40);

/* ================= visuals: hairline architecture, the tunnel, beats ================= */
const N = 28, K = 64;
function linPt(pat, i, j, W, H, t, G) {
  const v = i / (N - 1), u = j / (K - 1); G = G || { x: W / 2, y: H * .47, R: W * .25 }; const cx = G.x, cy = G.y, R0 = G.R;
  switch (pat) {
    case 'runway': { const x0 = cx + (v - .5) * W * .02, x1 = cx + (v - .5) * W * 3.4, e = Math.pow(u, 1.6); return [x0 + (x1 - x0) * e, cy + (H * 1.05 - cy) * e] }
    case 'arches': { const rw = R0 + v * Math.max(W, H) * .75, top = cy, base = H * 1.05, leg = (base - top) / (2 * (base - top) + Math.PI * rw); if (u < leg) return [cx - rw, base - (base - top) * (u / leg)]; if (u > 1 - leg) return [cx + rw, top + (base - top) * ((u - (1 - leg)) / leg)]; const a = Math.PI * (1 - (u - leg) / (1 - 2 * leg)); return [cx + Math.cos(a) * rw, top - Math.sin(a) * rw] }
    case 'lattice': { const d = i % 2 ? 1 : -1, k = Math.floor(i / 2) - N / 4, sp = H * .09, xx = u * W; return [xx, cy + k * sp + d * (xx - cx) * .58] }
    case 'squares': { const p = u * 4, side = Math.floor(p) % 4, f = p % 1, hw = R0 + v * Math.max(W, H) * .7, sq = [[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]], A = sq[side], B = sq[side + 1]; return [cx + (A[0] + (B[0] - A[0]) * f) * hw, cy + (A[1] + (B[1] - A[1]) * f) * hw] }
    case 'scan': { const y = H * (.06 + v * .94); return [u * W, y + Math.sin(u * 10 + v * 14 + t * .6) * H * .012 * (1 + 3 * Math.exp(-Math.pow((u - .5) * 3, 2)))] }
    case 'waves': { const y = cy + Math.pow(v, 1.5) * (H * 1.02 - cy); return [u * W, y + Math.sin(u * 9 + v * 6 + t * .8) * H * .008 * (1 + v * 2)] }
    case 'vault': { const a = v * Math.PI * 2, L = R0 + Math.hypot(W, H) * u; return [cx + Math.cos(a) * L, cy + Math.sin(a) * L] }
  }
  return [u * W, v * H];
}
const fx = $('#fx'), fxx = fx.getContext('2d'); let W = 0, H = 0, DPR = 1;
function size() { DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; fx.width = W * DPR; fx.height = H * DPR; fxx.setTransform(DPR, 0, 0, DPR, 0, 0); if ($('.map.on')) mapSize() }
addEventListener('resize', size);
let fl = 0, bass = 0, avg = 0, lastOn = 0, zc = 0, lastF = 0;
function beats(now) {
  if (!(an && S.on && !au.paused)) { fl *= .9; bass *= .9; return }
  an.getByteFrequencyData(fb); const b = (fb[1] + fb[2] + fb[3] + fb[4]) / 4; avg = avg * .95 + b * .05; bass = b / 255;
  if (b > avg * 1.22 + 6 && b > 100 && now - lastOn > 230) { fl = 1; lastOn = now }
}
function drawFx(now) {
  const x = fxx; x.clearRect(0, 0, W, H); if (!S.vis || !S.ch) return;
  const art = $('.art').getBoundingClientRect(), G = { x: art.left + art.width / 2, y: art.top + art.height / 2, R: art.width * .72 };
  const t = now / 1000, fg = cssv('--fg') || '#efebe2', ac = col(S.ch), wob = 1 + bass * .6;
  let m = 0; if (S.ride) { const u = clamp((now - S.ride.t0) / 1150); m = Math.sin(Math.PI * u) }
  for (let i = 0; i < N; i++) {
    x.beginPath();
    for (let j = 0; j < K; j++) {
      let p = linPt(ST[S.ch].pat, i, j, W, H, t * wob, G);
      if (m > 0) { const a = j / (K - 1) * Math.PI * 2, z = ((i / N + zc) % 1), r = 20 + Math.pow(z, 2.2) * Math.hypot(W, H) * .7; const q = [G.x + Math.cos(a) * r, G.y + Math.sin(a) * r]; p = [p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m] }
      j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]);
    }
    const acc = i % 6 === 2; x.strokeStyle = rgba(acc ? ac : fg, acc ? .55 + .45 * fl : .2 + .08 * bass); x.lineWidth = acc ? .8 + 1.4 * fl : .5; x.stroke();
  }
  /* no rim: the lines dissolve where the record sits */
  x.globalCompositeOperation = 'destination-out';
  const g = x.createRadialGradient(G.x, G.y, 0, G.x, G.y, G.R * 1.15); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
}
let rx = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const lite = TG || matchMedia('(pointer:coarse)').matches; if (lite && now - lastF < 31) return;
  const dt = Math.min(.05, (now - lastF) / 1000); lastF = now;
  beats(now); fl *= Math.exp(-dt * 6);
  zc = (zc + dt * (S.ride ? 1.6 : .02)) % 1;
  document.body.style.setProperty('--f', fl.toFixed(2)); document.body.style.setProperty('--b', bass.toFixed(2)); const on = $('.line .nd.on'); on && on.style.setProperty('--f', fl.toFixed(2)); $('.here').style.setProperty('--f', fl.toFixed(2));
  const r = $('.rrr'); const riding = !!S.ride; r.style.opacity = riding ? 1 : 0;
  if (riding) { const u = clamp((now - S.ride.t0) / 1150), sp = Math.sin(Math.PI * u); rx -= dt * (300 + 2000 * sp); if (rx < -700) rx += 700; r.style.transform = `translateX(${rx}px)`; r.style.color = col(S.ride.to); [...r.children].forEach(s => { s.style.transform = `scaleX(${1 + sp})`; s.style.marginRight = sp * 18 + 'px' }) }
  drawFx(now); if ($('.map.on')) drawMap(now);
  if ((now / 1000 | 0) !== frame.s) { frame.s = now / 1000 | 0; progress() }
}

/* ================= the city map: the line folds into rings of depth ================= */
const mc = $('.map canvas'), mx = mc.getContext('2d'); let mapT0 = 0, mapOpen = false;
function mapSize() { mc.width = innerWidth * DPR; mc.height = innerHeight * DPR; mx.setTransform(DPR, 0, 0, DPR, 0, 0) }
function openMap() { mapSize(); mapOpen = true; mapT0 = performance.now(); $('.map').classList.add('on'); const seen = store.get('seen', []).length; $('.pass').textContent = `City passport: ${seen} of 7 stations` + (seen < 7 ? ' · not yet visited: ' + LINE.filter(k => !store.get('seen', []).includes(k)).map(k => ST[k].short).join(', ') : ' · the whole city is yours'); if (TG) try { TG.BackButton.show() } catch (e) { } }
function closeMap() { $('.map').classList.remove('on'); mapOpen = false; if (TG && !$('.sheet.on')) try { TG.BackButton.hide() } catch (e) { } }
function mapPos(k, t) {
  const w = innerWidth, h = innerHeight, cx = w / 2, cy = h * .56, R = Math.min(w * .43, h * .36);
  const L = lineEl.getBoundingClientRect(), i = LINE.indexOf(k), a = [L.left + i / 6 * L.width, L.top + 17];
  const s = ST[k], b = [cx + s.r * R * Math.sin(s.a * Math.PI / 180), cy - s.r * R * Math.cos(s.a * Math.PI / 180)];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, cx, cy, R];
}
/* a point on the way between two stations: it slides along the rings (radius and angle change together), never a straight cut */
let trip = null;
function ringPt(a, b, u, cx, cy, R) {
  const A = ST[a], B = ST[b]; let a0 = A.r ? A.a : B.a, a1 = B.r ? B.a : A.a, d = ((a1 - a0 + 540) % 360) - 180;
  const r = (A.r + (B.r - A.r) * u) * R, g = (a0 + d * u) * Math.PI / 180; return [cx + r * Math.sin(g), cy - r * Math.cos(g)];
}
function drawMap(now) {
  const w = innerWidth, h = innerHeight, t = ease(clamp((now - mapT0) / 700)), x = mx, fg = cssv('--fg') || '#efebe2';
  x.clearRect(0, 0, w, h); const [, , cx, cy, R] = mapPos('club', 1);
  /* the rings breathe with the bass and flash on the beat */
  DEPTHS.forEach(([n, r], i) => { const rr = r * R * t + bass * 5 * (i + 1) / 4; x.beginPath(); x.arc(cx, cy, rr, 0, 7); x.strokeStyle = rgba(fg, (.14 + i * .05 + fl * .18) * t); x.lineWidth = .8 + fl * .6; x.stroke(); x.font = "500 10px Geologica"; x.fillStyle = rgba(fg, .5 * t); x.textAlign = 'center'; x.fillText(n.toUpperCase(), cx, cy - rr - 6) });
  for (let k = 1; k < 4; k++) { x.beginPath(); x.arc(cx, cy, R * .95 * t + k * (6 + bass * 6), 0, 7); x.strokeStyle = rgba('#f5964a', (.22 + fl * .3) / k * t); x.stroke() }
  /* the straight line of the player melts away while the stations settle on their rings */
  if (t < 1) { x.beginPath(); LINE.forEach((k, i) => { const p = mapPos(k, t); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]) }); x.strokeStyle = rgba(fg, .85 * (1 - t)); x.lineWidth = 1; x.stroke() }
  /* the ride: a soft trail along the rings from here to there */
  let tu = 0; if (trip) {
    tu = ease(clamp((now - trip.t0) / 950)); x.beginPath();
    for (let s = 0; s <= 40; s++) { const p = ringPt(trip.from, trip.to, s / 40 * tu, cx, cy, R); s ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]) }
    x.strokeStyle = rgba(col(trip.to), .9); x.lineWidth = 1.5; x.stroke();
    const p = ringPt(trip.from, trip.to, tu, cx, cy, R); x.beginPath(); x.arc(p[0], p[1], 6 + fl * 4, 0, 7); x.fillStyle = col(trip.to); x.fill();
    if (tu >= 1 && !trip.done) { trip.done = 1; const k = trip.to; setTimeout(() => { closeMap(); trip = null; go(k) }, 120) }
  }
  LINE.forEach(k => {
    const p = mapPos(k, t), on = k === S.ch, c = col(k);
    if (on) { x.beginPath(); x.arc(p[0], p[1], 14 + fl * 10 + bass * 4, 0, 7); x.strokeStyle = rgba(c, .5); x.stroke() }
    x.beginPath(); x.arc(p[0], p[1], on ? 9 : 7, 0, 7); x.fillStyle = on ? c : (cssv('--bg') || '#060607'); x.fill(); x.strokeStyle = c; x.lineWidth = 2; x.stroke();
    x.globalAlpha = t; x.font = "700 15px 'Roboto Flex'"; x.fillStyle = c; x.textAlign = 'center'; x.fillText(ST[k].short, p[0], p[1] + 28);
    const s = station(k); if (s && s.now) { x.font = "300 11px Geologica"; x.fillStyle = rgba(fg, .6); x.fillText(String(s.now.artist).slice(0, 22), p[0], p[1] + 43) }
    x.globalAlpha = 1;
  });
}
mc.addEventListener('click', e => {
  if (trip) return;
  let best = null, bd = 1e9; LINE.forEach(k => { const p = mapPos(k, 1), d = Math.hypot(p[0] - e.clientX, p[1] - e.clientY); if (d < bd) { bd = d; best = k } });
  if (bd < 46) { if (best === S.ch) closeMap(); else trip = { from: S.ch, to: best, t0: performance.now() }; return }
  const [, , cx, cy, R] = mapPos('club', 1), r = Math.hypot(e.clientX - cx, e.clientY - cy) / R;
  const dep = DEPTHS.reduce((a, d) => Math.abs(d[1] - r) < Math.abs(a[1] - r) ? d : a); if (Math.abs(dep[1] - r) < .1) { closeMap(); pickDepth(dep[0]) }
});

/* ================= sheets ================= */
function sheet(html) { const s = $('.sheet'); s.querySelector('.sc').innerHTML = html; s.scrollTop = 0; s.classList.add('on'); wake(); if (TG) try { TG.BackButton.show() } catch (e) { } }
function closeSheet() { $('.sheet').classList.remove('on'); if (TG && !mapOpen) try { TG.BackButton.hide() } catch (e) { } }
function sheetQueue() {
  const L = upcoming().slice(0, 4);
  sheet(`<h3>Coming up · ${ST[S.ch].short}</h3>${L.map(t => `<div class="row"><div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div><span class="m">in ${mmss(t.eta)}</span></div>`).join('') || '<p>The queue is updating…</p>'}
   <h4>In the city now</h4>${LINE.filter(k => k !== S.ch).map(k => { const s = station(k); return `<button class="row" data-go="${k}" style="--h:${col(k)}"><span class="sw"></span><div><b>${esc(s && s.now ? s.now.title : '—')}</b><small>${esc(s && s.now ? s.now.artist : '')} · ${ST[k].short}</small></div><span class="m">›</span></button>` }).join('')}`);
}
/* the artist page, as in the extension: the name huge, the story sentence by sentence, where to listen, then the whole article */
let infoFor = '';
const WK = {}, MUS = /music|band|singer|DJ|producer|composer|artist|rapper|duo|trio|group|songwriter|musician|ensemble|orchestra|record/i;
async function wiki(a) {
  if (a in WK) return WK[a]; let out = null;
  for (const t of [a, a + ' (musician)', a + ' (band)', a + ' (singer)', a + ' (DJ)']) {
    try {
      const j = await (await fetch('https://en.wikipedia.org/w/api.php?action=query&prop=extracts|info&inprop=url&explaintext=1&redirects=1&format=json&origin=*&titles=' + encodeURIComponent(t))).json(), pg = Object.values(j.query && j.query.pages || {})[0];
      if (!pg || !pg.extract || pg.extract.length < 200 || /may refer to/i.test(pg.extract.slice(0, 300)) || !MUS.test(pg.extract.slice(0, 700))) continue;
      const ti = String(pg.title || '').toLowerCase(), al = a.toLowerCase(); if (!ti.includes(al) && !ti.startsWith(al.replace(/^the /, '').slice(0, 12))) continue;
      out = { text: pg.extract, url: pg.fullurl }; break;
    } catch (e) { break }
  }
  return WK[a] = out;
}
function closeInfo() { $('.info').classList.remove('on'); if (TG && !$('.sheet.on') && !mapOpen) try { TG.BackButton.hide() } catch (e) { } }
async function sheetRead() {
  const n = station() && station().now; if (!n) return; const I_ = $('.info'), key = n.artist + '|' + n.id;
  closeSheet(); signal('read'); I_.scrollTop = 0; if (TG) try { TG.BackButton.show() } catch (e) { }
  if (infoFor === key) { I_.classList.add('on'); return } infoFor = key;
  $('.ik').textContent = ST[S.ch].name + ' · now: ' + n.title;
  $('.inm').innerHTML = n.artist.split(/\s+/).map((w, i) => `<span><i style="transition-delay:${i * 90}ms">${esc(w)}</i></span>`).join('');
  $('.ibio').innerHTML = ''; $('.imt').innerHTML = ''; $('.ism').innerHTML = ''; $('.ilong').innerHTML = '';
  I_.classList.remove('on'); void I_.offsetWidth; I_.classList.add('on');
  const [w, tg] = await Promise.all([wiki(n.artist), mbTags(n.artist)]); if (infoFor !== key) return;
  const parts = w ? w.text.split(/\n={2,}\s*(.+?)\s*={2,}\n/) : [], lead = parts.length ? parts[0].trim().split(/\n+/) : [];
  const txt = lead[0] || 'No biography yet. A good sign you are far from the usual paths.';
  $('.ibio').innerHTML = txt.split(/(?<=[.!?])\s+/).map((s, i) => `<span style="transition-delay:${.25 + i * .16}s">${esc(s)} </span>`).join('');
  const sq = encodeURIComponent(n.artist + ' ' + n.title), q = encodeURIComponent(n.artist);
  $('.imt').innerHTML = [`<a href="https://open.spotify.com/search/${sq}" target=_blank rel=noopener>Spotify</a> · <a href="https://music.apple.com/search?term=${sq}" target=_blank rel=noopener>Apple Music</a> · <a href="https://music.youtube.com/search?q=${sq}" target=_blank rel=noopener>YouTube Music</a> · <a href="https://bandcamp.com/search?q=${q}" target=_blank rel=noopener>Bandcamp</a>`, w ? 'Source: Wikipedia' : ''].filter(Boolean).map(x => `<span>${x}</span>`).join('');
  $('.ism').innerHTML = tg.map(t => `<button data-tag="${esc(t)}">${esc(t)}</button>`).join('');
  if (!w) return;
  let html = lead.slice(1).map(p => `<p>${esc(p)}</p>`).join('');
  for (let k = 1; k < parts.length; k += 2) { const h = parts[k], b = (parts[k + 1] || '').trim(); if (!b || /^(References|External links|Notes|See also|Further reading|Bibliography|Citations|Sources|Discography)$/i.test(h)) continue; html += `<h4>${esc(h)}</h4>` + b.split(/\n+/).filter(x => x && !/^={3,}/.test(x)).map(p => `<p>${esc(p)}</p>`).join('') }
  if (html) $('.ilong').innerHTML = `<article><span class=m>The full story</span>${html}<footer>Text from <a href="${esc(w.url)}" target=_blank rel=noopener>Wikipedia</a>, licensed CC BY-SA 4.0. Read the original for references.</footer></article>`;
}
function sheetSettings() {
  const t = theme(), row = (k, label, small) => `<button class="row" data-tog="${k}"><div><b>${label}</b><small>${small}</small></div><span class="tog ${S[k] ? 'on' : ''}"></span></button>`;
  sheet(`<h3>Settings</h3><h4>Theme</h4><div class="seg">${[['', 'Black'], ['blue', 'Blue'], ['paper', 'Paper']].map(([v, n]) => `<button data-theme="${v}" class="${t === v ? 'on' : ''}">${n}</button>`).join('')}</div>
   <h4>City</h4>${row('vis', 'Visuals', 'thin station lines that answer the music')}${row('doors', 'Doors', 'close as you ride, open at the station')}
   <h4>Mode</h4><button class="row" data-act="about"><div><b>Live — now</b><small>one stream for everyone, no skips</small></div><span class="m">›</span></button>
   <button class="row" data-act="about"><div><b>Personal mode and depth</b><small>Core, Orbit, Drift, Void and your depot</small></div><span class="m">Deepot ›</span></button>
   <h4>Help</h4><button class="row" data-act="help"><div><b>How it works</b><small>three taps</small></div></button>
   ${S.admin ? `<h4>Admin</h4><button class="row" data-act="admin"><div><b>Panel</b><small>signals, air</small></div><span class="m">›</span></button>` : ''}`);
}
function pickDepth(d) {
  const i = DEPTHS.findIndex(x => x[0] === d); S.depth = d; store.set('depth', d); signal('depth', { v: d });
  if (i >= 2) sheetDeepot(`${d}: ${DEPTHS[i][2]}. This depth opens in Deepot.`); else toast(`Depth: ${d} · ${DEPTHS[i][2]}`);
}
function sheetDeepot(lead) {
  const arr = upcoming('fresh').slice(0, 5), radar = LINE.filter(k => k !== 'fresh').map(k => [k, station(k)]).filter(x => x[1] && x[1].now);
  sheet(`<div class="metal"><div class="mk">rrradio city · the last stop</div><h3 style="margin:8px 0 6px">Diggers Depot</h3><div style="font-size:15px;line-height:1.45">${esc(lead || 'The city was built for this: diggers’ finds, every arrival and your own depth. Not just your taste, a depot of people who dig.')}</div></div>
   <h4>Depth</h4><div class="depth">${DEPTHS.map(([n, , d], i) => `<button data-depth="${n}" class="${S.depth === n ? 'on' : ''}">${n}${i >= 2 ? ' ◆' : ''}<small>${d}</small></button>`).join('')}</div>
   <h4>Arrivals · in the queue</h4>${arr.map(t => `<div class="row" style="--h:${col('fresh')}"><span class="sw"></span><div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div><span class="m">in ${mmss(t.eta)}</span></div>`).join('') || '<p>Arrivals are updating…</p>'}
   <h4>Diggers’ radar · in the city now</h4>${radar.map(([k, s]) => `<button class="row" data-go="${k}" style="--h:${col(k)}"><span class="sw"></span><div><b>${esc(s.now.artist)}</b><small>${esc(s.now.title)} · ${ST[k].short}</small></div><span class="m">›</span></button>`).join('')}
   <h4>What Deepot gives you</h4><div class="dp">
    <div><b>Your own radio</b>tune it tag by tag and genre by genre, your own queue</div><div><b>Drift &amp; Void</b>the deepest finds, far from your sound</div>
    <div><b>♥ saves itself</b>to Spotify, Apple Music and YouTube</div><div><b>Your month</b>what you found, what grew, where you went</div>
    <div><b>Artist stories</b>with sources, news from your artists</div><div><b>As much as you like</b>Not the vibe and day retunes</div></div>
   <h4>Price · plain and fair</h4><div class="price"><a class="hl" href="${LANDING}#depot" target="_blank" rel="noopener"><b>€3</b><small>first 3 months, then from €3</small></a><a href="${LANDING}#depot" target="_blank" rel="noopener"><b>€33</b><small>a year</small></a><a href="${LANDING}#depot" target="_blank" rel="noopener"><b>€59</b><small>for life</small></a></div>
   <p style="font-size:13px;color:var(--mut);margin-top:12px">The live radio is always free. Paid through Lemon Squeezy in euros, cancel in one click, 14-day refund. Can’t spare €3? Write to us and we’ll send a key.</p>`);
}
function sheetAdmin() {
  const L = store.get('signals', []);
  sheet(`<h3>Panel</h3><h4>Hits by station · this browser</h4>${LINE.map(k => { const A = L.filter(x => x.st === k), h = A.filter(x => x.kind === 'heard'), d = h.filter(x => x.done).length, pc = h.length ? Math.round(d / h.length * 100) + '%' : '—', c = kind => A.filter(x => x.kind === kind).length; return `<div class="row" style="--h:${col(k)}"><span class="sw"></span><div><b>${ST[k].name}</b><small>♥ ${c('like')} · ✕ ${c('notvibe')} · ⚑ ${c('flag')} · tags ${c('tag')}</small></div><span class="m">${pc}</span></div>` }).join('')}
   <h4>Air</h4>${LINE.map(k => { const s = station(k); return `<div class="row"><div><b>${ST[k].short}</b><small>${esc(s && s.now ? s.now.artist + ' — ' + s.now.title : '')}</small></div><span class="m">listening ${s ? s.listeners : 0}</span></div>` }).join('')}`);
}
$('.sheet').addEventListener('pointerdown', e => e.stopPropagation());

/* ================= first run: three taps ================= */
function firstRun(force) {
  if (!force && store.get('first', 0)) return false;
  const f = $('.first'); closeSheet(); f.classList.add('on');
  const dots = n => `<div class="dots">${[1, 2, 3].map(i => `<s class="${i <= n ? 'on' : ''}"></s>`).join('')}</div>`;
  f.innerHTML = `${dots(1)}<div class="st">rrradio city · 1 of 3</div><h2>Where shall we start?</h2><div class="picks">${['fresh', 'clock', 'club', 'global'].map(k => `<button data-pick="${k}" style="--h:${col(k)}"><b>${ST[k].short}</b><small>${ST[k].mood}</small></button>`).join('')}</div>`;
  f.onclick = e => {
    const p = e.target.closest('[data-pick]'); if (p) { if (p.dataset.pick !== S.ch) setStation(p.dataset.pick); f.innerHTML = `${dots(2)}<div class="st">2 of 3</div><h2>Everything is a swipe</h2><div class="gest"><div><i>↕</i>up and down: stations</div><div><i>↔</i>left and right: what’s coming</div><div><i>●</i>tap: buttons, tap again: a quiet screen</div></div><button class="btn pri" data-next>Got it</button>`; return }
    if (e.target.closest('[data-next]')) { f.innerHTML = `${dots(3)}<div class="st">3 of 3</div><h2>${ST[S.ch].name}</h2><p>${ST[S.ch].mood}. The radio is live and the same for everyone.</p><button class="btn pri" data-go-listen style="width:100%">Listen</button>`; return }
    if (e.target.closest('[data-go-listen]')) { store.set('first', 1); f.classList.remove('on'); listen() }
  };
  return true;
}

/* ================= start ================= */
if (TG) { try { TG.ready(); TG.expand(); TG.disableVerticalSwipes && TG.disableVerticalSwipes(); TG.BackButton.onClick(() => { if ($('.info.on')) closeInfo(); else if ($('.sheet.on')) closeSheet(); else closeMap() }) } catch (e) { } }
document.body.dataset.t = store.get('theme', '');
document.body.classList.toggle('novis', !S.vis);
ppIcon(); size(); requestAnimationFrame(frame);
poll().then(() => firstRun()); setInterval(poll, 10000);
addEventListener('mousemove', () => { if (!p0) wake() });
document.fonts && document.fonts.ready.then(() => S.ch && showTrack(true));
