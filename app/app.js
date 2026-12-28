/* rrradio app · the design of extension 6.31 since 24.12.2026
   One shell for the site and Telegram. Plain JS, no build step.
   Sections: config · state · radio data · sound · taste · signals · station and track · gestures · buttons · ride · stage · train · map · sheets · first run · start */
'use strict';

/* ================= config ================= */
const API = 'https://rrradio-radio.rrradio.workers.dev';
const LANDING = 'https://antonalter.github.io/rrradio/';
/* the city: names, moods, and how far from the centre */
const ST = {
  fresh:  { name: 'Arrivals Hall',        short: 'Arrivals', mood: 'everything new, fresh arrivals',   lv: 'ring 3' },
  clock:  { name: 'State Library',        short: 'Library',   mood: 'quiet, attentive',    lv: 'ring 1' },
  global: { name: 'Global Groove Center', short: 'Global', mood: 'the whole world',             lv: 'ring 1' },
  club:   { name: 'Dance Union Square',   short: 'Union Sq',   mood: 'to dance',            lv: 'the centre' },
  cellar: { name: 'Haunted Powerhouse',   short: 'Powerhouse', mood: 'dark and loud',       lv: 'ring 2' },
  tube:   { name: 'Lakefield',            short: 'Lakefield',  mood: 'water, guitars, air', lv: 'ring 2' },
  taste:  { name: 'Deepot',               short: 'Deepot', mood: 'the diggers’ depth',     lv: 'ring 3 · end of the line' }
};
const LINE = RRGrow.LINE;   /* Anton's variant A: Union Sq in the middle, three rings of depth round it */
const DEPTHS = [['Core', .25, 'the artists you keep'], ['Orbit', .55, 'their neighbours'], ['Drift', .76, 'far connections'], ['Void', .95, 'what nobody talks about']];

