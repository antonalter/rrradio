/* rrradio app · prototype 1 (08.12.2026)
   One shell for the site, Telegram and (later) the extension. Plain JS, no build step, no patches.
   Sections: config · state · radio data · sound · station and track · chrome · gestures · ride · visuals · map · sheets · first run · start */
'use strict';

/* ================= config ================= */
const API = 'https://rrradio-radio.rrradio.workers.dev';
const LANDING = 'https://antonalter.github.io/rrradio/';
/* the city: the line order, and where each station sits on the depth rings (r: 0 centre … 1 Void) */
const ST = {
  fresh:  { name: 'Arrivals Hall',        short: 'Arrivals',   c: '#3cc8ff', hall: 'fresh-1-carousel',     pat: 'runway',  r: .95, a: 315, mood: 'всё новое, привозы',   lv: 'точка прибытия' },
  clock:  { name: 'State Library',        short: 'Library',    c: '#34d98a', hall: 'clock-1-reading-room', pat: 'arches',  r: .55, a: 50,   mood: 'тихо, внимательно',    lv: 'орбита' },
  global: { name: 'Global Groove Center', short: 'GGC',        c: '#ffb12b', hall: 'global-2-avenue',      pat: 'lattice', r: .55, a: 300, mood: 'весь мир',             lv: 'орбита' },
  club:   { name: 'Dance Union Square',   short: 'Union Sq',   c: '#ff4fa6', hall: 'club-1-platform',      pat: 'squares', r: 0,   a: 0,   mood: 'танцевать',            lv: 'центр города' },
  cellar: { name: 'Haunted Powerhouse',   short: 'Powerhouse', c: '#a98bff', hall: 'cellar-1-boiler-hall', pat: 'scan',    r: .55, a: 220, mood: 'темно и громко',       lv: 'орбита' },
  tube:   { name: 'Lakefield',            short: 'Lakefield',  c: '#6f8dff', hall: 'tube-1-pier',          pat: 'waves',   r: .55, a: 130,  mood: 'вода, гитары, воздух', lv: 'орбита' },
  taste:  { name: 'Deepot',               short: 'Deepot',     c: '#e0673c', hall: 'taste-1-nave',         pat: 'vault',   r: .95, a: 135, mood: 'глубина диггеров',     lv: 'Void · депо' }
};
const LINE = ['fresh', 'clock', 'global', 'club', 'cellar', 'tube', 'taste'];
const DEPTHS = [['Core', .25, 'ваше ядро'], ['Orbit', .55, 'соседи по сцене'], ['Drift', .76, 'дальние связи'], ['Void', .95, 'то, о чём не говорят']];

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
  } catch (e) { $('.here .nm').textContent = 'эфир недоступен' }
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
  au.play().catch(() => toast('Коснитесь ещё раз, чтобы включить звук'));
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
  $('.hl').textContent = S.peek ? 'сейчас' : ''; $('.hr').textContent = 'что дальше';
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
  if (S.ch === 'fresh') L.push(['привоз', 'hot']);
  if (S.ch === 'taste') L.push(['диггер-пик', 'deep']);
  L.push(heardArtists.has(n.artist) ? ['снова с вами', ''] : ['впервые у вас', 'hot']);
  if (n.dur > 420) L.push(['долгий трек', '']);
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
  if (e.target.closest('button,a,input,.sheet,.map,.first')) { wake(); return }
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
  else if (k === 'm') openMap(); else if (k === 'Escape') { closeSheet(); closeMap() }
});
/* left and right: the live stream has no skip, so you look ahead at what is coming */
function peek(dir) {
  if (S.ride) return;
  const L = upcoming().slice(0, 3), n = clamp(S.peek + dir, 0, L.length);
  if (n === S.peek) { $('.art').animate([{ translate: '0 0' }, { translate: (dir > 0 ? -14 : 14) + 'px 0' }, { translate: '0 0' }], { duration: 240 }); return }
  S.peek = n;
  if (n) { const t = L[n - 1]; $('.peek .k').textContent = (n === 1 ? 'дальше' : 'потом') + ' · через ' + mmss(t.eta); $('.peek .t').textContent = t.title; $('.peek .a').textContent = t.artist; $('.peek').animate([{ translate: (dir * 110) + '% 0', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' }) }
  app.classList.toggle('peeking', !!n); paint();
}

/* ================= buttons ================= */
const ACT = {
  play: () => S.on ? stop() : listen(),
  like: () => { const b = $('.lk'); b.classList.toggle('on'); const on = b.classList.contains('on'); signal(on ? 'like' : 'unlike'); if (on) toast('♥ Сохранено · станция учтёт'); if (TG && on) try { TG.HapticFeedback.notificationOccurred('success') } catch (e) { } },
  notvibe: () => { signal('notvibe'); toast('Меньше такого на ' + ST[S.ch].short); S.nv = (S.nv || 0) + 1; if (S.nv === 3) setTimeout(() => sheetDeepot('Хотите, чтобы станция подстроилась под вас?'), 700) },
  flag: () => sheet(`<h3>Что не так?</h3>${['Не та песня', 'Плохой звук', 'Не для этой станции', 'Повторяется'].map(x => `<button class="row" data-flag="${x}">${x}</button>`).join('')}`),
  queue: sheetQueue, read: sheetRead, map: openMap, mapclose: closeMap, settings: sheetSettings, close: closeSheet,
  about: () => sheetDeepot()
};
app.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (a) { ACT[a.dataset.act] && ACT[a.dataset.act](); return }
  const f = e.target.closest('[data-flag]'); if (f) { signal('flag', { why: f.dataset.flag }); closeSheet(); toast('Флажок: ' + f.dataset.flag.toLowerCase()); return }
  const g = e.target.closest('[data-go]'); if (g) { closeSheet(); closeMap(); go(g.dataset.go); return }
  const t = e.target.closest('[data-tag]'); if (t) { signal('tag', { tag: t.dataset.tag }); toast(`«${t.dataset.tag}» — запомнили, копаем туда`); return }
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
  document.body.style.setProperty('--f', fl.toFixed(2)); const on = $('.line .nd.on'); on && on.style.setProperty('--f', fl.toFixed(2)); $('.here').style.setProperty('--f', fl.toFixed(2));
  const r = $('.rrr'); const riding = !!S.ride; r.style.opacity = riding ? 1 : 0;
  if (riding) { const u = clamp((now - S.ride.t0) / 1150), sp = Math.sin(Math.PI * u); rx -= dt * (300 + 2000 * sp); if (rx < -700) rx += 700; r.style.transform = `translateX(${rx}px)`; r.style.color = col(S.ride.to); [...r.children].forEach(s => { s.style.transform = `scaleX(${1 + sp})`; s.style.marginRight = sp * 18 + 'px' }) }
  drawFx(now); if ($('.map.on')) drawMap(now);
  if ((now / 1000 | 0) !== frame.s) { frame.s = now / 1000 | 0; progress() }
}

/* ================= the city map: the line folds into rings of depth ================= */
const mc = $('.map canvas'), mx = mc.getContext('2d'); let mapT0 = 0, mapOpen = false;
function mapSize() { mc.width = innerWidth * DPR; mc.height = innerHeight * DPR; mx.setTransform(DPR, 0, 0, DPR, 0, 0) }
function openMap() { mapSize(); mapOpen = true; mapT0 = performance.now(); $('.map').classList.add('on'); const seen = store.get('seen', []).length; $('.pass').textContent = `Паспорт города: ${seen} из 7 станций` + (seen < 7 ? ' · ещё не были: ' + LINE.filter(k => !store.get('seen', []).includes(k)).map(k => ST[k].short).join(', ') : ' · весь город ваш'); if (TG) try { TG.BackButton.show() } catch (e) { } }
function closeMap() { $('.map').classList.remove('on'); mapOpen = false; if (TG && !$('.sheet.on')) try { TG.BackButton.hide() } catch (e) { } }
function mapPos(k, t) {
  const w = innerWidth, h = innerHeight, cx = w / 2, cy = h * .56, R = Math.min(w * .43, h * .36);
  const L = lineEl.getBoundingClientRect(), i = LINE.indexOf(k), a = [L.left + i / 6 * L.width, L.top + 17];
  const s = ST[k], b = [cx + s.r * R * Math.sin(s.a * Math.PI / 180), cy - s.r * R * Math.cos(s.a * Math.PI / 180)];
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, cx, cy, R];
}
function drawMap(now) {
  const w = innerWidth, h = innerHeight, t = ease(clamp((now - mapT0) / 650)), x = mx, fg = cssv('--fg') || '#efebe2';
  x.clearRect(0, 0, w, h); const [, , cx, cy, R] = mapPos('club', 1);
  DEPTHS.forEach(([n, r, d], i) => { x.beginPath(); x.arc(cx, cy, r * R * t, 0, 7); x.strokeStyle = rgba(fg, (.16 + i * .06) * t); x.lineWidth = .8; x.stroke(); x.font = "400 9.5px 'Martian Mono'"; x.fillStyle = rgba(fg, .55 * t); x.textAlign = 'center'; x.fillText(n.toUpperCase(), cx, cy - r * R * t - 6) });
  for (let k = 1; k < 4; k++) { x.beginPath(); x.arc(cx, cy, R * .95 * t + k * 6, 0, 7); x.strokeStyle = rgba('#e0673c', .25 / k * t); x.stroke() }
  /* the line itself: a thin white thread through the stations, straight at first, then a route through the city */
  x.beginPath(); LINE.forEach((k, i) => { const p = mapPos(k, t); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]) }); x.strokeStyle = rgba(fg, .85); x.lineWidth = 1; x.stroke();
  LINE.forEach(k => {
    const p = mapPos(k, t), on = k === S.ch, c = col(k);
    if (on) { x.beginPath(); x.arc(p[0], p[1], 14 + fl * 10, 0, 7); x.strokeStyle = rgba(c, .5); x.stroke() }
    x.beginPath(); x.arc(p[0], p[1], on ? 9 : 7, 0, 7); x.fillStyle = on ? c : (cssv('--bg') || '#060607'); x.fill(); x.strokeStyle = c; x.lineWidth = 2; x.stroke();
    x.globalAlpha = t; x.font = "700 15px 'Roboto Flex'"; x.fillStyle = c; x.textAlign = 'center'; x.fillText(ST[k].short, p[0], p[1] + 28);
    const s = station(k); if (s && s.now) { x.font = "300 11px Geologica"; x.fillStyle = rgba(fg, .6); x.fillText(String(s.now.artist).slice(0, 22), p[0], p[1] + 43) }
    x.globalAlpha = 1;
  });
}
mc.addEventListener('click', e => {
  let best = null, bd = 1e9; LINE.forEach(k => { const p = mapPos(k, 1), d = Math.hypot(p[0] - e.clientX, p[1] - e.clientY); if (d < bd) { bd = d; best = k } });
  if (bd < 46) { closeMap(); go(best); return }
  const [, , cx, cy, R] = mapPos('club', 1), r = Math.hypot(e.clientX - cx, e.clientY - cy) / R;
  const dep = DEPTHS.reduce((a, d) => Math.abs(d[1] - r) < Math.abs(a[1] - r) ? d : a); if (Math.abs(dep[1] - r) < .1) { closeMap(); pickDepth(dep[0]) }
});

