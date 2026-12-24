/* cruise — the live air as a ride. Nobody chooses the record: everybody hears the same one (air.js). Do nothing, and the picture goes from
   place to place by itself, the same for all; touch it, and you look round, step closer, or go through a door to another station.
   The scenes, the train, the walks and the people are the app's own (../app/rrstage.js and what it draws with).   ?at=clock/dome   begin there */
(async () => {
  'use strict';
  const $ = s => document.querySelector(s), q = new URLSearchParams(location.search), P = RRPulse, A = RRAir, PL = RRPlay, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches;
  const NAME = { fresh: 'Arrivals', tube: 'Lakefield', global: 'Global Groove', club: 'Union Sq', clock: 'State Library', cellar: 'Haunted Powerhouse' }, LV = { club: 0, global: 1, clock: 1, tube: 2, cellar: 2, fresh: 3 };
  const LISTS = await fetch('../game/tracks.json').then(r => r.json()), times = RRMe.visit(); await Promise.race([A.start(LISTS), new Promise(r => setTimeout(r, 2500))]);
  RRColor.use(RRColor.THEMES.night); const col = k => RRColor.level(LV[k] == null ? 3 : LV[k]), st = id => id.split('/')[0], cv = $('#scn');
  let main = true, ch = A.main(), micro = A.place(ch), rec = null, on = false, cut = 0, started = false, ride = null, stayed = 0, rows = [], own = false, sounding = '', shown = '', over = '', mine = false, queue = [];
  if (q.get('at') && NAME[st(q.get('at'))]) { micro = q.get('at'); ch = st(micro); main = false; stayed = 1e9 }
  const G = RRStage({ canvas: cv, stage: $('#stage'), name: k => NAME[k] || k, col, lv: k => ['Core', 'Orbit', 'Drift', 'Void'][LV[k]], line: ['fresh', 'tube', 'global', 'club', 'clock', 'cellar', 'taste'], words: () => rec ? [rec.a, rec.t] : ['rrradio'], lite: Math.min(innerWidth, innerHeight) < 600 });

  /* the sleeves on the tunnel wall: a plain printed plate for every record */
  const plates = new Map(), cover = n => { let c = plates.get(n.id); if (c) return c; if (plates.size > 60) plates.clear(); c = document.createElement('canvas'); c.width = c.height = 384; const x = c.getContext('2d'), f = RRColor.now, u = (n.id || 'x').split('').reduce((a, b) => (a * 31 + b.charCodeAt(0)) % 997, 7); x.fillStyle = f.bg2; x.fillRect(0, 0, 384, 384); x.strokeStyle = col(ch); x.lineWidth = 2; for (let j = 0; j < 9; j++) { x.beginPath(); x.arc(192 + (u % 5 - 2) * j * 7, 160 + (u % 3 - 1) * j * 7, 128 - j * 13, 0, 7); x.stroke() } x.fillStyle = f.fg; x.font = '400 25px Geologica, sans-serif'; x.fillText(String(n.t).slice(0, 26), 24, 332, 336); x.fillStyle = f.mut; x.font = '300 21px Geologica, sans-serif'; x.fillText(String(n.a).slice(0, 30), 24, 361, 336); plates.set(n.id, c); return c };

  /* ---------- the sound: the record that is on, from the second it is at ---------- */
  function mineNext(first) { if (rec && !first && rec.from === 'me') RRMe.learn(rec, Math.min(1, (Date.now() / 1e3 - rec.started) / (rec.dur || 200))); while (queue.length < 6) queue.push(RRMe.pick(LISTS, queue[queue.length - 1] || rec)); const n = queue.shift(); queue.push(RRMe.pick(LISTS, queue[queue.length - 1])); n.started = Date.now() / 1e3; rec = n; goto(n.p); sync(true) }
  /* the station says its name between two records, once in 25 minutes, the same for all (../app/rrident.js). YouTube is paused first; the new
     record is then joined where the air is. The small sounds of a way are one at a time and hardly there while a record plays */
  const ID = window.RRIdent; let saying = false, said = 0;
  function voice(n, key, own_) { const slot = ID && on && !mine && was && !was.gap && was.ch === ch && was.id !== n.id ? ID.due(was.started, n.started) : 0; if (!slot || slot === said) return null; said = slot; if (!own_) PL.pause(); ID.hush(); ID.volume = PL.volume() / 100; saying = true; return ID.play(ch, slot).then(() => { saying = false; return on && sounding === key }) }
  /* the server may leave a pause for it: the ended record stays on and carries gap { at, sec, slot }. Then nothing of the next one is lost */
  function breath() { const n = A.now(ch), g = n.gap; if (!g || !was || was.gap || was.ch !== ch || was.id !== n.id) return; was.gap = g; if (!ID || !on || saying || Date.now() / 1e3 - g.at > 6) return; said = g.slot; if (PL.kind !== 'air') PL.pause(); ID.hush(); ID.volume = PL.volume() / 100; saying = true; ID.play(ch, g.slot).then(() => { saying = false }) }
  addEventListener('rr-move', e => { if (!ID || saying || !ID.moves) return; ID.hush(); ID.volume = on && !PL.paused() ? .3 : 1; ID.move(e.detail.step) });
  let quiet = 0, was = null; function sync(force) {
    if (mine && rec.dur && Date.now() / 1e3 - rec.started > rec.dur + 90) return mineNext(); const n = mine ? rec : A.now(ch), key = ch + '|' + n.id; if (!force && (key === (on ? sounding : shown) || key === over)) return; over = ''; shown = key; rec = n; if (started) doors(); P.track(A.feel(ch, n)); rows = [n, ...(mine ? queue.slice(0, 5) : [1, 2, 3, 4, 5].map(i => A.next(ch, i)))]; $('#keep').setAttribute('aria-pressed', RRMe.kept(n)); $('#title').textContent = n.t; $('#by').textContent = `${n.a}${n.y ? `, ${n.y}` : ''}`;
    if (!on) return; sounding = key; if (own && !mine && rec.from === 'core' && rec.src !== 'yt') { const m = { id: n.id, title: n.t, artist: n.a, album: 'rrradio' }; PL.kind === 'air' && PL.st === ch ? PL.airMeta(m) : (PL.st = ch, PL.air(ch, m)); $('#player').hidden = true; voice(n, key, true); was = { ch, id: n.id, started: n.started, gap: n.gap }; return }
    const talk = voice(n, key), roll = () => { if (n.gap) return; if (saying) { ID.hush(); saying = false } $('#player').hidden = false; PL.follow($('#player')); clearTimeout(quiet); quiet = setTimeout(() => { if (on && !PL.showing()) hint('YouTube does not open here, so the ride is silent', 9) }, 12000); PL.load({ id: n.id, a: n.a, t: n.t, yt: n.yt }, Math.max(0, Date.now() / 1e3 - n.started), true); }; was = { ch, id: n.id, started: n.started, gap: n.gap }; if (talk) talk.then(go => go && roll()); else roll();
  }
  function power(x) { on = x; if (!x) cut = Date.now(); if (x) { sync(true); awake() } else { if (ID) { ID.hush(); saying = false } PL.pause(); clearTimeout(quiet); sounding = ''; if (lamp) { lamp.release(); lamp = null } } $('#play').classList.toggle('off', !x); $('#play').setAttribute('aria-label', x ? 'Stop' : 'Listen') }
  let fails = 0, lamp = null, ytst = ''; const awake = () => { if (on && navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(l => { lamp && lamp.release(); lamp = l }).catch(() => {}) }; document.addEventListener('visibilitychange', () => { awake(); if (on && !document.hidden && !saying && PL.kind === 'yt' && ytst === 'paused') sync(true) });   /* a slideshow must not let the phone go dark */
  PL.on('ended', () => { if (mine) return mineNext(); over = sounding; sounding = ''; setTimeout(sync, 300) });   /* over before its time: the next one comes with the clock */ PL.on('needtap', () => hint('Tap the screen once', 9)); PL.on('state', s => { ytst = s; if (s === 'playing') { fails = 0; if (!on) { if (Date.now() - cut > 2500) power(true); else PL.pause() } } else if (s === 'paused' && on && !saying) setTimeout(() => { if (on && !saying && !document.hidden && PL.kind === 'yt' && ytst === 'paused') power(false) }, 900) });   /* a tap on the YouTube screen itself stops and starts the ride too */
  PL.on('error', x => { if (!on || !rec) return; if (x.svc === 'air') { if (x.code !== 'tap') own = false; else hint('Tap Listen once more', 6); sounding = ''; if (x.code === 'tap') power(false); else sync(true); return } if (mine) { if (++fails < 6) mineNext(true); else hint('YouTube does not play these here', 7) } else if (rec.from === 'core') { A.missing(rec); sync(true) } else if (++fails === 1) hint('YouTube does not play this one here. The next comes by itself', 7) });
  PL.on('remote', k => power(k === 'play'));
  /* the owner's key, where the app keeps it: then the sound is the station's own stream, and the picture hears it for real */
  const okey = () => { try { return JSON.parse(localStorage.getItem('rr-feed-okey') || '""') || JSON.parse(localStorage.getItem('rrd_adm') || '{}').key || '' } catch (e) { return '' } }; PL.airKey = okey;
  if (okey()) PL.airReady().then(() => { try { own = !!JSON.parse(localStorage.getItem('rr-play-pass')) } catch (e) { } }); else PL.warm();

  /* ---------- where the picture is ---------- */
  function sign() { const p = RRGrow.place(micro); $('#where').textContent = p ? p.name : NAME[ch]; $('#mood').textContent = NAME[ch]; document.documentElement.style.setProperty('--ring', col(ch)); $('#live').setAttribute('aria-pressed', main && !mine); $('#mine').setAttribute('aria-pressed', mine); $('#next').hidden = $('#keep').hidden = !mine }
  /* for the small sounds of a way (rr-move on window): { step: 'train' | 'walk' | 'arrive' | 'door', from, to, playing } */
  let leg = '', way = ['', '']; const tell = s => { leg = s; dispatchEvent(new CustomEvent('rr-move', { detail: { step: s, from: way[0], to: way[1], playing: on } })) };
  function goto(id) { if (id === micro) return; const k = st(id); if (started) { way = [micro, id]; tell(k === ch ? 'walk' : 'train') } if (k !== ch) { ch = k; ride = k; if (started) mark($('#mark2')) } micro = id; sign(); doors(); sheet(); sync() }
  const visit = (id, forMe) => { if (mine) { rec && RRMe.learn(rec, .3); RRMe.look(id, 60); queue = []; const t = RRMe.pick({ [id]: LISTS[id] }); queue.push(t); mineNext(true); return } if (forMe) { main = main && st(id) === ch; stayed = performance.now() } goto(id); sign() }, home = () => { const was = mine; mine = false; main = true; stayed = 0; const k = A.main(); goto(A.place(k)); sign(); if (was) { sounding = ''; sync(true) } };
  function forYou() { if (mine) return; mine = true; main = false; queue = []; sign(); hint(times > 1 ? `Visit ${times}. It goes where you like it` : 'It learns where you like to stay. Only this browser knows', 7); mineNext(true) }
  /* nobody touches anything: the picture follows the common course */
  function course() { if (!started) return; if (mine) { if (idle < 4) RRMe.look(micro, 1); return sync() } breath(); if (main && A.main() !== ch) return home(); if (performance.now() - stayed > 40000 && !g && G.state().pic === micro) goto(A.place(ch)); sync() }
  setInterval(course, 1000);
  function mark(h) { if (!calm && !h.firstChild) RRINTRO(h) }   /* the name comes out of the dark, ring by ring: at the door, and on the rails to another station */
  let ht = 0; function hint(s, sec) { clearTimeout(ht); const h = $('#hint'); h.textContent = s; h.classList.add('on'); ht = setTimeout(() => h.classList.remove('on'), sec * 1000) }
  function sheet(show) {
    const s = $('#sheet'); s.hidden = !show; $('#places').setAttribute('aria-expanded', !!show); if (!show) return; s.textContent = '';
    for (const k of A.LINE) { const h = document.createElement('h2'), n = A.now(k), i = document.createElement('i'); i.style.background = col(k); h.append(i, NAME[k]); const m = document.createElement('small'); m.textContent = `${n.a}, ${n.t}`; h.append(m); s.append(h); const d = document.createElement('div'); for (const p of A.places(k)) { const b = document.createElement('button'); b.textContent = RRGrow.place(p).name; if (p === micro) b.setAttribute('aria-current', 'true'); b.onclick = () => visit(p, true); d.append(b) } s.append(d) }
    const f = document.createElement('button'); f.textContent = 'Forget what For you has learned'; f.className = 'forget'; f.onclick = () => { RRMe.forget(); queue = []; hint('Forgotten', 3); sheet() };
    if (ID) for (const [t, turn] of [[() => `Station voice: ${ID.level ? ID.level < 1 ? 'quiet' : 'on' : 'off'}`, () => ID.level = ID.level === 1 ? .5 : ID.level ? 0 : 1], [() => `Sounds of the ride: ${ID.moves ? 'on' : 'off'}`, () => ID.moves = !ID.moves]]) { const b = document.createElement('button'); b.className = 'forget'; b.textContent = t(); b.onclick = () => { turn(); b.textContent = t() }; s.append(b) } s.append(f);
  }
  /* the doors: the next stations of the line to the left and to the right, and behind you another place of this one */
  let D = []; function doors() {
    const h = $('#doors'), i = A.LINE.indexOf(ch), P = A.places(ch), wide = innerWidth < 700 ? .6 : .47, to = [[A.LINE[(i + 5) % 6], -wide], [A.LINE[(i + 1) % 6], wide]].map(([k, y]) => [A.place(k), y, NAME[k], A.now(k).a, k]); const o = P[(P.indexOf(micro) + 1) % P.length], w = P[(P.indexOf(micro) + 5) % P.length]; to.push([o, 1.9, RRGrow.place(o).name, NAME[ch], ch], [w, -1.9, RRGrow.place(w).name, NAME[ch], ch]);
    h.textContent = ''; D = to.map(([id, yaw, name, sub, k]) => { const b = document.createElement('button'), s = document.createElement('span'), m = document.createElement('small'); b.className = 'way'; b.innerHTML = '<svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="28"/><circle cx="39" cy="30" r="19"/><circle cx="48" cy="30" r="10"/></svg>'; b.style.setProperty('--ring', col(k)); s.textContent = name; m.textContent = sub; s.append(m); b.append(s); b.onclick = () => visit(id, true); h.append(b); return { b, yaw, w: 0 } });
  }
  $('#play').onclick = () => { if (ID) ID.unlock(); power(!on) }; $('#live').onclick = home; $('#mine').onclick = forYou; $('#next').onclick = () => mineNext(); $('#keep').onclick = () => { const k = RRMe.keep(rec); $('#keep').setAttribute('aria-pressed', k); hint(k ? 'Kept in this browser' : 'Let go', 3) }; $('#places').onclick = () => sheet($('#sheet').hidden);
  $('#enter').onclick = () => { if (started) return; started = true; if (ID) ID.unlock(); gyro(); $('#door').classList.add('gone'); $('footer').hidden = false; power(true); hint(touch ? 'Drag to look around. Hold to step closer' : 'Drag to look around, W A S D to walk', 7) };

  /* ---------- the whole circle: a finger, the mouse, the phone itself. Hold to walk ---------- */
  const TAU = Math.PI * 2, LK = window.RRLook = { yaw: 0, pitch: 0, x: 0, z: 0, f: 0, fine: 1 }, my = { yaw: 0, pitch: 0 }, gy = { on: false, yaw: 0, pitch: 0, y0: 0, p0: 0 }, near = a => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI, tip = p => Math.max(-1.35, Math.min(1.35, p));
  const keys = new Set(), K = { KeyA: -1, ArrowLeft: -1, KeyD: 1, ArrowRight: 1 }; let g = null, idle = 0, held = 0, drift = 0, step = 0, wheel = 0;
  const busy = () => { idle = 0; stayed = Math.max(stayed, performance.now()) };
  function sensor(e) {   /* where the back of the phone points, whichever way it is held */
    if (e.alpha == null || e.beta == null) return; const r = Math.PI / 180, a = e.alpha * r, b = e.beta * r, c = e.gamma * r, S = Math.sin, C = Math.cos, fx = -(C(a) * S(c) + S(a) * S(b) * C(c)), fy = -(S(a) * S(c) - C(a) * S(b) * C(c)), fz = -C(b) * C(c), yaw = Math.atan2(fx, fy), pitch = Math.asin(Math.max(-1, Math.min(1, fz)));
    if (!gy.on) { gy.on = true; gy.y0 = yaw; gy.p0 = pitch; hint('Move the phone to look around. Hold to step closer', 7) } gy.yaw = near(yaw - gy.y0); gy.pitch = pitch - gy.p0;
  }
  function gyro() { const E = window.DeviceOrientationEvent; if (!E || !touch) return; const go = () => addEventListener('deviceorientation', sensor); if (E.requestPermission) E.requestPermission().then(x => x === 'granted' && go()).catch(() => {}); else go() }
  function gaze(dt, room) {
    const has = (...a) => a.some(c => keys.has(c)), k = [...keys].reduce((a, c) => a + (K[c] || 0), 0); if (k) { my.yaw += k * dt * 1.5; busy() } idle += dt; let walk = step || (has('KeyS', 'ArrowDown') ? -1 : has('KeyW', 'ArrowUp') || g && held && performance.now() - held > 350 ? 1 : 0); if (walk) busy(); if (wheel) { walk += wheel; wheel *= Math.exp(-dt * 7); if (Math.abs(wheel) < .02) wheel = 0 }
    if (!room && !g && !k) { const u = Math.min(1, dt * .9); my.yaw = near(my.yaw) * (1 - u); my.pitch *= 1 - u; if (gy.on) gy.y0 = near(gy.y0 + gy.yaw * u) }   /* a new way: ahead is ahead again */
    drift += ((!gy.on && !calm && idle > 5 && room ? 1 : 0) - drift) * Math.min(1, dt * .35);
    const t = Date.now() / 1000, yaw = near(my.yaw + (gy.on ? gy.yaw : 0) + drift * .6 * Math.sin(t * .13)), pitch = tip(my.pitch + (gy.on ? gy.pitch : 0) + drift * (.1 + .1 * Math.sin(t * .21))), u = Math.min(1, dt * 11);
    LK.yaw = near(LK.yaw + near(yaw - LK.yaw) * u); LK.pitch += (pitch - LK.pitch) * u; if (!room) { LK.x = LK.z = 0; return }
    if (walk) { const v = walk * dt * 1.5, x = LK.x + Math.sin(LK.yaw) * v, z = Math.max(-.5, LK.z + Math.cos(LK.yaw) * v), far = (x, z) => Math.hypot(x / 1.2, z / 3.6); if (far(x, z) < 1 || far(x, z) < far(LK.x, LK.z)) { LK.x = x; LK.z = z } }
  }
  addEventListener('keydown', e => { if (!started || e.metaKey || e.ctrlKey || e.altKey) return; if (K[e.code] || /^(Key[WS]|Arrow(Up|Down))$/.test(e.code)) { keys.add(e.code); e.preventDefault() } else if (e.code === 'Escape') sheet() });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); step = 0 });
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); g = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0 }; held = performance.now(); busy(); sheet() });
  cv.addEventListener('pointermove', e => { if (!g || g.id !== e.pointerId) return; const dx = e.clientX - g.x, dy = e.clientY - g.y, k = 1.9 / Math.min(innerWidth, innerHeight); g.x = e.clientX; g.y = e.clientY; g.d += Math.abs(dx) + Math.abs(dy); if (g.d > 9 && performance.now() - held < 350) held = 0; my.yaw = near(my.yaw - dx * k); my.pitch = tip(my.pitch + dy * k); busy() });
  const up = () => { g = null; held = 0 }; for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, up); addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('wheel', e => { wheel = Math.max(-2, Math.min(2, wheel - e.deltaY * .012)); busy() }, { passive: true });
  for (const [b, v] of [[$('#near'), 1], [$('#back'), -1]]) { b.addEventListener('pointerdown', () => { step = v }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(n, () => { step = 0 }); b.addEventListener('click', e => { if (!e.detail) wheel = v * 1.6 }) }

  /* ---------- things that hang in the place: the doors and the YouTube screen. The screen stands at the side like a picture on the side wall:
     its near edge at the edge of the window, its far edge going away into the place. It is always whole in view while it plays, never under
     200 x 200, nothing ever lies over it, and it takes the finger itself, so an ad can be skipped. Turn your head and it turns a little.
     LEAN = 0 makes it flat again: YouTube's rules do not speak of a tilt, neither for nor against ---------- */
  const scr = { x: 0, y: 0, t: 0, up: false }, LEAN = 30, FAR = 760; let host = null;
  function hang(dt, room) {
    const W = innerWidth, H = innerHeight, f = LK.f || W * .62, b = $('#player'), port = W < 700, low = H < 480, w = b.offsetWidth, h = b.offsetHeight, foot = $('footer').offsetHeight || 90;
    const list = !$('#sheet').hidden, left = list && !port, look = room ? LK.yaw : LK.yaw * .4, edge = low ? 74 : port ? 12 : 22, x = left ? edge : W - w - edge, top = port ? 70 : low ? 12 : 66, floor = H - h - foot - (port || !low ? 122 : 8), y = Math.max(top, Math.min(Math.max(top, floor), (port ? top : H * .4 - h / 2) + (list ? 0 : Math.tan(tip(LK.pitch) * .5) * f * .3))), t = (left ? 1 : -1) * (LEAN && LEAN + 7 * Math.sin(look));
    const u = scr.up ? Math.min(1, dt * 5) : 1; scr.up = w > 0; scr.x += (x - scr.x) * u; scr.y += (y - scr.y) * u; scr.t += (t - scr.t) * u; const o = (W / 2 - scr.x - w / 2) / (W / 2) < 0 ? '100% 50%' : '0 50%', m = `translate(${scr.x.toFixed(1)}px,${scr.y.toFixed(1)}px) perspective(${FAR}px) rotateY(${scr.t.toFixed(2)}deg)`; b.style.transformOrigin = o; b.style.transform = m;
    host = host || document.querySelector('.rrplay'); if (host) for (const [k, v] of [['--scr', m], ['--o', o], ['--w', w + 'px'], ['--h', h + 'px']]) host.style.setProperty(k, v); if (!b.hidden) PL.follow(b); const box = b.getBoundingClientRect();
    const S = b.hidden || !w ? null : [box.left - 8, box.top - 8, box.right + 8, box.bottom + 8]; for (const d of D) { if (!d.w) d.w = d.b.offsetWidth; const a = near(d.yaw - LK.yaw), x = W / 2 + Math.tan(a) * f, r = [x - 34, 0, x - 34 + d.w, 0]; let y = H / 2 - Math.tan(tip((port ? 0 : .14) - LK.pitch)) * f; const on = () => S && r[0] < S[2] && r[2] > S[0] && y - 34 < S[3] && y + 34 > S[1]; if (on()) y = port ? S[3] + 44 : S[1] - 38; const see = started && room && Math.abs(a) < 1.2 && r[2] > 0 && r[0] < W - 40 && y > 90 && y < H - foot - 34 && !on(); d.b.classList.toggle('on', !!see); d.b.tabIndex = see ? 0 : -1; if (Math.abs(a) < 1.2) d.b.style.transform = `translate(${(x - 34).toFixed(1)}px,${(y - 34).toFixed(1)}px)` }
    const tall = $('#hint'); if (port) tall.style.top = S ? S[3] + 6 + 'px' : ''; else tall.style.top = '';
  }

  /* ---------- the air: dust and spray in the wind, slow in a hall, a rush in the tunnel ---------- */
  const air = $('#air'), ax = air.getContext('2d'), N = calm ? 0 : innerWidth < 700 ? 70 : 150, R = Math.random, M = Array.from({ length: N }, () => [R() * 2 - 1, R() * 2 - 1, R() * 3 + .2, R()]); let AW = 0, AH = 0, rush = 0, dust = 1;
  function blow(dt) {
    const d = Math.min(1.5, devicePixelRatio || 1), W = innerWidth, H = innerHeight; if (AW !== W || AH !== H) { AW = W; AH = H; air.width = W * d; air.height = H * d; ax.setTransform(d, 0, 0, d, 0, 0) } ax.clearRect(0, 0, W, H); if (!N) return; const t = P.flow, f = H * .7, side = P.wind * .22, fwd = .05 + rush * 2.6 + P.bass * .12; ax.strokeStyle = col(ch); ax.lineCap = 'round';
    for (let i = 0, n = N * dust; i < n; i++) { const p = M[i];
      const [x, y, z, s] = p, ex = Math.sin(y * 3.1 + t * .9 + s * 6) * .5 + Math.sin(z * 2.3 - t * 1.7 + s * 9) * .35, ey = Math.cos(x * 2.7 - t * .8 + s * 6) * .4 - .15; p[0] += (side + ex * (.05 + P.wind * .22)) * dt; p[1] += ey * (.05 + P.wind * .16) * dt; p[2] -= fwd * (.5 + s) * dt; if (p[2] < .12 || Math.abs(p[0]) > 2.6 || Math.abs(p[1]) > 1.8) { p[0] = R() * 3 - 1.5; p[1] = R() * 2.4 - 1.2; p[2] = rush > .2 ? 2 + R() * 1.4 : .4 + R() * 2.8 }
      const X = W / 2 + p[0] / p[2] * f, Y = H / 2 + p[1] / p[2] * f, X0 = W / 2 + x / (z + fwd * .02) * f, Y0 = H / 2 + y / (z + fwd * .02) * f; if (X < -20 || X > W + 20 || Y < -20 || Y > H + 20) continue; const a = Math.min(1, (3.2 - p[2]) * .6) * Math.min(1, (p[2] - .1) * 4); ax.globalAlpha = Math.max(0, a * (.1 + .3 * P.on * (s > .7 ? P.bass * 1.6 + .2 : .5))); ax.lineWidth = Math.min(3, .9 / p[2] + .4); ax.beginPath(); ax.moveTo(X0, Y0); ax.lineTo(X + .1, Y); ax.stroke()
    }
    ax.globalAlpha = 1;
  }

  /* ---------- a frame ---------- */
  let last = 0, lean = 0, beat = '', slow = 16, seen = 0; sync(); sign(); doors();
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
    /* a slow phone gets a coarser hall and less dust, never a jerky one */
    if (started && !document.hidden && dt < .1) { slow += (dt * 1000 - slow) * .04; if (++seen > 60 && slow > 27 && LK.fine > .5) { LK.fine = Math.max(.5, LK.fine * .82); dust = LK.fine; seen = 0 } } const S = G.state(), room = S.pic === micro && !!S.inside, real = PL.kind === 'air' && !PL.paused();
    rush += ((S.trip ? 1 : !room && started ? .25 : 0) - rush) * Math.min(1, dt * 1.6); P.step(dt, Date.now() / 1e3 - rec.started, on && (real || !PL.paused()), rush); if (real) { const e = PL.energy(now); if (e.on) { P.spec.set(e.spec); P.bass = e.bass; P.breath = .25 + e.bass * .7; P.ring = e.flux * .6 } }
    if (leg === 'train' && !ride && !S.trip) tell('arrive'); if (leg && room) { tell('door'); leg = '' } gaze(dt, room); { const w = Math.max(-1, Math.min(1, LK.yaw)) * .9; if (!room && Math.abs(S.pan - w) > .004) G.pan((S.pan - w) * innerHeight * .5) } if (S.trip) ride = null;
    G.draw(now, { k: ride ? S.here : ch, ride, micro, inside: started, open: false, rows, cover, screen: started, prog: rec.dur ? Math.min(1, (Date.now() / 1e3 - rec.started) / rec.dur) : 0, bass: P.bass, spec: P.spec, fg: RRColor.now.fg, bg: RRColor.now.bg, tone: RRColor.now.tone, layers: true, playing: true, real });
    blow(dt); hang(dt, room); if (!calm) { const b = P.bass, w = P.wind, a = P.flow, tilt = room ? 0 : Math.max(-.16, Math.min(.16, LK.pitch * .3)); lean += (tilt - lean) * Math.min(1, dt * 5); cv.style.transform = `translate(${(Math.sin(a * 1.3) * w * 2.4).toFixed(2)}px,${(Math.cos(a * 1.7) * w * 1.8 + lean * innerHeight).toFixed(2)}px) scale(${(1.016 + b * .012 + Math.abs(lean) * 2).toFixed(4)})` } const bb = (Math.round(P.bass * 14) / 14).toFixed(2); if (bb !== beat) document.documentElement.style.setProperty('--b', beat = bb);
  }
  $('header a').innerHTML = RRLOGO_MARK; mark($('#mark')); requestAnimationFrame(frame);
  window.CRUISE = { G, visit, home, my, scr, get on() { return on }, get micro() { return micro }, get rec() { return rec }, get main() { return main }, get mine() { return mine } };
})();