/* ================= state ================= */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const app = $('#app');
const store = {
  get(k, d) { try { const v = localStorage.getItem('rr-app-' + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } },
  set(k, v) { try { localStorage.setItem('rr-app-' + k, JSON.stringify(v)) } catch (e) { } }
};
const S = { data: null, ch: null, on: false, front: false, ride: null, layers: store.get('layers', true), view: store.get('view', 'platform'), admin: /admin/.test(location.hash), air: store.get('air', false) };
const TG = window.Telegram && Telegram.WebApp && Telegram.WebApp.platform && Telegram.WebApp.platform !== 'unknown' ? Telegram.WebApp : null;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const mmss = x => { x = Math.max(0, Math.round(x)); return Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0') };
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})` };
const mix = (a, b, t) => { const p = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] }, A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') };
const theme = () => document.body.dataset.t || '';
/* four sets of colours (rrcolor.js, one for the page, the scene, the line and the map); a station has the colour of its ring */
const THEMES = { '': 'night', paper: 'paper', contrast: 'contrast', signal: 'signal' };
const col = k => RRGrow.col(k), DEEP = () => RRColor.now.c[0];
function wear() {
  const t = RRColor.use(RRColor.THEMES[THEMES[theme()] || 'night']), s = document.body.style; if (!(theme() in THEMES)) document.body.dataset.t = '';
  for (const [k, v] of Object.entries({ bg: t.bg, bg2: t.bg2, fg: t.fg, mut: t.mut, mut2: t.mut, c0: t.c[0], c1: t.c[1], c2: t.c[2], c3: t.c[3], on0: RRColor.on(t.c[0]) })) s.setProperty('--' + k, v); s.colorScheme = t.tone; document.body.classList.toggle('light', t.tone === 'light');
}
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
const station = k => S.room && (!k || k === 'taste') ? S.room : S.data && S.data.stations.find(s => s.id === (k || S.ch));
const step = n => LINE[(LINE.indexOf(S.ch) + n + LINE.length) % LINE.length];

/* ================= radio data ================= */
let pollAt = 0;
async function poll() {
  try {
    const d = await fetch(API + '/api/stations', { cache: 'no-store' }).then(r => r.json());
    const was = station() && station().now, before = was && was.id;
    S.data = d; if (S.my || S.room) return;
    if (!S.ch) { setStation(firstStation()); return }
    const now = station().now;
    if (now && now.id !== before) { if (before) heard(true); showTrack(); ident(was, now) }
    else if (now && now.gap && !was.gap) breath(now);
    if (now && S.on) {   /* ask again just when the record ends and when the pause ends, so that everybody hears it together */
      const end = now.gap ? now.gap.at + now.gap.sec : now.started + now.dur, sl = !now.gap && ID ? ID.due(now.started, end) : 0, left = end - Date.now() / 1e3;
      if (sl && left < 60) ID.warm(S.ch, sl);
      if ((sl || now.gap) && left > -8 && left < 30) { clearTimeout(pollAt); pollAt = setTimeout(poll, Math.max(1000, left * 1e3 + 400)) }
    }
  } catch (e) { if (!S.ch) $('.ti').textContent = 'The radio is resting. Back in a minute' }
}
function firstStation() {
  const last = store.get('ch', null); if (ST[last] && (last !== HUB || paid())) return last;
  const h = new Date().getHours(), part = h < 6 ? 'night' : h < 11 ? 'morning' : h < 17 ? 'day' : h < 22 ? 'evening' : 'night';
  const s = S.data && S.data.stations.find(x => x.part === part); return s ? s.id : 'club';
}
function upcoming(k) {
  if (S.my && !k) return MY.up();
  const s = station(k); if (!s || !s.now) return [];
  let acc = Math.max(0, s.now.started + s.now.dur - Date.now() / 1e3);
  return (s.next || []).map(t => { const e = acc; acc += t.dur || 0; return { ...t, eta: e } });
}

/* ================= sound ================= */
/* One way to listen, since 23.12.2026 again (Anton): the linear air. It is the same for everyone, the server says what is on and
   since when, and nothing here can change, skip or rewind the record; a listener only changes the station. The personal radio
   lives in the extension. With the owner's key the sound is the station's own stream from the radio server and YouTube is not
   even loaded (S.air); for everyone else each phone plays the record from the same second in YouTube's own player (players.js). */
const PL = window.RRPlay; let playing = null;
PL.kind = 'yt';   /* here only; the choice made in the feed stays saved */
PL.touch = true;  /* YouTube's player takes the finger itself: Skip in an ad, its own buttons */
/* a tap on the picture pauses YouTube's player. Here that is the same as Pause: the cover comes back, and Play returns to the live moment.
   The page only learns of such a tap by losing the focus; it takes the focus back, so that the keys and the next tap work */
{ let tap = 0, last = '';
  addEventListener('blur', () => setTimeout(() => { const f = document.activeElement; if (f && f.closest && f.closest('.rrplay')) { tap = Date.now(); setTimeout(() => { if (document.activeElement === f) { f.blur(); focus() } }, 800) } }));
  PL.on('state', s => { last = s; if (s === 'paused' && S.on && PL.kind === 'yt') setTimeout(() => { if (last === 'paused' && S.on && PL.kind === 'yt' && Date.now() - tap < 2500 && !document.hidden) stop() }, 900) });
}
PL.airKey = () => taste.get('okey', '') || deskKey();
PL.on('ended', () => { playing = null; S.my ? MY.next() : S.room ? ROOMS.over() : poll() });
PL.on('remote', k => { if (PL.kind === 'air') k === 'play' ? S.on || listen() : stop() });   /* the lock screen */
PL.on('error', x => {
  if (!S.on) return;
  if (x && x.svc === 'air') { stop(); toast(x.code === 'tap' ? 'Tap play once more' : x.code === 'key' ? 'The key was not accepted. Settings, Owner' : 'The radio server does not answer. Try again in a minute'); return }
  if (S.my) { MY.next(true); return }
  if (S.room) { ROOMS.over(true); return }
  toast('This record cannot be played here · the next one comes on its own');
});
/* the station says its name between two records, once in 25 minutes (rrident.js). YouTube is paused first, nothing sounds over a
   record of YouTube; the new record is then joined where the air is. The owner's own stream runs on under it. Linear air only */
const ID = window.RRIdent; let saying = false, hold = 0;
/* what this listener may need to hear now: first what they have not found yet, then the hour. Each line rests for days after it was said */
if (ID) ID.hint = () => {
  const T0 = Date.now(), told = store.get('told', {}), h = new Date().getHours(), rest = (k, days) => T0 - (told[k] || 0) > days * 864e5, on = S.since ? (T0 - S.since) / 36e5 : 0;
  return [[!store.get('rode', 0), 'map', 3], [!taste.get('likes', []).length, 'keep', 3], [on > 2, 'long', 1], [h > 4 && h < 11, 'morning', .6], [h > 10 && h < 17, 'work', 2], [h > 17 && h < 22, 'evening', .6], [h > 21 || h < 5, 'late', .6],
    [!store.get('story', 0), 'story', 6], [1, 'low', 20], [1, 'phones', 5]].find(([v, k, d]) => v && rest(k, d))?.[1] || 'stay';
}, ID.told = k => store.set('told', { ...store.get('told', {}), [k]: Date.now() });
async function ident(was, now) {
  const slot = ID && S.on && !(was && was.gap) && !S.ride && was && now && !now.none ? ID.due(was.started, now.started) : 0;
  if (!slot) { if (!saying) tune(); return }
  const own = S.air && now.src !== 'yt' && was.src !== 'yt', ch = S.ch; if (own) tune(); else PL.pause();
  ID.volume = PL.volume() / 100; saying = true; await ID.play(ch, slot); saying = false;
  if (!own && S.on && S.ch === ch && !S.ride) { playing = null; tune() }
}
/* the radio server can leave a pause for it: the record that has ended stays `now` and carries gap {at, sec, slot}; the next one then
   loses nothing. Who comes in the middle of the pause waits for the next record */
async function breath(n) {
  if (!ID || !S.on || S.ride || saying || Date.now() / 1e3 - n.gap.at > 6) return;
  const ch = S.ch; if (!S.air) PL.pause();
  ID.volume = PL.volume() / 100; saying = true; await ID.play(ch, n.gap.slot); saying = false;
  const now = nowOn(); if (S.on && S.ch === ch && !S.ride && now && now.id !== n.id) tune();
}
PL.on('state', s => { if (ID) ID.record = s === 'playing' && PL.kind !== 'air'; if (s === 'playing' && ID && !saying && PL.kind !== 'air') ID.hush() });   /* a record has begun: the doors fall silent */
const nowOn = () => S.my ? MY.now() : (station() || {}).now;
function onAir(n) { return { id: n.id, a: n.artist, t: n.title, yt: n.yt } }   /* /api/stations sends no yt; players.js looks it up */
async function tune() {
  const n = nowOn(); if (!S.on || !n || n.none || hold) return;
  /* a record of the track base (src yt) has no sound in the server's stream: the owner hears it on YouTube like everyone, and the stream returns with the next */
  if (S.air && !S.my && !S.room && n.src !== 'yt') { if (((station() || {}).next || [])[0]?.src === 'yt') PL.warm(); const m = { ...n, album: 'rrradio · ' + ST[S.ch].name }; if (playing === 'air|' + S.ch) PL.airMeta(m); else { playing = 'air|' + S.ch; await PL.air(S.ch, m) } return }
  const key = (S.my ? 'my' : S.ch) + '|' + n.id; if (playing === key) return; playing = key;
  PL.follow($('.art'));
  const at = Math.max(0, Date.now() / 1e3 - n.started);
  if (n.dur && at > n.dur - 2) return;                         /* it is about to change: the next poll brings it */
  await PL.load(onAir(n), at, true);
}
function listen() {
  if (!S.ch) return;
  if (ID) ID.unlock(); if (!S.on) S.since = Date.now(); S.on = true; hold = 0; S.t0 = Date.now(); if (S.my) MY.resume(); ppIcon();
  playing = null; if (S.room) ROOMS.wake(); tune();
  if (TG) try { TG.HapticFeedback.impactOccurred('light') } catch (e) { }
}
function stop() { if (ID) ID.hush(); if (S.my) MY.hold(); PL.pause(); playing = null; S.on = false; hold = 0; ppIcon(); if (S.room) ROOMS.poll() }
/* YouTube's player stands in the scene only while it plays: the cover hangs on the wall until then, and again on pause.
   While it stands there nothing may lie over it, so the story, the sheets and the map open beside it or under it (--pr, --pb) */
function screen_() {
  const on = S.on && PL.showing(); app.classList.toggle('screen', on); if (!on) return; if (S.front) face(false);
  const r = $('.art').getBoundingClientRect(), side = innerWidth - r.right >= 420 || innerWidth > innerHeight;
  const mini = document.documentElement.classList.contains('mini'); app.classList.toggle('beside', side && !mini); app.style.setProperty('--pb', Math.round(r.bottom + 12) + 'px'); app.style.setProperty('--pr', Math.round(r.right + 16) + 'px');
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
  add(w.ar, nm(lead(n.artist)), a); if (S.ch !== 'taste' && !S.my) add(w.st, S.ch, s); taste.set('w', w);
  const seen = taste.get('seen', {}); seen[n.id] = 1; taste.set('seen', seen);
}

/* ================= the owner's air ================= */
/* the key is checked by the radio server once and stays in this browser; the desk on this site keeps the same key */
const deskKey = () => { try { return JSON.parse(localStorage.getItem('rrd_adm') || '{}').key || '' } catch (e) { return '' } };
const checkKey = k => fetch(API + '/api/admin/metrics', { headers: { 'X-Key': k } }).then(r => r.status, () => 0);
function setAir(on) {
  if (S.air === on) return; S.air = on; store.set('air', on); if ($('.sheet.on .okey,.sheet.on [data-act=air]')) sheetSettings();
  playing = null; if (S.on) tune(); screen_();
}
async function air(key) {
  if (S.air) { setAir(false); toast('Live plays in the scene'); return }
  const k = key || taste.get('okey', '') || deskKey(), ok = await checkKey(k);
  if (ok !== 200) { toast(ok === 401 ? 'The key was not accepted' : 'The radio server does not answer'); return }
  taste.set('okey', k); await PL.airReady(); setAir(true); toast('Live now comes from the radio server');
}
/* the owner who opened the desk in this browser needs no second key; switched off by hand, it stays off */
async function airByDesk() { const k = deskKey(); if (S.air || !k || store.get('air', null) !== null) return; if (await checkKey(k) === 200 && !S.air) { taste.set('okey', k); await PL.airReady(); setAir(true) } }

/* ================= My line: the personal air, laid in rrbuild.js, kept by radio/tgline.py =================
   Linear like the city: no skip, no rewind.
   A heart and "not the vibe" change what comes after this record. A pause holds it, because nobody else is on this air. */
const MY = {
  ok: false, q: [], no: 0, turnN: 0, chain: Promise.resolve(), line: null,
  now() { return this.q[0] }, up() { return this.q.slice(1) },
  button() { return this.set || this.ok ? `<button class="myb" data-act="my">${S.my ? 'city live' : 'my line'} ›</button>` : '' },
  /* in Telegram its signature says whose line it is; on the site a random key which only this browser has, made when a line is laid */
  async ask(o, make) {
    let me; if (TG && TG.initData) me = { init: TG.initData }; else { let key = store.get('my-key', null); if (!key && make) { key = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); store.set('my-key', key) } if (key) me = { key }; else if (o.do === 'next') o = { do: 'state' }; else if (o.do !== 'state' && o.do !== 'near') return null }
    try { const r = await fetch(API + '/api/my', { method: 'POST', body: JSON.stringify({ ...me, ...o }) }); return r.ok ? await r.json() : null } catch (e) { return null }
  },
  take(r) {
    const old = this.q[0]; this.q = (r.items || []).map(x => old && old.id === x.id ? old : { id: x.id, artist: x.a, title: x.t, why: x.why, dur: 0, pos: 0, started: Date.now() / 1e3 });
  },
  got(r) { this.ok = !!r.on; this.set = !!r.set; this.line = r.on && r.line || null; if (r.on) this.take(r); else this.q = [] },
  /* true when the listener was on the own line last time, or a link leads to it */
  start(room) {
    if (EMBED) return false; const link = /[?&]my=1/.test(location.search), want = !room && (link || store.get('my', false));
    this.ask({ do: 'next' }).then(r => { if (!r) { if (want) toast('Your line does not answer. Here is the city, live'); return } this.got(r); if (this.q.length && want) { this.turn(true); store.set('first', 1); $('.first').classList.remove('on') } else if (link && this.set && !room) BLD.open(); else if (!r.on) store.set('my', false); mode() });
    return want;
  },
  turn(on, stay = true) {
    if (on && !this.q.length) { toast('Your line is being filled. A few seconds'); return } if (!!S.my === on) return; if (!S.ch) setStation(firstStation());
    if (!on) this.hold(); heard(false); S.my = on; store.set('my', on); playing = null; if (on && S.on) this.resume();
    if (stay) { showTrack(true); if (S.on) tune() }
  },
  hold() { const n = this.q[0]; if (n && S.my && S.on) n.pos = PL.time() || 0 },
  resume() { const n = this.q[0]; if (n) n.started = Date.now() / 1e3 - n.pos },
  clock(n) { if (!S.on) return; const d = PL.dur(), t = PL.time(); if (d > 0 && playing === 'my|' + n.id) { n.dur = d; n.started = Date.now() / 1e3 - t } },
  /* the record is over, or YouTube refuses it: the one after it is already known, so it starts at once and the server is told after */
  next(refused) {
    const gone = this.q.shift(); if (!gone) return; heard(!refused); this.no = refused ? this.no + 1 : 0; this.resume();
    if (this.no > 3) { stop(); this.no = 0; toast('These records cannot be played here. Try again later') }
    showTrack(); tune(); this.send({ do: 'next', gone: gone.id });
  },
  say(kind) { const n = this.q[0]; if (n) this.send({ do: kind, id: n.id }) },
  /* one after another, and only the last answer counts */
  send(o) {
    const k = ++this.turnN; this.chain = this.chain.then(() => this.ask(o)).then(r => {
      if (k !== this.turnN) return; const was = this.q[0]; if (r && r.on) this.take(r);
      if (S.my && !this.q.length) { this.turn(false); toast('Your line needs a break. Here is the city, live'); return }
      if (S.my && this.q[0] !== was) { this.resume(); showTrack(); tune() }
    });
  }
};

/* ================= signals for the algorithm ================= */
function signal(kind, extra) {
  const n = nowOn(); const L = store.get('signals', []);
  L.push({ t: Date.now(), st: S.ch, id: n && n.id, artist: n && n.artist, title: n && n.title, kind, ...extra });
  store.set('signals', L.slice(-800));
}
function heard(done) { if (!S.on) return; signal('heard', { done: !!done, sec: Math.round((Date.now() - (S.t0 || Date.now())) / 1000) }); S.t0 = Date.now() }

/* ================= station and track ================= */
const lineEl = $('.line');
LINE.forEach((k, i) => { const b = document.createElement('button'); b.className = 'nd'; b.dataset.k = k; b.title = ST[k].name; b.innerHTML = `<span>${ST[k].short}</span><i></i>`; b.onclick = e => { e.stopPropagation(); go(k) }; lineEl.appendChild(b) });
const rail = RRLine(lineEl, { buttons: '.nd', key: b => b.dataset.k, y: h => h / 2 });
function setStation(k) {
  S.ch = k; if (S.micro && home(S.micro) !== k) S.micro = null; store.set('ch', k);
  const seen = new Set(store.get('seen', [])); seen.add(k); store.set('seen', [...seen]);
  paint(); showTrack(true);
}
function paint() {
  wear();
  document.body.style.setProperty('--acc', col(S.ch)); document.body.style.setProperty('--deepc', DEEP());
  $$('.line .nd').forEach(n => { const on = n.dataset.k === S.ch; n.classList.toggle('on', on); on ? n.setAttribute('aria-current', 'true') : n.removeAttribute('aria-current') });
  rail && rail.draw({ at: S.room ? S.ch : S.micro || S.ch, open: LINE.flatMap(k => grown().stops[k].map(x => x.id)), t: theme() });
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = cssv('--bg') || '#060607';
  if (TG) try { TG.setHeaderColor(cssv('--bg')); TG.setBackgroundColor(cssv('--bg')) } catch (e) { }
}
/* the line above the title */
function mode() { if (!S.room && !S.my && !ST[S.ch]) return;   /* the radio has not answered yet */
  $('.mode').innerHTML = S.room ? ROOMS.mode() : S.my ? '<i></i><b>My line</b><button class="mye" data-act="build">change</button>' + MY.button() : `<i></i><b>${ST[S.ch].name}</b><span>live</span>${spotTag()}` + ROOMS.button() + MY.button() }
function spotTag() { if (metro && metro.now !== nowSpot()) metro.set({ now: nowSpot() }); const p = S.micro ? RRGrow.place(S.micro) : spotOf(nowOn()); return p ? `<button class="spot" data-act="spot" data-id="${p.id}" title="${S.micro ? 'You are here' : 'This record belongs to ' + esc(p.name)}">${S.micro ? '' : 'from '}${esc(p.name)} ›</button>` : '' }
let shown = null;
function showTrack(force) {
  const n = nowOn(); mode(); if (!n) return;
  if (n.id === shown && !force) return; shown = n.id;
  const ti = $('.ti'); ti.textContent = n.title || ''; ti.style.animation = 'none'; void ti.offsetWidth; ti.style.animation = '';
  $('.an').textContent = n.artist || ''; $('.lk').classList.toggle('on', isKept(n)); $('.lk').setAttribute('aria-pressed', isKept(n));
  OWN.track(n); cover(n); why(n); progress();
}
/* the cover, on the tunnel wall */
const POST = { id: null, id_: null, im: null };
function plate(n) {   /* no cover found: a printed one */
  const e = document.createElement('canvas'), g = e.getContext('2d'); e.width = e.height = 512; g.fillStyle = col(S.ch); g.fillRect(0, 0, 512, 512); g.fillStyle = RRColor.on(col(S.ch)); g.textBaseline = 'top';
  const wrap = (t, f, y, lh, m) => { g.font = f; let l = ''; for (const w of String(t || '').split(' ')) { if (l && g.measureText(l + w).width > 440) { g.fillText(l, 36, y, 440); y += lh; l = ''; if (!--m) return y } l += w + ' ' } g.fillText(l, 36, y, 440); return y + lh };
  wrap(n.artist, '500 34px Geologica, sans-serif', wrap(n.title, '700 64px "Roboto Flex", sans-serif', 40, 70, 4) + 14, 42, 2); return e;
}
function cover(n) {
  const id = n.id + S.ch, hang = pic => { if (cover.id !== id || POST.id === id) return; Object.assign(POST, { id, id_: n.id, im: pic }); $('#poster').setAttribute('aria-label', `Cover: ${n.title}, ${n.artist}`) };
  if (cover.id === id) return; cover.id = id;
  if (!n.cover) { hang(plate(n)); return }
  const p = new Image(), url = `${API}/api/cover/${n.id}`;
  p.onload = () => { const z = Math.min(p.naturalWidth, p.naturalHeight), s = Math.min(1000, z), c = document.createElement('canvas'); c.width = c.height = s; c.getContext('2d').drawImage(p, (p.naturalWidth - z) / 2, (p.naturalHeight - z) / 2, z, z, 0, 0, s, s); hang(c) };
  p.onerror = () => hang(plate(n)); p.src = url;
}
/* the covers of what comes next: small, a printed plate until they are here */
const NEXT = new Map();
function small(n) {
  if (n.id === POST.id_ && POST.im) return POST.im; let c = NEXT.get(n.id); if (c) return c.im;
  NEXT.set(n.id, c = { im: plate(n) }); if (NEXT.size > 24) NEXT.delete(NEXT.keys().next().value); if (n.cover === false || S.my) return c.im;
  const p = new Image(); p.onload = () => { const z = Math.min(p.naturalWidth, p.naturalHeight), e = document.createElement('canvas'); e.width = e.height = 384; e.getContext('2d').drawImage(p, (p.naturalWidth - z) / 2, (p.naturalHeight - z) / 2, z, z, 0, 0, 384, 384); c.im = e }; p.src = `${API}/api/cover/${n.id}`; return c.im;
}
function progress() {
  const n = nowOn(); if (!n) return;
  if (S.my) MY.clock(n); else if (S.room) ROOMS.clock(n);
  const dur = n.dur || 0, el = S.my && !S.on ? n.pos : Math.min(Date.now() / 1e3 - n.started, n.gap ? dur : 1e9);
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
  const draw = tags => { why.line = [first, ...tags].join(' · '); OWN.line(); words = [n.title, n.artist, tags.join(' · '), first, OWN.word(n)].filter(Boolean).map(cut); why.draw = () => draw(tags); scn.setAttribute('aria-label', 'On the platform edge: ' + words.join(', ')) };
  draw([]); mbTags(n.artist).then(t => { if (nowOn() === n || (nowOn() || {}).id === n.id) { draw(t.slice(0, 3)); mode() } });
}
async function mbTags(artist) {
  if (!artist) return []; if (mbCache[artist]) return mbCache[artist];
  try {
    const r = await fetch(`https://musicbrainz.org/ws/2/artist/?query=${encodeURIComponent('artist:"' + artist + '"')}&fmt=json&limit=1`).then(r => r.json());
    const t = ((r.artists && r.artists[0] && r.artists[0].tags) || []).sort((a, b) => b.count - a.count).map(x => x.name).slice(0, 3);
    mbCache[artist] = t; store.set('mb', Object.fromEntries(Object.entries(mbCache).slice(-300))); return t;
  } catch (e) { return [] }
}