/* ================= sheets ================= */
function sheet(html) { const s = $('.sheet'); s.querySelector('.sc').innerHTML = html; s.scrollTop = 0; s.classList.add('on'); wake(); if (TG) try { TG.BackButton.show() } catch (e) { } }
function closeSheet() { $('.sheet').classList.remove('on'); if (TG && !mapOpen) try { TG.BackButton.hide() } catch (e) { } }
function sheetQueue() {
  const L = upcoming().slice(0, 4);
  sheet(`<h3>Дальше · ${ST[S.ch].short}</h3>${L.map(t => `<div class="row"><div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div><span class="m">через ${mmss(t.eta)}</span></div>`).join('') || '<p>Очередь обновляется…</p>'}
   <h4>Сейчас в городе</h4>${LINE.filter(k => k !== S.ch).map(k => { const s = station(k); return `<button class="row" data-go="${k}" style="--h:${col(k)}"><span class="sw"></span><div><b>${esc(s && s.now ? s.now.title : '—')}</b><small>${esc(s && s.now ? s.now.artist : '')} · ${ST[k].short}</small></div><span class="m">›</span></button>` }).join('')}`);
}
async function sheetRead() {
  const n = station() && station().now; if (!n) return; signal('read');
  sheet(`<div class="lr"><div class="hero" style="background-image:url(${API}/api/cover/${n.id})"></div><div class="kick">${esc(ST[S.ch].name)} · сейчас в эфире</div><h3>${esc(n.artist)}</h3><p>Ищу историю…</p></div>`);
  const w = await wiki(n.artist), t = await mbTags(n.artist);
  if (!$('.sheet.on') || station().now.id !== n.id) return;
  const paras = w ? w.extract.split(/(?<=\.)\s+(?=[A-ZА-ЯЁ])/).reduce((a, s) => { const l = a[a.length - 1]; if (l && l.length < 260) a[a.length - 1] = l + ' ' + s; else a.push(s); return a }, []) : [];
  const q = encodeURIComponent(n.artist);
  sheet(`<div class="lr"><div class="hero" style="background-image:url(${w && w.img ? w.img : API + '/api/cover/' + n.id})"></div>
    <div class="kick">${esc(ST[S.ch].name)} · сейчас: ${esc(n.title)}</div><h3>${esc(n.artist)}</h3>
    ${t.length ? `<div class="tags" style="margin-bottom:16px">${t.map(x => `<button class="tag" data-tag="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}
    ${paras.length ? paras.map(p => `<p>${esc(p)}</p>`).join('') + `<div class="src">Источник: Википедия</div>` : '<p>О этом артисте ещё мало написано. Хороший знак: значит, вы копаете там, где мало кто был.</p>'}
    <div class="links"><a href="https://bandcamp.com/search?q=${q}" target="_blank" rel="noopener">Bandcamp</a><a href="https://www.discogs.com/search/?q=${q}&type=artist" target="_blank" rel="noopener">Discogs</a>${w ? `<a href="${w.url}" target="_blank" rel="noopener">Википедия</a>` : ''}</div></div>`);
}
async function wiki(artist) {
  const langs = /^ru/.test(navigator.language || '') ? ['ru', 'en'] : ['en'];
  for (const lang of langs) for (const q of [artist, artist + ' (band)', artist + ' (musician)']) {
    try {
      const r = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(q)}`); if (!r.ok) continue; const j = await r.json();
      if (j.type === 'disambiguation' || !j.extract) continue;
      if (!/(music|band|singer|DJ|producer|composer|group|музык|групп|певи|компози|диджей|продюсер|исполнит)/i.test(j.extract + ' ' + (j.description || ''))) continue;
      return { extract: j.extract, img: j.originalimage ? j.originalimage.source : j.thumbnail && j.thumbnail.source, url: j.content_urls && j.content_urls.desktop.page };
    } catch (e) { }
  }
  return null;
}
function sheetSettings() {
  const t = theme(), row = (k, label, small) => `<button class="row" data-tog="${k}"><div><b>${label}</b><small>${small}</small></div><span class="tog ${S[k] ? 'on' : ''}"></span></button>`;
  sheet(`<h3>Настройки</h3><h4>Тема</h4><div class="seg">${[['', 'Чёрная'], ['blue', 'Синяя'], ['paper', 'Бумага']].map(([v, n]) => `<button data-theme="${v}" class="${t === v ? 'on' : ''}">${n}</button>`).join('')}</div>
   <h4>Город</h4>${row('vis', 'Визуалы', 'тонкие линии станций, отвечают на музыку')}${row('doors', 'Двери', 'закрываются при переезде, открываются на станции')}
   <h4>Режим</h4><button class="row" data-act="about"><div><b>Эфир — сейчас</b><small>общий поток для всех, без пропусков</small></div><span class="m">›</span></button>
   <button class="row" data-act="about"><div><b>Личный режим и глубина</b><small>Core, Orbit, Drift, Void и ваше депо</small></div><span class="m">Deepot ›</span></button>
   <h4>Помощь</h4><button class="row" onclick="firstRun(true)"><div><b>Как пользоваться</b><small>три касания</small></div></button>
   ${S.admin ? `<h4>Админ</h4><button class="row" onclick="sheetAdmin()"><div><b>Панель</b><small>сигналы, эфир</small></div><span class="m">›</span></button>` : ''}`);
}
function pickDepth(d) {
  const i = DEPTHS.findIndex(x => x[0] === d); S.depth = d; store.set('depth', d); signal('depth', { v: d });
  if (i >= 2) sheetDeepot(`${d}: ${DEPTHS[i][2]}. Эта глубина открывается в Deepot.`); else toast(`Глубина: ${d} · ${DEPTHS[i][2]}`);
}
function sheetDeepot(lead) {
  const arr = upcoming('fresh').slice(0, 5), radar = LINE.filter(k => k !== 'fresh').map(k => [k, station(k)]).filter(x => x[1] && x[1].now);
  sheet(`<div class="metal"><div class="mk">город rrradio · последняя станция</div><h3 style="margin:8px 0 6px">Diggers Depot</h3><div style="font-size:15px;line-height:1.45">${esc(lead || 'Ради этого построен город: находки диггеров, все привозы и ваша глубина. Не только ваш вкус — депо людей, которые копают.')}</div></div>
   <h4>Глубина</h4><div class="depth">${DEPTHS.map(([n, , d], i) => `<button data-depth="${n}" class="${S.depth === n ? 'on' : ''}">${n}${i >= 2 ? ' ◆' : ''}<small>${d}</small></button>`).join('')}</div>
   <h4>Привозы · Arrivals, в очереди</h4>${arr.map(t => `<div class="row" style="--h:${col('fresh')}"><span class="sw"></span><div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div><span class="m">через ${mmss(t.eta)}</span></div>`).join('') || '<p>Привозы обновляются…</p>'}
   <h4>Радар диггеров · сейчас в городе</h4>${radar.map(([k, s]) => `<button class="row" data-go="${k}" style="--h:${col(k)}"><span class="sw"></span><div><b>${esc(s.now.artist)}</b><small>${esc(s.now.title)} · ${ST[k].short}</small></div><span class="m">›</span></button>`).join('')}
   <h4>Что даёт Deepot</h4><div class="dp">
    <div><b>Своё радио</b>настройка по тегам и жанрам, своя очередь</div><div><b>Drift и Void</b>самые дальние находки, далеко от вашего звука</div>
    <div><b>♥ сохраняется сам</b>в Spotify, Apple Music и YouTube</div><div><b>Ваш месяц</b>что нашли, что выросло, куда ушли</div>
    <div><b>Истории артистов</b>с источниками, новости ваших артистов</div><div><b>Сколько угодно</b>Not the vibe и перемотка дня</div></div>
   <h4>Цена · всё честно</h4><div class="price"><a class="hl" href="${LANDING}#depot" target="_blank" rel="noopener"><b>€3</b><small>первые 3 месяца, потом от €3</small></a><a href="${LANDING}#depot" target="_blank" rel="noopener"><b>€33</b><small>год</small></a><a href="${LANDING}#depot" target="_blank" rel="noopener"><b>€59</b><small>навсегда</small></a></div>
   <p style="font-size:13px;color:var(--mut);margin-top:12px">Эфир всегда бесплатный. Оплата через Lemon Squeezy в евро, отмена в один клик, возврат 14 дней. Нет €3 — напишите, пришлём ключ.</p>`);
}
function sheetAdmin() {
  const L = store.get('signals', []);
  sheet(`<h3>Панель</h3><h4>Попадание по станциям · этот браузер</h4>${LINE.map(k => { const A = L.filter(x => x.st === k), h = A.filter(x => x.kind === 'heard'), d = h.filter(x => x.done).length, pc = h.length ? Math.round(d / h.length * 100) + '%' : '—', c = kind => A.filter(x => x.kind === kind).length; return `<div class="row" style="--h:${col(k)}"><span class="sw"></span><div><b>${ST[k].name}</b><small>♥ ${c('like')} · ✕ ${c('notvibe')} · ⚑ ${c('flag')} · теги ${c('tag')}</small></div><span class="m">${pc}</span></div>` }).join('')}
   <h4>Эфир</h4>${LINE.map(k => { const s = station(k); return `<div class="row"><div><b>${ST[k].short}</b><small>${esc(s && s.now ? s.now.artist + ' — ' + s.now.title : '')}</small></div><span class="m">слушают ${s ? s.listeners : 0}</span></div>` }).join('')}`);
}
$('.sheet').addEventListener('pointerdown', e => e.stopPropagation());

/* ================= first run: three taps ================= */
function firstRun(force) {
  if (!force && store.get('first', 0)) return false;
  const f = $('.first'); closeSheet(); f.classList.add('on');
  const dots = n => `<div class="dots">${[1, 2, 3].map(i => `<s class="${i <= n ? 'on' : ''}"></s>`).join('')}</div>`;
  f.innerHTML = `${dots(1)}<div class="st">город rrradio · 1 из 3</div><h2>С чего начнём?</h2><div class="picks">${['fresh', 'clock', 'club', 'global'].map(k => `<button data-pick="${k}" style="--h:${col(k)}"><b>${ST[k].short}</b><small>${ST[k].mood}</small></button>`).join('')}</div>`;
  f.onclick = e => {
    const p = e.target.closest('[data-pick]'); if (p) { if (p.dataset.pick !== S.ch) setStation(p.dataset.pick); f.innerHTML = `${dots(2)}<div class="st">2 из 3</div><h2>Всё — свайпами</h2><div class="gest"><div><i>↕</i>вверх и вниз — станции</div><div><i>↔</i>влево и вправо — что дальше</div><div><i>●</i>касание — кнопки, ещё касание — тишина экрана</div></div><button class="btn pri" data-next>Понятно</button>`; return }
    if (e.target.closest('[data-next]')) { f.innerHTML = `${dots(3)}<div class="st">3 из 3</div><h2>${ST[S.ch].name}</h2><p>${ST[S.ch].mood}. Эфир живой и общий для всех.</p><button class="btn pri" data-go-listen style="width:100%">Слушать</button>`; return }
    if (e.target.closest('[data-go-listen]')) { store.set('first', 1); f.classList.remove('on'); listen() }
  };
  return true;
}

/* ================= start ================= */
if (TG) { try { TG.ready(); TG.expand(); TG.disableVerticalSwipes && TG.disableVerticalSwipes(); TG.BackButton.onClick(() => { if ($('.sheet.on')) closeSheet(); else closeMap() }) } catch (e) { } }
document.body.dataset.t = store.get('theme', '');
document.body.classList.toggle('novis', !S.vis);
ppIcon(); size(); requestAnimationFrame(frame);
poll().then(() => firstRun()); setInterval(poll, 10000);
addEventListener('mousemove', () => { if (!p0) wake() });
document.fonts && document.fonts.ready.then(() => S.ch && showTrack(true));
