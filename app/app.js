/* rrradio app · the design of extension 6.26 since 23.12.2026
   One shell for the site and Telegram. Plain JS, no build step.
   Sections: config · state · radio data · sound · taste · your own line · signals · station and track · gestures · buttons · ride · stage · train · map · sheets · first run · start */
'use strict';

/* ================= config ================= */
const API = 'https://rrradio-radio.rrradio.workers.dev';
const LANDING = 'https://antonalter.github.io/rrradio/';
/* the city: the line order, and where each station sits on the depth rings (r: 0 centre … 1 Void) */
const ST = {
  fresh:  { name: 'Arrivals Hall',        short: 'Arrivals', h: 192,  r: .95, a: 315, mood: 'everything new, fresh arrivals',   lv: 'point of arrival' },
  clock:  { name: 'State Library',        short: 'Library', h: 152,  r: .55, a: 50,   mood: 'quiet, attentive',    lv: 'orbit' },
  global: { name: 'Global Groove Center', short: 'GGC', h: 36, r: .55, a: 300, mood: 'the whole world',             lv: 'orbit' },
  club:   { name: 'Dance Union Square',   short: 'Union Sq', h: 318, r: 0,   a: 0,   mood: 'to dance',            lv: 'city centre' },
  cellar: { name: 'Haunted Powerhouse',   short: 'Powerhouse', h: 96,    r: .55, a: 220, mood: 'dark and loud',       lv: 'orbit' },
  tube:   { name: 'Lakefield',            short: 'Lakefield', h: 18,   r: .55, a: 130,  mood: 'water, guitars, air', lv: 'orbit' },
  taste:  { name: 'Deepot',               short: 'Deepot', h: 40,   r: .95, a: 135, mood: 'the diggers’ depth',     lv: 'Void · depot' }
};
const LINE = ['fresh', 'clock', 'global', 'club', 'cellar', 'tube', 'taste'];
const DEPTHS = [['Core', .25, 'the artists you keep'], ['Orbit', .55, 'their neighbours'], ['Drift', .76, 'far connections'], ['Void', .95, 'what nobody talks about']];