/* ================= from the air to the artist (rrsupport.js finds, here it is drawn) =================
   One small word beside the tags, a sheet behind it, facts in the story and on the platform edge. Never over the player, never a pop-up. */
const OWN = {
  d: null, id: null, n: null, i: 0,
  track(n) {   /* asked only for a record that stays a while: changing stations asks nothing */
    if (this.id === n.id) return; Object.assign(this, { id: n.id, n, d: null, i: 0, thank: false }); this.line(); clearTimeout(this.t);
    this.t = setTimeout(() => this.ask(n), 2500);
  },
  ask(n, f) { return RRSupport.get({ a: n.artist, t: n.title }, d => { if (this.id === n.id) { this.d = d; this.line(); why.draw && why.id === n.id && why.draw() } f && f(d) }).catch(() => { }) },
  word(n) { const f = this.d && this.id === n.id && this.d.facts[0]; return f ? f.short.replace(/\.$/, '') : '' },
  line() {
    const b = $('.own'), w = $('.wt'), d = this.d; if (!b) return; const l = d ? this.thank && d.buy.some(x => x.direct) ? 'thank the artist' : RRSupport.label(d) : '';
    b.hidden = !l; b.textContent = l && l + ' ›'; b.classList.toggle('hey', !!this.thank); b.title = 'Add this track to your library, or buy it';
    const L = [why.line || '', ...(d ? d.facts.filter(f => f.short.length < 74).map(f => f.short.replace(/\.$/, '')) : [])], t = L[this.i % L.length]; if (w.textContent !== t) { w.textContent = t; w.style.animation = 'none'; void w.offsetWidth; w.style.animation = '' }
  },
  /* the second heart for the same artist: the small word says so while the record plays. Once a day, and never again after a visit to the shop */
  kept(n, on) {
    this.thank = false; const a = nm(n.artist), day = new Date().toDateString();
    if (on && taste.get('likes', []).filter(l => nm(l.a) === a).length > 1 && store.get('nudge', '') !== day && !store.get('thanked', []).includes(a)) { this.thank = true; if (this.d && this.d.buy.some(x => x.direct)) store.set('nudge', day) } this.line();
  },
  went(to) { const d = this.open || this.d; signal('own', { to }); if (/^(sp|am|td|dz|sc)$/.test(to)) store.set('svc', to); else if (d && /^(bc|shop|pat|lb|mo|dg)$/.test(to)) { store.set('thanked', [...new Set([...store.get('thanked', []), nm(d.a)])].slice(-500)); this.thank = false; this.line() } },
  L: () => taste.get('later', []),
  has(it) { return this.L().some(x => nm(x.a) === nm(it.a) && nm(x.t) === nm(it.t)) },
  later() { const it = this.it; if (!it) return; const L = this.L(); taste.set('later', this.has(it) ? L.filter(x => !(nm(x.a) === nm(it.a) && nm(x.t) === nm(it.t))) : [{ a: it.a, t: it.t, ts: Date.now() }, ...L].slice(0, 200)); this.draw() },
  a: (x, cls, html) => `<a class="${cls}" data-own="${x.id}" data-out="${esc(x.url)}" href="${esc(x.url)}" target="_blank" rel="noopener">${html}</a>`,
  adds(d) { const s = store.get('svc', ''); return [...d.add].sort((x, y) => (y.id === s) - (x.id === s)).map(x => this.a(x, 'sv', esc(x.name))).join('') },
  buys(d) { return d.buy.map(x => this.a(x, 'row', `<div><b>${esc(x.name)}</b><small>${esc(x.note)}</small></div><span class="m">${x.direct ? x.label ? 'to the label' : 'to the artist' : ''} ↗</span>`)).join('') },
  sheet(it) {
    const n = this.n; it = it || (n && { a: n.artist, t: n.title }); if (!it) return; this.it = it; this.open = { a: it.a, t: it.t, add: [], buy: [], look: [], search: [], facts: [] }; sheet('<div class="ow"></div>'); this.head = DUTY.hand(it) || `<h3>${esc(it.t)}</h3>`; $('.sheet .ow').innerHTML = '<div class="owh"></div><div class="owb"></div>'; $('.owh').innerHTML = this.head + (it.rg ? `<h3>${esc(it.n)}</h3><p class="ows">${esc([it.a, it.y, it.l].filter(Boolean).join(' · '))}</p>` : `<p class="ows">${esc(it.a)}</p>`); this.draw();
    RRSupport.get(it, d => { if (this.it !== it) return; this.open = d; this.draw() }).catch(() => { });
  },
  draw() {
    const d = this.open, e = $('.sheet .owb'), it = this.it; if (!e) return;
    /* a record off the shelf: its own page is known, whatever else is found */
    if (it.bc) d.buy = [{ id: 'bc', name: 'Bandcamp', note: `“${it.n}”`, url: 'https://' + it.bc, direct: 1, label: it.bl }, ...d.buy.filter(x => x.id !== 'bc')]; const L = this.L().filter(x => !(nm(x.a) === nm(d.a) && nm(x.t) === nm(d.t))), all = this.L();
    const find = d.search.filter(x => !(it.bc && x.id === 'bc')), add = `<h4>${it.rg ? 'Add “' + esc(d.t) + '” to your library' : 'Add it to your library'}</h4>${d.add.length ? `<div class="svs">${this.adds(d)}</div><p class="small">Opens this very track. Press + or ♥ there.</p>` : `<p class="small">${d.done ? 'No page of exactly this track found.' : 'Looking for the page of this very track…'}</p>`}`, own = `<h4>Own it · best straight from the artist</h4>${this.buys(d) || `<p class="small">${d.done ? 'No shop found that we are sure of.' : 'Looking for the shops…'}</p>`}
     ${d.buy.some(x => x.id === 'bc' || x.id === 'lb') ? '<p class="small">On Bandcamp 82% of the money on average goes to the artist or their label.</p>' : ''}${d.buy.some(x => x.id === 'dg') ? '<p class="small">On Discogs copies are mostly second-hand: the record is yours, the money goes to its last owner.</p>' : ''}
`;
    e.innerHTML = `${it.rg ? own + add : add + own}
     ${d.done && find.length ? `<p class="small sea">Search yourself: ${find.map(x => this.a(x, '', esc(x.name))).join(', ')}</p>` : ''}
     ${it.rg && d.facts.length ? `<h4>Good to know</h4>${d.facts.map(f => `<p class="fct">${esc(f.s)}</p>`).join('')}<p class="small">From MusicBrainz</p>` : ''}
     <h4>Look up</h4>${d.look.map(x => this.a(x, 'row', `<div><b>${esc(x.name)}</b><small>${esc(x.note)}</small></div><span class="m">↗</span>`)).join('')}
     <button class="row" data-act="later" aria-pressed="${this.has(d)}"><div><b>${this.has(d) ? 'Saved for later' : 'Save for later'}</b><small>${this.has(d) ? 'it waits here; tap to take it off' : 'keep listening, buy when you are done'}</small></div><span class="tog ${this.has(d) ? 'on' : ''}"></span></button>
     ${L.length ? `<h4>Waiting here · ${L.length}</h4>${L.slice(0, 30).map(x => `<button class="row" data-later="${all.indexOf(x)}"><div><b>${esc(x.t)}</b><small>${esc(x.a)}</small></div><span class="m">›</span></button>`).join('')}` : ''}
     ${it.rg ? '' : '<button class="row" data-act="duty"><div><b>Duty Free</b><small>the shop at Arrivals: records straight from the artists</small></div><span class="m">›</span></button>'}
     <p class="small us">First the artist. If something is left, <a href="${LANDING}#depot" data-out="${LANDING}#depot" target="_blank" rel="noopener">rrradio</a> lives on it too.</p>`;
  },
  /* the story: what is known, each with its source, and under it the way to the artist */
  story(n, w, still) {
    const show = d => { if (!still()) return; const F = [...d.facts, ...RRSupport.pick(w)], e = $('.iown');
      e.innerHTML = (F.length ? `<span class="m">Good to know</span><ul>${F.map(f => `<li>${esc(f.s)} ${f.url ? `<a href="${esc(f.url)}" data-out="${esc(f.url)}" target="_blank" rel="noopener">${f.src}</a>` : ''}</li>`).join('')}</ul>` : '') + (d.add.length || d.buy.length ? `<span class="m">Yours for good</span><div class="svs">${d.buy.filter(x => x.direct || x.id === 'dg').map(x => this.a(x, 'sv buy', esc(x.name))).join('')}${this.adds(d)}</div>` : '') };
    this.ask(n, show);
  }
};
setInterval(() => { if (!document.hidden && S.on && !$('.info.on,.sheet.on,.plan.on')) { OWN.i++; OWN.line() } }, 14000);

