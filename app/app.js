/* rrradio app · prototype 1 (08.12.2026)
   One shell for the site, Telegram and (later) the extension. Plain JS, no build step, no patches.
   Sections: config · state · radio data · sound · station and track · chrome · gestures · ride · visuals · map · sheets · first run · start */
'use strict';

/* ================= config ================= */
const API = 'https://rrradio-radio.rrradio.workers.dev';
const LANDING = 'https://antonalter.github.io/rrradio/';
/* the city: the line order, and where each station sits on the depth rings (r: 0 centre … 1 Void) */
const ST = {
  fresh:  { name: 'Arrivals Hall',        short: 'Arrivals',   g: 'ring', c: '#3cc8ff', hall: 'fresh-1-carousel',     pat: 'runway',  r: .95, a: 315, mood: 'everything new, fresh arrivals',   lv: 'point of arrival' },
  clock:  { name: 'State Library',        short: 'Library',    g: 'square', c: '#34d98a', hall: 'clock-1-reading-room', pat: 'arches',  r: .55, a: 50,   mood: 'quiet, attentive',    lv: 'orbit' },
  global: { name: 'Global Groove Center', short: 'GGC',        g: 'triangle', c: '#ffb12b', hall: 'global-2-avenue',      pat: 'lattice', r: .55, a: 300, mood: 'the whole world',             lv: 'orbit' },
  club:   { name: 'Dance Union Square',   short: 'Union Sq',   g: 'disc', c: '#ff4fa6', hall: 'club-1-platform',      pat: 'squares', r: 0,   a: 0,   mood: 'to dance',            lv: 'city centre' },
  cellar: { name: 'Haunted Powerhouse',   short: 'Powerhouse', g: 'half', c: '#a98bff', hall: 'cellar-1-boiler-hall', pat: 'scan',    r: .55, a: 220, mood: 'dark and loud',       lv: 'orbit' },
  tube:   { name: 'Lakefield',            short: 'Lakefield',  g: 'bars', c: '#6f8dff', hall: 'tube-1-pier',          pat: 'waves',   r: .55, a: 130,  mood: 'water, guitars, air', lv: 'orbit' },
  taste:  { name: 'Deepot',               short: 'Deepot',     g: 'obelisk', c: '#e0673c', hall: 'taste-1-nave',         pat: 'vault',   r: .95, a: 135, mood: 'the diggers’ depth',     lv: 'Void · depot' }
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
const S = { data: null, ch: null, on: false, peek: 0, ride: null, depth: store.get('depth', 'Core'), vis: store.get('vis', true), doors: store.get('doors', true), layers: store.get('layers', true), view: store.get('view', 'place'), admin: /admin/.test(location.hash) };
const TG = window.Telegram && Telegram.WebApp && Telegram.WebApp.platform && Telegram.WebApp.platform !== 'unknown' ? Telegram.WebApp : null;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const mmss = x => { x = Math.max(0, Math.round(x)); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0') };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})` };
const mix = (a, b, t) => { const p = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] }, A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') };
const theme = () => document.body.dataset.t || '';
/* no neon: the city is one colour field; stations are told apart by Bauhaus shapes, only the Deepot monument is brick */
const DEEP = () => theme() === 'paper' ? '#b4471f' : theme() === 'blue' ? '#ff8a5c' : '#d9653b';
const col = k => k === 'taste' ? DEEP() : (cssv('--fg') || '#efebe2');
/* station emblems, hairline, 24×24: not pictures of things, signs of places */
const EMB = {
  fresh: 'M12 12 L1 3 M12 12 L1 21 M12 12 L23 3 M12 12 L23 21 M12 12 L6 1 M12 12 L18 1 M12 12 L6 23 M12 12 L18 23 M14.2 12 A2.2 2.2 0 1 1 9.8 12 A2.2 2.2 0 1 1 14.2 12',
  clock: 'M2.5 9 L12 3 L21.5 9 Z M5 9 V19 M9.7 9 V19 M14.3 9 V19 M19 9 V19 M3 19.5 H21 M1.5 22 H22.5',
  global: 'M21 12 A9 9 0 1 1 3 12 A9 9 0 1 1 21 12 M12 3 A4 9 0 0 0 12 21 A4 9 0 0 0 12 3 M3 12 H21 M4.6 7.5 H19.4 M4.6 16.5 H19.4',
  club: 'M3 3 H21 V21 H3 Z M12 3 V9 M12 15 V21 M3 12 H9 M15 12 H21 M15 12 A3 3 0 1 1 9 12 A3 3 0 1 1 15 12',
  cellar: 'M6 22 Q10.5 12 7 2 M18 22 Q13.5 12 17 2 M7 2 H17 M6 22 H18 M7 2 L18 22 M17 2 L6 22 M8.9 7 H15.1 M8.9 17 H15.1 M20 6 L22.5 9.5 H20.5 L23 13',
  tube: 'M15.5 7 A3.5 3.5 0 1 1 8.5 7 A3.5 3.5 0 1 1 15.5 7 M1 13 H23 M8.5 16 H15.5 M9.8 18.6 H14.2 M11 21 H13 M3 16 H6 M18 16 H21',
  taste: 'M3 22 V11 A9 9 0 0 1 21 11 V22 M6.5 22 V11.5 A5.5 5.5 0 0 1 17.5 11.5 V22 M10.5 22 L11.6 14 M13.5 22 L12.4 14 M9 22 H15 M10 19 H14 M1 22 H23'
};
/* the hidden layer: every station has a planet, and the city keeps planetary hours */
const PLANET = { fresh: ['☿', 'Mercury'], clock: ['♄', 'Saturn'], global: ['♃', 'Jupiter'], club: ['☉', 'Sun'], cellar: ['♂', 'Mars'], tube: ['☽', 'Moon'], taste: ['♇', 'Pluto'] };
const CHALDEAN = ['clock', 'global', 'cellar', 'club', 'taste', 'fresh', 'tube'];            /* Saturn Jupiter Mars Sun Venus→Deepot Mercury Moon */
const DAYRULER = ['club', 'tube', 'cellar', 'fresh', 'global', 'taste', 'clock'];             /* Sunday … Saturday */
function hourStation(d = new Date()) { const h = (d.getHours() - 6 + 24) % 24, day = d.getHours() < 6 ? (d.getDay() + 6) % 7 : d.getDay(); return CHALDEAN[(CHALDEAN.indexOf(DAYRULER[day]) + h) % 7] }
const emb = (k, cls = 'em') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${EMB[k]}"/></svg>`;
const EMBP = {}; const embPath = k => EMBP[k] || (EMBP[k] = new Path2D(EMB[k]));
/* the same shapes as small SVG signs, for wayfinding in the page */
const GSVG = { ring: '<circle cx="8" cy="8" r="5.5" fill="none"/>', square: '<rect x="2.5" y="2.5" width="11" height="11" fill="none"/>', triangle: '<path d="M8 2 L14 13.5 H2 Z" fill="none"/>', disc: '<circle cx="8" cy="8" r="5.5"/>', half: '<path d="M2 11 A6 6 0 0 1 14 11 Z" fill="none"/>', bars: '<rect x="2" y="3.5" width="12" height="3"/><rect x="2" y="9.5" width="12" height="3"/>', obelisk: '<path d="M8 1 L11 15 H5 Z"/>' };
const gsvg = k => `<svg class="gl" viewBox="0 0 16 16" aria-hidden="true">${GSVG[ST[k].g]}</svg>`;
/* a Bauhaus shape for a station, drawn on a canvas */
function glyph(x, cx, cy, r, g, fill, stroke, lw) {
  x.save(); x.lineWidth = lw || 1.6; x.strokeStyle = stroke; x.fillStyle = fill; x.beginPath();
  if (g === 'square') x.rect(cx - r * .86, cy - r * .86, r * 1.72, r * 1.72);
  else if (g === 'triangle') { x.moveTo(cx, cy - r * 1.05); x.lineTo(cx + r * 1.02, cy + r * .78); x.lineTo(cx - r * 1.02, cy + r * .78); x.closePath() }
  else if (g === 'half') { x.arc(cx, cy + r * .3, r * 1.05, Math.PI, 0); x.closePath() }
  else if (g === 'bars') { x.rect(cx - r, cy - r * .9, r * 2, r * .5); x.rect(cx - r, cy + r * .4, r * 2, r * .5) }
  else if (g === 'obelisk') { x.moveTo(cx, cy - r * 1.5); x.lineTo(cx + r * .55, cy + r); x.lineTo(cx - r * .55, cy + r); x.closePath() }
  else x.arc(cx, cy, r, 0, 7);
  x.fill(); x.stroke(); x.restore();
}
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
    if (now && now.id !== before) { if (before) heard(true); showTrack(); tune() }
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
/* The radio stays live and the same for everyone: the server says what is on and since when, and each phone plays that
   record from the same second in an official player (players.js): YouTube on the record for everyone, the supporter's own
   Spotify or Apple Music in Deepot. No stream of our own. */
const PL = window.RRPlay; let playing = null;
PL.on('ended', () => { playing = null; poll() });
PL.on('error', x => {
  if (x.code === 'fallback') toast(PL.names[x.svc] + ' is not ready here, playing through YouTube');
  else if (S.on) toast('This one is not on ' + PL.names[PL.kind] + ' · the next record comes on its own');
});
function onAir(n) { return { id: n.id, a: n.artist, t: n.title, yt: n.yt, sp: n.sp, am: n.am } }   /* GUESS: /api/stations may not send yt yet; players.js looks it up */
async function tune() {
  const s = station(), n = s && s.now; if (!S.on || !n) return;
  if (playing === S.ch + n.id) return; playing = S.ch + n.id;
  PL.follow($('.art'));
  const at = Math.max(0, Date.now() / 1e3 - n.started);
  if (n.dur && at > n.dur - 2) return;                         /* it is about to change: the next poll brings it */
  await PL.load(onAir(n), at, true);
}
function listen() {
  if (!S.ch) return;
  S.on = true; S.t0 = Date.now(); playing = null; ppIcon(); calmSoon();
  tune();
  if (TG) try { TG.HapticFeedback.impactOccurred('light') } catch (e) { }
}
function stop() { PL.pause(); playing = null; S.on = false; ppIcon(); wake() }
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
LINE.forEach((k, i) => { const b = document.createElement('button'); b.className = 'nd'; b.dataset.k = k; b.style.left = (i / 6 * 100) + '%'; b.title = ST[k].name; b.dataset.g = ST[k].g; b.innerHTML = '<i></i>'; b.onclick = e => { e.stopPropagation(); go(k) }; lineEl.appendChild(b) });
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
  $('.here .nm').textContent = ST[S.ch].name; $('.here .dot').innerHTML = emb(S.ch);
  $('.sign').innerHTML = `${emb(S.ch)}<b>${String(LINE.indexOf(S.ch) + 1).padStart(2, '0')}</b><span>${ST[S.ch].name}</span><span>${ST[S.ch].lv}</span>`;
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
  app.classList.remove('full');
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
  if (n.cover && VIS) VIS.cover(`${API}/api/cover/${n.id}`);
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
  if (Math.hypot(dx, dy) < 12 && dt >= 650) { oracle(); return }
  if (Math.hypot(dx, dy) < 12 && dt < 450 && inArt(e)) { app.classList.toggle('full'); wake(); return }
  if (Math.hypot(dx, dy) < 12 && dt < 450) { if (!S.on) listen(); else if (wasCalm) wake(); else app.classList.add('calm'); return }
  wake();
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 44 || dt > 900) return;
  if (Math.abs(dx) > Math.abs(dy) * 1.2) peek(dx < 0 ? 1 : -1);
  else if (Math.abs(dy) > Math.abs(dx) * 1.2) go(step(dy < 0 ? 1 : -1));
});
function inArt(e) { const r = $('.art').getBoundingClientRect(); return S.on && !app.classList.contains('peeking') && e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom }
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
  const th = e.target.closest('[data-theme]'); if (th) { document.body.dataset.t = th.dataset.theme; store.set('theme2', th.dataset.theme); paint(); showTrack(true); sheetSettings(); return }
  const tg = e.target.closest('[data-tog]'); if (tg) { const k = tg.dataset.tog; S[k] = !S[k]; store.set(k, S[k]); document.body.classList.toggle('novis', !S.vis); sheetSettings(); return }
  const vw = e.target.closest('[data-view]'); if (vw) { S.view = vw.dataset.view; store.set('view', S.view); S.arrived = performance.now(); sheetSettings(); return }
  const ar = e.target.closest('[data-arrive]'); if (ar) { store.set('arrive', ar.dataset.arrive); sheetSettings(); return }
  const vi = e.target.closest('[data-via]'); if (vi) { via(vi.dataset.via); return }
  const d = e.target.closest('[data-depth]'); if (d) { pickDepth(d.dataset.depth); return }
});