/* ================= state ================= */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const app = $('#app');
const store = {
  get(k, d) { try { const v = localStorage.getItem('rr-app-' + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } },
  set(k, v) { try { localStorage.setItem('rr-app-' + k, JSON.stringify(v)) } catch (e) { } }
};
const S = { data: null, ch: null, on: false, own: null, front: false, ride: null, depth: store.get('depth', 'Orbit'), layers: store.get('layers', true), view: store.get('view', 'platform'), admin: /admin/.test(location.hash), air: store.get('air', false) };
const TG = window.Telegram && Telegram.WebApp && Telegram.WebApp.platform && Telegram.WebApp.platform !== 'unknown' ? Telegram.WebApp : null;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const mmss = x => { x = Math.max(0, Math.round(x)); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0') };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})` };
const mix = (a, b, t) => { const p = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] }, A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') };
const theme = () => document.body.dataset.t || '';
/* every station has its own light, as on the old radio; Deepot is brick */
const hsl = (h, s, l) => '#' + [0, 8, 4].map(n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0') }).join('');
const DEEP = () => theme() === 'paper' ? '#b4471f' : theme() === 'blue' ? '#ff8a5c' : '#d9653b';
const col = k => k === 'taste' ? DEEP() : hsl(ST[k].h, .55, theme() === 'paper' ? .36 : .74);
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
const emb = (k, cls = 'em') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${EMB[k]}"/></svg>`;
const EMBP = {}; const embPath = k => EMBP[k] || (EMBP[k] = new Path2D(EMB[k]));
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
    if (!S.own && now && now.id !== before) { if (before) heard(true); showTrack(); tune() }
  } catch (e) { if (!S.ch) $('.ti').textContent = 'The radio is resting. Back in a minute' }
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
/* Two ways to listen. Live: the same for everyone, the server says what is on and since when, and each phone plays that record
   from the same second. Your own line: the moment you press back, forward, "not for me", Not the vibe or Focus, the station goes on
   just for you (S.own), and "back to live" returns to the common stream. Both play in YouTube's own player on the screen
   (players.js). With the owner's key Live is the station's own stream from the radio server (S.air), as it was before 6.20. */
const PL = window.RRPlay; let playing = null, misses = 0;
PL.kind = 'yt';   /* here only; the choice made in the feed stays saved */
PL.on('ended', () => { if (S.own) next('end'); else { playing = null; poll() } });
PL.on('state', s => { if (s === 'playing') misses = 0 });
PL.on('remote', k => { if (PL.kind === 'air') k === 'play' ? S.on || listen() : stop() });   /* the lock screen */
PL.on('error', x => {
  if (!S.on) return;
  if (x && x.svc === 'air') { stop(); toast(x.code === 'tap' ? 'Tap play once more' : 'The radio server does not answer. Try again in a minute'); return }
  /* not on YouTube, or its owner does not allow embedding. Six in a row is a fault, not a record: stop there */
  if (S.own && ++misses < 6) { const n = nowOn(); setTimeout(() => { if (S.own && nowOn() === n) next('gone') }, 400) }
  else toast(S.own ? 'YouTube is not answering. Try again in a minute' : 'This one is not on YouTube · the next record comes on its own');
});
const nowOn = () => S.own ? S.own.L[S.own.i] : (station() || {}).now;
function onAir(n) { return { id: n.id, a: n.artist, t: n.title, yt: n.yt } }   /* /api/stations sends no yt; players.js looks it up */
async function tune() {
  const n = nowOn(); if (!S.on || !n) return;
  if (S.air && !S.own) { const m = { ...n, album: 'rrradio · ' + ST[S.ch].name }; if (playing === 'air|' + S.ch) PL.airMeta(m); else { playing = 'air|' + S.ch; await PL.air(S.ch, m) } return }
  const key = S.ch + '|' + n.id + (S.own ? '|' + S.own.i : ''); if (playing === key) return; playing = key;
  PL.follow($('.art'));
  if (S.own) { const from = S.own.at || 0; S.own.at = 0; S.t0 = Date.now(); await PL.load(onAir(n), from, true); return }
  const at = Math.max(0, Date.now() / 1e3 - n.started);
  if (n.dur && at > n.dur - 2) return;                         /* it is about to change: the next poll brings it */
  await PL.load(onAir(n), at, true);
}
function listen() {
  if (!S.ch) return;
  const same = S.own && playing;                               /* your own line goes on from where you paused it */
  S.on = true; S.t0 = Date.now(); ppIcon();
  if (same) PL.play(); else { playing = null; tune() }
  if (TG) try { TG.HapticFeedback.impactOccurred('light') } catch (e) { }
}
function stop() { PL.pause(); if (!S.own) playing = null; S.on = false; ppIcon() }
/* YouTube's player stands in the scene only while it plays: the cover hangs on the wall until then, and again on pause.
   While it stands there nothing may lie over it, so the story, the sheets and the map open beside it or under it (--pr, --pb) */
function screen_() {
  const on = S.on && PL.showing(); app.classList.toggle('screen', on); if (!on) return; if (S.front) face(false);
  const r = $('.art').getBoundingClientRect(), side = innerWidth - r.right >= 420 || innerWidth > innerHeight;
  app.classList.toggle('beside', side); app.style.setProperty('--pb', Math.round(r.bottom + 12) + 'px'); app.style.setProperty('--pr', Math.round(r.right + 16) + 'px');
}
function ppIcon() { const b = $('.pp'); b.innerHTML = S.on ? '<svg viewBox="0 0 24 24"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg>'; b.title = S.on ? 'Pause' : 'Play'; b.setAttribute('aria-label', b.title); screen_() }

/* ================= taste: one memory with the swipe feed (feed.js), on this device ================= */
const taste = {
  get(k, d) { try { const v = localStorage.getItem('rr-feed-' + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } },
  set(k, v) { try { localStorage.setItem('rr-feed-' + k, JSON.stringify(v)) } catch (e) { } }
};
const nm = s => String(s || '').toLowerCase().replace(/[([].*?[)\]]/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const lead = a => String(a || '').split(/,\s|\s&\s|\sfeat\.?\s|\sx\s/i)[0];
const isKept = n => taste.get('likes', []).some(l => (n.id && l.id === n.id) || (nm(l.a) === nm(n.artist) && nm(l.t) === nm(n.title)));
function learn(n, kind) {
  const sec = (Date.now() - (S.t0 || Date.now())) / 1000, w = taste.get('w', { st: {}, ar: {} });
  const [a, s] = { keep: [1.2, .45], unkeep: [-1, -.3], nope: [-1.4, -.35], notvibe: [-.5, 0], end: [.5, .15], skip: sec < 6 ? [-.35, -.12] : sec < 20 ? [-.1, -.03] : sec < 40 ? [.1, .04] : [.35, .12] }[kind] || [0, 0];
  const add = (o, k, v) => { o[k] = clamp((o[k] || 0) + v, -4, 4) };
  add(w.ar, nm(lead(n.artist)), a); if (S.ch !== 'taste') add(w.st, S.ch, s); taste.set('w', w);
  const seen = taste.get('seen', {}); seen[n.id] = 1; taste.set('seen', seen);
}

/* ================= your own line ================= */
const asTrack = x => ({ id: x.id, artist: x.a, title: x.t, dur: x.d, cover: true, why: x.why || '' });
function ownLine() {
  if (S.own) return S.own;
  const n = nowOn(); if (!n) return null;
  return S.own = { L: [n], i: 0, q: upcoming(), focus: '', ban: [], turn: 0, busy: null };
}
/* the server ranks its library for this listener (/api/next, the same core as the feed). Focus sends one artist as the whole
   taste: the answer is that artist, their neighbours and the neighbours' neighbours, by who is listened to together */
function refill(O) {
  if (O.busy && O.busy.turn === O.turn) return O.busy;          /* O.turn moves on when the wish changes: older answers are dropped */
  const F = O.focus, turn = O.turn, ids = () => O.L.concat(O.q).map(t => t.id), w = taste.get('w', { st: {}, ar: {} });
  const deep = F ? '' : S.depth, kept = taste.get('likes', []).map(l => lead(l.a)), far = deep === 'Drift';
  const body = { n: F || deep ? 20 : 8, st: F ? null : S.ch, w: F ? { st: {}, ar: { [nm(F)]: 4 } } : far ? { st: w.st, ar: {} } : w, sp: F || far ? {} : taste.get('sp', {}), likes: F ? [F] : far ? [] : taste.get('likes', []).slice(0, 200).map(l => l.a), liked_ids: [],
    nope: Object.keys(taste.get('nope', {})), seen: Object.keys(taste.get('seen', {})).slice(-400), deck: ids(), recent: O.L.slice(-12).map(t => t.artist), ban: far ? O.ban.concat(kept, Object.keys(w.ar || {})) : O.ban };
  const job = fetch(API + '/api/next', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body), signal: AbortSignal.timeout ? AbortSignal.timeout(7000) : undefined })
    .then(r => r.json()).then(r => {
      if (O.turn !== turn) return;
      const have = new Set(ids()); let I = (r.items || []).filter(x => !have.has(x.id));
      if (F) I = I.filter(x => /^(close to|neighbour of|you kept)/.test(x.why || ''));   /* only what is really near; the rest is padding */
      /* depth: Core keeps to the artists you keep and the closest to them, Orbit to their neighbours, Drift leaves them all behind.
         The rest of the answer stands behind these, so a new listener's line never runs dry */
      const near = { Core: /^(you kept|from your|close to)/, Orbit: /^(neighbour of|close to)/ }[deep];
      if (near) I = I.filter(x => near.test(x.why || '')).concat(I.filter(x => !near.test(x.why || '')));
      O.q.push(...(F ? I : I.slice(0, 8)).map(asTrack));
    }).catch(() => { }).finally(() => { if (O.busy === job) O.busy = null });
  job.turn = turn; return O.busy = job;
}
/* your own line begins with the record that is on. YouTube just goes on with it; our own stream would run on into the next one,
   so the record moves over to YouTube at the same second */
function carry(O) {
  if (!playing) return;
  if (PL.kind !== 'air') { playing += '|0'; return }
  O.at = Math.max(0, Date.now() / 1e3 - O.L[0].started); playing = null; tune();
}
const turnTo = (O, focus) => { O.focus = focus; O.q = []; O.turn++ };
let moving = false;
async function next(kind = 'skip') {
  const n = nowOn(); if (!n || S.ride || moving) return;
  if (kind !== 'gone') { heard(kind === 'end'); learn(n, kind) }
  const O = ownLine(); moving = true;
  try {
    if (O.i === O.L.length - 1) {
      if (!O.q.length) { app.classList.add('tuning'); await refill(O) }
      if (S.own !== O) return;                                 /* the listener went elsewhere meanwhile */
      if (!O.q.length && O.focus) { toast('That is all near ' + O.focus + ' · back to ' + ST[S.ch].short); turnTo(O, ''); await refill(O); if (S.own !== O) return }
      const t = O.q.shift(); if (!t) { toast('Nothing more for you right now · back to live'); live(); return }
      O.L.push(t);
    }
    O.i++; S.on = true; playing = null; ppIcon(); showTrack(true); tune(); if (O.q.length < 3) refill(O);
  } finally { moving = false; app.classList.remove('tuning') }
}
function prev() {
  if (!nowOn() || S.ride || moving) return; const O = ownLine();
  if (O.i > 0 && PL.time() < 4) O.i--; else if (playing && playing.endsWith('|' + O.i)) { PL.seek(0); if (!S.on) listen(); return }
  S.on = true; playing = null; ppIcon(); showTrack(true); tune();
}
/* My radio: the record goes on, what comes after it is only yours */
function mine() {
  if (S.own || !nowOn() || moving) return; const O = ownLine(); carry(O);
  turnTo(O, ''); mode(); refill(O);
}
/* the owner's air: the key is checked by the radio server once and stays in this browser */
async function air(key) {
  const k = key || taste.get('okey', ''); if (S.air) { S.air = false } else {
    const ok = await fetch(API + '/api/admin/metrics', { headers: { 'X-Key': k } }).then(r => r.status, () => 0);
    if (ok !== 200) { toast(ok === 401 ? 'The key was not accepted' : 'The radio server does not answer'); return }
    taste.set('okey', k); S.air = true;
  }
  store.set('air', S.air); sheetSettings(); toast(S.air ? 'Live now comes from the radio server' : 'Live plays through YouTube');
  if (!S.own) { playing = null; if (S.on) tune(); screen_() }
}
function live() { if (!S.own) return; closeSheet(); S.own = null; playing = null; showTrack(true); if (S.on) tune() }
async function focus() {
  const n = nowOn(); if (!n || moving) return;
  if (S.own && S.own.focus) { turnTo(S.own, ''); mode(); toast('Focus off'); refill(S.own); return }
  const was = !!S.own, O = ownLine(), a = lead(n.artist); if (!was) carry(O);   /* the record keeps playing */
  turnTo(O, a); signal('focus', { artist: a }); mode(); toast('Focus: ' + a + ' and who their listeners play');
  app.classList.add('gather'); try { await refill(O) } finally { app.classList.remove('gather') } if (S.own !== O || O.focus !== a) return;
  if (!O.q.length) { turnTo(O, ''); mode(); toast('No close neighbours of ' + a + ' in the library yet'); refill(O) }
}

/* ================= signals for the algorithm ================= */
function signal(kind, extra) {
  const n = nowOn(); const L = store.get('signals', []);
  L.push({ t: Date.now(), st: S.ch, id: n && n.id, artist: n && n.artist, title: n && n.title, kind, depth: S.depth, ...extra });
  store.set('signals', L.slice(-800));
}
function heard(done) { if (!S.on) return; signal('heard', { done: !!done, sec: Math.round((Date.now() - (S.t0 || Date.now())) / 1000) }); S.t0 = Date.now() }

/* ================= station and track ================= */
const lineEl = $('.line');
LINE.forEach((k, i) => { const b = document.createElement('button'); b.className = 'nd'; b.dataset.k = k; b.title = ST[k].name; b.innerHTML = `<span>${ST[k].short}</span><i></i>`; b.onclick = e => { e.stopPropagation(); go(k) }; lineEl.appendChild(b) });
function setStation(k) {
  S.ch = k; store.set('ch', k); S.own = null; if (S.stay) { S.stay = false; mine() }   /* My radio stays yours at the next station */
  const seen = new Set(store.get('seen', [])); seen.add(k); store.set('seen', [...seen]);
  paint(); showTrack(true);
}
function paint() {
  document.body.style.setProperty('--acc', col(S.ch)); document.body.style.setProperty('--deepc', DEEP());
  $$('.line .nd').forEach(n => { n.style.setProperty('--h', col(n.dataset.k)); const on = n.dataset.k === S.ch; n.classList.toggle('on', on); on ? n.setAttribute('aria-current', 'true') : n.removeAttribute('aria-current') });
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = cssv('--bg') || '#060607';
  if (TG) try { TG.setHeaderColor(cssv('--bg')); TG.setBackgroundColor(cssv('--bg')) } catch (e) { }
}
/* the line above the title: live, your own line, or focus */
function mode() {
  const b = $('.mode'), O = S.own; app.classList.toggle('own', !!O); $('.fo').classList.toggle('on', !!(O && O.focus)); $('.fo').setAttribute('aria-pressed', !!(O && O.focus));
  b.innerHTML = `<i></i><b>${O && O.focus ? 'Focus · ' + esc(O.focus) : ST[S.ch].name}</b>`;
  $$('.lm button').forEach(x => { const on = (x.dataset.act === 'mine') === !!O; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on) });
  $$('.dep button').forEach(x => { const on = !!O && !O.focus && x.dataset.depth === S.depth; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on) });
}
let shown = null;
function showTrack(force) {
  const n = nowOn(); mode(); if (!n) return;
  if (n.id === shown && !force) return; shown = n.id;
  const ti = $('.ti'); ti.textContent = n.title || ''; ti.style.animation = 'none'; void ti.offsetWidth; ti.style.animation = '';
  $('.an').textContent = n.artist || ''; $('.lk').classList.toggle('on', isKept(n)); $('.lk').setAttribute('aria-pressed', isKept(n));
  cover(n); why(n); progress();
}
/* the cover, on the tunnel wall */
const POST = { id: null, im: null, prev: null, t0: 0 };
function plate(n) {   /* no cover found: a printed one */
  const e = document.createElement('canvas'), g = e.getContext('2d'); e.width = e.height = 512; g.fillStyle = col(S.ch); g.fillRect(0, 0, 512, 512); g.fillStyle = 'rgba(8,8,10,.92)'; g.textBaseline = 'top';
  const wrap = (t, f, y, lh, m) => { g.font = f; let l = ''; for (const w of String(t || '').split(' ')) { if (l && g.measureText(l + w).width > 440) { g.fillText(l, 36, y, 440); y += lh; l = ''; if (!--m) return y } l += w + ' ' } g.fillText(l, 36, y, 440); return y + lh };
  wrap(n.artist, '500 34px Geologica, sans-serif', wrap(n.title, '700 64px "Roboto Flex", sans-serif', 40, 70, 4) + 14, 42, 2); return e;
}
function cover(n) {
  const id = n.id + S.ch, hang = pic => { if (cover.id !== id || POST.id === id) return; Object.assign(POST, { id, prev: POST.im, im: pic, t0: performance.now() }); $('#poster').setAttribute('aria-label', `Cover: ${n.title}, ${n.artist}`) };
  if (cover.id === id) return; cover.id = id;
  if (!n.cover) { hang(plate(n)); return }
  const p = new Image(), url = `${API}/api/cover/${n.id}`;
  p.onload = () => { const z = Math.min(p.naturalWidth, p.naturalHeight), s = Math.min(1000, z), c = document.createElement('canvas'); c.width = c.height = s; c.getContext('2d').drawImage(p, (p.naturalWidth - z) / 2, (p.naturalHeight - z) / 2, z, z, 0, 0, s, s); hang(c) };
  p.onerror = () => hang(plate(n)); p.src = url;
}
function progress() {
  const n = nowOn(); if (!n) return;
  const mine = S.own && (!playing || playing.endsWith('|' + S.own.i)), dur = (S.own && PL.dur()) || n.dur || 0, el = S.own ? (mine ? PL.time() : 0) : Date.now() / 1e3 - n.started;
  $('.prog b').style.width = (dur ? clamp(el / dur) * 100 : 0) + '%'; $('.p0').textContent = mmss(el); $('.p1').textContent = mmss(dur);
}