let toastT = 0;
function toast(t) { const e = $('.toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2200) }

/* ================= gestures on the scene: up and down change the station, to the left is what comes next ================= */
let p0 = null;
const stage = $('.stage'); let lookX = null;
stage.addEventListener('pointerdown', e => { p0 = e.target.closest('.nd,#cview') ? null : [e.clientX, e.clientY, Date.now(), !!e.target.closest('#poster')] });
addEventListener('pointerup', e => {
  if (!p0) return; const dx = e.clientX - p0[0], dy = e.clientY - p0[1], dt = Date.now() - p0[2], onPoster = p0[3]; p0 = null;
  if (lookX != null) { lookX = null; swallow(); return }
  const move = Math.hypot(dx, dy);
  if (move < 12) { if (dt >= 650) { swallow(); oracle() } else if (!onPoster) { if (S.front) face(false); else if (S.micro === 'fresh/dutyfree' && GS.inside && S.on) DUTY.open(); else if (!S.on) listen() } return }
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 44 || dt > 900) return; swallow();
  if (Math.abs(dx) > Math.abs(dy) * 1.2) { if (dx < 0) sheetQueue() }
  else if (Math.abs(dy) > Math.abs(dx) * 1.2) go(step(dy < 0 ? 1 : -1));
});
/* a swipe or a long press that began on the cover is not a press on the cover */
let noClick = 0; const swallow = () => { noClick = Date.now() };
/* inside a place a finger or the mouse looks around; there the list of what comes next stays on its button */
addEventListener('pointermove', e => { if (!p0 || !GS.inside || S.front) return; const dx = e.clientX - p0[0]; if (lookX == null && (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(e.clientY - p0[1]))) return; if (lookX != null) GS.pan(e.clientX - lookX); lookX = e.clientX });
addEventListener('pointercancel', () => { p0 = null; lookX = null });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || (e.target.closest && e.target.closest('input,textarea'))) return;
  const k = e.key, onButton = e.target.closest && e.target.closest('button,a');
  if (k === 'Escape') { if (S.front && !$('.info.on,.sheet.on,.plan.on')) face(false); closeInfo(); closeSheet(); closeMap(); return }
  if ($('.info.on,.sheet.on,.plan.on,.first.on')) return;
  if (k === 'ArrowRight') { e.preventDefault(); sheetQueue() }
  else if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); go(step(k === 'ArrowDown' ? 1 : -1)) }
  else if (k === ' ' && !onButton) { e.preventDefault(); S.on ? stop() : listen() }
  else if (k === 'm') openMap(); else if (k === 'i') sheetRead();;
});
/* the record on the tunnel wall: press it and it comes to you, press again and it goes back */
const poster = $('#poster');
function face(on) { S.front = on; app.classList.toggle('front', on); poster.setAttribute('aria-expanded', on); poster.title = on ? 'Put the cover back on the wall' : 'Look at the cover' }
poster.addEventListener('click', () => { if (Date.now() - noClick > 400) face(!S.front) });