/* ================= the ride: doors close, the train runs, doors open ================= */
function go(k) {
  if (!k || k === S.ch || S.ride) return;
  heard(false); closeSheet();
  const from = S.ch; S.ride = { from, to: k, t0: performance.now() };
  if (S.on) { S.ch = k; listen(); S.ch = from }                         /* the sound changes at once */
  if (TG) try { TG.HapticFeedback.selectionChanged() } catch (e) { }
  S.ride.fx = arrivalStyle(k); S.ride.ms = S.ride.fx === 'train' && SC ? TRAIN_MS : S.ride.fx === 'tunnel' && SC ? TUNNEL_MS : RIDE; const RIDE_ = S.ride.ms; app.classList.add('riding'); if (S.ride.fx === 'doors') app.classList.add('shut');
  const sw = $('.sweep'); sw.textContent = ST[k].name; sw.style.color = col(k); sw.classList.remove('fly'); void sw.offsetWidth; sw.classList.add('fly');
  setTimeout(() => setStation(k), RIDE_ * .45);
  setTimeout(() => app.classList.remove('shut'), RIDE_ * .75);
  setTimeout(() => {
    app.classList.remove('riding'); S.ride = null; calmSoon();
    const rode = store.get('rode', 0); store.set('rode', rode + 1);
    if (!rode) phrase('take a rrride'); else if (k === 'fresh') phrase('frrresh off the train'); else if (k === 'taste') phrase('welcome back on boarrrd');
    S.arrived = performance.now();
  }, RIDE_);
}
/* ================= arrivals: every station has its own optical illusion of getting there ================= */
const RIDE = 1500, TUNNEL_MS = 4300, TRAIN_MS = 5600;
const TRIP = { fresh: 'runway', clock: 'arcade', global: 'globe', club: 'albers', cellar: 'spiral', tube: 'water', taste: 'escalator' };
const TRIPS = ['runway', 'arcade', 'globe', 'albers', 'spiral', 'water', 'escalator', 'doors'];
function arrivalStyle(k) { let m = store.get('arrive', 'train'); if (m === 'tunnel') m = 'train'; return m === 'train' ? 'train' : m === 'doors' ? 'doors' : m === 'mixed' ? TRIPS[Math.random() * TRIPS.length | 0] : TRIP[k] }
const tc = $('.trip'), tx = tc.getContext('2d');
function tripSize() { tc.width = innerWidth * DPR; tc.height = innerHeight * DPR; tx.setTransform(DPR, 0, 0, DPR, 0, 0) }
function drawTrip(now) {
  const w = innerWidth, h = innerHeight; tx.clearRect(0, 0, w, h);
  if (!S.ride || S.ride.fx === 'doors') { tc.style.opacity = 0; tc.style.transform = ''; return }
  if (S.ride.fx === 'train') { rideTrain(now, w, h); return }
  if (S.ride.fx === 'tunnel') { rideTunnel(now, w, h); return }
  tc.style.transform = '';
  const u = clamp((now - S.ride.t0) / RIDE), m = Math.sin(Math.PI * u), x = tx, cx = w / 2, cy = h * .45, D = Math.hypot(w, h), T = u * RIDE / 1000;
  /* a flash of light at the middle of the ride: the field turns over, then the new place appears */
  const inv = clamp(1 - Math.abs(u - .47) * 7), F = cssv('--fg') || '#efebe2', B = cssv('--bg') || '#060607', bg = inv > .5 ? F : B, fg = inv > .5 ? B : F;
  tc.style.opacity = Math.min(1, m * 1.7);
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.strokeStyle = fg; x.lineCap = 'round';
  /* the tunnel itself: the reference rings race out of the record, faster in the middle of the ride */
  const ar = $('.art').getBoundingClientRect(), tcx = ar.left + ar.width / 2 || cx, tcy = ar.top + ar.height / 2 || cy;
  for (let i = 0; i < 34; i++) { const z = ((i / 34) + T * (.45 + 1.4 * m)) % 1, e = Math.pow(z, 2.6), r = 6 + e * D * .95; x.globalAlpha = Math.min(1, z * 2.4) * (.75 - .35 * z); x.lineWidth = .6 + e * 1.6; x.beginPath(); x.arc(tcx, tcy, r, 0, 7); x.stroke() }
  for (let l = 0; l < 40; l++) { const a = l / 40 * Math.PI * 2 + T * .25; x.globalAlpha = .18; x.lineWidth = .5; x.beginPath(); x.moveTo(tcx, tcy); x.lineTo(tcx + Math.cos(a) * D, tcy + Math.sin(a) * D); x.stroke() }
  const hair = (a, lw) => { x.globalAlpha = a * .7; x.lineWidth = lw || .8 };
  switch (S.ride.fx) {
    case 'runway': {      /* landing: lane lines meet on the horizon, the lights rush past */
      for (let l = -9; l <= 9; l++) { hair(.55, .7); x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + l * w * .3, h * 1.1); x.stroke() }
      for (let l = -9; l <= 9; l++) for (let d = 0; d < 12; d++) { const z = ((d / 12) + T * 1.6) % 1, e = Math.pow(z, 3); hair(Math.min(1, z * 1.5)); x.beginPath(); x.arc(cx + l * e * w * .3, cy + e * h * .65, .5 + e * 3.2, 0, 7); x.fill() }
      hair(.9, .8); x.beginPath(); x.moveTo(0, cy); x.lineTo(w, cy); x.stroke(); break }
    case 'arcade': {      /* the library: an enfilade of hairline arches */
      for (let i = 0; i < 22; i++) { const z = ((i / 22) + T * .9) % 1, e = Math.pow(z, 2.4), aw = 10 + e * w * 1.5, ah = 16 + e * h * 1.6; hair(Math.min(1, z * 2.2), .5 + e * 1.6); x.beginPath(); x.moveTo(cx - aw / 2, cy + ah / 2); x.lineTo(cx - aw / 2, cy - ah / 2 + aw / 2); x.arc(cx, cy - ah / 2 + aw / 2, aw / 2, Math.PI, 0); x.lineTo(cx + aw / 2, cy + ah / 2); x.stroke() } break }
    case 'globe': {       /* a planetary transit: meridians turn, orbits cross */
      const R = Math.min(w, h) * (.25 + m * .5);
      for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI + T * 1.6; hair(.75, .7); x.beginPath(); x.ellipse(cx, cy, Math.max(.4, Math.abs(Math.cos(a)) * R), R, 0, 0, 7); x.stroke() }
      for (let k = 0; k < 5; k++) { hair(.5, .6); x.beginPath(); x.ellipse(cx, cy, R * (1.25 + k * .32), R * (.28 + k * .07), -.35 + k * .05 + T * .3, 0, 7); x.stroke() } break }
    case 'albers': {      /* homage to the square, in hairlines: frames turn a little and make a moiré */
      for (let i = 0; i < 46; i++) { const z = ((i / 46) + T * .7) % 1, s2 = Math.pow(z, 1.7) * D; hair(Math.min(1, z * 2.5), .7); x.save(); x.translate(cx, cy); x.rotate(z * .5 * m); x.strokeRect(-s2 / 2, -s2 / 2, s2, s2); x.restore() } break }
    case 'spiral': {      /* the turbine: three fine arms, the moiré hums */
      for (let arm = 0; arm < 3; arm++) { hair(.85, .8); x.beginPath(); for (let a = 0; a < 70 * Math.PI; a += .04) { const r = a * 2.4, ang = a + arm * 2.094 - T * 7; const px = cx + Math.cos(ang) * r, py = cy + Math.sin(ang) * r; a ? x.lineTo(px, py) : x.moveTo(px, py); if (r > D * .7) break } x.stroke() } break }
    case 'water': {       /* the lake: fine lines of water slide past */
      for (let i = 0; i < 80; i++) { const y = i / 80 * h; hair(.4 + .5 * (.5 + .5 * Math.sin(i * .4 + T * 4)), .7); x.beginPath(); for (let X = 0; X <= w; X += 6) { const yy = y + Math.sin(X * .02 + T * 6 + i * .35) * 9 * m; X ? x.lineTo(X, yy) : x.moveTo(X, yy) } x.stroke() } break }
    case 'escalator': {   /* the depot: a shaft into depth, rings sink away from you */
      const vy = cy + h * .08;
      for (let l = 0; l < 24; l++) { const a = l / 24 * Math.PI * 2; hair(.35, .6); x.beginPath(); x.moveTo(cx + Math.cos(a) * 6, vy + Math.sin(a) * 3); x.lineTo(cx + Math.cos(a) * D, vy + Math.sin(a) * D * .5); x.stroke() }
      for (let i = 0; i < 26; i++) { const z = 1 - ((i / 26) + T * .8) % 1, e = Math.pow(z, 2.2), r = 4 + e * D * .8; hair(Math.min(1, z * 1.6), .6 + e * 1.2); x.beginPath(); x.ellipse(cx, vy, r, r * .5, 0, 0, 7); x.stroke() } break }
  }
  /* a liquid-metal glint crosses the tunnel: the same mercury as the landing's depot card */
  x.globalAlpha = .55 * m; x.globalCompositeOperation = 'screen';
  const gx = -w + u * w * 3, mg = x.createLinearGradient(gx, 0, gx + w * .9, h * .6);
  [[0, 'rgba(0,0,0,0)'], [.3, 'rgba(110,214,220,.5)'], [.42, 'rgba(238,241,245,.95)'], [.5, 'rgba(195,166,230,.6)'], [.6, 'rgba(242,201,160,.55)'], [.72, 'rgba(154,163,176,.4)'], [1, 'rgba(0,0,0,0)']].forEach(([o, c]) => mg.addColorStop(o, c));
  x.fillStyle = mg; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
}
/* hold the screen: a ride to somewhere you did not choose, always with a different illusion */
function oracle() { const L = LINE.filter(k => k !== S.ch), k = L[Math.random() * L.length | 0]; signal('surprise', { to: k }); if (TG) try { TG.HapticFeedback.impactOccurred('heavy') } catch (e) { } const was = store.get('arrive', 'city'); store.set('arrive', 'mixed'); go(k); store.set('arrive', was) }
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
function size() { DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; tripSize && tc && tripSize(); typeof sceneSize === 'function' && sceneSize(); fx.width = W * DPR; fx.height = H * DPR; fxx.setTransform(DPR, 0, 0, DPR, 0, 0); if ($('.map.on')) mapSize() }
addEventListener('resize', size);
let fl = 0, bass = 0, avg = 0, lastOn = 0, zc = 0, lastF = 0;
function beats(now) {
  const en = PL.energy(now); if (!(S.on && en.on)) { fl *= .9; bass *= .9; return }
  bass = bass * .7 + en.bass * .3;
  if (en.beat && now - lastOn > 230) { fl = 1; lastOn = now; if (RIP.length < 6) RIP.push({ t: now, k: .7 }) }
}
function drawFx(now) {
  const x = fxx; x.clearRect(0, 0, W, H); if (!S.vis || !S.ch) return;
  const art = $('.art').getBoundingClientRect(), G = { x: art.left + art.width / 2, y: art.top + art.height / 2, R: art.width * .72 };
  const t = now / 1000, fg = cssv('--fg') || '#efebe2', ac = col(S.ch), wob = 1 + bass * .6;
  let m = 0; if (S.ride) { const u = clamp((now - S.ride.t0) / S.ride.ms); m = Math.sin(Math.PI * u) }
  for (let i = 0; i < N; i++) {
    x.beginPath();
    for (let j = 0; j < K; j++) {
      let p = linPt(ST[S.ch].pat, i, j, W, H, t * wob, G);
      if (m > 0) { const a = j / (K - 1) * Math.PI * 2, z = ((i / N + zc) % 1), r = 20 + Math.pow(z, 2.2) * Math.hypot(W, H) * .7; const q = [G.x + Math.cos(a) * r, G.y + Math.sin(a) * r]; p = [p[0] + (q[0] - p[0]) * m, p[1] + (q[1] - p[1]) * m] }
      j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]);
    }
    const acc = i % 6 === 2; x.strokeStyle = rgba(acc ? ac : fg, acc ? .3 + .4 * fl : .1 + .06 * bass); x.lineWidth = acc ? .7 + 1.2 * fl : .5; x.stroke();
  }
  /* the tunnel: rays from every edge meet in one point behind the record, frames of the tunnel float towards you */
  const D = Math.hypot(W, H), sp = S.ride ? 1 : .12;
  for (let i = 0; i < 56; i++) { const a = i / 56 * Math.PI * 2 + t * .006, acc = i % 7 === 0; x.beginPath(); x.moveTo(G.x + Math.cos(a) * art.width * .5, G.y + Math.sin(a) * art.width * .5); x.lineTo(G.x + Math.cos(a) * D, G.y + Math.sin(a) * D); x.strokeStyle = rgba(fg, acc ? .22 + .3 * fl : .09 + .06 * bass); x.lineWidth = acc ? .9 : .5; x.stroke() }
  /* the reference ring field: many evenly spaced hairline rings, one centre, the record; they drift outward like a tunnel */
  const step2 = 46, off = (tun * step2) % step2, R0 = art.width * .5;
  for (let r = R0 + off; r < D; r += step2) { const k = (r - R0) / (D - R0); x.beginPath(); x.arc(G.x, G.y, r, 0, 7); x.strokeStyle = rgba(fg, (.24 - k * .14) + .14 * fl * (1 - k)); x.lineWidth = .7; x.stroke() }
  /* no rim: the lines dissolve where the record sits */
  x.globalCompositeOperation = 'destination-out'; G.R = art.width * .5;
  const g = x.createRadialGradient(G.x, G.y, 0, G.x, G.y, G.R * 1.15); g.addColorStop(0, 'rgba(0,0,0,.75)'); g.addColorStop(.5, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
  /* the bass: on every hit a ring leaves the record and spreads through the city */
  for (let i = RIP.length - 1; i >= 0; i--) { const u = (now - RIP[i].t) / 1600; if (u >= 1) { RIP.splice(i, 1); continue } const r = art.width * .55 + ease(u) * D * .55; x.beginPath(); x.arc(G.x, G.y, r, 0, 7); x.strokeStyle = rgba(ac === fg ? fg : ac, (1 - u) * .55 * RIP[i].k); x.lineWidth = 1.4 * (1 - u) + .3; x.stroke() }
}
const RIP = []; let tun = 0;
let rx = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const lite = TG || matchMedia('(pointer:coarse)').matches; if (lite && now - lastF < 31) return;
  const dt = Math.min(.05, (now - lastF) / 1000); lastF = now;
  beats(now); fl *= Math.exp(-dt * 6);
  zc = (zc + dt * (S.ride ? 1.6 : .02)) % 1; tun = (tun + dt * (S.ride ? 2.2 : .12 + bass * .5)) % 1;
  document.body.style.setProperty('--f', fl.toFixed(2)); document.body.style.setProperty('--b', bass.toFixed(2)); const on = $('.line .nd.on'); on && on.style.setProperty('--f', fl.toFixed(2)); $('.here').style.setProperty('--f', fl.toFixed(2));
  const r = $('.rrr'); const riding = !!S.ride; const scen = riding && (S.ride.fx === 'tunnel' || S.ride.fx === 'train'); r.style.opacity = riding && !scen ? 1 : 0;
  if (riding && !scen) { const u = clamp((now - S.ride.t0) / S.ride.ms), sp = Math.sin(Math.PI * u); rx -= dt * (300 + 2000 * sp); if (rx < -700) rx += 700; r.style.transform = `translateX(${rx}px)`; r.style.color = col(S.ride.to); [...r.children].forEach(s => { s.style.transform = `scaleX(${1 + sp})`; s.style.marginRight = sp * 18 + 'px' }) }
  drawFx(now); drawTrip(now); drawPlatform(now); if ($('.map.on')) drawMap(now);
  if ((now / 1000 | 0) !== frame.s) { frame.s = now / 1000 | 0; progress() }
}