/* why this record, and its tags: under the artist, and running along the platform edge */
const mbCache = store.get('mb', {});
let words = ['rrradio'];
function why(n) {
  if (why.id !== n.id) {
    const met = new Set(store.get('artists', [])); why.id = n.id; why.first = n.why || (met.has(n.artist) ? 'back again' : 'new to you');
    met.add(n.artist); store.set('artists', [...met].slice(-2000));
  }
  const first = why.first;
  const cut = t => t.length > 60 ? t.slice(0, 58) + '…' : t;
  const draw = tags => { $('.why').textContent = [first, ...tags].join(' · '); words = [n.title, n.artist, tags.join(' · '), first].filter(Boolean).map(cut); scn.setAttribute('aria-label', 'On the platform edge: ' + words.join(', ')) };
  draw([]); mbTags(n.artist).then(t => { if (nowOn() === n || (nowOn() || {}).id === n.id) draw(t.slice(0, 3)) });
}
async function mbTags(artist) {
  if (!artist) return []; if (mbCache[artist]) return mbCache[artist];
  try {
    const r = await fetch(`https://musicbrainz.org/ws/2/artist/?query=${encodeURIComponent('artist:"' + artist + '"')}&fmt=json&limit=1`).then(r => r.json());
    const t = ((r.artists && r.artists[0] && r.artists[0].tags) || []).sort((a, b) => b.count - a.count).map(x => x.name).slice(0, 3);
    mbCache[artist] = t; store.set('mb', Object.fromEntries(Object.entries(mbCache).slice(-300))); return t;
  } catch (e) { return [] }
}

