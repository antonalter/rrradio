/* rrradio feed · 09.12.2026
   The swipe version of the city: one record at a time, from its hook. Up = next, down = back, right = keep, left = not it,
   double tap = keep and stay, tap = pause. A small taste model on the phone learns from keeps, skips and listening time,
   and every sixth record opens new ground: a station you have heard least. Likes live on the device; Spotify likes come in
   by pasting links (no login), and go out to Spotify (links to paste) or YouTube (a playlist link) or as a file. */
'use strict';
const API = 'https://rrradio-radio.rrradio.workers.dev';
const ST = {
  fresh: { name: 'Arrivals Hall', short: 'Arrivals', c: '#3cc8ff' }, clock: { name: 'State Library', short: 'Library', c: '#34d98a' },
  global: { name: 'Global Groove Center', short: 'GGC', c: '#ffb12b' }, club: { name: 'Dance Union Square', short: 'Union Sq', c: '#ff4fa6' },
  cellar: { name: 'Haunted Powerhouse', short: 'Powerhouse', c: '#a98bff' }, tube: { name: 'Lakefield', short: 'Lakefield', c: '#6f8dff' },
  taste: { name: 'Deepot', short: 'Deepot', c: '#e0673c' }
};
const LINE = ['fresh', 'clock', 'global', 'club', 'cellar', 'tube', 'taste'];
const EMB = {
  fresh: 'M12 12 L1 3 M12 12 L1 21 M12 12 L23 3 M12 12 L23 21 M12 12 L6 1 M12 12 L18 1 M12 12 L6 23 M12 12 L18 23 M14.2 12 A2.2 2.2 0 1 1 9.8 12 A2.2 2.2 0 1 1 14.2 12',
  clock: 'M2.5 9 L12 3 L21.5 9 Z M5 9 V19 M9.7 9 V19 M14.3 9 V19 M19 9 V19 M3 19.5 H21 M1.5 22 H22.5',
  global: 'M21 12 A9 9 0 1 1 3 12 A9 9 0 1 1 21 12 M12 3 A4 9 0 0 0 12 21 A4 9 0 0 0 12 3 M3 12 H21 M4.6 7.5 H19.4 M4.6 16.5 H19.4',
  club: 'M3 3 H21 V21 H3 Z M12 3 V9 M12 15 V21 M3 12 H9 M15 12 H21 M15 12 A3 3 0 1 1 9 12 A3 3 0 1 1 15 12',
  cellar: 'M6 22 Q10.5 12 7 2 M18 22 Q13.5 12 17 2 M7 2 H17 M6 22 H18 M7 2 L18 22 M17 2 L6 22 M8.9 7 H15.1 M8.9 17 H15.1 M20 6 L22.5 9.5 H20.5 L23 13',
  tube: 'M15.5 7 A3.5 3.5 0 1 1 8.5 7 A3.5 3.5 0 1 1 15.5 7 M1 13 H23 M8.5 16 H15.5 M9.8 18.6 H14.2 M11 21 H13 M3 16 H6 M18 16 H21',
  taste: 'M3 22 V11 A9 9 0 0 1 21 11 V22 M6.5 22 V11.5 A5.5 5.5 0 0 1 17.5 11.5 V22 M10.5 22 L11.6 14 M13.5 22 L12.4 14 M9 22 H15 M10 19 H14 M1 22 H23'
};
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const store = {
  get(k, d) { try { const v = localStorage.getItem('rr-feed-' + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } },
  set(k, v) { try { localStorage.setItem('rr-feed-' + k, JSON.stringify(v)) } catch (e) { } }
};
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const nm = s => String(s || '').toLowerCase().replace(/[([].*?[)\]]/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const first = a => String(a || '').split(/,\s|\s&\s|\sfeat\.?\s|\sx\s/i)[0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const emb = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${EMB[k]}"/></svg>`;
const root = $('#feed'), deckEl = $('.deck');
/* 6.20: every network call has a deadline, so a slow worker never freezes the queue */
const tfetch = (u, o = {}, ms = 7000) => fetch(u, Object.assign({}, o, AbortSignal.timeout ? { signal: AbortSignal.timeout(ms) } : {}));

/* ================= state ================= */
const F = {
  cat: [], by: {}, deck: [], i: -1, filter: store.get('filter', null), on: false, started: false,
  w: store.get('w', { st: {}, ar: {} }), likes: store.get('likes', []), nope: store.get('nope', {}), seen: store.get('seen', {}),
  sp: store.get('sp', {}), n: store.get('n', 0), owner: /owner/.test(location.hash), q: [], qf: null, busy: false, ev: []
};
const liked = t => F.likes.some(l => (t.id && l.id === t.id) || (nm(l.a) === nm(t.a) && nm(l.t) === nm(t.t)));
const save = () => { store.set('w', F.w); store.set('likes', F.likes); store.set('nope', F.nope); store.set('sp', F.sp); store.set('n', F.n) };

/* ================= catalogue ================= */
async function load(tries = 3) {
  for (let i = 0; i < tries; i++) {
    if (await loadOnce()) return true;
    if (i < tries - 1) await new Promise(r => setTimeout(r, 1200 * (i + 1)));
  }
  toast('The radio is resting. Try again in a minute.'); return false;
}
async function loadOnce() {
  try {
    const d = await tfetch(API + '/api/tracks', {}, 12000).then(r => { if (!r.ok) throw r.status; return r.json() });
    if (!d || !Array.isArray(d.tracks) || !d.tracks.length) return false;
    /* Deepot is the supporters' depth: tracks that live only there stay out of the free feed */
    F.cat = d.tracks.filter(t => t.st.some(s => s !== 'taste') || F.owner);
    F.cat.forEach(t => F.by[t.id] = t);
    return true;
  } catch (e) { return false }
}
const hook = t => { const d = t.d || 0; return d > 100 ? Math.round(clamp(d * .3, 25, d - 60)) : 0 };
const sts = t => t.st.filter(s => s !== 'taste').length ? t.st.filter(s => s !== 'taste') : t.st;
function mainSt(t) {
  if (F.filter && t.st.includes(F.filter)) return F.filter;
  return sts(t).slice().sort((a, b) => (F.w.st[b] || 0) - (F.w.st[a] || 0))[0] || 'club';
}

/* ================= taste: learns in minutes ================= */
function learn(t, kind, sec) {
  const add = (o, k, v) => { o[k] = clamp((o[k] || 0) + v, -4, 4) };
  let va = 0, vs = 0;
  if (kind === 'keep') { va = 1.2; vs = .45 } else if (kind === 'nope') { va = -1.4; vs = -.35 } else if (kind === 'unkeep') { va = -1; vs = -.3 }
  else if (kind === 'end') { va = .5; vs = .15 }
  else if (kind === 'skip') { if (sec < 6) { va = -.35; vs = -.12 } else if (sec < 20) { va = -.1; vs = -.03 } else if (sec >= 40) { va = .35; vs = .12 } else { va = .1; vs = .04 } }
  const nw = F.w.ar[nm(first(t.a))] == null && !F.sp[nm(first(t.a))];
  { const e = F.deck.find(x => x.t === t); F.ev.push({ id: t.id, k: kind, sec: Math.round(sec || 0), nw, src: (e && e.src) || '' }); if (F.ev.length >= 5) flushEv() }
  add(F.w.ar, nm(first(t.a)), va); const S = sts(t); S.forEach(s => add(F.w.st, s, vs * 1.5 / S.length));
  const L = store.get('sig', []); L.push({ at: Date.now(), id: t.id, a: t.a, t: t.t, k: kind, sec: Math.round(sec || 0) }); store.set('sig', L.slice(-600));
  save();
}
/* ================= the recommendation core: the server ranks, the phone plays ================= */
function state(n) {
  return { n, st: F.filter, owner: F.owner, w: F.w, sp: F.sp, nope: Object.keys(F.nope),
    seen: Object.keys(F.seen).slice(-400), deck: F.deck.map(e => e.t.id).concat(F.q.map(x => x.id)),
    likes: F.likes.slice(0, 200).map(l => l.a), liked_ids: F.likes.map(l => l.id).filter(Boolean), recent: F.deck.slice(-12).map(e => e.t.a) };
}
async function refill() {
  if (F.busy || F.q.length >= 4 || !F.cat.length) return; F.busy = true; const qf = F.filter;
  try {
    const r = await tfetch(API + '/api/next', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(state(8)) }).then(r => r.json());
    if (qf === F.filter) { F.qf = qf; (r.items || []).forEach(x => { if (F.by[x.id]) F.q.push(x) }) }
  } catch (e) { }
  F.busy = false;
}
function flushEv() {
  if (!F.ev.length) return; const body = JSON.stringify({ ev: F.ev.splice(0) });
  try { navigator.sendBeacon ? navigator.sendBeacon(API + '/api/ev', new Blob([body], { type: 'text/plain' })) : fetch(API + '/api/ev', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body }) } catch (e) { }
}
addEventListener('pagehide', flushEv);
function pick() {
  const inD = new Set(F.deck.map(e => e.t.id));
  while (F.q.length && F.qf === F.filter) {
    const x = F.q.shift(), t = F.by[x.id];
    if (!t || inD.has(t.id) || F.nope[t.id] || (F.filter && !t.st.includes(F.filter))) continue;
    F.n++; store.set('n', F.n); setTimeout(refill, 0);
    return { t, k: ST[x.k] ? x.k : mainSt(t), why: x.why || '', at: hook(t), src: 'api' };
  }
  setTimeout(refill, 0);
  const e = pickLocal(); e.src = 'local'; return e;
}
function pickLocal() {
  const recent = F.deck.slice(-10).map(e => nm(first(e.t.a))), inDeck = new Set(F.deck.map(e => e.t.id));
  let pool = F.cat.filter(t => !inDeck.has(t.id) && !F.nope[t.id] && (!F.filter || t.st.includes(F.filter)));
  const fresh = pool.filter(t => !F.seen[t.id]); if (fresh.length > 4) pool = fresh;
  if (!pool.length) pool = F.cat.filter(t => !inDeck.has(t.id));
  if (!pool.length) pool = F.cat.slice();   /* 6.20: a tiny catalogue or a strict station never leaves the deck empty */
  F.n++; store.set('n', F.n);
  /* new ground: every sixth record on "For you" comes from the station you have heard least (and haven't rejected) */
  if (!F.filter && F.n > 4 && F.n % 6 === 0) {
    const exp = {}; F.deck.forEach(e => sts(e.t).forEach(s => exp[s] = (exp[s] || 0) + 1));
    const cand = LINE.filter(s => s !== 'taste' && (F.w.st[s] || 0) > -1.5).sort((a, b) => (exp[a] || 0) - (exp[b] || 0));
    for (const s of cand) {
      const p = pool.filter(t => t.st.includes(s) && !recent.includes(nm(first(t.a))));
      if (p.length) { const t = p[Math.random() * p.length | 0]; return { t, k: s, why: 'new ground', at: hook(t) } }
    }
  }
  let best = pool[0], bs = -1e9;
  for (const t of pool) {
    const a = nm(first(t.a)), S = sts(t); let s = 0;
    S.forEach(x => s += (F.w.st[x] || 0) / S.length * 1.2);
    s += (F.w.ar[a] || 0) * 1.5 + Math.min(2, (F.sp[a] || 0) * .7);
    if (recent.includes(a)) s -= 3;
    /* fresh on air: tracks the autopilot and the waves brought in the last two weeks lean forward, the owner's most of all
       ("what I should have heard but haven't yet"); his own likes step back so they are not on heavy rotation for him */
    const age = t.ad ? (Date.now() / 1e3 - t.ad) / 864e2 : 99;
    if (age < 14 && !F.seen[t.id]) s += (F.owner ? 3.2 : 1.1) * (1 - age / 14);
    if (F.owner && liked(t)) s -= 2.5;
    s += Math.random() * 1.1;
    if (s > bs) { bs = s; best = t }
  }
  const a = nm(first(best.a)), k = mainSt(best); let why = '';
  const ag = best.ad ? (Date.now() / 1e3 - best.ad) / 864e2 : 99;
  if (ag < 14 && !F.seen[best.id]) why = 'new on air'; else if ((F.w.ar[a] || 0) > .6) why = 'you kept ' + first(best.a); else if (F.sp[a]) why = 'from your Spotify'; else if ((F.w.st[k] || 0) > .8) why = 'your ' + ST[k].short;
  return { t: best, k, why, at: hook(best) };
}

/* ================= sound: official players only (players.js) =================
   The record plays in the service's own player: YouTube on the cover, or the listener's own Apple Music. Nothing is streamed from our server. */
const PL = window.RRPlay; const SPEC = new Float32Array(32);
let loadSeq = 0;
PL.on('ended', () => { const e = F.deck[F.i]; if (e && e.played) go(1, 'end') });
PL.on('needtap', () => toast('Tap the record once to turn the sound on'));
PL.on('state', s => { if (s === 'playing') { F.on = true; root.classList.remove('paused') } else if (s === 'paused') { F.on = false; root.classList.add('paused') } });
PL.on('error', x => {
  if (x.code === 'fallback') { toast(PL.names[x.svc] + ' is not ready here, playing through YouTube'); return }
  /* not on the service, or its owner does not allow embedding: move on quietly */
  const e = F.deck[F.i]; if (e && !e.err) { e.err = 1; e.judged = true; setTimeout(() => { if (F.deck[F.i] === e) go(1, 'gone') }, 400) }
});
async function playNow() {
  const e = F.deck[F.i]; if (!e) return; const t = e.t, my = ++loadSeq;
  PL.follow(e.el && e.el.querySelector('.cv'));
  const at = PL.kind === 'apple' ? 0 : e.at;   /* Apple's terms ask for full songs: no jump to the hook there */
  const ok = await PL.load(t, e.played ? 0 : at, true); if (my !== loadSeq || !ok) return;
  e.played = true; e.t0 = at;
  F.seen[t.id] = 1; store.set('seen', F.seen);
  if (VIS && t.c) VIS.cover(`${API}/api/cover/${t.id}`);
  $('.prog').style.setProperty('--hook', (t.d ? at / t.d * 100 : 0) + '%');
  media(e);
}
function pause(v) {
  if (v == null) v = !PL.paused();
  if (v) { PL.pause(); F.on = false; root.classList.add('paused') } else { PL.play(); F.on = true; root.classList.remove('paused') }
}
function media(e) {
  if (!('mediaSession' in navigator)) return;
  try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: e.t.t, artist: e.t.a, album: 'rrradio · ' + ST[e.k].name, artwork: e.t.c ? [{ src: `${API}/api/cover/${e.t.id}`, sizes: '512x512' }] : [] });
    navigator.mediaSession.setActionHandler('nexttrack', () => go(1));
    navigator.mediaSession.setActionHandler('previoustrack', () => go(-1));
  } catch (x) { }
}