/* ================= the platform scene (rrscene.js, shared with the extension) =================
   The ride: you sit in the front of the train, the place dissolves away, the train runs a tunnel of rings that answer the
   music, stands at the next platform (its own details and people), and dissolves into the place again, a push in.
   "At a stop: platform" keeps you at the platform with the record at the end of the tunnel. */
const VIEWS = { fresh: ['fresh-1-carousel', 'fresh-2-apron', 'fresh-0-hall'], clock: ['clock-1-reading-room', 'clock-2-colonnade', 'clock-3-window', 'clock-0-hall'], global: ['global-2-avenue', 'global-1-plaza', 'global-3-arcade', 'global-0-hall'], club: ['club-1-platform', 'club-0-hall'], cellar: ['cellar-1-boiler-hall', 'cellar-2-chimneys', 'cellar-3-dynamo-ring', 'cellar-4-glass-wall', 'cellar-0-hall'], tube: ['tube-1-pier', 'tube-2-boathouses', 'tube-3-lido', 'tube-4-lighthouse', 'tube-0-hall'], taste: ['taste-1-nave', 'taste-2-card-wall', 'taste-3-vault', 'taste-4-platform', 'taste-0-hall'] };
const sceneCol = k => theme() === 'paper' ? mix(ST[k].c, '#121a38', .4) : theme() === 'blue' ? mix(ST[k].c, '#ffffff', .3) : ST[k].c;
const toneOf = () => theme() === 'paper' ? 'light' : theme() === 'blue' ? 'colour' : 'dark';
const SC = typeof RRScene === 'function' ? new RRScene({ views: k => VIEWS[k].map(v => 'halls/' + v + '.svg'), name: k => ST[k].name, col: sceneCol, num: k => LINE.indexOf(k) + 1, lv: k => ST[k].lv, nextName: k => ST[LINE[(LINE.indexOf(k) + 1) % LINE.length]].name }) : null;
const SPEC = new Float32Array(32);
function spec32(t) {
  const en = PL.energy(performance.now()); if (S.on && en.on) { for (let i = 0; i < 32; i++) SPEC[i] = SPEC[i] * .35 + en.spec[i] * .65 }
  else for (let i = 0; i < 32; i++) SPEC[i] *= .9;
  return SPEC;
}
const scn = $('#scn'), sx = scn && scn.getContext('2d');
function sceneSize() { if (!scn) return; scn.width = innerWidth * DPR; scn.height = innerHeight * DPR; sx.setTransform(DPR, 0, 0, DPR, 0, 0) }
const glance = () => innerHeight > innerWidth ? .52 : .24;   /* on a phone you turn further to see the platform */
function artC() { const r = $('.art').getBoundingClientRect(); return r.width > 20 ? [r.left + r.width / 2, r.top + r.height / 2, r.width] : [innerWidth / 2, innerHeight * .42, Math.min(innerWidth, innerHeight) * .5] }
var VIS = typeof RRVis === 'function' ? new RRVis() : null;
let vmask = null;
function visUnder(x, w, h, k, amt, cx, cy) {
  if (!VIS || !VIS.ok || !S.layers || amt <= .01) return;
  const sp = SPEC, av = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += sp[i]; return s / (b - a) };
  const v = VIS.draw(performance.now(), w, h, k, { bass, mid: av(8, 18), high: av(20, 32), flux: fl * .6 }, sp, toneOf() === 'light'); if (!v) return;
  /* soft at the edges, fullest where the tunnel goes */
  if (!vmask) vmask = document.createElement('canvas'); if (vmask.width !== v.width || vmask.height !== v.height) { vmask.width = v.width; vmask.height = v.height }
  const m = vmask.getContext('2d'), sx = v.width / w; m.globalCompositeOperation = 'copy'; m.drawImage(v, 0, 0); m.globalCompositeOperation = 'destination-in';
  const g = m.createRadialGradient(cx * sx, cy * sx, 0, cx * sx, cy * sx, Math.hypot(w, h) * .62 * sx); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); m.fillStyle = g; m.fillRect(0, 0, vmask.width, vmask.height);
  x.save(); x.setTransform(DPR, 0, 0, DPR, 0, 0); x.globalCompositeOperation = toneOf() === 'light' ? 'multiply' : 'screen'; x.globalAlpha = Math.min(.85, amt * (.85 + .3 * bass)); x.drawImage(vmask, 0, 0, w, h); x.restore();
}
function sceneDraw(x, w, h, cam, extra) {
  const fg = cssv('--fg') || '#efebe2', bg = cssv('--bg') || '#060607', A = artC(), port = h > w;
  SC.o.fg = fg; SC.o.bg = bg; x.fillStyle = bg; x.fillRect(0, 0, w, h);
  SC.draw(x, Object.assign({ vpx: A[0], vpy: A[1], f: port ? Math.max(w * .95, h * .48) : Math.min(w * .55, h * .92), cam, bz: bass, spec: spec32(), acc: sceneCol(S.ch), tone: toneOf(), gain: 1.6,
    layers: S.layers ? { glow: 1, op: 1, dust: 1 } : {}, zs: [{ z: 0, k: S.ch }], under: xx => visUnder(xx, w, h, (extra && extra.visK) || S.ch, extra && extra.visA != null ? extra.visA : .3, (extra && extra.vpx) || A[0], (extra && extra.vpy) || A[1]) }, extra));
}
let tripKey = '';
function rideTunnel(now, w, h) {
  const R = S.ride, u = clamp((now - R.t0) / R.ms), e = v => v * v * (3 - 2 * v), plat = S.view === 'platform';
  if (tripKey !== theme()) { SC.tex = {}; tripKey = theme() }
  let cam, op = 1, sc = 1, riding = false, vel = 0;
  if (u < .1) { const q = e(u / .1); op = plat ? 1 : q; sc = plat ? 1 : 1.08 - .08 * q; cam = RRScene.rest(0, glance()) }
  else if (u < .8) { const pl = RRScene.plan((u - .1) / .7, glance()); cam = pl.cam; vel = pl.vel; riding = true }
  else if (u < .88 || plat) cam = RRScene.rest(RRScene.GAP, glance());
  else { cam = RRScene.rest(RRScene.GAP, glance()); const q = e((u - .88) / .12); op = 1 - q; sc = 1 + .1 * q }
  tc.style.opacity = op; tc.style.transform = sc === 1 ? '' : `scale(${sc})`;
  sceneDraw(tx, w, h, cam, { acc: sceneCol(riding ? R.to : u < .5 ? R.from : R.to), vel, zs: [{ z: 0, k: R.from }, { z: RRScene.GAP, k: R.to, label: riding }],
    ring: { cx: artC()[0], cy: artC()[1], r: artC()[2] * .78, a: u > .8 ? clamp((u - .8) / .08) : u < .1 ? 1 - u / .1 : 0, k: R.to, since: 0 } });
}
/* ================= the train (approved 08.12: the metro car of 6.19, on the new scene) =================
   You sit in the car and look out of its windows: the platform you leave slides away, the tunnel and its lamps race
   past, the new platform comes in from the side with its people and its bright edge, the train stands, the doors part,
   and you step out into the place (or onto the platform). Above the doors, the line with a dot running from stop to stop. */