let toastT = 0;
function toast(t) { const e = $('.toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2200) }

/* ================= gestures on the scene: up and down change the station, left and right the record ================= */
let p0 = null;
const stage = $('.stage');
stage.addEventListener('pointerdown', e => { p0 = e.target.closest('.nd,#cview') ? null : [e.clientX, e.clientY, Date.now(), !!e.target.closest('#poster')] });
addEventListener('pointerup', e => {
  if (!p0) return; const dx = e.clientX - p0[0], dy = e.clientY - p0[1], dt = Date.now() - p0[2], onPoster = p0[3]; p0 = null;
  const move = Math.hypot(dx, dy);
  if (move < 12) { if (dt >= 650) { swallow(); oracle() } else if (!onPoster) { if (S.front) face(false); else if (!S.on) listen() } return }
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 44 || dt > 900) return; swallow();
  if (Math.abs(dx) > Math.abs(dy) * 1.2) dx < 0 ? next() : prev();
  else if (Math.abs(dy) > Math.abs(dx) * 1.2) go(step(dy < 0 ? 1 : -1));
});
/* a swipe or a long press that began on the cover is not a press on the cover */
let noClick = 0; const swallow = () => { noClick = Date.now() };
addEventListener('pointercancel', () => { p0 = null });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest('input,textarea'))) return;
  const k = e.key, onButton = e.target.closest && e.target.closest('button,a');
  if (k === 'Escape') { if (S.front && !$('.info.on,.sheet.on,.map.on')) face(false); closeInfo(); closeSheet(); closeMap(); return }
  if ($('.info.on,.sheet.on,.map.on,.first.on')) return;
  if (k === 'ArrowRight') { e.preventDefault(); next() } else if (k === 'ArrowLeft') { e.preventDefault(); prev() }
  else if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); go(step(k === 'ArrowDown' ? 1 : -1)) }
  else if (k === ' ' && !onButton) { e.preventDefault(); S.on ? stop() : listen() }
  else if (k === 'm') openMap(); else if (k === 'i') sheetRead(); else if (k === 'f') focus();
});
/* the record on the tunnel wall: press it and it comes to you, press again and it goes back */
const poster = $('#poster');
function face(on) { S.front = on; app.classList.toggle('front', on); poster.setAttribute('aria-expanded', on); poster.title = on ? 'Put the cover back on the wall' : 'Look at the cover' }
poster.addEventListener('click', () => { if (Date.now() - noClick > 400) face(!S.front) });
$('.prog').addEventListener('click', e => { if (!S.own) return; const r = $('.prog i').getBoundingClientRect(), d = PL.dur(); if (d) { PL.seek(clamp((e.clientX - r.left) / r.width, 0, .99) * d); progress() } });

/* ================= buttons ================= */
function like() {
  const n = nowOn(); if (!n) return; let L = taste.get('likes', []); const on = !isKept(n);
  if (on) L.unshift({ id: n.id, a: n.artist, t: n.title, st: S.ch, yt: n.yt || '', src: 'city', ts: Date.now() }); else L = L.filter(l => !(l.id === n.id || (nm(l.a) === nm(n.artist) && nm(l.t) === nm(n.title))));
  taste.set('likes', L); learn(n, on ? 'keep' : 'unkeep'); signal(on ? 'like' : 'unlike'); $('.lk').classList.toggle('on', on); $('.lk').setAttribute('aria-pressed', on);
  toast(on ? '♥ Kept · it teaches your line' : 'Removed from your hearts'); if (TG && on) try { TG.HapticFeedback.notificationOccurred('success') } catch (e) { }
}
const ACT = {
  play: () => S.on ? stop() : listen(), like, next: () => next(), prev, focus, live, mine, air: () => air(($('.okey') || {}).value),
  nope: () => { const n = nowOn(); if (!n) return; const x = taste.get('nope', {}); x[n.id] = 1; taste.set('nope', x); signal('nope'); toast('You won’t hear this one again'); next('nope') },
  /* away from this sound: the artist steps back for this line, and what was queued after it goes */
  notvibe: () => { const n = nowOn(), O = n && ownLine(); if (!O || moving) return; signal('notvibe'); O.ban.push(lead(n.artist)); turnTo(O, ''); toast('Not the vibe · turning away from this sound'); next('notvibe') },
  flag: () => sheet(`<h3>What’s wrong?</h3>${['Wrong song', 'Bad sound', 'Wrong station for it', 'Repeats'].map(x => `<button class="row" data-flag="${x}">${x}</button>`).join('')}`),
  queue: sheetQueue, read: sheetRead, map: openMap, mapclose: closeMap, settings: sheetSettings, close: closeSheet,
  view: () => { S.view = S.view === 'place' ? 'platform' : 'place'; store.set('view', S.view); S.arrived = performance.now(); viewLabel() },
  about: () => sheetDeepot(), help: () => firstRun(true), readclose: closeInfo, admin: () => sheetAdmin()
};
function viewLabel() { const b = $('#cview'); b.textContent = S.view === 'place' ? 'platform' : 'go inside'; b.title = S.view === 'place' ? 'Back to the platform and the tunnel' : 'Go into the place itself' }
app.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (a) { ACT[a.dataset.act] && ACT[a.dataset.act](); return }
  const f = e.target.closest('[data-flag]'); if (f) { signal('flag', { why: f.dataset.flag }); closeSheet(); toast('Flag: ' + f.dataset.flag.toLowerCase()); return }
  const g = e.target.closest('[data-go]'); if (g) { closeSheet(); closeMap(); go(g.dataset.go); return }
  const t = e.target.closest('[data-tag]'); if (t) { signal('tag', { tag: t.dataset.tag }); toast(`«${t.dataset.tag}» — noted, digging that way`); return }
  const th = e.target.closest('[data-theme]'); if (th) { document.body.dataset.t = th.dataset.theme; store.set('theme2', th.dataset.theme); paint(); sheetSettings(); return }
  const tg = e.target.closest('[data-tog]'); if (tg) { const k = tg.dataset.tog; S[k] = !S[k]; store.set(k, S[k]); sheetSettings(); return }
  const ar = e.target.closest('[data-arrive]'); if (ar) { store.set('arrive', ar.dataset.arrive); sheetSettings(); return }
  /* Apple's sign-in needs a real browser window, so from Telegram this row opens there */
  const ou = e.target.closest('[data-out]'); if (ou && TG && TG.openLink) { e.preventDefault(); TG.openLink(new URL(ou.dataset.out, document.baseURI).href); return }
  const d = e.target.closest('[data-depth]'); if (d) { pickDepth(d.dataset.depth); return }
});