/* ================= buttons ================= */
function like() {
  const n = nowOn(); if (!n) return; let L = taste.get('likes', []); const on = !isKept(n);
  if (on) L.unshift({ id: n.id, a: n.artist, t: n.title, st: S.ch, yt: n.yt || '', src: 'city', ts: Date.now() }); else L = L.filter(l => !(l.id === n.id || (nm(l.a) === nm(n.artist) && nm(l.t) === nm(n.title))));
  taste.set('likes', L); learn(n, on ? 'keep' : 'unkeep'); signal(on ? 'like' : 'unlike'); $('.lk').classList.toggle('on', on); $('.lk').setAttribute('aria-pressed', on);
  OWN.kept(n, on); if (on) S.my ? MY.say('like') : S.room && ROOMS.say('like'); toast(on ? S.my ? '♥ Kept · more of this comes next' : S.room ? '♥ Kept · it stays in this room' : '♥ Kept · the station will remember' : 'Removed from your hearts'); if (TG && on) try { TG.HapticFeedback.notificationOccurred('success') } catch (e) { }
}
const ACT = {
  play: () => S.on ? stop() : listen(), like, air: () => air(($('.okey') || {}).value),
  notvibe: () => { const n = nowOn(); if (!n) return; signal('notvibe'); learn(n, 'notvibe'); if (S.my) { MY.say('miss'); toast('Noted · the next ones will change'); return } if (S.room) { ROOMS.say('miss'); toast('Noted · less of this in the room'); return } toast('Less of this on ' + ST[S.ch].short) },
  flag: () => sheet(`<h3>What’s wrong?</h3>${['Wrong song', 'Bad sound', 'Wrong station for it', 'Repeats'].map(x => `<button class="row" data-flag="${x}">${x}</button>`).join('')}`),
  my: () => S.my || MY.q.length ? MY.turn(!S.my) : BLD.open(), build: () => (grow(), BLD.open()), queue: sheetQueue, read: sheetRead, own: () => OWN.sheet(), duty: () => DUTY.open(), dutyback: () => DUTY.open(DUTY.at), later: () => OWN.later(), map: () => openMap(), mapclose: closeMap, settings: sheetSettings, close: closeSheet,
  view: () => { S.view = S.view === 'place' ? 'platform' : 'place'; store.set('view', S.view); if (S.view !== 'place' && S.micro) { S.micro = null; paint(); mode() } viewLabel() },
  about: () => sheetDeepot(), help: () => firstRun(true), readclose: closeInfo, admin: () => sheetAdmin()
};
function viewLabel() { const b = $('#cview'); b.textContent = S.view === 'place' ? 'platform' : 'go inside'; b.title = S.view === 'place' ? 'Back to the platform and the tunnel' : 'Go into the place itself' }
app.addEventListener('click', e => {
  const a = e.target.closest('[data-act]'); if (a) { a.dataset.act === 'spot' ? openMap(a.dataset.id) : ACT[a.dataset.act] && ACT[a.dataset.act](); return }
  const f = e.target.closest('[data-flag]'); if (f) { signal('flag', { why: f.dataset.flag }); closeSheet(); toast('Flag: ' + f.dataset.flag.toLowerCase()); return }
  const o1 = e.target.closest('[data-own]'); if (o1) OWN.went(o1.dataset.own);
  const du = e.target.closest('[data-duty]'); if (du) { DUTY.take(+du.dataset.duty); return }
  const la = e.target.closest('[data-later]'); if (la) { OWN.sheet(OWN.L()[+la.dataset.later]); return }
  const g = e.target.closest('[data-go]'); if (g) { closeSheet(); closeMap(); go(g.dataset.go); return }
  const t = e.target.closest('[data-tag]'); if (t) { signal('tag', { tag: t.dataset.tag }); toast(`«${t.dataset.tag}» — noted, digging that way`); return }
  const th = e.target.closest('[data-theme]'); if (th) { document.body.dataset.t = th.dataset.theme; store.set('theme2', th.dataset.theme); paint(); sheetSettings(); return }
  const tg = e.target.closest('[data-tog]'); if (tg) { const k = tg.dataset.tog; S[k] = !S[k]; store.set(k, S[k]); sheetSettings(); return }
  const vc = e.target.closest('[data-voice]'); if (vc) {
    const v = vc.dataset.voice; ID.unlock();
    if (v === 'moves') ID.moves = !ID.moves; else if (v === 'fx') ID.effects = !ID.effects; else if (v !== 'hear') ID.level = +v; else if (S.on && PL.kind !== 'air') toast('Pause the record first, then listen'); else { if (!ID.level) ID.level = 1; ID.hush(0); ID.volume = PL.volume() / 100; const n = store.get('idn', 0) + 1; store.set('idn', n); setTimeout(() => ID.play(ST[S.ch] && S.ch !== HUB ? S.ch : LINE.filter(k => k !== HUB)[n % 6], n), 60) }
    if (v !== 'hear') sheetSettings(); return
  }
  const ar = e.target.closest('[data-arrive]'); if (ar) { store.set('arrive', ar.dataset.arrive); sheetSettings(); return }
  /* Apple's sign-in needs a real browser window, so from Telegram this row opens there */
  const ou = e.target.closest('[data-out]'); if (ou && TG && TG.openLink) { e.preventDefault(); TG.openLink(new URL(ou.dataset.out, document.baseURI).href); return }
});