const hexOr = (v, d) => /^#[0-9a-f]{6}$/i.test(v || '') ? v : d;
function rideTrain(now, w, h) {
  const R = S.ride, u = clamp((now - R.t0) / R.ms), ss = v => v * v * v * (v * (v * 6 - 15) + 10);
  if (tripKey !== theme()) { SC.tex = {}; tripKey = theme() }
  const z0 = -1, z1 = RRScene.GAP - 1, run = q => z0 + (z1 - z0) * ss(clamp((q - .1) / .66)), z = run(u), vel = Math.abs(run(Math.min(1, u + .01)) - z) * R.ms / 10;
  const at = zz => RRScene.rest(zz + 8), a = at(z - .6), b = at(z + .6), p = at(z), port = h > w;
  const cam = { x: p.x - 1.1, y: p.y, z: z - .6, yaw: Math.atan((b.x - a.x) / 1.2) + (port ? .82 : .95) };   /* from the far side of the car, glancing along the platform */
  tc.style.transform = ''; tc.style.opacity = u < .07 ? u / .07 : u > .9 ? 1 - (u - .9) / .1 : 1;
  const m = ss(clamp((u - .1) / .66)), kc = m < .5 ? R.from : R.to;
  sceneDraw(tx, w, h, cam, { visK: kc, visA: .3 + .42 * Math.sin(Math.PI * m), vpx: w / 2, vpy: h * (port ? .4 : .45), f: port ? w * .62 : Math.min(w * .42, h * .74), acc: sceneCol(kc), vel: Math.min(vel, 40), zs: [{ z: 0, k: R.from }, { z: RRScene.GAP, k: R.to, label: true }], ring: { a: 0 } });
  wagon(tx, w, h, u, m, R, now);
}
function wagon(x, w, h, u, m, R, now) {
  const fg = hexOr(cssv('--fg'), '#efebe2'), bg = hexOr(cssv('--bg'), '#060607'), port = h > w, lit = theme() === 'paper';
  const kc = m < .5 ? R.from : R.to, c = sceneCol(kc), open = clamp((u - .79) / .08), shake = Math.sin(now / 1000 * 31) * Math.sin(Math.PI * m) * 1.2;
  const wall = lit ? mix(bg, '#000000', .06) : mix(bg, fg, .07), edge = lit ? mix(bg, '#000000', .25) : mix(bg, fg, .22);
  const rr = (x0, y0, ww, hh, r) => { x.moveTo(x0 + r, y0); x.arcTo(x0 + ww, y0, x0 + ww, y0 + hh, r); x.arcTo(x0 + ww, y0 + hh, x0, y0 + hh, r); x.arcTo(x0, y0 + hh, x0, y0, r); x.arcTo(x0, y0, x0 + ww, y0, r); x.closePath() };
  x.save(); x.translate(0, shake);
  /* the layout: window · doors · window across a computer, the doors alone on a phone */
  const top = h * (port ? .2 : .25), bot = h * (port ? .74 : .8), dw = port ? w * .84 : Math.min(w * .3, 430), dx = (w - dw) / 2, dTop = top - h * .03, R0 = port ? 16 : 22;
  const wins = port ? [] : [[w * .045, top, dx - w * .09, bot - top], [dx + dw + w * .045, top, w - (dx + dw + w * .045) - w * .045, bot - top]];
  /* the doors: two panels, each with its tall window, they slide into the wall */
  const half = dw / 2, sl = (1 - Math.pow(1 - open, 3)) * half * .96, pw = half - 14;
  x.save(); x.beginPath(); x.rect(dx, dTop, dw, h - dTop + 10); x.clip();
  [[dx - sl, 1], [dx + half + sl, -1]].forEach(([px0, sd]) => {
    x.beginPath(); x.rect(px0, dTop, half, h - dTop + 10); rr(px0 + (half - pw) / 2, dTop + 26, pw, (bot - dTop) - 34, R0 * .8); x.fillStyle = wall; x.fill('evenodd');
    x.beginPath(); rr(px0 + (half - pw) / 2, dTop + 26, pw, (bot - dTop) - 34, R0 * .8); x.strokeStyle = edge; x.lineWidth = 1; x.stroke();
    x.beginPath(); x.moveTo(sd > 0 ? px0 + half - .5 : px0 + .5, dTop); x.lineTo(sd > 0 ? px0 + half - .5 : px0 + .5, h); x.strokeStyle = rgbaHex(c, .8 * (1 - open)); x.lineWidth = 2; x.stroke();
  });
  x.restore();
  /* the wall with its openings */
  x.beginPath(); x.rect(0, 0, w, h); wins.forEach(([a, b2, c2, d]) => rr(a, b2, c2, d, R0)); x.rect(dx, dTop, dw, h - dTop + 10);
  const gw = x.createLinearGradient(0, 0, 0, h); gw.addColorStop(0, wall); gw.addColorStop(1, lit ? mix(wall, '#000000', .06) : mix(wall, '#000000', .35)); x.fillStyle = gw; x.fill('evenodd');
  /* glass: a cool reflection and a hairline frame */
  wins.forEach(([a, b2, c2, d]) => { x.save(); x.beginPath(); rr(a, b2, c2, d, R0); x.clip(); const gr = x.createLinearGradient(a, b2, a + c2, b2 + d); gr.addColorStop(0, 'rgba(255,255,255,.07)'); gr.addColorStop(.35, 'rgba(255,255,255,0)'); gr.addColorStop(.62, 'rgba(255,255,255,.035)'); gr.addColorStop(.7, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(a, b2, c2, d); x.restore();
    x.beginPath(); rr(a, b2, c2, d, R0); x.strokeStyle = edge; x.lineWidth = 1.2; x.stroke(); x.beginPath(); rr(a - 7, b2 - 7, c2 + 14, d + 14, R0 + 6); x.strokeStyle = rgbaHex(fg, .08); x.lineWidth = 1; x.stroke() });
  x.beginPath(); x.rect(dx - .5, dTop - .5, dw + 1, h); x.strokeStyle = edge; x.lineWidth = 1; x.stroke();
  /* the grab rail and the poles by the doors, in the colour of the line you ride */
  const ry = top - h * .055; x.lineCap = 'round';
  x.beginPath(); x.moveTo(w * .03, ry); x.lineTo(dx - 26, ry); x.moveTo(dx + dw + 26, ry); x.lineTo(w * .97, ry); x.strokeStyle = c; x.lineWidth = 3; x.stroke();
  [dx - 18, dx + dw + 18].forEach(px => { x.beginPath(); x.moveTo(px, ry - h * .2); x.lineTo(px, h); x.strokeStyle = c; x.lineWidth = 3; x.stroke() });
  if (!port) for (let i = 1; i < 9; i++) { const px = i < 5 ? w * .03 + (dx - 26 - w * .03) * i / 5 : dx + dw + 26 + (w * .97 - dx - dw - 26) * (i - 4) / 5; x.beginPath(); x.moveTo(px, ry); x.lineTo(px, ry + 26); x.strokeStyle = rgbaHex(c, .55); x.lineWidth = 1.2; x.stroke(); x.beginPath(); x.arc(px, ry + 31, 5, 0, 7); x.stroke() }
  /* above the doors: the line, the stops, a dot running from where you were to where you are going */
  const lw = port ? w * .8 : Math.max(dw * 1.6, 520), lx = (w - lw) / 2, ly = port ? h * .125 : dTop - h * .095, i0 = LINE.indexOf(R.from), i1 = LINE.indexOf(R.to), pos = i0 + (i1 - i0) * m;
  x.beginPath(); x.moveTo(lx, ly); x.lineTo(lx + lw, ly); x.strokeStyle = rgbaHex(fg, .3); x.lineWidth = 1; x.stroke();
  x.beginPath(); x.moveTo(lx + lw * Math.min(i0, pos) / 6, ly); x.lineTo(lx + lw * Math.max(i0, pos) / 6, ly); x.strokeStyle = c; x.lineWidth = 2; x.stroke();
  x.font = `500 ${port ? 8 : 9}px Geologica, system-ui, sans-serif`; if ('letterSpacing' in x) x.letterSpacing = '.14em'; x.textAlign = 'center'; x.textBaseline = 'top';
  LINE.forEach((k, i) => { const px = lx + lw * i / 6, on = k === R.to; x.beginPath(); x.arc(px, ly, on ? 4 : 3, 0, 7); x.fillStyle = on ? sceneCol(k) : bg; x.fill(); x.strokeStyle = on ? sceneCol(k) : rgbaHex(fg, .5); x.lineWidth = 1; x.stroke(); if (!port || on || k === R.from) { x.fillStyle = rgbaHex(fg, on ? .95 : .5); x.fillText(ST[k].short.toUpperCase(), px, ly + 9) } });
  { const px = lx + lw * pos / 6; x.beginPath(); x.arc(px, ly, 5.5, 0, 7); x.fillStyle = c; x.fill(); x.beginPath(); x.arc(px, ly, 9 + Math.sin(now / 160) * 2, 0, 7); x.strokeStyle = rgbaHex(c, .4); x.lineWidth = 1; x.stroke() }
  /* the sign: next stop while you ride, the stop and "doors open" when you stand */
  const stand = u > .76, sign = stand ? ST[R.to].name : 'Next · ' + ST[R.to].name, sub = stand ? (open > .05 ? 'doors open · mind the gap' : 'arriving') : 'please stand clear of the doors';
  x.textBaseline = 'alphabetic'; if ('letterSpacing' in x) x.letterSpacing = '0px';
  x.font = `640 ${port ? 17 : 20}px "Roboto Flex", Geologica, sans-serif`; try { x.fontStretch = 'expanded' } catch (e) { }
  x.fillStyle = fg; x.fillText(sign, w / 2, ly - (port ? 26 : 34));
  if ('letterSpacing' in x) x.letterSpacing = '.16em'; x.font = `500 9px Geologica, system-ui, sans-serif`; x.fillStyle = rgbaHex(stand ? c : fg, stand ? .95 : .5); x.fillText(sub.toUpperCase(), w / 2, ly - (port ? 12 : 16));
  x.restore();
}
const rgbaHex = (hx, a) => { const n = parseInt(hexOr(hx, '#efebe2').slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${Math.max(0, Math.min(1, a))})` };
function drawPlatform(now) {
  const on = !!SC && S.view === 'platform' && !S.ride && !!S.ch; document.body.classList.toggle('plat', !!SC && S.view === 'platform');
  if (!scn) return; if (!on) { if (scn.dataset.on) { sx.clearRect(0, 0, innerWidth, innerHeight); delete scn.dataset.on } return }
  scn.dataset.on = 1; if (tripKey !== theme()) { SC.tex = {}; tripKey = theme() }
  const cam = RRScene.rest(0, glance()); cam.yaw += Math.sin(now / 1000 * .6) * .01; const A = artC();
  sceneDraw(sx, innerWidth, innerHeight, cam, { ring: { cx: A[0], cy: A[1], r: A[2] * .78, a: 1, k: S.ch, since: S.arrived ? (now - S.arrived) / 1000 : 99 } });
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
  /* the city plan: hairline avenues from the centre, like a utopian master plan */
  for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, r0 = R * .25, r1 = R * (i % 6 ? .78 : 1.08); x.beginPath(); x.moveTo(cx + Math.cos(a) * r0 * t, cy + Math.sin(a) * r0 * t); x.lineTo(cx + Math.cos(a) * r1 * t, cy + Math.sin(a) * r1 * t); x.strokeStyle = rgba(fg, (i % 6 ? .07 : .16) * t); x.lineWidth = .6; x.stroke() }
  x.font = "500 10px Geologica"; x.fillStyle = rgba(fg, .45 * t); x.textAlign = 'left'; x.fillText('CITY PLAN · 1:∞', 24, cy + R * 1.18);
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
    x.save(); x.translate(p[0] - (on ? 15 : 12), p[1] - (on ? 15 : 12)); x.scale(on ? 1.25 : 1, on ? 1.25 : 1); x.fillStyle = cssv('--bg') || '#060607'; x.beginPath(); x.arc(12, 12, 13, 0, 7); x.globalAlpha = .8; x.fill(); x.globalAlpha = 1; x.strokeStyle = c; x.lineWidth = on ? 1.3 : 1.1; x.lineJoin = 'round'; x.stroke(embPath(k)); x.restore();
    x.globalAlpha = t; x.font = "700 15px 'Roboto Flex'"; x.fillStyle = c; x.textAlign = 'center'; x.fillText(ST[k].short, p[0], p[1] + 32);
    const s = station(k); if (s && s.now) { x.font = "300 11px Geologica"; x.fillStyle = rgba(fg, .6); x.fillText(String(s.now.artist).slice(0, 22), p[0], p[1] + 47) }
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
   <h4>In the city now</h4>${LINE.filter(k => k !== S.ch).map(k => { const s = station(k); return `<button class="row" data-go="${k}" >${emb(k)}<div><b>${esc(s && s.now ? s.now.title : '—')}</b><small>${esc(s && s.now ? s.now.artist : '')} · ${ST[k].short}</small></div><span class="m">›</span></button>` }).join('')}`);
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
  sheet(`<h3>Settings</h3><h4>Theme</h4><div class="seg">${[['blue', 'Blue'], ['paper', 'Paper'], ['', 'Black']].map(([v, n]) => `<button data-theme="${v}" class="${t === v ? 'on' : ''}">${n}</button>`).join('')}</div>
   <h4>Plays through</h4><div class="seg">${['yt', 'spotify', 'apple'].map(k => `<button data-via="${k}" class="${PL.kind === k ? 'on' : ''}">${PL.names[k]}${k !== 'yt' && !PL.paid() ? ' ◆' : ''}</button>`).join('')}</div>
   <p style="font-size:13px;color:var(--mut);margin:8px 0 0">${PL.kind === 'yt' ? 'Free: each record plays in YouTube’s own player, on the record.' : `Your own ${PL.names[PL.kind]} plays it; it needs your subscription there.`}${PL.paid() ? '' : ' ◆ Spotify and Apple Music open with Deepot.'}</p>
   <h4>City</h4>${row('vis', 'Visuals', 'thin station lines that answer the music')}<h4>Arrival</h4><div class="seg">${[['train', 'Train'], ['city', 'Each its own'], ['mixed', 'Surprise'], ['doors', 'Doors']].map(([v, n]) => `<button data-arrive="${v}" class="${(store.get('arrive', 'train') === 'tunnel' ? 'train' : store.get('arrive', 'train')) === v ? 'on' : ''}">${n}</button>`).join('')}</div>
   ${row('layers', 'Tunnel layers', 'light at the end, op-art bands, dust')}<h4>At a stop</h4><div class="seg">${[['place', 'The place'], ['platform', 'The platform']].map(([v, n]) => `<button data-view="${v}" class="${S.view === v ? 'on' : ''}">${n}</button>`).join('')}</div>
   <h4>Mode</h4><button class="row" data-act="about"><div><b>Live — now</b><small>one stream for everyone, no skips</small></div><span class="m">›</span></button>
   <a class="row" href="feed.html"><div><b>Swipe — your own</b><small>one record at a time: keep, skip, it learns you · Spotify likes in and out</small></div><span class="m">›</span></a>
   <button class="row" data-act="about"><div><b>Personal mode and depth</b><small>Core, Orbit, Drift, Void and your depot</small></div><span class="m">Deepot ›</span></button>
   <h4>Help</h4><button class="row" data-act="help"><div><b>How it works</b><small>three taps</small></div></button>
   ${S.admin ? `<h4>Admin</h4><button class="row" data-act="admin"><div><b>Panel</b><small>signals, air</small></div><span class="m">›</span></button>` : ''}`);
}
async function via(k) {
  if (k !== 'yt' && !PL.paid()) { sheetDeepot('Play the city through your own Spotify or Apple Music.'); return }
  if (k !== 'yt' && !PL.ready(k)) { try { await PL.connect(k) } catch (e) { toast(/not-set-up/.test(e.message) ? PL.names[k] + ' is not switched on yet' : 'Could not sign in to ' + PL.names[k]); return } }
  PL.use(k); playing = null; if (S.on) tune(); sheetSettings();
}
function pickDepth(d) {
  const i = DEPTHS.findIndex(x => x[0] === d); S.depth = d; store.set('depth', d); signal('depth', { v: d });
  if (i >= 2) sheetDeepot(`${d}: ${DEPTHS[i][2]}. This depth opens in Deepot.`); else toast(`Depth: ${d} · ${DEPTHS[i][2]}`);
}
/* the Deepot monument: an obelisk to the diggers, drawn in hairlines, rays from the top, a sun ring, the plinth with its inscription */
const MONUMENT = (() => {
  let rays = ''; for (let i = 0; i < 25; i++) { const a = (-160 + i * 140 / 24) * Math.PI / 180; rays += `<line x1="160" y1="58" x2="${(160 + Math.cos(a) * 190).toFixed(1)}" y2="${(58 + Math.sin(a) * 190).toFixed(1)}"/>` }
  let dots = ''; for (let y = 0; y < 10; y++) for (let x = 0; x < 16; x++) { const r = Math.max(0, 1.6 - Math.hypot(x - 8, y - 2) * .14); if (r > .2) dots += `<circle cx="${18 + x * 18}" cy="${150 + y * 9}" r="${r.toFixed(2)}"/>` }
  return `<svg class="mon" viewBox="0 0 320 260" aria-hidden="true"><g class="ry">${rays}</g><circle class="sun" cx="160" cy="58" r="34"/><circle class="sun" cx="160" cy="58" r="52"/>
  <g class="dt">${dots}</g><path class="ob" d="M160 22 L176 64 L170 206 L150 206 L144 64 Z"/><line class="ob" x1="160" y1="22" x2="160" y2="206"/>
  <path class="pl" d="M112 206 H208 V218 H112 Z M96 218 H224 V232 H96 Z M78 232 H242 V246 H78 Z"/>
  <text x="160" y="242" text-anchor="middle">TO THE DIGGERS WHO MOVE YOUR TRACKS</text></svg>`;
})();
function sheetDeepot(lead) {
  const arr = upcoming('fresh').slice(0, 5), radar = LINE.filter(k => k !== 'fresh').map(k => [k, station(k)]).filter(x => x[1] && x[1].now);
  sheet(`<div class="metal">${MONUMENT}<div class="mk">rrradio city · the last stop</div><h3 style="margin:8px 0 6px">Diggers Depot</h3><div class="lead">${esc(lead || 'The city was built for this: diggers’ finds, every arrival and your own depth. Not just your taste, a depot of people who dig.')}</div></div>
   <h4>Depth</h4><div class="depth">${DEPTHS.map(([n, , d], i) => `<button data-depth="${n}" class="${S.depth === n ? 'on' : ''}">${n}${i >= 2 ? ' ◆' : ''}<small>${d}</small></button>`).join('')}</div>
   <h4>Arrivals · in the queue</h4>${arr.map(t => `<div class="row">${emb('fresh')}<div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div><span class="m">in ${mmss(t.eta)}</span></div>`).join('') || '<p>Arrivals are updating…</p>'}
   <h4>Diggers’ radar · in the city now</h4>${radar.map(([k, s]) => `<button class="row" data-go="${k}" >${emb(k)}<div><b>${esc(s.now.artist)}</b><small>${esc(s.now.title)} · ${ST[k].short}</small></div><span class="m">›</span></button>`).join('')}
   <h4>What Deepot gives you</h4><div class="dp">
    <div><b>Your own radio</b>tune it tag by tag and genre by genre, your own queue</div><div><b>Drift &amp; Void</b>the deepest finds, far from your sound</div>
    <div><b>♥ saves itself</b>to Spotify, Apple Music and YouTube</div><div><b>Your month</b>what you found, what grew, where you went</div>
    <div><b>Artist stories</b>with sources, news from your artists</div><div><b>As much as you like</b>Not the vibe and day retunes</div></div>
   <h4>Price · plain and fair</h4><div class="price"><a class="hl" href="${LANDING}#depot" target="_blank" rel="noopener"><b>€3</b><small>first 3 months, then from €3</small></a><a href="${LANDING}#depot" target="_blank" rel="noopener"><b>€33</b><small>a year</small></a><a href="${LANDING}#depot" target="_blank" rel="noopener"><b>€59</b><small>for life</small></a></div>
   <p style="font-size:13px;color:var(--mut);margin-top:12px">The live radio is always free. Paid through Lemon Squeezy in euros, cancel in one click, 14-day refund. Can’t spare €3? Write to us and we’ll send a key.</p>`);
}
function sheetAdmin() {
  const L = store.get('signals', []);
  sheet(`<h3>Panel</h3><h4>Hits by station · this browser</h4>${LINE.map(k => { const A = L.filter(x => x.st === k), h = A.filter(x => x.kind === 'heard'), d = h.filter(x => x.done).length, pc = h.length ? Math.round(d / h.length * 100) + '%' : '—', c = kind => A.filter(x => x.kind === kind).length; return `<div class="row" >${emb(k)}<div><b>${ST[k].name}</b><small>♥ ${c('like')} · ✕ ${c('notvibe')} · ⚑ ${c('flag')} · tags ${c('tag')}</small></div><span class="m">${pc}</span></div>` }).join('')}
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
    const p = e.target.closest('[data-pick]'); if (p) { if (p.dataset.pick !== S.ch) setStation(p.dataset.pick); f.innerHTML = `${dots(2)}<div class="st">2 of 3</div><h2>Everything is a swipe</h2><div class="gest"><div><i>↕</i>up and down: stations</div><div><i>↔</i>left and right: what’s coming</div><div><i>●</i>tap: buttons, tap again: a quiet screen</div><div><i>✳</i>hold: a ride to somewhere unexpected</div></div><button class="btn pri" data-next>Got it</button>`; return }
    if (e.target.closest('[data-next]')) { f.innerHTML = `${dots(3)}<div class="st">3 of 3</div><h2>${ST[S.ch].name}</h2><p>${ST[S.ch].mood}. The radio is live and the same for everyone.</p><button class="btn pri" data-go-listen style="width:100%">Listen</button>`; return }
    if (e.target.closest('[data-go-listen]')) { store.set('first', 1); f.classList.remove('on'); listen() }
  };
  return true;
}

/* ================= start ================= */
if (TG) { try { TG.ready(); TG.expand(); TG.disableVerticalSwipes && TG.disableVerticalSwipes(); TG.BackButton.onClick(() => { if ($('.info.on')) closeInfo(); else if ($('.sheet.on')) closeSheet(); else closeMap() }) } catch (e) { } }
document.body.dataset.t = store.get('theme2', 'blue');
document.body.classList.toggle('novis', !S.vis);
ppIcon(); size(); requestAnimationFrame(frame); PL.warm();
poll().then(() => firstRun()); setInterval(poll, 10000);
addEventListener('mousemove', () => { if (!p0) wake() });
document.fonts && document.fonts.ready.then(() => S.ch && showTrack(true));