/* ================= the ride: doors close, the train runs, doors open ================= */
function go(k) {
  if (!k || k === S.ch || S.ride) return;
  heard(false); closeSheet(); S.stay = !!S.own; S.own = null; face(false);
  const from = S.ch; S.ride = { from, to: k, t0: performance.now() };
  if (S.on) { S.ch = k; playing = null; tune(); S.ch = from }                         /* the sound changes at once */
  if (TG) try { TG.HapticFeedback.selectionChanged() } catch (e) { }
  S.ride.fx = arrivalStyle(k); S.ride.ms = S.ride.fx === 'train' ? TRAIN_MS : S.ride.fx === 'tunnel' ? (LEG.ride + LEG.stand + (S.view === 'place' ? LEG.out + LEG.in : 0)) * 1000 : RIDE; const RIDE_ = S.ride.ms; app.classList.add('riding'); if (S.ride.fx === 'doors') app.classList.add('shut');
  const sw = $('.sweep'); sw.textContent = ST[k].name; sw.style.color = col(k); sw.classList.remove('fly'); void sw.offsetWidth; sw.classList.add('fly');
  setTimeout(() => setStation(k), RIDE_ * .45);
  setTimeout(() => app.classList.remove('shut'), RIDE_ * .75);
  setTimeout(() => {
    app.classList.remove('riding'); S.ride = null;
    const rode = store.get('rode', 0); store.set('rode', rode + 1);
    if (!rode) phrase('take a rrride'); else if (k === 'fresh') phrase('frrresh off the train'); else if (k === 'taste') phrase('welcome back on boarrrd');
    S.arrived = performance.now();
  }, RIDE_);
}
/* ================= arrivals: every station has its own optical illusion of getting there ================= */
const RIDE = 1500, TRAIN_MS = 5600;
const TRIP = { fresh: 'runway', clock: 'arcade', global: 'globe', club: 'albers', cellar: 'spiral', tube: 'water', taste: 'escalator' };
const TRIPS = ['runway', 'arcade', 'globe', 'albers', 'spiral', 'water', 'escalator', 'doors'];
function arrivalStyle(k) { const m = store.get('arrive', 'tunnel'); return m === 'tunnel' || m === 'train' ? m : m === 'doors' ? 'doors' : m === 'mixed' ? TRIPS[Math.random() * TRIPS.length | 0] : TRIP[k] }
const tc = $('.trip'), tx = tc.getContext('2d');
function drawTrip(now) {
  const w = W, h = H; tx.clearRect(0, 0, w, h);
  if (!S.ride || S.ride.fx === 'doors' || S.ride.fx === 'tunnel') { tc.style.opacity = 0; tc.style.transform = ''; return }
  if (S.ride.fx === 'train') { rideTrain(now, w, h); return }
  tc.style.transform = '';
  const u = clamp((now - S.ride.t0) / RIDE), m = Math.sin(Math.PI * u), x = tx, cx = w / 2, cy = h * .45, D = Math.hypot(w, h), T = u * RIDE / 1000;
  /* a flash of light at the middle of the ride: the field turns over, then the new place appears */
  const inv = clamp(1 - Math.abs(u - .47) * 7), F = cssv('--fg') || '#efebe2', B = cssv('--bg') || '#060607', bg = inv > .5 ? F : B, fg = inv > .5 ? B : F;
  tc.style.opacity = Math.min(1, m * 1.7);
  x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = fg; x.strokeStyle = fg; x.lineCap = 'round';
  /* the tunnel itself: the reference rings race out of the record, faster in the middle of the ride */
  const tcx = cx, tcy = cy;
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
function oracle() { const L = LINE.filter(k => k !== S.ch), k = L[Math.random() * L.length | 0]; signal('surprise', { to: k }); if (TG) try { TG.HapticFeedback.impactOccurred('heavy') } catch (e) { } const was = store.get('arrive', 'tunnel'); store.set('arrive', 'mixed'); go(k); store.set('arrive', was) }
function phrase(t) { let i = 0; const el = $('.phrase'), iv = setInterval(() => { i++; el.textContent = t.slice(0, i); if (i >= t.length) { clearInterval(iv); setTimeout(() => el.textContent = '', 2400) } }, 70) }
$('.rrr').innerHTML = '<span>r</span>'.repeat(40);

/* ================= the stage: the platform scene (rrscene.js, shared with the extension; the extension's own copy of this is
   tools/city_ext/skin.js) =================
   At a stop the train stands at the platform: the tunnel ahead with the record hung on its wall like an advert, the track running
   along the platform edge, the place on the right. "Go inside" dissolves into the place itself. A change of station runs the tunnel. */
let W = 0, H = 0, DPR = 1, fl = 0, bass = 0, lastOn = 0, lastF = 0, stageT = 0, front = 0;
const scn = $('#scn'), sx = scn.getContext('2d');
function size() {
  const r = stage.getBoundingClientRect(); DPR = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
  [[scn, sx], [tc, tx]].forEach(([c, x]) => { c.width = W * DPR; c.height = H * DPR; x.setTransform(DPR, 0, 0, DPR, 0, 0) }); if ($('.map.on')) mapSize();
}
addEventListener('resize', size);
function beats(now) {
  const en = PL.energy(now); if (!(S.on && en.on)) { fl *= .9; bass *= .9; return }
  bass = bass * .7 + en.bass * .3; if (en.beat && now - lastOn > 230) { fl = 1; lastOn = now }
}
const LITE = !!TG || matchMedia('(pointer:coarse)').matches, CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
let rx = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || (LITE && now - lastF < 31)) return;
  const dt = Math.min(.05, (now - lastF) / 1000); lastF = now;
  screen_(); beats(now); fl *= Math.exp(-dt * 6);
  document.body.style.setProperty('--f', fl.toFixed(2)); document.body.style.setProperty('--b', bass.toFixed(2));
  const r = $('.rrr'), riding = S.ride && !inScene(S.ride.fx); r.style.opacity = riding ? 1 : 0;
  if (riding) { const u = clamp((now - S.ride.t0) / S.ride.ms), sp = Math.sin(Math.PI * u); rx -= dt * (300 + 2000 * sp); if (rx < -700) rx += 700; r.style.transform = `translateX(${rx}px)`; r.style.color = col(S.ride.to); [...r.children].forEach(s => { s.style.transform = `scaleX(${1 + sp})`; s.style.marginRight = sp * 18 + 'px' }) }
  drawStage(now); drawTrip(now); if ($('.map.on')) { if (Math.abs(mc.width - mc.clientWidth * DPR) > 2) mapSize(); drawMap(now) }
  if ((now / 1000 | 0) !== frame.s) { frame.s = now / 1000 | 0; progress() }
}
/* each place opens on its first hall, the one from the old radio, then the new views */
const VIEWS = { fresh: ['fresh-0-hall', 'fresh-1-carousel', 'fresh-2-apron'], clock: ['clock-0-hall', 'clock-1-reading-room', 'clock-2-colonnade', 'clock-3-window'], global: ['global-0-hall', 'global-2-avenue', 'global-1-plaza', 'global-3-arcade'], club: ['club-0-hall', 'club-1-platform'], cellar: ['cellar-0-hall', 'cellar-1-boiler-hall', 'cellar-2-chimneys', 'cellar-3-dynamo-ring', 'cellar-4-glass-wall'], tube: ['tube-0-hall', 'tube-1-pier', 'tube-2-boathouses', 'tube-3-lido', 'tube-4-lighthouse'], taste: ['taste-0-hall', 'taste-1-nave', 'taste-2-card-wall', 'taste-3-vault', 'taste-4-platform'] };
const toneOf = () => theme() === 'paper' ? 'light' : theme() === 'blue' ? 'colour' : 'dark';
const SC = new RRScene({ colour: true, views: k => VIEWS[k].map(v => 'halls/' + v + '.svg'), name: k => ST[k].name, col, num: k => LINE.indexOf(k) + 1, lv: k => ST[k].lv, nextName: k => ST[LINE[(LINE.indexOf(k) + 1) % LINE.length]].name, ticker: () => words });
const SPEC = new Float32Array(32);
function spec32() {
  const en = PL.energy(performance.now()); if (S.on && en.on) { for (let i = 0; i < 32; i++) SPEC[i] = SPEC[i] * .35 + en.spec[i] * .65 }
  else for (let i = 0; i < 32; i++) SPEC[i] *= .9;
  for (let i = 1; i < 31; i++) SPEC[i] = (SPEC[i - 1] + 2 * SPEC[i] + SPEC[i + 1]) / 4;   /* the rings are waves, not saw teeth */
  return SPEC;
}
let texFor = '';
function sceneDraw(x, w, h, cam, extra) {
  const bg = cssv('--bg') || '#060607'; if (texFor !== theme()) { SC.tex = {}; texFor = theme() }
  SC.o.fg = cssv('--fg') || '#efebe2'; SC.o.bg = bg; x.fillStyle = bg; x.fillRect(0, 0, w, h);
  SC.draw(x, Object.assign({ vpx: w / 2, vpy: h / 2, cam, bz: bass, spec: spec32(), tone: toneOf(), gain: 1.6, layers: S.layers ? { glow: 1, op: 1, dust: 1 } : {} }, extra));
}
const inScene = fx => fx === 'tunnel' || fx === 'train';
/* the parts of a ride through the tunnel, seconds; out and in only when you were inside the place */
const LEG = { out: .55, ride: 2.8, stand: .45, in: .9 }, VIEW_S = 11;
const smooth = u => u * u * (3 - 2 * u);
/* the story is open: the scene stands still while it fades, then waits on the platform with the cover already back on the wall */
let readT = 0;
function reading(now) {
  if (!$('.info.on')) { readT = 0; return false }
  if (!readT) readT = now; else if (now - readT > 350 && S.front) { face(false); front = 0 }
  return !S.ride;
}
function drawStage(now) {
  if (!S.ch || !W || !H || reading(now)) return;
  const R = S.ride && S.ride.fx === 'tunnel' ? S.ride : null; if (S.ride && !R) return;     /* another arrival covers the stage */
  if (!R && front === +S.front && now - stageT < 30) return;                                /* standing still: 30 frames a second are enough */
  const dt = Math.min(.2, (now - stageT) / 1000); stageT = now; front = clamp(front + (S.front ? 1 : -1) * dt / (CALM ? .01 : .55));
  const inside = S.view === 'place'; let cam = RRScene.rest(0), at = S.ch, pa = inside ? 1 : 0, vel = 0, riding = false, zs = [{ z: 0, k: S.ch }];
  if (R) {
    const s = Math.max(0, now - R.t0) / 1000, out = inside ? LEG.out : 0; pa = 0; at = R.to;
    if (s < out) { at = R.from; pa = 1 - smooth(s / out) }
    else if (s < out + LEG.ride) { const pl = RRScene.plan((s - out) / LEG.ride); riding = true; cam = pl.cam; vel = pl.vel; at = pl.u > .8 ? R.to : R.from }
    else { cam = RRScene.rest(RRScene.GAP); if (inside) pa = smooth(clamp((s - out - LEG.ride - LEG.stand) / LEG.in)) }
    zs = [{ z: 0, k: R.from }, { z: RRScene.GAP, k: R.to, label: riding }];
  }
  if (!riding) cam.yaw += Math.sin(now / 1000 * .6) * .01;                                  /* standing: the gaze drifts a little */
  const inset = H < 300 ? 8 : W < 600 ? 34 : 14, since = R ? 0 : (now - (S.arrived || 0)) / 1000;
  sceneDraw(sx, W, H, cam, { f: Math.min(W * .55, H * .92) * (1 + .45 * pa), acc: col(riding ? R.to : at), zs, vel,
    poster: POST.im && !app.classList.contains('screen') && { im: POST.im, prev: POST.prev, mix: smooth(clamp((now - POST.t0) / 900)), front: smooth(front), size: Math.min(W * .74, (H - 2 * inset) * .94) },
    place: { a: pa, k: at, v: R ? 0 : since / VIEW_S, zoom: 1.12 - .12 * pa },
    ring: { cx: W / 2, cy: H / 2, r: Math.min(W, H) * .3, a: clamp((pa - .5) * 2), k: at, since } });
  /* the real button lies exactly over the drawing */
  const h = !R && SC.hit; if (poster.hidden === !!h) poster.hidden = !h; if (!h) return;
  const x0 = Math.max(0, h.x), y0 = Math.max(0, h.y), box = [x0, y0, Math.min(W, h.x + h.w) - x0, Math.min(H, h.y + h.h) - y0].map(Math.round), key = box.join();
  if (key !== drawStage.k) { drawStage.k = key; poster.style.cssText = `left:${box[0]}px;top:${box[1]}px;width:${box[2]}px;height:${box[3]}px` }
}