/* ================= the ride: doors close, the train runs, doors open ================= */
const home = id => String(id).split('/')[0];
/* Anton, 24.12.2026: six main stations are free, Deepot and all small stations belong to Deepot. Keys are not sold yet, so for now the owner's key opens them */
const HUB = RRGrow.HUB, paid = () => !!(taste.get('okey', '') || deskKey());
/* which small station the record belongs to, by its genres: everybody may see it */
const spotOf = n => { if (!n || S.my || S.room) return null; const id = RRGrow.match({ st: S.ch, artist: n.artist, tags: mbCache[n.artist] || [] }); return id && RRGrow.place(id) };
/* a small station is a place to look at: it has no air of its own, the music stays the air of the station it belongs to */
function visit(id) {
  if (id === 'fresh/dutyfree' && !paid()) { DUTY.open(); return }   /* the shop is open to everybody, the room behind it with the key */
  if (!paid()) { signal('paid', { id }); sheetDeepot(`${RRGrow.place(id).name} opens with Deepot. Its records also play on ${ST[home(id)].name}, live and free.`); return }
  const k = home(id); S.view = 'place'; store.set('view', 'place'); viewLabel(); S.micro = id; S.my && k === S.ch ? 0 : go(k); paint(); mode(); toast(`${RRGrow.place(id).name} · the air is still ${ST[k].short}, live${id === 'fresh/dutyfree' ? ' · tap the shelves' : ''}`);
}
function go(k) {
  if (S.micro && home(S.micro) !== k) S.micro = null;
  if (k === HUB && !paid()) { signal('paid', { id: k }); sheetDeepot(); return }
  if (S.my && k && ST[k]) { MY.turn(false, k === S.ch); if (k === S.ch) return }
  if (S.room && k && ST[k]) { ROOMS.leave(k); if (k === S.ch) { showTrack(true); if (S.on) tune(); return } }
  if (!k || k === S.ch || S.ride) return;
  heard(false); closeSheet(); face(false);
  const from = S.ch; S.ride = { from, to: k, t0: performance.now() };
  if (ID && S.on) { ID.hush(); saying = false; ID.volume = PL.volume() / 100; ID.move('door'); ID.move('arrive', 1.3) }
  /* the sound changes at once; the first time a listener rides to a station it is announced first, and then the record starts */
  const sound = () => { if (!S.on) return; const at = S.ch; S.ch = k; playing = null; tune(); S.ch = at }, me = hold = ID && S.on && ID.level && !ID.been(k) ? performance.now() : 0;
  if (me && !S.air) { PL.pause(); ID.arrive(k).then(() => { if (hold !== me) return; hold = 0; if (S.ch === k || S.ride && S.ride.to === k) sound() }) } else { hold = 0; sound(); if (me) ID.arrive(k) }
  if (TG) try { TG.HapticFeedback.selectionChanged() } catch (e) { }
  S.ride.fx = arrivalStyle(k); S.ride.ms = S.ride.fx === 'train' ? TRAIN_MS : S.ride.fx === 'tunnel' ? (2.8 + (S.view === 'place' ? 1.6 : 0)) * 1000 : RIDE; const RIDE_ = S.ride.ms; app.classList.add('riding'); if (S.ride.fx === 'doors') app.classList.add('shut');
  const sw = $('.sweep'); sw.textContent = ST[k].name; sw.style.color = col(k); sw.classList.remove('fly'); void sw.offsetWidth; sw.classList.add('fly');
  setTimeout(() => setStation(k), RIDE_ * .45);
  setTimeout(() => app.classList.remove('shut'), RIDE_ * .75);
  setTimeout(() => {
    app.classList.remove('riding'); S.ride = null;
    const rode = store.get('rode', 0); store.set('rode', rode + 1);
    if (!rode) phrase('take a rrride'); else if (k === 'fresh') phrase('frrresh off the train'); else if (k === 'taste') phrase('welcome back on boarrrd');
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

/* ================= the stage: the platform, the tunnel, the places and their people (rrstage.js) ================= */
let W = 0, H = 0, DPR = 1, fl = 0, bass = 0, lastOn = 0, lastF = 0, stageT = 0;
const scn = $('#scn');
function size() {
  const r = stage.getBoundingClientRect(); DPR = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height;
  tc.width = W * DPR; tc.height = H * DPR; tx.setTransform(DPR, 0, 0, DPR, 0, 0); GS.size();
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
  drawStage(now); drawTrip(now);
  if ((now / 1000 | 0) !== frame.s) { frame.s = now / 1000 | 0; progress() }
}
const GS = RRStage({ canvas: scn, stage, name: k => ST[k].name, col, lv: k => ST[k].lv, line: LINE, words: () => words, lite: LITE || /[?&]embed/.test(location.search) }), SC = GS.SC;
const toneOf = () => RRColor.now.tone;
const SPEC = new Float32Array(32);
function spec32() {
  const en = PL.energy(performance.now()); if (S.on && en.on) { for (let i = 0; i < 32; i++) SPEC[i] = SPEC[i] * .35 + en.spec[i] * .65 }
  else for (let i = 0; i < 32; i++) SPEC[i] *= .9;
  for (let i = 1; i < 31; i++) SPEC[i] = (SPEC[i - 1] + 2 * SPEC[i] + SPEC[i + 1]) / 4;   /* the rings are waves, not saw teeth */
  return SPEC;
}
function sceneDraw(x, w, h, cam, extra) {
  const bg = cssv('--bg') || '#060607'; 
  SC.o.fg = cssv('--fg') || '#efebe2'; SC.o.bg = bg; x.fillStyle = bg; x.fillRect(0, 0, w, h);
  SC.draw(x, Object.assign({ vpx: w / 2, vpy: h / 2, cam, bz: bass, spec: spec32(), tone: toneOf(), gain: 1.6, layers: S.layers ? { glow: 1, op: 1, dust: 1 } : {} }, extra));
}
const inScene = fx => fx === 'tunnel' || fx === 'train';
/* the story is open: the scene stands still while it fades, then waits on the platform with the cover already back on the wall */
let readT = 0;
function reading(now) {
  if (!$('.info.on')) { readT = 0; return false }
  if (!readT) readT = now; else if (now - readT > 350 && S.front) face(false)
  return !S.ride;
}
function drawStage(now) {
  const n = nowOn(), R = S.ride; if (!S.ch || !W || !H || !n || reading(now) || $('.plan.on') && !app.classList.contains('screen')) return; if (R && R.fx !== 'tunnel') return;     /* another arrival covers the stage */
  if (!R && !GS.busy(now) && lookX == null && now - stageT < (LITE && S.view === 'place' ? 45 : 30)) return; stageT = now;                              /* standing still: 30 frames a second are enough */
  const k = R ? R.to : S.ch, air = S.my ? n : (station(k) || {}).now || n;
  GS.draw(now, { k: S.ch, ride: R && R.to, micro: S.micro || null, inside: S.view === 'place', open: S.front, rows: [air, ...upcoming(S.my ? null : k).slice(0, 5)], cover: small, screen: app.classList.contains('screen'), prog: air.dur ? (Date.now() / 1e3 - air.started) / air.dur : 0,
    bass, real: PL.kind === 'air', spec: spec32(), fg: RRColor.now.fg, bg: RRColor.now.bg, tone: toneOf(), layers: S.layers, playing: S.on && Date.now() - S.t0 > 1500 });
  /* the real button lies exactly over the drawing */
  const h = GS.hit; if (poster.hidden === !!h) poster.hidden = !h; if (!h) return;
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
  RRScene.track(null); const m = ss(clamp((u - .1) / .66)), kc = m < .5 ? R.from : R.to;
  sceneDraw(tx, w, h, cam, { vpx: w / 2, vpy: h * (port ? .4 : .45), f: port ? w * .62 : Math.min(w * .42, h * .74), acc: col(kc), vel: Math.min(vel, 40), zs: [{ z: 0, k: R.from }, { z: RRScene.GAP, k: R.to, label: true }], ring: { a: 0 } });
  wagon(tx, w, h, u, m, R, now);
}
function wagon(x, w, h, u, m, R, now) {
  const fg = hexOr(cssv('--fg'), '#efebe2'), bg = hexOr(cssv('--bg'), '#060607'), port = h > w, lit = toneOf() === 'light';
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

/* ================= the city map (rrmetro.js, rrcity.js): the city from above ================= */
/* small stations grow from what is kept here, by the same rules as in the extension; looking into one needs Deepot */
let mapOpen = false, metro = null, grew = null; RRGrow.hands = () => [];   /* they have no music of their own on the live air, so none is promised */
function grown() {
  const L = store.get('signals', []), key = L.length + '|' + (L.length ? L[L.length - 1].t : 0) + '|' + Math.floor(Date.now() / 864e5); if (grew && grew.key === key) return grew.m;
  const DO = s => s.kind === 'like' ? 'love' : s.kind === 'heard' ? s.done ? 'done' : null : s.kind === 'notvibe' ? 'vibe' : null, day = t => (t - new Date(t).getTimezoneOffset() * 6e4) / 864e5;
  const ev = L.filter(s => DO(s) && s.artist && ST[s.st]).map(s => ({ t: day(s.t), st: s.st, do: DO(s), artist: s.artist, tags: mbCache[s.artist] || [] })), m = RRGrow.grow(ev, day(Date.now())); grew = { key, m }; return m;
}
const grow = () => window.RRShell && RRShell.grow && RRShell.grow();   /* a page needs more than the small window: Telegram gives the height */
function openMap(id) { grow();
  closeSheet(); closeInfo(); if (metro) metro.destroy(); mapOpen = true; $('.plan').classList.add('on'); signal('map'); const at = S.room ? S.ch : S.micro || S.ch, n = store.get('seen', []).length; $('.pass').textContent = `you are at ${ST[S.ch].name} · ${n} of 7 stations visited`;
  /* one tap and you are on the way. With the key the map stays open at a main station, so that a small one can follow; else it closes on arrival */
  const ride = id => S.ride && S.ride.to !== home(id) ? setTimeout(() => ride(id), 250) : id.includes('/') ? visit(id) : id === S.ch && S.micro && !S.room ? (S.micro = null, paint(), mode()) : go(id);
  metro = new RRMetro($('.mh'), { at, full: paid(), hubKey: true, onArrive: id => { if (id.includes('/') || !paid()) closeMap(); ride(id) }, onLeave: closeMap, onOffer: id => { closeMap(); sheetDeepot(id && id.includes('/') && RRGrow.place(id) ? `${RRGrow.place(id).name} opens with Deepot. Its records also play on ${ST[home(id)].name}, live and free.` : '') } });
  metro.set({ map: grown(), at, now: nowSpot() }); if (id) metro.focus(id); if (TG) try { TG.BackButton.show() } catch (e) { }
}
const nowSpot = () => (spotOf(nowOn()) || {}).id || null;
function closeMap() { $('.plan').classList.remove('on'); mapOpen = false; if (metro) { const m = metro; metro = null; setTimeout(() => m.destroy(), 350) } if (TG && !$('.sheet.on')) try { TG.BackButton.hide() } catch (e) { } }

/* ================= sheets ================= */
function sheet(html) { grow(); const s = $('.sheet'); s.querySelector('.sc').innerHTML = html; s.scrollTop = 0; s.classList.add('on'); if (TG) try { TG.BackButton.show() } catch (e) { } }
function closeSheet() { $('.sheet').classList.remove('on'); if (TG && !mapOpen) try { TG.BackButton.hide() } catch (e) { } }
function sheetQueue() {
  const L = upcoming().slice(0, 4);
  sheet(`<h3>Coming up · ${S.my ? 'My line' : S.room ? esc(S.room.name) : ST[S.ch].short}</h3>${L.map(t => `<div class="row"><div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div><span class="m">${t.eta == null ? '' : 'in ' + mmss(t.eta)}</span></div>`).join('') || '<p>The queue is updating…</p>'}${ROOMS.row()}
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
  store.set('story', 1);
  const n = nowOn(); if (!n) return; const I_ = $('.info'), key = n.artist + '|' + n.id;
  closeSheet(); grow(); signal('read'); I_.scrollTop = 0; if (TG) try { TG.BackButton.show() } catch (e) { }
  if (infoFor === key) { I_.classList.add('on'); return } infoFor = key;
  $('.ik').textContent = ST[S.ch].name + ' · now: ' + n.title;
  $('.inm').innerHTML = n.artist.split(/\s+/).map((w, i) => `<span><i style="transition-delay:${i * 90}ms">${esc(w)}</i></span>`).join('');
  $('.ibio').innerHTML = ''; $('.imt').innerHTML = ''; $('.ism').innerHTML = ''; $('.iown').innerHTML = ''; $('.ilong').innerHTML = '';
  I_.classList.remove('on'); void I_.offsetWidth; I_.classList.add('on');
  const [w, tg] = await Promise.all([wiki(n.artist), mbTags(n.artist)]); if (infoFor !== key) return;
  const parts = w ? w.text.split(/\n={2,}\s*(.+?)\s*={2,}\n/) : [], lead = parts.length ? parts[0].trim().split(/\n+/) : [];
  const txt = lead[0] || 'No biography yet. A good sign you are far from the usual paths.';
  $('.ibio').innerHTML = txt.split(/(?<=[.!?])\s+/).map((s, i) => `<span style="transition-delay:${.25 + i * .16}s">${esc(s)} </span>`).join('');
  $('.imt').innerHTML = w ? '<span>Source: Wikipedia</span>' : '';
  $('.ism').innerHTML = tg.map(t => `<button data-tag="${esc(t)}">${esc(t)}</button>`).join('');
  OWN.story(n, w, () => infoFor === key);
  if (!w) return;
  let html = lead.slice(1).map(p => `<p>${esc(p)}</p>`).join('');
  for (let k = 1; k < parts.length; k += 2) { const h = parts[k], b = (parts[k + 1] || '').trim(); if (!b || /^(References|External links|Notes|See also|Further reading|Bibliography|Citations|Sources|Discography)$/i.test(h)) continue; html += `<h4>${esc(h)}</h4>` + b.split(/\n+/).filter(x => x && !/^={3,}/.test(x)).map(p => `<p>${esc(p)}</p>`).join('') }
  if (html) $('.ilong').innerHTML = `<article><span class=m>The full story</span>${html}<footer>Text from <a href="${esc(w.url)}" target=_blank rel=noopener>Wikipedia</a>, licensed CC BY-SA 4.0. Read the original for references.</footer></article>`;
}
function sheetSettings() {
  const t = theme(), row = (k, label, small) => `<button class="row" data-tog="${k}"><div><b>${label}</b><small>${small}</small></div><span class="tog ${S[k] ? 'on' : ''}"></span></button>`;
  sheet(`<h3>Settings</h3><h4>Theme</h4><div class="seg">${[['', 'Black'], ['paper', 'White'], ['contrast', 'Contrast'], ['signal', 'Signal']].map(([v, n]) => `<button data-theme="${v}" class="${t === v ? 'on' : ''}">${n}</button>`).join('')}</div>
   <h4>City</h4>${row('layers', 'Tunnel layers', 'light at the end, op-art bands, dust')}<h4>Arrival</h4><div class="seg">${[['tunnel', 'Tunnel'], ['train', 'Train car'], ['city', 'Each its own'], ['mixed', 'Surprise'], ['doors', 'Doors']].map(([v, n]) => `<button data-arrive="${v}" class="${store.get('arrive', 'tunnel') === v ? 'on' : ''}">${n}</button>`).join('')}</div>
   ${ID ? `<h4>Station voice</h4><div class="seg">${[[0, 'Off'], [.45, 'Quiet'], [1, 'Normal']].map(([v, n]) => `<button data-voice="${v}" class="${ID.level === v ? 'on' : ''}">${n}</button>`).join('')}</div><button class="row" data-voice="hear"><div><b>Hear this station</b><small>between records, once in 25 minutes</small></div><span class="m">›</span></button><button class="row" data-voice="moves"><div><b>Sounds of travel</b><small>doors and arrivals, never over a record</small></div><span class="tog ${ID.moves ? 'on' : ''}"></span></button><button class="row" data-voice="fx"><div><b>Effects</b><small>room, echo and drift on our own sounds</small></div><span class="tog ${ID.effects ? 'on' : ''}"></span></button>` : ''}
   <h4>Mode</h4><button class="row" data-act="about"><div><b>Live, now</b><small>one air for everyone, no skips</small></div><span class="m">›</span></button>
   ${ROOMS.on ? '<button class="row" data-act="rooms"><div><b>Rooms</b><small>your own place in Deepot, and other people’s</small></div><span class="m">›</span></button>' : ''}${window.RRShell ? RRShell.settingsRows() : ''}<h4>Help</h4><button class="row" data-act="help"><div><b>How it works</b><small>three taps</small></div></button><p class="cred">Movement: the data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. Bone lengths: MakeHuman, CC0.</p>
   <h4>Owner</h4>${taste.get('okey', '') ? `<button class="row" data-act="air"><div><b>Live from the radio server</b><small>the station’s own stream</small></div><span class="tog ${S.air ? 'on' : ''}"></span></button>` : `<div class="row"><input class="okey" type="password" autocomplete="off" aria-label="Admin key" placeholder="admin key, once"><button class="btn" data-act="air">Open</button></div>`}
   ${S.admin ? `<h4>Admin</h4><button class="row" data-act="admin"><div><b>Panel</b><small>signals, air</small></div><span class="m">›</span></button>` : ''}`);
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
   ${ROOMS.on && paid() ? '<button class="row" data-act="rooms"><div><b>Rooms</b><small>make your own, or see what others keep</small></div><span class="m">›</span></button>' : ''}<h4>Depth</h4><div class="depth">${DEPTHS.map(([n, , d], i) => `<div><b>${n}${i >= 3 ? ' ◆' : ''}</b><small>${d}</small></div>`).join('')}</div><p class="small">Depth belongs to your own radio in the browser extension. The city is live, the same for everyone.</p>
   <h4>Arrivals · in the queue</h4>${arr.map(t => `<div class="row">${emb('fresh')}<div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div><span class="m">in ${mmss(t.eta)}</span></div>`).join('') || '<p>Arrivals are updating…</p>'}
   <h4>Diggers’ radar · in the city now</h4>${radar.map(([k, s]) => `<button class="row" data-go="${k}" >${emb(k)}<div><b>${esc(s.now.artist)}</b><small>${esc(s.now.title)} · ${ST[k].short}</small></div><span class="m">›</span></button>`).join('')}
   <h4>What Deepot gives you</h4><div class="dp">
    <div><b>Your own radio</b>tune it tag by tag and genre by genre, your own queue</div><div><b>Void</b>the deepest finds, far from your sound</div>
    <div><b>Your crate</b>every heart kept, out as a file in one click</div><div><b>Your month</b>what you found, what grew, where you went</div>
    <div><b>Artist stories</b>with sources, news from your artists</div>${ROOMS.on ? '<div><b>Rooms</b>your own place with your records, that finds new ones by itself</div>' : ''}<div><b>As much as you like</b>Not the vibe and day retunes</div></div>
   <h4>Price · plain and fair</h4><div class="price"><a class="hl" href="${LANDING}#depot" target="_blank" rel="noopener"><b>€3</b><small>first 3 months, then from €3</small></a><a href="${LANDING}#depot" target="_blank" rel="noopener"><b>€33</b><small>a year</small></a><a href="${LANDING}#depot" target="_blank" rel="noopener"><b>€59</b><small>for life</small></a></div>
   <p style="font-size:13px;color:var(--mut);margin-top:12px">The six main stations are always free, live. Paid through Lemon Squeezy in euros, cancel in one click, 14-day refund. Can’t spare €3? Write to us and we’ll send a key.</p>`);
}
function sheetAdmin() {
  const L = store.get('signals', []);
  sheet(`<h3>Panel</h3><h4>Hits by station · this browser</h4>${LINE.map(k => { const A = L.filter(x => x.st === k), h = A.filter(x => x.kind === 'heard'), d = h.filter(x => x.done).length, pc = h.length ? Math.round(d / h.length * 100) + '%' : '—', c = kind => A.filter(x => x.kind === kind).length; return `<div class="row" >${emb(k)}<div><b>${ST[k].name}</b><small>♥ ${c('like')} · ✕ ${c('notvibe')} · ⚑ ${c('flag')} · tags ${c('tag')}</small></div><span class="m">${pc}</span></div>` }).join('')}
   <h4>Air</h4>${LINE.map(k => { const s = station(k); return `<div class="row"><div><b>${ST[k].short}</b><small>${esc(s && s.now ? s.now.artist + ' — ' + s.now.title : '')}</small></div><span class="m">listening ${s ? s.listeners : 0}</span></div>` }).join('')}`);
}
$('.sheet').addEventListener('pointerdown', e => e.stopPropagation());
/* on a phone the title block is a handle: swipe it up and the artist's story opens as a page */
{ let d0 = null; const tx = $('.dock .txt');
  tx.addEventListener('touchstart', e => { const t = e.touches[0]; d0 = [t.clientX, t.clientY, Date.now()] }, { passive: true });
  tx.addEventListener('touchend', e => { if (!d0) return; const t = e.changedTouches[0], dx = t.clientX - d0[0], dy = t.clientY - d0[1], dt = Date.now() - d0[2]; d0 = null;
    if (dy < -40 && Math.abs(dy) > Math.abs(dx) * 1.2 && dt < 900) { swallow(); sheetRead() } }, { passive: true }) }

/* ================= first run: three taps ================= */
function firstRun(force) {
  /* 09.12.2026: one light screen instead of a three-step form. Tap a mood and it plays at once; the gestures are one line */
  if (!force && store.get('first', 0)) return false;
  const f = $('.first'); closeSheet(); f.classList.add('on');
  f.innerHTML = `<div class="st">rrradio city</div><h2>Tap a mood. It plays.</h2><div class="picks">${['fresh', 'clock', 'club', 'global'].map(k => `<button data-pick="${k}" style="--h:${col(k)}"><b>${ST[k].short}</b><small>${ST[k].mood}</small></button>`).join('')}</div><p class="small" style="opacity:.7;margin:14px 0 10px">swipe the picture: ↕ stations · ← coming up · hold for a surprise</p><button class="btn pri" data-go-listen style="width:100%">Just play</button>`;
  f.onclick = e => {
    const p = e.target.closest('[data-pick]');
    if (p && p.dataset.pick !== S.ch) setStation(p.dataset.pick);
    if (p || e.target.closest('[data-go-listen]')) { store.set('first', 1); f.classList.remove('on'); listen() }
  };
  return true;
}

/* ================= start ================= */
if (TG) { try { TG.ready(); TG.disableVerticalSwipes && TG.disableVerticalSwipes(); TG.BackButton.onClick(() => { if (BLD.close()) return; if ($('.info.on')) closeInfo(); else if ($('.sheet.on')) closeSheet(); else closeMap() }) } catch (e) { } }
document.body.dataset.t = store.get('theme2', '').replace('blue', 'signal');
/* inside the home page and nothing chosen yet: as light or dark as the page around it */
if (/[?&]embed/.test(location.search) && store.get('theme2', null) === null) try { const p = parent.document.documentElement.dataset.theme; document.body.dataset.t = (p ? p === 'light' : matchMedia('(prefers-color-scheme: light)').matches) ? 'paper' : '' } catch (e) { }
wear(); ppIcon(); viewLabel(); size(); requestAnimationFrame(frame); if (S.air) PL.airReady(); else PL.warm(); airByDesk();
const EMBED = /[?&]embed/.test(location.search); app.classList.toggle('embed', EMBED);   /* the first screen of the site's home page */
/* the small stations' rooms and buildings (250 KB of drawing) come after the page stands; until then a place shows the ride only */
addEventListener('load', () => setTimeout(() => { const v = (document.querySelector('script[src*="app.js"]').src.match(/\?.*/) || [''])[0]; for (const n of ['', '_out', '_fresh', '_global', '_club', '_cellar', '_tube', '_clock', '_taste']) { const e = document.createElement('script'); e.async = false; e.src = 'rrsites' + n + '.js' + v; document.body.appendChild(e) } }, 900));
poll().then(() => { const room = !EMBED && ROOMS.start(); return MY.start(room) || room || EMBED || firstRun() }); setInterval(poll, 10000);
/* a link to a station (#clock), and the stop cards of the home page around the embedded app */
const goHash = () => { const k = location.hash.slice(1); if (k === 'dutyfree') { setTimeout(() => DUTY.open(), 300); return } if (ST[k]) S.ch ? go(k) : store.set('ch', k) }; goHash(); addEventListener('hashchange', goHash);
addEventListener('message', e => { if (e.origin !== location.origin || !e.data) return;
  if (ST[e.data.rrgo]) go(e.data.rrgo);
  if ('rrlight' in e.data) { document.body.dataset.t = e.data.rrlight ? 'paper' : ''; store.set('theme2', theme()); paint() } });
document.fonts && document.fonts.ready.then(() => { cover.id = null; POST.id = null; if (S.ch) showTrack(true) });