/* ================= the deck ================= */
function cardEl(e) {
  const t = e.t, k = e.k, d = document.createElement('div'); d.className = 'card'; d.style.setProperty('--c', ST[k].c);
  d.innerHTML = `<div class="cv"><div class="ph">${emb(k)}</div>${t.c ? '<img alt="">' : ''}</div>
   <div class="meta"><div class="stn"><i></i><span>${esc(ST[k].name)}</span>${e.why ? `<em>· ${esc(e.why)}</em>` : ''}</div><h2>${esc(t.t)}</h2><p>${esc(t.a)}</p></div>`;
  const im = d.querySelector('img'); if (im) { im.onload = () => im.classList.add('ok'); im.src = `${API}/api/cover/${t.id}` }
  return d;
}
function render(dy = 0, drag = false) {
  const H = root.clientHeight;
  F.deck.forEach((e, j) => {
    const o = j - F.i;
    if (Math.abs(o) > 1) { if (e.el) { e.el.remove(); e.el = null } return }
    if (!e.el) { e.el = cardEl(e); e.el.style.transform = `translateY(${o * H}px)`; deckEl.appendChild(e.el); e.el.getBoundingClientRect() }
    e.el.classList.toggle('drag', drag); e.el.classList.toggle('now', o === 0);
    e.el.style.transform = `translateY(${o * H + dy}px)`; e.el.style.opacity = o === 0 ? 1 : .55;
  });
  chrome();
}
function chrome() {
  const e = F.deck[F.i]; if (!e) return; const n = F.deck[F.i + 1];
  $('.rail .keep').classList.toggle('on', liked(e.t));
  $('.nextup').innerHTML = n ? `<svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg>next <b>${esc(n.t.a)} — ${esc(n.t.t)}</b>` : '';
  $$('.line button[data-st]').forEach(b => { b.classList.toggle('cur', b.dataset.st === e.k); b.style.setProperty('--c', ST[b.dataset.st].c) });
  document.documentElement.style.setProperty('--acc', ST[e.k].c);
}
function go(dir, why) {
  if (!F.deck.length) return;
  const e = F.deck[F.i];
  if (dir < 0 && F.i <= 0) { render(); return }
  if (e && dir > 0 && !e.judged) learn(e.t, why === 'end' ? 'end' : 'skip', Math.max(0, PL.time() - (e.t0 || 0)));
  if (e) e.judged = e.judged || dir > 0;
  F.i += dir;
  if (!F.deck[F.i]) F.deck.push(pick());
  if (!F.deck[F.i + 1]) F.deck.push(pick());
  render(); playNow();
}
function keep(stay) {
  const e = F.deck[F.i]; if (!e) return;
  if (liked(e.t)) { if (stay) { burst(); return } }
  else {
    const t = e.t; F.likes.unshift({ id: t.id, a: t.a, t: t.t, st: e.k, yt: t.yt || '', src: 'feed', ts: Date.now() });
    learn(t, 'keep'); e.judged = true; $('.likes').classList.remove('pulse'); void $('.likes').offsetWidth; $('.likes').classList.add('pulse'); counts();
  }
  if (stay) { burst(); chrome(); return }
  fly(1);
}
function unkeep() { const e = F.deck[F.i]; if (!e) return; F.likes = F.likes.filter(l => !(l.id === e.t.id || (nm(l.a) === nm(e.t.a) && nm(l.t) === nm(e.t.t)))); learn(e.t, 'unkeep'); counts(); chrome() }
function nope() { const e = F.deck[F.i]; if (!e) return; F.nope[e.t.id] = 1; learn(e.t, 'nope'); e.judged = true; fly(-1) }
function fly(side) {
  const e = F.deck[F.i]; if (!e || !e.el) return go(1);
  const el = e.el; el.classList.remove('drag'); el.style.transition = 'transform .38s cubic-bezier(.5,0,.8,.4),opacity .38s';
  el.style.transform = `translate(${side * 120}%, -4%) rotate(${side * 16}deg)`; el.style.opacity = 0;
  stamps(0); e.el = null; setTimeout(() => el.remove(), 420);
  go(1, side > 0 ? 'keep' : 'nope');
}
function burst() { const b = $('.burst'); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go') }
function stamps(dx) { $('.stamp.keep').style.opacity = clamp(dx / 110, 0, 1); $('.stamp.nope').style.opacity = clamp(-dx / 110, 0, 1) }
function counts() { $('.likes b').textContent = F.likes.length; save() }

/* ================= gestures: swipe, tap, double tap, wheel, keys ================= */
let P = null, lastTap = 0, tapT = 0, wheelLock = 0, wheelAcc = 0;
root.addEventListener('pointerdown', ev => {
  if (ev.target.closest('button,a,.sheet,.start,textarea')) return;
  P = { x: ev.clientX, y: ev.clientY, t: performance.now(), ax: null };
});
root.addEventListener('pointermove', ev => {
  if (!P) return; const dx = ev.clientX - P.x, dy = ev.clientY - P.y;
  if (!P.ax && Math.hypot(dx, dy) > 9) P.ax = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x';
  const e = F.deck[F.i]; if (!e || !e.el) return;
  if (P.ax === 'y') render(F.i === 0 && dy > 0 ? dy * .25 : dy, true);
  else if (P.ax === 'x') { e.el.classList.add('drag'); e.el.style.transform = `translate(${dx}px, ${dy * .15}px) rotate(${dx / 22}deg)`; stamps(dx) }
});
const up = ev => {
  if (!P) return; const dx = ev.clientX - P.x, dy = ev.clientY - P.y, dt = performance.now() - P.t, H = root.clientHeight, W = Math.min(root.clientWidth, deckEl.clientWidth), ax = P.ax; P = null;
  if (ax === 'y') { if (dy < -H * .14 || (dy < -40 && dt < 260)) go(1); else if (dy > H * .14 || (dy > 40 && dt < 260)) go(-1); else render() }
  else if (ax === 'x') { if (dx > W * .26 || (dx > 50 && dt < 240)) keep(false); else if (dx < -W * .26 || (dx < -50 && dt < 240)) nope(); else { stamps(0); render() } }
  else if (dt < 300) {
    const now = performance.now();
    if (now - lastTap < 300) { clearTimeout(tapT); lastTap = 0; keep(true) }
    else { lastTap = now; tapT = setTimeout(() => pause(), 300) }
  }
};
root.addEventListener('pointerup', up); root.addEventListener('pointercancel', () => { P = null; stamps(0); render() });
root.addEventListener('wheel', ev => {
  if (ev.target.closest('.sheet') || !F.started) return; ev.preventDefault();
  if (performance.now() < wheelLock) return; wheelAcc += ev.deltaY;
  if (Math.abs(wheelAcc) > 60) { go(wheelAcc > 0 ? 1 : -1); wheelAcc = 0; wheelLock = performance.now() + 650 }
}, { passive: false });
addEventListener('keydown', ev => {
  if (ev.target.closest && ev.target.closest('textarea,input') || !F.started) return;
  const k = ev.key;
  if (k === 'ArrowDown' || k === 'j') go(1); else if (k === 'ArrowUp' || k === 'k') go(-1);
  else if (k === 'ArrowRight' || k === 'l') keep(false); else if (k === 'ArrowLeft' || k === 'x') nope();
  else if (k === ' ') { ev.preventDefault(); pause() } else if (k === 'Escape') sheet(false); else return;
});
$('.prog').addEventListener('click', ev => { const r = ev.currentTarget.getBoundingClientRect(), d = PL.dur(); if (d) PL.seek(clamp((ev.clientX - r.left) / r.width, 0, .99) * d) });

/* ================= buttons ================= */
const ACT = {
  keep: () => { const e = F.deck[F.i]; if (e && liked(e.t)) unkeep(); else keep(true) },
  nope, full: () => { PL.seek(0); pause(false); toast('From the start') },
  out: () => { const e = F.deck[F.i]; if (!e) return; const q = encodeURIComponent(e.t.a + ' ' + e.t.t); sheetOut(e.t, q) },
  likes: () => sheetLikes(), close: () => sheet(false),
  imp: () => importSp($('.sc textarea').value), toSp: exportSp, toYt: exportYt, dl: exportFile,
  rm: b => { F.likes.splice(+b.dataset.i, 1); counts(); sheetLikes() },
  go: () => begin(), via
};
document.addEventListener('click', ev => { const b = ev.target.closest('[data-act]'); if (!b) return; ev.preventDefault(); ACT[b.dataset.act] && ACT[b.dataset.act](b) });

/* the line: For you, or one station */
function line() {
  $('.line').innerHTML = `<button class="for${F.filter ? '' : ' on'}" data-f="">For you</button>` +
    LINE.map(k => `<button data-st="${k}" class="${F.filter === k ? 'on' : ''}" aria-label="${ST[k].name}" style="--c:${ST[k].c}"><i></i><span>${ST[k].short}</span></button>`).join('');
  $$('.line button').forEach(b => b.onclick = () => {
    const k = b.dataset.st || null;
    if (k === 'taste' && !F.owner) { toast('Deepot opens for supporters · the depth under the city'); return }
    F.filter = F.filter === k ? null : k; store.set('filter', F.filter); F.q = []; line();
    toast(F.filter ? ST[F.filter].name : 'For you · the whole city, learning you');
    F.deck = F.deck.slice(0, F.i + 1); F.deck.push(pick()); go(1);
  });
}

/* ================= sheets ================= */
function sheet(html) {
  const s = $('.sheet'); if (html === false) { s.classList.remove('on'); return }
  s.querySelector('.sc').innerHTML = html; s.classList.add('on');
}
function sheetOut(t, q) {
  sheet(`<h3>${esc(t.t)}</h3><p>${esc(t.a)}</p>
   <a class="bt" target="_blank" rel="noopener" href="https://open.spotify.com/${t.sp ? 'track/' + t.sp : 'search/' + q}">Open in Spotify</a>
   <a class="bt" target="_blank" rel="noopener" href="https://music.apple.com/search?term=${q}">Open in Apple Music</a>
   <a class="bt" target="_blank" rel="noopener" href="${t.yt ? 'https://www.youtube.com/watch?v=' + t.yt : 'https://www.youtube.com/results?search_query=' + q}">Open on YouTube</a>`);
}
/* where the sound comes from: YouTube, or the listener's own Apple Music. Both free: see the terms in players.js */
function viaHtml() {
  const L = PL.services(); PL.prepare();
  return `<h4>Plays through</h4>${L.length > 1 ? `<div class="via">${L.map(k => `<button class="bt${PL.kind === k ? ' pri' : ''}" data-act="via" data-k="${k}">${PL.names[k]}</button>`).join('')}</div>` : ''}
   <p class="small">${PL.kind === 'yt' ? 'The record plays in YouTube’s own player, on the cover.' : 'Your own Apple Music plays it, from the first second. It needs your subscription there.'} To hear it in Spotify${L.length > 1 ? '' : ' or Apple Music'}, press “open” next to the record.</p>`;
}
async function via(b) {
  const k = b.dataset.k;
  if (k !== 'yt' && PL.embedded()) { toast('Open rrradio in your browser to connect ' + PL.names[k]); return }
  if (k !== 'yt' && !PL.ready(k)) {
    try { await PL.connect(k) } catch (e) { toast(e.message === 'apple-not-set-up' ? PL.names[k] + ' is not switched on yet' : 'Could not sign in to ' + PL.names[k]); return }
  }
  PL.use(k); sheetLikes(); if (F.started) { const e = F.deck[F.i]; if (e) { e.played = false; playNow() } }
}
function sheetLikes() {
  const L = F.likes, sp = L.filter(l => l.sp).length;
  sheet(`<h3>Your likes · ${L.length}</h3>
   <p class="small">They live on this device. No account, no email, nothing to sign.</p>
   ${viaHtml()}
   <h4>Bring your Spotify likes</h4>
   <ol><li>On a computer, open Spotify → <b>Liked Songs</b>.</li><li>Click one song, press <b>⌘A</b> then <b>⌘C</b> (Ctrl+A, Ctrl+C on Windows).</li><li>Paste here and press the button.</li></ol>
   <p class="small">On a phone: add your likes to a playlist → Share → Copy link, and paste the link (the first 100 songs come in).</p>
   <textarea placeholder="https://open.spotify.com/track/…  or a playlist link" spellcheck="false"></textarea>
   <button class="bt pri" data-act="imp">Bring them in</button>
   ${F.owner ? `<p class="small">Owner: <input class="okey" type="password" placeholder="admin key, once" style="background:var(--bg);color:var(--fg);border:1px solid var(--hair);border-radius:8px;padding:6px"> — Spotify likes also go into the core (wanted + curated).</p>` : ''}
   <div class="stat sin"></div>
   ${F.owner ? `<h4>Stations · last 14 days</h4><div class="small met">Enter the key above to see how each station lands.</div>` : ''}
   <h4>Take them with you</h4>
   <button class="bt" data-act="toSp">Spotify</button><button class="bt" data-act="toYt">YouTube playlist</button><button class="bt" data-act="dl">Download list</button>
   <div class="stat sout"></div>
   <h4>Kept${sp ? ` · ${sp} from Spotify` : ''}</h4>
   <ul class="lst">${L.slice(0, 400).map((l, i) => `<li style="--c:${(ST[l.st] || {}).c || '#8e8b86'}"><i></i><div>${esc(l.t)} <small>· ${esc(l.a)}</small></div><button data-act="rm" data-i="${i}" aria-label="Remove">×</button></li>`).join('') || '<li><div class="small">Swipe right or double tap a record to keep it.</div></li>'}</ul>
   ${L.length > 400 ? `<p class="small">…and ${L.length - 400} more in the list file.</p>` : ''}`);
  const k = $('.okey'); if (k) { k.value = store.get('okey', ''); k.onchange = () => { store.set('okey', k.value.trim()); metrics() } }
  metrics();
}
/* owner only: how each station lands with listeners — completion, early skips, keeps, and whether new artists are accepted */
async function metrics() {
  const el = $('.met'), key = store.get('okey', ''); if (!el || !key) return;
  try {
    const m = await fetch(API + '/api/admin/metrics', { headers: { 'X-Key': key } }).then(r => { if (!r.ok) throw 0; return r.json() });
    const p = v => v == null ? '·' : v + '%';
    el.innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:12px"><tr style="opacity:.6"><td></td><td>tracks</td><td>plays</td><td>done</td><td>skip&lt;6s</td><td>keep</td><td>new ok</td></tr>` +
      LINE.filter(s => m.stations[s]).map(s => { const x = m.stations[s]; return `<tr><td style="color:${ST[s].c}">${ST[s].short}</td><td>${x.tracks}</td><td>${x.events}</td><td>${p(x['completion%'])}</td><td>${p(x['early_skip%'])}</td><td>${p(x['keep%'])}</td><td>${p(x['discovery_accept%'])}</td></tr>` }).join('') +
      `</table><p class="small">Autopilot brought ${m.autopilot_added} tracks · neighbours known for ${m.neighbours.resolved} of ${m.neighbours.artists} artists.</p>`;
  } catch (e) { el.textContent = 'The key was not accepted.' }
}
const post = (p, body, hdr) => fetch(API + p, { method: 'POST', body: JSON.stringify(body), headers: hdr || {} }).then(r => { if (!r.ok) throw new Error(r.status); return r.json() });
async function importSp(text) {
  const st = $('.sin'), refs = [...String(text || '').matchAll(/(track|playlist|album)[/:]([A-Za-z0-9]{22})/g)];
  if (!refs.length) { st.textContent = 'No Spotify links found in what you pasted.'; return }
  const tracks = [...new Set(refs.filter(r => r[1] === 'track').map(r => r[2]))], lists = refs.filter(r => r[1] !== 'track').map(r => `https://open.spotify.com/${r[1]}/${r[2]}`);
  const batches = lists.slice(0, 6).concat([]); for (let i = 0; i < tracks.length; i += 100) batches.push(tracks.slice(i, i + 100).map(x => 'spotify:track:' + x).join(' '));
  const got = new Map(); let done = 0;
  for (const b of batches) {
    for (let tries = 0; tries < 4; tries++) {
      st.textContent = `Looking up… ${got.size} songs`;
      try { const r = await post('/api/spotify', { text: b }); r.items.forEach(it => got.set(it.sp, it)); if (!r.left) break } catch (e) { await new Promise(r => setTimeout(r, 1500)) }
    }
    done++;
  }
  let added = 0;
  for (const it of got.values()) {
    const a1 = first(it.a); F.sp[nm(a1)] = (F.sp[nm(a1)] || 0) + 1;
    if (it.st) F.w.st[it.st] = clamp((F.w.st[it.st] || 0) + .04, -4, 4);
    if (!F.likes.some(l => l.sp === it.sp || (nm(l.a) === nm(it.a) && nm(l.t) === nm(it.t)))) { F.likes.push({ id: it.lib || '', a: it.a, t: it.t, sp: it.sp, st: it.st || '', src: 'spotify', ts: Date.now() }); added++ }
  }
  counts();
  let core = '';
  const key = store.get('okey', '');
  if (F.owner && key && got.size) {
    try { const r = await post('/api/admin/core', { items: [...got.values()] }, { 'X-Key': key }); core = ` Core: ${r.liked} curated, ${r.added} added to the wanted list.` } catch (e) { core = ' Core: the key was not accepted.' }
  }
  const inLib = [...got.values()].filter(x => x.lib).length;
  sheetLikes(); $('.sin').textContent = `${got.size} songs found, ${added} new in your likes, ${inLib} already on rrradio. The feed now leans toward them.${core}`;
  F.deck = F.deck.slice(0, F.i + 1); F.deck.push(pick()); render();
}
function exportSp() {
  const L = F.likes, links = L.filter(l => l.sp).map(l => 'https://open.spotify.com/track/' + l.sp), rest = L.length - links.length;
  const done = () => { $('.sout').innerHTML = `${links.length ? `Copied ${links.length} Spotify links. In Spotify on a computer: New playlist → click inside it → <b>⌘V</b>.` : ''} ${rest ? `${rest} songs found here have no Spotify link: <a href="#" data-act="dl">download the list</a> and drop it into a free importer such as tunemymusic.com (it reads the file; nothing goes through us).` : ''}` };
  if (!links.length) return done();
  (navigator.clipboard ? navigator.clipboard.writeText(links.join('\n')) : Promise.reject()).then(done, () => { const ta = document.createElement('textarea'); ta.value = links.join('\n'); document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done() });
}
async function exportYt() {
  const st = $('.sout'), L = F.likes; if (!L.length) { st.textContent = 'Keep something first.'; return }
  L.forEach(l => { if (!l.yt && l.id && F.by[l.id] && F.by[l.id].yt) l.yt = F.by[l.id].yt });
  const miss = L.filter(l => !l.yt).slice(0, 400);
  for (let i = 0; i < miss.length; i += 40) {
    st.textContent = `Finding videos… ${i}/${miss.length}`;
    try { const r = await post('/api/links', { items: miss.slice(i, i + 40).map(l => ({ a: first(l.a), t: l.t })) }); r.yt.forEach((v, j) => { if (v) miss[i + j].yt = v }) } catch (e) { break }
  }
  save();
  const ids = L.map(l => l.yt).filter(Boolean), parts = [];
  for (let i = 0; i < ids.length; i += 50) parts.push(ids.slice(i, i + 50));
  st.innerHTML = parts.map((p, i) => `<a class="bt${i ? '' : ' pri'}" target="_blank" rel="noopener" href="https://www.youtube.com/watch_videos?video_ids=${p.join(',')}">YouTube · part ${i + 1} (${p.length})</a>`).join('') +
    `<p class="small">Each opens as a playlist; press Save on YouTube to keep it.</p>`;
}
function exportFile() {
  const q = s => '"' + String(s || '').replace(/"/g, '""') + '"';
  const csv = 'Artist,Title,Spotify,YouTube\n' + F.likes.map(l => [q(l.a), q(l.t), q(l.sp ? 'https://open.spotify.com/track/' + l.sp : ''), q(l.yt ? 'https://youtu.be/' + l.yt : '')].join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = 'rrradio-likes.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
let toastT = 0; function toast(s) { const t = $('.toast'); t.textContent = s; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200) }

/* ================= visuals: the player's slow fields, under everything ================= */
const VIS = typeof RRVis === 'function' ? new RRVis() : null;
let bass = 0, fl = 0, lastV = 0;
function frame(now) {
  requestAnimationFrame(frame);
  if (now - lastV < 33) return; lastV = now;
  const en = PL.energy(now), e = F.deck[F.i];
  bass = bass * .6 + en.bass * .4; fl = fl * .85 + en.flux * .15; for (let i = 0; i < 32; i++) SPEC[i] = SPEC[i] * .6 + en.spec[i] * .4;
  if (e && !e.el) PL.follow(null); else if (e) PL.follow(e.el.querySelector('.cv'));
  const d = PL.dur(); if (d) $('.prog b').style.width = (PL.time() / d * 100) + '%';
  if (!VIS || !VIS.ok || !e) return;
  const av = (x, y) => { let s = 0; for (let i = x; i < y; i++) s += SPEC[i]; return s / (y - x) };
  const W = root.clientWidth, H = root.clientHeight, v = VIS.draw(now, W, H, e.k, { bass: bass * .8, mid: av(8, 18), high: av(20, 32), flux: fl * .5 }, SPEC, false);
  if (v && !v.isConnected) { v.id = 'vis'; v.setAttribute('aria-hidden', 'true'); $('#vis').replaceWith(v); requestAnimationFrame(() => root.classList.add('on')) }
}

/* ================= start ================= */
function startScreen() {
  const back = F.n > 0;
  $('.start').innerHTML = back
    ? `<h1>rrradio</h1><p>${F.likes.length ? `${F.likes.length} kept. ` : ''}Picking up where you left off.</p><button class="go" data-act="go">Listen</button>`
    : `<h1>Swipe the city</h1><p>Every record starts at its best part. Keep what you love — in two minutes it knows you, and it will still take you somewhere new.</p>
       <div class="g"><div><b>↑</b>next</div><div><b>→</b>keep</div><div><b>←</b>not it</div></div><button class="go" data-act="go">Start listening</button>`;
}
async function begin() {
  if (F.started) return; F.started = true;
  $('.start').classList.add('off');
  if (!F.cat.length && !(await load())) { F.started = false; $('.start').classList.remove('off'); return }
  F.deck.push(pick()); F.deck.push(pick()); F.i = 0; render(); playNow();
}
line(); counts(); startScreen(); load().then(ok => ok && refill()); window.RRPlay.warm();
requestAnimationFrame(frame);
addEventListener('resize', () => render());