/* ================= the train (approved 08.12: the metro car of 6.19, on the new scene) =================
   You sit in the car and look out of its windows: the platform you leave slides away, the tunnel and its lamps race
   past, the new platform comes in from the side with its people and its bright edge, the train stands, the doors part,
   and you step out into the place (or onto the platform). Above the doors, the line with a dot running from stop to stop. */
const hexOr = (v, d) => /^#[0-9a-f]{6}$/i.test(v || '') ? v : d;
function rideTrain(now, w, h) {
  const R = S.ride, u = clamp((now - R.t0) / R.ms), ss = v => v * v * v * (v * (v * 6 - 15) + 10);
  const z0 = -1, z1 = RRScene.GAP - 1, run = q => z0 + (z1 - z0) * ss(clamp((q - .1) / .66)), z = run(u), vel = Math.abs(run(Math.min(1, u + .01)) - z) * R.ms / 10;
  const at = zz => RRScene.rest(zz + 8), a = at(z - .6), b = at(z + .6), p = at(z), port = h > w;
  const cam = { x: p.x - 1.1, y: p.y, z: z - .6, yaw: Math.atan((b.x - a.x) / 1.2) + (port ? .82 : .95) };   /* from the far side of the car, glancing along the platform */
  tc.style.transform = ''; tc.style.opacity = u < .07 ? u / .07 : u > .9 ? 1 - (u - .9) / .1 : 1;
  const m = ss(clamp((u - .1) / .66)), kc = m < .5 ? R.from : R.to;
  sceneDraw(tx, w, h, cam, { vpx: w / 2, vpy: h * (port ? .4 : .45), f: port ? w * .62 : Math.min(w * .42, h * .74), acc: col(kc), vel: Math.min(vel, 40), zs: [{ z: 0, k: R.from }, { z: RRScene.GAP, k: R.to, label: true }], ring: { a: 0 } });
  wagon(tx, w, h, u, m, R, now);
}
function wagon(x, w, h, u, m, R, now) {
  const fg = hexOr(cssv('--fg'), '#efebe2'), bg = hexOr(cssv('--bg'), '#060607'), port = h > w, lit = theme() === 'paper';
  const kc = m < .5 ? R.from : R.to, c = col(kc), open = clamp((u - .79) / .08), shake = Math.sin(now / 1000 * 31) * Math.sin(Math.PI * m) * 1.2;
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
  LINE.forEach((k, i) => { const px = lx + lw * i / 6, on = k === R.to; x.beginPath(); x.arc(px, ly, on ? 4 : 3, 0, 7); x.fillStyle = on ? col(k) : bg; x.fill(); x.strokeStyle = on ? col(k) : rgbaHex(fg, .5); x.lineWidth = 1; x.stroke(); if (!port || on || k === R.from) { x.fillStyle = rgbaHex(fg, on ? .95 : .5); x.fillText(ST[k].short.toUpperCase(), px, ly + 9) } });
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

/* ================= the city map: the line folds into rings of depth ================= */
const mc = $('.map canvas'), mx = mc.getContext('2d'); let mapT0 = 0, mapOpen = false;
function mapSize() { mc.width = mc.clientWidth * DPR; mc.height = mc.clientHeight * DPR; mx.setTransform(DPR, 0, 0, DPR, 0, 0) }
function openMap() { mapSize(); mapOpen = true; mapT0 = performance.now(); $('.map').classList.add('on'); const seen = store.get('seen', []).length; $('.pass').textContent = `City passport: ${seen} of 7 stations` + (seen < 7 ? ' · not yet visited: ' + LINE.filter(k => !store.get('seen', []).includes(k)).map(k => ST[k].short).join(', ') : ' · the whole city is yours'); if (TG) try { TG.BackButton.show() } catch (e) { } }
function closeMap() { $('.map').classList.remove('on'); mapOpen = false; if (TG && !$('.sheet.on')) try { TG.BackButton.hide() } catch (e) { } }
function mapPos(k, t) {
  const w = mc.clientWidth, h = mc.clientHeight, cx = w / 2, cy = h * .56, R = Math.min(w * .43, h * .36);
  const L = lineEl.getBoundingClientRect(), M = mc.getBoundingClientRect(), i = LINE.indexOf(k), a = [L.left - M.left + i / 6 * L.width, L.top - M.top + 17];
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
  const w = mc.clientWidth, h = mc.clientHeight, t = ease(clamp((now - mapT0) / 700)), x = mx, fg = cssv('--fg') || '#efebe2';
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
  let best = null, bd = 1e9; LINE.forEach(k => { const p = mapPos(k, 1), d = Math.hypot(p[0] - e.offsetX, p[1] - e.offsetY); if (d < bd) { bd = d; best = k } });
  if (bd < 46) { if (best === S.ch) closeMap(); else trip = { from: S.ch, to: best, t0: performance.now() }; return }
  const [, , cx, cy, R] = mapPos('club', 1), r = Math.hypot(e.offsetX - cx, e.offsetY - cy) / R;
  const dep = DEPTHS.reduce((a, d) => Math.abs(d[1] - r) < Math.abs(a[1] - r) ? d : a); if (Math.abs(dep[1] - r) < .1) { closeMap(); pickDepth(dep[0]) }
});

/* ================= sheets ================= */
function sheet(html) { const s = $('.sheet'); s.querySelector('.sc').innerHTML = html; s.scrollTop = 0; s.classList.add('on'); if (TG) try { TG.BackButton.show() } catch (e) { } }
function closeSheet() { $('.sheet').classList.remove('on'); if (TG && !mapOpen) try { TG.BackButton.hide() } catch (e) { } }
function sheetQueue() {
  const O = S.own, L = O ? O.L.slice(O.i + 1).concat(O.q).slice(0, 12) : upcoming().slice(0, 4);
  sheet(`<h3>Coming up · ${O && O.focus ? 'Focus' : ST[S.ch].short}</h3>${O ? '<p class="small">Only for you. <button class="tx" data-act="live">Back to live</button></p>' : ''}${L.map(t => `<div class="row"><div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div><span class="m">${O ? esc(t.why || '') : 'in ' + mmss(t.eta)}</span></div>`).join('') || '<p>The queue is updating…</p>'}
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
  const n = nowOn(); if (!n) return; const I_ = $('.info'), key = n.artist + '|' + n.id;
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
  sheet(`<h3>Settings</h3><h4>Theme</h4><div class="seg">${[['', 'Black'], ['paper', 'White'], ['contrast', 'Contrast'], ['blue', 'Blue']].map(([v, n]) => `<button data-theme="${v}" class="${t === v ? 'on' : ''}">${n}</button>`).join('')}</div>
   <h4>Plays through</h4><p style="font-size:13px;color:var(--mut);margin:8px 0 0">${S.air ? 'Live comes straight from the radio server. My radio plays in YouTube’s own player.' : 'Each record plays in YouTube’s own player, in the scene. On pause the cover comes back.'}</p>
   ${PL.services().includes('apple') ? `<a class="row" href="feed.html" data-out="feed.html"><div><b>Your own Apple Music</b><small>in Swipe: tap the ♥ counter, then Plays through</small></div><span class="m">›</span></a>` : ''}
   <h4>City</h4>${row('layers', 'Tunnel layers', 'light at the end, op-art bands, dust')}<h4>Arrival</h4><div class="seg">${[['tunnel', 'Tunnel'], ['train', 'Train car'], ['city', 'Each its own'], ['mixed', 'Surprise'], ['doors', 'Doors']].map(([v, n]) => `<button data-arrive="${v}" class="${store.get('arrive', 'tunnel') === v ? 'on' : ''}">${n}</button>`).join('')}</div>
   <h4>Mode</h4><button class="row" data-act="about"><div><b>Live and My radio</b><small>Live is one stream for everyone; My radio is built around what you keep and skip</small></div><span class="m">›</span></button>
   <a class="row" href="feed.html"><div><b>Swipe — your own</b><small>one record at a time: keep, skip, it learns you · Spotify likes in and out</small></div><span class="m">›</span></a>
   <button class="row" data-act="about"><div><b>Personal mode and depth</b><small>Core, Orbit, Drift, Void and your depot</small></div><span class="m">Deepot ›</span></button>
   ${window.RRShell ? RRShell.settingsRows() : ''}<h4>Help</h4><button class="row" data-act="help"><div><b>How it works</b><small>three taps</small></div></button>
   <h4>Owner</h4>${taste.get('okey', '') ? `<button class="row" data-act="air"><div><b>Live from the radio server</b><small>the station’s own stream, without YouTube</small></div><span class="tog ${S.air ? 'on' : ''}"></span></button>` : `<div class="row"><input class="okey" type="password" autocomplete="off" aria-label="Admin key" placeholder="admin key, once"><button class="btn" data-act="air">Open</button></div>`}
   ${S.admin ? `<h4>Admin</h4><button class="row" data-act="admin"><div><b>Panel</b><small>signals, air</small></div><span class="m">›</span></button>` : ''}`);
}
function pickDepth(d) {
  const i = DEPTHS.findIndex(x => x[0] === d); signal('depth', { v: d });
  if (i >= 3) { sheetDeepot(`${d}: ${DEPTHS[i][2]}. This depth opens in Deepot.`); return }
  S.depth = d; store.set('depth', d); closeSheet(); if (moving) return;
  if (!S.own) mine(); else { turnTo(S.own, ''); mode(); refill(S.own) }
  toast(`${d} · ${DEPTHS[i][2]}`);
}
const vol = $('.vol input'); vol.value = PL.volume(); vol.addEventListener('input', () => PL.volume(+vol.value));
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
   <h4>Depth</h4><div class="depth">${DEPTHS.map(([n, , d], i) => `<button data-depth="${n}" class="${S.depth === n ? 'on' : ''}">${n}${i >= 3 ? ' ◆' : ''}<small>${d}</small></button>`).join('')}</div>
   <h4>Arrivals · in the queue</h4>${arr.map(t => `<div class="row">${emb('fresh')}<div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div><span class="m">in ${mmss(t.eta)}</span></div>`).join('') || '<p>Arrivals are updating…</p>'}
   <h4>Diggers’ radar · in the city now</h4>${radar.map(([k, s]) => `<button class="row" data-go="${k}" >${emb(k)}<div><b>${esc(s.now.artist)}</b><small>${esc(s.now.title)} · ${ST[k].short}</small></div><span class="m">›</span></button>`).join('')}
   <h4>What Deepot gives you</h4><div class="dp">
    <div><b>Your own radio</b>tune it tag by tag and genre by genre, your own queue</div><div><b>Void</b>the deepest finds, far from your sound</div>
    <div><b>Your crate</b>every heart kept, out as a file in one click</div><div><b>Your month</b>what you found, what grew, where you went</div>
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
  /* 09.12.2026: one light screen instead of a three-step form. Tap a mood and it plays at once; the gestures are one line;
     the Spotify door leads to the swipe feed, where likes come in without a login */
  if (!force && store.get('first', 0)) return false;
  const f = $('.first'); closeSheet(); f.classList.add('on');
  f.innerHTML = `<div class="st">rrradio city</div><h2>Tap a mood. It plays.</h2><div class="picks">${['fresh', 'clock', 'club', 'global'].map(k => `<button data-pick="${k}" style="--h:${col(k)}"><b>${ST[k].short}</b><small>${ST[k].mood}</small></button>`).join('')}</div><p class="small" style="opacity:.7;margin:14px 0 10px">swipe the picture: ↕ stations · ↔ records · hold for a surprise</p><div style="display:flex;gap:8px"><a class="btn" href="feed.html" style="flex:1;text-align:center;text-decoration:none;color:inherit">Bring my Spotify likes</a><button class="btn pri" data-go-listen style="flex:1">Just play</button></div>`;
  f.onclick = e => {
    const p = e.target.closest('[data-pick]');
    if (p && p.dataset.pick !== S.ch) setStation(p.dataset.pick);
    if (p || e.target.closest('[data-go-listen]')) { store.set('first', 1); f.classList.remove('on'); listen() }
  };
  return true;
}

/* ================= start ================= */
if (TG) { try { TG.ready(); TG.expand(); TG.disableVerticalSwipes && TG.disableVerticalSwipes(); TG.BackButton.onClick(() => { if ($('.info.on')) closeInfo(); else if ($('.sheet.on')) closeSheet(); else closeMap() }) } catch (e) { } }
document.body.dataset.t = store.get('theme2', '');
/* inside the home page and nothing chosen yet: as light or dark as the page around it */
if (/[?&]embed/.test(location.search) && store.get('theme2', null) === null) try { const p = parent.document.documentElement.dataset.theme; document.body.dataset.t = (p ? p === 'light' : matchMedia('(prefers-color-scheme: light)').matches) ? 'paper' : '' } catch (e) { }
ppIcon(); viewLabel(); size(); requestAnimationFrame(frame); PL.warm();
const EMBED = /[?&]embed/.test(location.search); app.classList.toggle('embed', EMBED);   /* the first screen of the site's home page */
poll().then(() => EMBED || firstRun()); setInterval(poll, 10000);
/* a link to a station (#clock), and the stop cards of the home page around the embedded app */
const goHash = () => { const k = location.hash.slice(1); if (ST[k]) S.ch ? go(k) : store.set('ch', k) }; goHash(); addEventListener('hashchange', goHash);
addEventListener('message', e => { if (e.origin !== location.origin || !e.data) return;
  if (ST[e.data.rrgo]) go(e.data.rrgo);
  if ('rrlight' in e.data) { document.body.dataset.t = e.data.rrlight ? 'paper' : ''; store.set('theme2', theme()); paint() } });
document.fonts && document.fonts.ready.then(() => { cover.id = null; POST.id = null; if (S.ch) showTrack(true) });
