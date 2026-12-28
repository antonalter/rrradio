/* levels.js — v30 stage 4, first cut. One engine, four levels (PRODUCT.md, section 4):
     1 Player: the record big in the middle, the controls, the queue; behind them the rings of the tunnel and over them the map of the
       city as a constellation: the six stations always, the places of a station floating in round it when you point at it. A tap goes there.
     2 Ride: the platform and the tunnel; a swipe along the strip of records moves through the queue (left: next, right: back).
     3 City: the game as it was.
     4 Lab (for supporters, later): opens your Deepot; nothing is closed to anybody yet.
   The choice is kept in this browser (rr-level) and nothing else. Keys: Shift+1 … Shift+4. */
(function () {
  'use strict';
  /* the longreads start below YouTube's player where it stands over their column, so nothing hides under it and nothing lies on it */
  setInterval(() => { const p = document.getElementById('player'), r = p && !p.hidden && p.getBoundingClientRect(), col = Math.min(620, innerWidth - 40), l = (innerWidth - col) / 2; document.documentElement.style.setProperty('--lvtop', r && r.width > 100 && r.left < l + col && r.right > l && r.top < innerHeight / 2 ? Math.round(r.bottom + 18) + 'px' : '0px') }, 400);
  const PJ = {}; fetch('../game-next/places.json').then(r => r.json()).then(j => Object.assign(PJ, j)).catch(() => { });   /* tags of the places, for the lists */
  const $ = s => document.querySelector(s), B = document.body, TAU = Math.PI * 2, get = k => { try { return localStorage.getItem(k) } catch (e) { return null } }, put = (k, v) => { try { localStorage.setItem(k, v) } catch (e) { } };
  const SIX = ['fresh', 'tube', 'global', 'club', 'clock', 'cellar'], HERE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
  let lv = +get('rr-level') || 3, P = {}, hot = null, over = null, cv, g, t0 = performance.now();
  /* only the places that are open in the game (tracks.json): places.json also holds the texts of the 104 small stations not open yet */
  Promise.all([fetch(HERE + 'places.json').then(r => r.json()), fetch(HERE + 'tracks.json').then(r => r.json()).catch(() => null)]).then(([j, t]) => { for (const id of Object.keys(j)) if (id.includes('/') && (!t || t[id])) (P[id.split('/')[0]] = P[id.split('/')[0]] || []).push(id) }).catch(() => { });

  /* the switch: four small words at the top, under the line of stations */
  const nav = document.createElement('nav'); nav.id = 'lv'; nav.setAttribute('aria-label', 'How much of the city');
  for (const [n, t, h] of [[1, 'Player', 'Only the music and the map (Shift+1)'], [2, 'Ride', 'The metro ride (Shift+2)'], [3, 'City', 'The whole city (Shift+3)'], [4, 'Lab', 'Diggers\u2019 lab, for supporters, later (Shift+4)']]) { const b = document.createElement('button'); b.dataset.lv = n; b.textContent = t; b.title = h; b.onclick = () => set(n); nav.append(b) }
  document.body.append(nav);
  const st = document.createElement('style'); st.textContent = `
#lv{position:fixed;left:50%;top:calc(58px + env(safe-area-inset-top));transform:translateX(-50%);display:flex;gap:2px;padding:3px;border-radius:16px;background:#0707088c;z-index:12;transition:opacity .35s}
#lv button{min-height:28px;padding:0 11px;border-radius:13px;font-size:12px;color:var(--soft,#aaa);background:none}#lv button[aria-pressed=true]{color:var(--ink,#eee);background:#ffffff1c}
body:not(.started) #lv{display:none}body.quiet #lv{opacity:0;pointer-events:none;transition:opacity 1.6s}
#lvmap{position:absolute;inset:0;width:100%;height:100%;display:none;cursor:default}body.lv1 #lvmap{display:block}
body.lv1 #scn,body.lv1 #cut,body.lv1 #air,body.lv1 #doors,body.lv1 #steps,body.lv1 #frame,body.lv1 #sky{visibility:hidden}
body.lv1 #mirage,body.lv1 #place,body.lv1 #stay,body.lv1 #more,body.lv1 #shelf,body.lv1 #doors,body.lv1 #steps,body.lv1 #df{display:none!important}   /* v32 (Anton, 22:46): nothing of the City in the Player */
body.lv1 #line,body.lv2 #line{display:none!important}@media(max-width:559px){body.lv1 #player,body.lv2 #player{left:calc(50vw - min(178px,50vw - 8px))!important;top:calc(64px + env(safe-area-inset-top))!important;right:auto!important;bottom:auto!important;transform:none!important;width:min(356px,calc(100vw - 16px))!important;height:200px!important}body.lv1 .rrplay,body.lv2 .rrplay{left:calc(50vw - min(178px,50vw - 8px))!important;top:calc(64px + env(safe-area-inset-top))!important;transform:none!important;width:min(356px,calc(100vw - 16px))!important;height:200px!important}body.lv1 #ad,body.lv2 #ad,body.lv1 #rrvisb,body.lv2 #rrvisb{display:none!important}body.lv1 header p,body.lv2 header p{display:none!important}body.lv1 #lv,body.lv2 #lv{top:calc(272px + env(safe-area-inset-top))!important}body.lv1 #hint,body.lv2 #hint{top:calc(300px + env(safe-area-inset-top))!important}}body.lv1 #mark2,body.lv2 #mark2{display:none!important}body.lv1 #hint,body.lv2 #hint{top:calc(108px + env(safe-area-inset-top))!important}
body.lv1 #place:not(.hand),body.lv2 #place:not(.hand){display:none!important}
body.lv1 #place.hand,body.lv2 #place.hand{position:fixed!important;inset:0!important;left:0!important;top:0!important;width:auto!important;max-height:none!important;height:100%!important;border-radius:0!important;border:0!important;box-shadow:none!important;background:#070708f2!important;z-index:60!important;overflow-y:auto!important;padding:max(calc(48px + env(safe-area-inset-top)),var(--lvtop,0px)) 20px calc(40px + env(safe-area-inset-bottom))!important;animation:lvfade .45s both;cursor:default}
body.lv1 #place.hand>*,body.lv2 #place.hand>*{max-width:620px;margin-left:auto!important;margin-right:auto!important}body.lv1 #place.hand h2,body.lv2 #place.hand h2{font-size:clamp(24px,4.4vw,34px)!important}body.lv1 #place.hand p,body.lv2 #place.hand p{font-size:15px;line-height:1.6}
@keyframes lvfade{from{opacity:0}to{opacity:1}}
body.lv1 #sleeve canvas,body.lv2 #sleeve canvas{transform:translate(var(--hx,0%),var(--hy,0%)) scale(var(--hs,1));transition:transform .8s cubic-bezier(.2,.7,.2,1)}
html body.lv2 #sleeve,html body.lv3 #sleeve{opacity:0!important;visibility:hidden!important;pointer-events:none!important;transition:opacity .45s,visibility 0s .45s!important}body.lvx #lvmap,body.lv2 #lvmap{display:block}body.lv2 #lvmap{background:none}body.lv1 #sleeve,body.lv2 #sleeve{opacity:1!important;visibility:visible!important;border-radius:50%!important;box-shadow:0 0 0 1px #ffffff26,0 0 14px #0009!important;transition:opacity .45s,transform .6s cubic-bezier(.2,.7,.2,1),border-radius .6s cubic-bezier(.2,.7,.2,1)!important}body.lv1 #sleeve::after,body.lv2 #sleeve::after{content:'';position:absolute;left:50%;top:50%;width:7%;height:7%;transform:translate(-50%,-50%);border-radius:50%;background:#070708;box-shadow:0 0 0 1px #ffffff30;transition:opacity .4s}body.lv1.lvidle:not(.lvcover) #sleeve,body.lv2.lvidle:not(.lvcover) #sleeve{opacity:0!important;transition:opacity 1.6s!important}
body.lv1 #sleeve,body.lv2 #sleeve{position:fixed!important;margin:0!important;left:var(--lvx,50%)!important;top:var(--lvy,40%)!important;width:var(--lvs,min(26vmin,240px))!important;height:var(--lvs,min(26vmin,240px))!important;transform:translate(-50%,-50%)!important;overflow:hidden;z-index:3}
body.lv2 #strip{transform:scale(1.06);transform-origin:50% 100%}body.lv2 #strip{touch-action:pan-y}
@media(max-width:699px){#lv{top:calc(96px + env(safe-area-inset-top))}#lv button{padding:0 8px}}`;
  document.head.append(st);

  /* level 1 (v32, after Anton, 26 Dec, 21:33): the Player is the ride's own tunnel, drawn by the same code (RRScene.tunnel) with the same
     camera, only turned to look straight down the axis, the record at the far end. The map lies on its ribs: each ring of the city is one
     rib of this tunnel, and the two stations of a ring sit on its two halves, the left half the light pole (fresh out of the press), the
     right half the dark pole (what you dig up yourself). Union Sq is the deepest rib, round the record: its six places are the hours of
     the world clock, the tram goes round on the beat. No stars, only the thin ribs. Ride and City turn the same camera to the side, so the
     switch is one move of the camera, never a cut. */
  cv = document.createElement('canvas'); cv.id = 'lvmap'; cv.setAttribute('aria-hidden', 'true'); ($('#stage') || document.body).append(cv); g = cv.getContext('2d');
  const RING = { club: [0, 0], global: [1, -1], clock: [1, 1], tube: [2, -1], cellar: [2, 1], fresh: [3, -1], taste: [3, 1] }, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TS = window.RRScene, STEP = .6, R0 = (TS && TS.R0) || 1.25, sm = (a, b, v) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u) }, film = u => u * u * u * (u * (u * 6 - 15) + 10);
  const band = a => { const u = ((a / TAU) % 1 + 1) % 1, m = u < .5 ? u * 2 : (1 - u) * 2; return Math.min(31, Math.floor(m * 32)) };   /* as in rrscene: mirrored round the circle */
  const AP = {};   /* when each station's six began to slide out (the stations are made anew every frame) */
  let TM = 0, TAm = 0, QF = 1, QT = 0, ACT = performance.now(), SHUT = 0, T = null, Z1 = 0, M = null, LAST = null, AXV = null, VK = '', FONT = 'Geologica, system-ui, sans-serif';
  let STILLZ = null; const hush = S => { if (!S || S._hush) return; S._hush = true; const f = S.tunnel; S.tunnel = function (x, o) { const C = this.C, H = this.hist; if (STILLZ == null || !C || !H || !H.length) return f.call(this, x, o); const i = Math.min(H.length - 1, Math.floor(Math.abs(STILLZ - C.z) * 1.6)), keep = H[i]; H[i] = new Float32Array(32); try { return f.call(this, x, o) } finally { H[i] = keep } } };   /* the open station's rib stands still in the tunnel itself, in the Player and under the Ride */
  const tun = () => T || (TS && (T = new TS({ colour: true, col: k => col(k) || '#efebe2', bg: '#070708', fg: '#efebe2' })));
  /* the middle of the tunnel is where the player and the cover sit; the rings go round them, so no station hides behind the player */
  const box = () => { let l = 1e9, t = 1e9, r = -1e9, b = -1e9; const sv = $('#sleeve'), sc = sv && sv.getBoundingClientRect(); for (const q of ['#sleeve', '#player']) { const e = $(q), c = e && e.getBoundingClientRect(); if (!c || c.width < 40 || (q === '#player' && sc && (c.left > sc.right || c.right < sc.left || c.top > sc.bottom || c.bottom < sc.top)) || getComputedStyle(e).visibility === 'hidden' || getComputedStyle(e).display === 'none') continue; l = Math.min(l, c.left); t = Math.min(t, c.top); r = Math.max(r, c.right); b = Math.max(b, c.bottom) } return r > l ? { l, t, r, b } : null };
  const where = () => { const W = innerWidth, H = innerHeight, ph = W < 700, f = $('#track') || $('footer'), fy = f && f.getBoundingClientRect().height ? f.getBoundingClientRect().top : H * .7, ky = 1;
    /* v32 (Anton, 26 Dec, 22:13): no cover in the middle; Union Sq is the middle, at the radius the cover had. The whole map stays well
       inside the screen on every device: the names have room on both sides, nothing sits on an edge */
    const NR = W < 560, top = NR ? 318 : ph ? 150 : 112, cx = W / 2, cy = top + (fy - top) * (ph ? .46 : .48);
    const TILT = ph ? [0, 0, -50, 46] : [0, 0, -22, 16], rd = d => d * Math.PI / 180, dg = r => r * 180 / Math.PI, mx = ph ? 74 : Math.min(190, W * .13), q0 = ph ? 2.7 : 3.4;
    /* as wide as the screen lets the names be; on a low screen the outer stations come nearer the level line instead of the map shrinking */
    let R = Math.max(90, Math.min(W / 2 - mx, H * .62)); const lo = fy - 40 - cy, hi = cy - top - 16;
    if (R * Math.sin(rd(4)) > lo) R = Math.max(90, lo / Math.sin(rd(4)));
    if (R * Math.sin(rd(TILT[3])) > lo) TILT[3] = Math.max(4, dg(Math.asin(Math.max(0, Math.min(1, lo / R)))));
    const r2n = R / Math.pow(q0, 1 / 3); if (r2n * Math.sin(rd(-TILT[2])) > hi) TILT[2] = -Math.max(4, dg(Math.asin(Math.max(0, Math.min(1, hi / r2n)))));
    const r0 = Math.max(34, R / q0);
    /* the ribs of the ride's tunnel, one every STEP: the camera stands so that the nearest station rib is the outer ring and Union Sq's
       the one round the cover; the two between are the ribs nearest to an even spread */
    const q = R / r0, d3 = Math.max(2, Math.ceil(3 / (q - 1) - 1e-6)) * STEP, fl = R * d3 / R0, dep = [];
    dep[3] = d3; dep[0] = Math.max(d3 + 3 * STEP, Math.floor(d3 * q / STEP + 1e-6) * STEP);
    dep[2] = Math.min(dep[0] - 2 * STEP, Math.max(d3 + STEP, Math.round(d3 * Math.pow(q, 1 / 3) / STEP) * STEP)); dep[1] = Math.min(dep[0] - STEP, Math.max(dep[2] + STEP, Math.round(d3 * Math.pow(q, 2 / 3) / STEP) * STEP));
    /* Anton, 27 Dec, 02:39: Global Groove and State Library one rib further out, on the rib that stood empty between them and the next pair, for the frame */
    dep[1] = Math.max(dep[2] + STEP, dep[1] - STEP);
    const ribs = dep.map(d => ({ x: cx, y: cy, r: fl * R0 / d, d })), mid = { x: cx, y: cy + ribs[0].r + 18 };
    return [...SIX, 'taste'].map(key => { const [n, side] = RING[key], d = TILT[n] * Math.PI / 180, a = n ? (side < 0 ? Math.PI - d : d) : -Math.PI / 2, b = ribs[n];
      const x = n ? b.x + Math.cos(a) * b.r : mid.x, y = n ? b.y + Math.sin(a) * b.r * ky : mid.y; return { k: key, n, side, rr: b.r, b, x, y, a, d: b.d } }).map(o => Object.assign(o, { cx, cy, R, r0, ribs, fy, ky, W, H, ph, f: fl })) };
  const CC = {}, col = k => { if (CC[k]) return CC[k]; try { const b = document.querySelector('#line button[data-k="' + k + '"]'), v = (b && b.style.getPropertyValue('--c').trim()) || getComputedStyle(document.documentElement).getPropertyValue('--c-' + k).trim(); return v ? (CC[k] = v) : null } catch (e) { return null } };   /* the station's colour, the one of its dot on the line at the top */
  const rgb = (c, a) => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return `rgba(255,255,255,${a})`; const v = parseInt(m[1], 16); return `rgba(${v >> 16},${v >> 8 & 255},${v & 255},${a})` };
  /* the places of a station: along its own half-rib; Union Sq's round its small rib, as the hours of the clock */
  const spots = (s, F) => { const L = P[s.k] || [], n = L.length; if (!n) return []; const b = s.b;
    if (!s.n) return L.map((id, j) => ({ id, a: -Math.PI / 2 + j * TAU / n }));   /* top, bottom and the four diagonals: none level with the stations on the sides; Union Sq's own name gives way while its six are out */
    const ok = a => { const x = b.x + Math.cos(a) * b.r, y = b.y + Math.sin(a) * b.r * F.ky; return x > 24 && x < F.W - 24 && y > 108 && y < F.fy - 26 }, lo0 = s.side < 0 ? Math.PI / 2 + .1 : -Math.PI / 2 + .1, hi0 = lo0 + Math.PI - .2;
    /* v37 (Anton, 27 Dec, 01:51): the six fill the station's whole half-ring, evenly, so the two stations that share a ring make one
       figure of twelve, mirrored; where the screen cuts the ring, both halves close in by the same amount */
    const c = s.side < 0 ? Math.PI : 0; let h = Math.PI / 2 - Math.PI / (2 * n);
    const fits = h => ok(c - h) && ok(c + h); while (h > .3 && !fits(h)) h -= .03;
    const step = n > 1 ? 2 * h / (n - 1) : 0; return L.map((id, j) => ({ id, a: c - h + j * step })) };
  /* the camera: the stage's, or the Player's own on the axis, breathing a little so the ribs move against each other like film */
  const stage = () => { const C = window.CRUISE, S = C && C.G && C.G.SC, c = S && S.C, el = $('#stage'); if (!c || !c.f || !el) return null; const r = el.getBoundingClientRect(); return { x: c.x, y: c.y, z: c.z, yaw: Math.atan2(c.si, c.co), vx: r.left + c.vpx, vy: r.top + c.vpy, f: c.f } };
  const mine = (F, t) => ({ x: calm ? 0 : .045 * Math.sin(t * .21), y: calm ? 0 : .03 * Math.sin(t * .17 + 1), z: Z1, yaw: 0, vx: F.cx, vy: F.cy, f: F.f });
  const mix = (a, b, e) => { const o = {}; for (const k in a) o[k] = a[k] + (b[k] - a[k]) * e; return o };
  const DBG = /lvdebug/.test(location.hash), SLOW = /lvslow/.test(location.hash) ? 6 : 1;   /* #lvdebug shows a drawing error on the page, #lvslow plays the camera move six times slower */
  function draw() {
    requestAnimationFrame(draw); if ((lv !== 1 && lv !== 2 && !M) || !tun()) return; try { paint() } catch (e) { if (DBG) document.title = 'lv1: ' + e.message; else throw e } }
  function paint() { const W = innerWidth, H = innerHeight, d = Math.min(2, devicePixelRatio || 1), o = cv.getBoundingClientRect(), cw = Math.round(o.width * d), ch = Math.round(o.height * d); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch }   /* the canvas is as big as its own box, so a circle stays round */ const sx = cv.width / Math.max(1, o.width), sy = cv.height / Math.max(1, o.height); g.setTransform(sx, 0, 0, sy, -o.left * sx, -o.top * sy); /* draw in page coordinates, wherever the stage puts the canvas */
    const now = performance.now(), t = (now - t0) / 1000, S = where(), F = S[0], dev = /lvhot=(\w+)/.exec(location.hash); if (dev && !hot) hot = S.find(s => s.k === dev[1]) || null; /* #lvhot=tube shows a station's places, for checking without a mouse */
    FONT = (getComputedStyle(B).fontFamily || FONT); const C = window.CRUISE, here = C && C.ch, ink = getComputedStyle(B).color || '#eee', Q = window.RRPulse || {}, spec = Q.spec || [], bz = Q.bass || 0, SC = C && C.G && C.G.SC;
    /* where the camera is: on the axis in the Player; on the way to or from the Ride it goes over to the stage's own camera */
    /* where the camera is: on the axis in the Player; in the Ride the stage's own camera looks down the same axis (RRLevels.axis), so the
       stations stay where they are and the platform comes into the picture from the right */
    AXV = { vx: F.cx, vy: F.cy, f: F.f }; { const k = Math.round(F.cx) + ',' + Math.round(F.cy) + ',' + Math.round(F.ribs[0].r); if (k !== VK) { VK = k; B.style.setProperty('--lvx', Math.round(F.cx) + 'px'); B.style.setProperty('--lvy', Math.round(F.cy) + 'px'); B.style.setProperty('--lvs', Math.round(F.ribs[0].r * 2 * .7) + 'px')   /* v37 (Anton, 01:54): the cover sits well inside Union Sq's ring, the ring and its names clear of it */ } }   /* where the cover comes forward: over Union Sq */
    const ride = lv === 2 || (M && /^(rin|rout|gone|come)$/.test(M.dir)); let A = 1, u = 1, TA = 1, pose = mine(F, t); if (M) u = Math.max(0, Math.min(1, (now - M.t0) / M.dur));
    if (M && M.dir === 'out') { pose = mix(pose, stage() || pose, film(u)); A = 1 - sm(0, .3, u) } else if (M && M.dir === 'in') { pose = mix(M.from || pose, pose, film(u)); A = sm(.55, 1, u) }
    else if (M && M.dir === 'rin') TA = 1 - sm(.25, .85, u); else if (M && M.dir === 'rout') TA = sm(0, .4, u);
    else if (ride) { pose = stage() || pose; TA = 0; if (M && M.dir === 'gone') A = 1 - sm(0, 1, u); else if (M && M.dir === 'come') A = sm(.4, 1, u) }
    const bg = (SC && SC.o.bg) || '#070708', fg = (SC && SC.o.fg) || '#efebe2'; T.o.bg = bg; T.o.fg = fg; T.tone = (SC && SC.tone) || 'dark'; T.BL = T.tone === 'light' ? 'multiply' : 'screen';
    g.clearRect(o.left, o.top, o.width, o.height);
    T.cam(pose, pose.vx, pose.vy, pose.f); T.C.D = d; T.C.W = o.left + o.width; T.C.H = o.top + o.height; T.feed(spec, bz);
    { const k = (hot && hot.k) || (lv === 2 ? here : null), st = k && S.find(q => q.k === k); STILLZ = st ? Math.round((pose.z + st.d) / STEP) * STEP : null; hush(T); hush(SC) }
    if (TA > .002) { const glow = .3 * (!M ? 1 : M.dir === 'out' ? 1 - film(u) : M.dir === 'in' ? film(u) : TA); g.save(); g.globalAlpha = TA; g.fillStyle = bg; g.fillRect(o.left, o.top, o.width, o.height);
      g.lineCap = 'round'; T.tunnel(g, { fg, acc: col(here) || fg, zs: [{ z: 0, k: here || 'club', a: 0, b: 0 }], gain: 1, layers: glow > .01 ? { glow } : {}, bz, vel: 0 }); g.restore() }
    /* a point on a rib, kinked by the spectrum exactly as the tunnel's own ring there (64 points round, the same bands) */
    const Cz = T.C.z, rib = (dd, still) => { const z = Math.round((pose.z + dd) / STEP) * STEP,   /* always a rib of the tunnel itself */ p = TS.off(z), ad = Math.abs(z - Cz), Hh = T.hist[Math.min(T.hist.length - 1, Math.floor(ad * 1.6))], kk = still ? 0 : .24 * Math.min(1, .35 + ad / 12),   /* an open station's rib holds still, so its places read */ at = i => { const an = i * TAU / 64, e = Hh ? Hh[band(an)] : 0, rr = R0 * (1 - kk * e); return [p[0] + Math.cos(an) * rr, p[1] + Math.sin(an) * rr, z] };
      return Object.assign(q => { const i0 = Math.floor(q), fr = q - i0, P0 = at(i0), P1 = at(i0 + 1); return [P0[0] + (P1[0] - P0[0]) * fr, P0[1] + (P1[1] - P0[1]) * fr, z] }, { c: [p[0], p[1], z] }) };
    const scr = w => { const v = T.v(w[0], w[1], w[2]); return v[2] > .12 ? T.s(v) : null };
    const arc = (dd, a0, a1, style, lw, still) => { const q = rib(dd, still), k0 = a0 * 64 / TAU, k1 = a1 * 64 / TAU, pts = [q(k0)]; for (let i = Math.floor(k0) + 1; i < k1; i++) pts.push(q(i)); pts.push(q(k1)); T.line(g, pts, style, lw) };
    const dot = (dd, a, still) => scr(rib(dd, still)(a * 64 / TAU)), mid = dd => scr(rib(dd).c);
    /* the end of the tunnel in the op-art hand (Anton, 27 Dec, 03:40 and 07:58: «убери слои визуалов, просто примени такое начертание к
       концу туннеля»): past the last station rib the rings go on, ever closer, each bent by a slow double wave like a Bridget Riley; the
       bass deepens the wave. Thin lines in the tunnel's own colour, in perspective with the camera, so the Ride looks into them too */
    { const d0 = F.ribs[0].d, e0 = dot(d0, 0, true), c0 = mid(d0), Rmax = e0 && c0 ? Math.hypot(e0[0] - c0[0], e0[1] - c0[1]) * .82 : 1e9, N = 34, z0 = calm ? 0 : (t * .35) % 1, fgc = TS.rgba ? TS.rgba(fg, 1) : fg; g.save(); g.lineCap = 'round';
      for (let j = N; j >= 1; j--) { const dd = d0 + (j - z0) * STEP * .45, c = mid(dd), e = dot(dd, 0, true); if (!c || !e) continue; const R = Math.hypot(e[0] - c[0], e[1] - c[1]); if (R < 1.5 || R > Rmax) continue;
        const amp = (.045 + .09 * bz) * R, ph = (calm ? 0 : t * .5) + j * .45, fade = Math.min(1, 6 / j) * (1 - Math.min(1, j / N) * .5);
        g.globalAlpha = .55 * fade; g.strokeStyle = fg; g.lineWidth = Math.max(.5, Math.min(1.6, R / 140)); g.beginPath();
        for (let k = 0; k <= 96; k++) { const an = k / 96 * TAU, r = R + amp * Math.sin(an * 6 + ph) * Math.sin(an * 2 - ph * .6), X = c[0] + Math.cos(an) * r, Y = c[1] + Math.sin(an) * r * (F.ky || 1); k ? g.lineTo(X, Y) : g.moveTo(X, Y) } g.stroke() }
      g.restore() }
    /* v32 (Anton, 26 Dec, 22:34): in the Ride only the station you are at is on the map, with its six places on its own rib; and when
       nobody touches anything the map goes altogether and the platform is alone. A hand brings it back */
    const only = ride && lv === 2 ? (here || null) : null, fdt = Math.min(.1, (now - (QT || now)) / 1000), idle = now - ACT; QT = now;
    /* v32 (Anton, 22:40): when nobody touches anything the map goes at once (in two seconds), the label five seconds later */
    QF += ((idle > 2000 && !M ? 0 : 1) - QF) * Math.min(1, fdt * (idle > 2000 ? 2.6 : 6)); A *= QF; B.classList.toggle('lvidle', idle > 5000 && !M); if (idle > 2000 && !/lvhot=/.test(location.hash)) { hot = null; over = null } { const PLY = window.RRPlay; B.classList.toggle('lvspin', !!(PLY && PLY.paused && !PLY.paused() && !document.hidden)) }   /* the label turns at 33⅓ while the record plays */   /* a half-ring lights only while the buttons are out */
    if (A < .01) { LAST = null; return }
    TAm += (TM - TAm) * Math.min(1, fdt * 1.7); if (Math.abs(TM - TAm) < .002) TAm = TM; const TE = TAm * TAm * (3 - 2 * TAm); if (TE > .2) { hot = null; over = null }
    /* v37 (Anton, 27 Dec, 02:03): the tonearm. All stations close up from their rings into one line, from Deepot at its pivot to Arrivals at
       the needle on the record, their names stepping down its right side like stairs; T or a double tap, and back */
    const ARM = ['taste', 'cellar', 'clock', 'club', 'global', 'tube', 'fresh'], AP0 = [W * (F.ph ? .8 : .78), Math.max(130, F.cy - F.ribs[0].r * 2.1)], AP1 = [F.cx + F.ribs[0].r * .55, F.cy - F.ribs[0].r * .35];
    g.save(); g.globalAlpha = A; g.lineCap = 'round';
    if (TE > .001) { g.save(); g.globalAlpha = A * TE; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(AP0[0], AP0[1]); g.lineTo(AP1[0], AP1[1]); g.stroke(); g.beginPath(); g.arc(AP0[0], AP0[1], 9, 0, TAU); g.stroke(); g.beginPath(); g.arc(AP0[0], AP0[1], 3, 0, TAU); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(); g.restore() }
    g.globalAlpha = A * (1 - TE);
    /* the station ribs: each ring in two halves, one per station, in its colour, a small gap where they meet */
    for (const s of S) { if (only && s.k !== only) continue; const on = s.k === here, h = hot && hot.k === s.k, c = col(s.k);
      const still = !!h || (only && s.k === only); if (!s.n) { arc(s.d, 0, TAU, TS.rgba(c || '#ffffff', on || h ? .9 : .55), on ? 1.6 : 1, still); continue }
      const lo = s.side < 0 ? Math.PI / 2 + .05 : -Math.PI / 2 + .05; arc(s.d, lo, lo + Math.PI - .1, TS.rgba(c || '#ffffff', on || h ? .85 : .45), on ? 1.6 : 1, still) }
    /* Union Sq: the hours of the world clock, and the tram going round the square, faster on the beat */
    const core = S.find(s => !s.n), cc = core && mid(core.d);
    if (P.club && core && cc && (!only || only === 'club')) { const n = P.club.length, out = (p, l) => { const dx = p[0] - cc[0], dy = p[1] - cc[1], m = Math.hypot(dx, dy) || 1; return [p[0] + dx / m * l, p[1] + dy / m * l] }; g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.4; g.beginPath();
      for (let j = 0; j < n; j++) { const p = dot(core.d, -Math.PI / 2 + j * TAU / n); if (!p) continue; const q = out(p, 9); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]) } g.stroke();
      const a = calm ? -Math.PI / 2 : -Math.PI / 2 + t * TAU / 30, p = dot(core.d, a); if (p) { const q = out(p, 5); g.beginPath(); g.arc(q[0], q[1], 2.4 + 1.6 * bz, 0, TAU); g.fillStyle = rgb(col('club'), .95); g.fill() } }
    g.globalAlpha = A;
    /* the legend: from what is fresh out of the press to what you have dug up in your own lab */
    if (!only) { const y = F.fy - 12, fz = W < 700 ? 10.5 : 11.5; g.font = `${fz}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = 'rgba(255,236,190,.6)'; g.fillText('\u2190 fresh out of the press', 16, y); g.textAlign = 'right'; g.fillStyle = 'rgba(190,205,255,.6)'; g.fillText('dug up in your lab \u2192', W - 16, y) }
    g.textBaseline = 'middle';
    for (const s of S) {
      if (only && s.k !== only) { s.pl = null; continue }
      if (s.n) { const p = dot(s.d, s.a, (hot && hot.k === s.k) || (only && s.k === only)); if (!p) continue; s.x = p[0]; s.y = p[1] }
      if (TE > .001) { const i = ARM.indexOf(s.k), u = i < 0 ? 0 : i / (ARM.length - 1), lx0 = AP0[0] + (AP1[0] - AP0[0]) * u, ly0 = AP0[1] + (AP1[1] - AP0[1]) * u; s.x += (lx0 - s.x) * TE; s.y += (ly0 - s.y) * TE }
      if (!s.n) { const hz = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, 46); hz.addColorStop(0, TS.rgba(bg, .75)); hz.addColorStop(1, TS.rgba(bg, 0)); g.fillStyle = hz; g.fillRect(s.x - 46, s.y - 46, 92, 92) }
      if (ride) { const hz = g.createRadialGradient(s.x, s.y, 0, s.x, s.y, 58); hz.addColorStop(0, TS.rgba(bg, .5)); hz.addColorStop(1, TS.rgba(bg, 0)); g.fillStyle = hz; g.fillRect(s.x - 58, s.y - 58, 116, 116) }   /* in the Ride the stations stay over the platform and darken it a little round them */
      const on = s.k === here, h = (hot && hot.k === s.k) || (only && s.k === only), been = !window.RRTicket || !RRTicket.m || (RRTicket.m.been || []).includes(s.k) || on, nm = C && C.names ? C.names[s.k] || (s.k === 'taste' ? 'Deepot' : s.k) : s.k;
      if (s.n || TE > .5) { const cs = col(s.k) || '#ffffff', r = 5.5 + (h ? 1 : 0); g.beginPath(); g.arc(s.x, s.y, r, 0, TAU); g.fillStyle = on || h ? cs : '#111'; g.fill(); g.strokeStyle = TS.rgba(cs, been || on ? 1 : .5); g.lineWidth = 1; g.stroke() }   /* the dot of the line at the top: dark, ringed in the station's colour, filled where you are */
      /* the name sits outside its rib, away from the middle */
      const ox = Math.cos(s.a), oy = Math.sin(s.a); let lx = s.n ? s.x + ox * 14 : s.x; let ly = s.n ? s.y + oy * 14 + (Math.abs(oy) < .3 ? -14 : 0) : s.y; if (ly > F.fy - 22) ly = s.y - 16; /* never on the controls */
      g.textAlign = !s.n ? 'center' : ox > 0 ? 'left' : 'right'; if (h && s.n && TE < .5) { g.textAlign = ox > 0 ? 'right' : 'left'; lx = s.x - ox * 14; ly = s.y - 14 }   /* its six take the outside, its own name steps in */ if (TE > .5) { g.textAlign = 'left'; lx = s.x + 16; ly = s.y } g.font = `${on || h ? 600 : 400} 13px ${FONT}`; { const cs = col(s.k) || '#ffffff'; g.fillStyle = on || h ? ink : TS.rgba(cs, !s.n ? .95 : been ? .8 : .5) }   /* the names in the station's colour, as on the line at the top */
      if (!(h && !s.n && TE < .5) && !(W < 560 && TE < .5 && (hot ? true : s.n && !on))) { const w = g.measureText(nm).width, al = g.textAlign;   /* Anton, 02:42: Union Sq's own name gives way to its place at the bottom while its six are out */ if ((al === 'right' && lx - w < 8) || (al === 'left' && lx + w > W - 8)) { g.textAlign = 'center'; g.fillText(nm, Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, s.x)), s.y - 16) } else g.fillText(nm, Math.max(10, Math.min(W - 10, lx)), ly) }
      /* its places, on its own half-rib */
      if (h) { if (!AP[s.k]) AP[s.k] = performance.now(); s.ap = AP[s.k]; s.pl = spots(s, F).map(p => { const q = dot(s.d, p.a, true);   /* Union Sq's places on the rib just outside the label, their names outside it */ return q ? Object.assign(p, { x: q[0], y: q[1] }) : null }).filter(Boolean); for (const p of s.pl) { const ov = over === p.id, px = Math.cos(p.a), py = Math.sin(p.a); g.fillStyle = ov ? ink : 'rgba(255,255,255,.92)'; g.beginPath(); g.arc(p.x, p.y, ov ? 5 : 3.6, 0, TAU); g.fill(); g.strokeStyle = ov ? ink : 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(p.x, p.y, ov ? 9 : 7, 0, TAU); g.stroke();
          const pn = (window.RRGrow && RRGrow.place(p.id) || {}).name || p.id.split('/')[1]; g.font = `${ov ? 600 : 500} ${F.ph ? 13 : 15}px ${FONT}`; g.fillStyle = ov ? ink : 'rgba(255,255,255,.9)';
          const sg = 1, tx = p.x + px * 12, ty = p.y + py * 12; g.textAlign = Math.abs(px) < .35 ? 'center' : (px * sg > 0 ? 'left' : 'right');
          /* v37 (Anton, 27 Dec, 01:44): the six slide out along their rib, each with its tags under the name, in the page's type */
          const k = Math.min(1, (performance.now() - (s.ap || 0)) / 520), e = 1 - Math.pow(1 - k, 3), X = Math.max(8, Math.min(W - 8, tx - px * 14 * sg * (1 - e))), Y = ty + (Math.abs(px) < .35 ? py * 6 * sg : 0) - py * 14 * sg * (1 - e);
          const lh = F.ph ? 14 : 16, up = py < -.2 ? lh : 0; { const wn = g.measureText(pn).width + 4, al = g.textAlign, x0 = al === 'center' ? X - wn / 2 : al === 'left' ? X : X - wn; p.box = [Math.min(x0, p.x) - 10, Math.min(Y - up - 18, p.y) - 10, Math.max(x0 + Math.max(wn, 120), p.x) + 10, Math.max(Y - up + lh + 6, p.y) + 10] }   /* the name and its tags are the button too, with room round them (Anton, 02:52) */   /* above the rib the name and its tags go up together, so the tags never cross the dot */ g.globalAlpha = e; g.fillText(pn, X, Y - up); const tg = W >= 560 && PJ[p.id] && PJ[p.id].tags; if (tg && tg.length) { g.font = `400 ${F.ph ? 10 : 11}px ${FONT}`; g.fillStyle = 'rgba(255,255,255,.5)'; g.fillText(tg.slice(0, 3).join(' · '), X, Y - up + lh) } g.globalAlpha = 1 } } else { s.pl = null; AP[s.k] = 0 }
    }
    g.restore(); LAST = M ? null : S;
  }
  requestAnimationFrame(draw);
  /* which half-ring the pointer is on: near a station's own ring, on that station's side of it; Union Sq's ring is its own, whole */
  addEventListener('keydown', e => { if (e.code === 'KeyJ' && !e.metaKey && !e.ctrlKey && !e.altKey && (lv === 1 || lv === 2) && !/input|textarea/i.test(e.target.tagName)) { TM = TM ? 0 : 1; ACT = performance.now() } });
  addEventListener('DOMContentLoaded', () => { }); setTimeout(() => { if (cv) cv.addEventListener('dblclick', e => { if (lv === 1 || lv === 2) { e.preventDefault(); TM = TM ? 0 : 1 } }) }, 0);
  const ring = (x, y) => { const S = LAST; if (!S) return null; const F = S[0]; let best = null, bd = 40; for (const s of S) { const b = s.b; if (!b || !b.r) continue; const dy = (y - b.y) / (F.ky || 1), d = Math.abs(Math.hypot(x - b.x, dy) - b.r); if (d >= bd) continue; if (s.n && s.side && Math.sign(x - b.x) !== Math.sign(s.side)) continue; best = s; bd = d } return best };
  const pick = (x, y) => { const S = LAST; if (!S) return null; const F = S[0]; for (const s of S) if (s.pl) for (const p of s.pl) if (Math.hypot(p.x - x, p.y - y) < 26 || (p.box && x > p.box[0] && x < p.box[2] && y > p.box[1] && y < p.box[3])) return { s, p };
    const c = F.ribs[0], rr = Math.hypot(x - c.x, (y - c.y) / F.ky); if (rr <= c.r * .8) return { cover: true }; if (rr > c.r * .8 && rr < c.r + 22) return { s: S.find(s => !s.n) };
    let best = null, bd = 44; for (const s of S) { if (!s.n) { const dm = Math.hypot(s.x - x, s.y - y); if (dm < 30 && dm < bd) { bd = dm; best = s } continue } const dm = Math.hypot(s.x - x, s.y - y); if (dm < bd) { bd = dm; best = s } } return best ? { s: best } : null };
  cv.addEventListener('pointermove', e => { const q = pick(e.clientX, e.clientY); if (q && q.cover) { cv.style.cursor = 'pointer'; return } if (q) { if (!hot || hot.k !== q.s.k) hot = q.s; over = q.p ? q.p.id : null } else { const R = ring(e.clientX, e.clientY); if (R) { if (!hot || hot.k !== R.k) hot = R; over = null } else if (hot && !hot.pl) { hot = null; over = null } else over = null } cv.style.cursor = q ? 'pointer' : 'default' });
    /* the cover comes forward over Union Sq: a tap in the middle, or a swipe up on the map; a tap on the cover, a swipe down or Esc puts it back */
  /* v32 (Anton, 22:58): the whole cover is a page of its own over everything: the cover big, and under it what is known of the record and
     its artist (story.js, the same as About this record), scrolled as one page on every device. A tap on it (not on a link) closes it */
  const sheet = document.createElement('section'); sheet.id = 'lvsheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'The record'); sheet.hidden = true; document.body.append(sheet);
  const sst = document.createElement('style'); sst.textContent = `#lvsheet{position:fixed;inset:0;z-index:60;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;background:#070708;color:var(--ink,#eee);opacity:0;transition:opacity .4s;padding:max(calc(28px + env(safe-area-inset-top)),var(--lvtop,0px)) 20px calc(40px + env(safe-area-inset-bottom))}#lvsheet.on{opacity:1}
#lvsheet .col{max-width:620px;margin:0 auto}#lvsheet canvas[hidden]{display:none!important}#lvsheet canvas{display:block;width:min(86vw,560px,62vh);aspect-ratio:1;height:auto;margin:0 auto 22px;border-radius:50%;transform:scale(.6);transition:transform .6s cubic-bezier(.2,.7,.2,1),border-radius .6s cubic-bezier(.2,.7,.2,1);box-shadow:0 0 0 1px #ffffff26}#lvsheet.on canvas{transform:none;border-radius:6px}
#lvsheet h2{margin:0 0 4px;font-size:clamp(22px,4vw,30px);font-weight:600}#lvsheet .sub{margin:0 0 18px;color:var(--soft,#aaa)}#lvsheet .tags span{display:inline-block;margin:0 6px 6px 0;padding:3px 10px;border-radius:12px;background:#ffffff14;font-size:12px}#lvsheet .tags small{color:var(--soft,#999)}
#lvsheet p{line-height:1.55}#lvsheet h3{margin:22px 0 8px;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--soft,#aaa)}#lvsheet a{color:inherit}#lvsheet .hint{margin-top:28px;text-align:center;font-size:12px;color:var(--soft,#888)}`; document.head.append(sst);
  const link = (l, c) => { const a = document.createElement('a'); a.href = /^https?:/i.test(l.url || l.u || '') ? (l.url || l.u) : '#'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = l.name || l.n || l.label || 'Link'; if (c) a.className = c; return a };
  const fill = () => { const C = window.CRUISE, n = C && C.rec; sheet.textContent = ''; const col = document.createElement('div'); col.className = 'col'; sheet.append(col);
    /* the cover leads the page: the sleeve as it is on the turntable, then the record's own picture over it as soon as it loads
       (Anton, 27 Dec, 02:17: an empty frame read as nothing). With no picture at all there is no frame */
    const src = document.querySelector('#sleeve canvas'), pic = document.createElement('canvas'); pic.width = pic.height = 1024; const px = pic.getContext('2d'); let got = false;
    try { if (src && src.width) { px.drawImage(src, 0, 0, 1024, 1024); const d = px.getImageData(512, 512, 1, 1).data; got = d[3] > 0 } } catch (e) { got = true }
    pic.hidden = !got; col.append(pic);
    if (n && /^[\w-]{11}$/.test(n.yt || '')) { const T = [`https://i.ytimg.com/vi/${n.yt}/hq720.jpg`, `https://i.ytimg.com/vi/${n.yt}/hqdefault.jpg`, `https://i.ytimg.com/vi/${n.yt}/mqdefault.jpg`], im = new Image(); const go = () => { const u = T.shift(); if (u) im.src = u };
      im.onload = () => { if (im.naturalWidth < 200) return go(); const z = Math.min(im.naturalWidth, im.naturalHeight); px.drawImage(im, (im.naturalWidth - z) / 2, (im.naturalHeight - z) / 2, z, z, 0, 0, 1024, 1024); pic.hidden = false }; im.onerror = go; go() }
    if (!n) return; const h = document.createElement('h2'); h.textContent = n.t || ''; const sub = document.createElement('p'); sub.className = 'sub'; sub.textContent = [n.a, n.y].filter(Boolean).join(', '); col.append(h, sub);
    const body = document.createElement('div'); col.append(body); const tell = D => { if (!sheet.contains(body)) return; body.textContent = ''; try { if (window.RRStory) RRStory.draw(body, n, D, link) } catch (e) { } }; tell(null); try { if (typeof RRSupport === 'object' && RRSupport.get) RRSupport.get({ a: n.a, t: n.t }, D => tell(D)).then(D => D && tell(D)).catch(() => { }) } catch (e) { }
    const hi = document.createElement('p'); hi.className = 'hint'; hi.textContent = 'Tap anywhere to put the record back'; col.append(hi) };
  /* v32 (Anton, 27 Dec, 00:52): for the curious, quietly under the record's name: the digital release on Bandcamp, where the
     artist is paid, and the record on Discogs (vinyl, CD, every pressing). Only the exact pages that MusicBrainz' open data names
     (RRSupport), never a guess; no prices, no pictures of theirs. Nothing shows when neither is known */
  const wh = document.createElement('p'); wh.id = 'lvbuy'; const wst = document.createElement('style'); wst.textContent = '#lvbuy{margin:4px 0 0;font-size:12px;line-height:1.4;color:var(--soft,#9a9a9a);opacity:.85}#lvbuy:empty{display:none}@media(max-width:699px){#lvbuy{display:none}}#lvbuy a{color:inherit;text-decoration:underline;text-underline-offset:2px}#lvbuy a+a::before,#lvbuy .svc+a::before{content:"·";display:inline-block;margin:0 7px;text-decoration:none}#lvbuy .svc{display:block;margin-top:2px;font-size:12px!important;font-weight:400!important;color:inherit!important}#lvbuy .svc+a::before{content:"";margin:0 4px 0 0}'; document.head.append(wst);
  let WK = '';
  setInterval(() => { const C = window.CRUISE, n = C && C.rec, t = document.getElementById('track'); if (!t) return; if (!wh.isConnected) t.append(wh); const k = n ? n.a + '|' + n.t : ''; if (k === WK) return; WK = k; wh.textContent = ''; if (!n || typeof RRSupport !== 'object' || !RRSupport.get) return;
    const put = D => { if (WK !== k || !D) return; const bc = (D.buy || []).find(l => /bandcamp\.com\/(album|track)\//.test(l.url || '')) || (D.buy || []).find(l => /\.bandcamp\.com/.test(l.url || '') && l.direct), dg = (D.look || []).find(l => /discogs\.com\/(\w\w\/)?(release|master)\//.test(l.url || '')); wh.textContent = '';
      const a = (u, txt) => { const x = document.createElement('a'); x.href = u; x.target = '_blank'; x.rel = 'noopener'; x.textContent = txt; wh.append(x) };
      const dga = !dg && (D.look || []).find(l => /discogs\.com\/(\w\w\/)?artist\//.test(l.url || ''));
      if (bc) a(bc.url, /\/(album|track)\//.test(bc.url) ? 'Buy the digital release on Bandcamp' : bc.label ? 'The label on Bandcamp' : 'The artist on Bandcamp');
      if (dg) a(dg.url, 'This release on Discogs, vinyl and other pressings'); else if (dga) a(dga.url, 'Every record on Discogs');
      /* Anton, 27 Dec, 01:09: and the exact page of this very track on every streaming service that has it (RRSupport's add: open
         data from MusicBrainz and ListenBrainz' id tables; a search is never called this track's page) */
      const st = (D.add || []).filter(l => /^https:\/\//.test(l.url || '') && l.name); if (/^[\w-]{11}$/.test(n.yt || '')) st.push({ name: 'YouTube Music', url: 'https://music.youtube.com/watch?v=' + n.yt }); if (st.length) { const ln = document.createElement('span'); ln.className = 'svc'; ln.textContent = 'This track on'; wh.append(ln); const seen = new Set(); for (const l of st) { if (seen.has(l.name)) continue; seen.add(l.name); a(l.url, l.name) } } };
    try { RRSupport.get({ a: n.a, t: n.t }, put).then(put).catch(() => { }) } catch (e) { } }, 1000);
  const cover = on => { on = on == null ? !B.classList.contains('lvcover') : on; B.classList.toggle('lvcover', on);
    if (on) { fill(); sheet.hidden = false; sheet.scrollTop = 0; requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('on'))) } else { sheet.classList.remove('on'); setTimeout(() => { if (!B.classList.contains('lvcover')) sheet.hidden = true }, 420) } };
  document.addEventListener('click', e => { const c = e.target.closest && e.target.closest('#place.hand'); if (!c || !(B.classList.contains('lv1') || B.classList.contains('lv2')) || e.target.closest('a,button')) return; const x = c.querySelector('button.x'); if (x) x.click() });
  addEventListener('keydown', e => { if (e.code === 'Escape') { const c = document.querySelector('#place.hand:not([hidden]) button.x'); if (c) c.click() } });
  /* the record's name opens its page on every level (the info button is gone) */
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#track') && !e.target.closest('a,button')) cover(true) });
  const tst = document.createElement('style'); tst.textContent = '#track{cursor:pointer}'; document.head.append(tst);
  /* Anton, 27 Dec, 02:55: when the picture is itself a record with its own hole, its hole goes onto ours. A copy of the picture is read
     at 96 px; the darkest or brightest small round spot near the middle, clearly apart from what is round it, is taken for the hole, and
     the picture is moved and enlarged just enough to put it on the centre. No spot clear enough: the picture stays as it is.
     (The record no longer turns: it made Anton dizzy, 02:55.) */
  let HK = ''; const SV = () => $('#sleeve');
  const hole = (im) => { const N = 96, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); const z = Math.min(im.naturalWidth, im.naturalHeight);
    x.drawImage(im, (im.naturalWidth - z) / 2, (im.naturalHeight - z) / 2, z, z, 0, 0, N, N); const d = x.getImageData(0, 0, N, N).data, L = new Float32Array(N * N); for (let i = 0; i < N * N; i++) L[i] = (.2126 * d[i * 4] + .7152 * d[i * 4 + 1] + .0722 * d[i * 4 + 2]) / 255;
    const at = (cx, cy, r0, r1) => { let s = 0, q = 0, n = 0; for (let y = Math.max(0, Math.floor(cy - r1)); y <= Math.min(N - 1, Math.ceil(cy + r1)); y++) for (let X = Math.max(0, Math.floor(cx - r1)); X <= Math.min(N - 1, Math.ceil(cx + r1)); X++) { const rr = Math.hypot(X - cx, y - cy); if (rr < r0 || rr > r1) continue; const v = L[y * N + X]; s += v; q += v * v; n++ } const m = n ? s / n : 0; return [m, n ? Math.sqrt(Math.max(0, q / n - m * m)) : 1] };
    let best = null; for (let cy = N * .3; cy <= N * .7; cy += 1) for (let cx = N * .3; cx <= N * .7; cx += 1) for (const r of [1.6, 2.2, 3]) { const [mi, si] = at(cx, cy, 0, r), [mo, so] = at(cx, cy, r + 1, r * 2.6 + 1), sc = Math.abs(mi - mo) - si - .5 * so; if (!best || sc > best.sc) best = { sc, cx, cy, r } }
    return best && best.sc > .32 ? { dx: best.cx / N - .5, dy: best.cy / N - .5 } : null };
  setInterval(() => { const C = window.CRUISE, n = C && C.rec, v = n && n.yt; if (!v || v === HK) return; HK = v; const e = SV(); if (e) { e.style.setProperty('--hx', '0%'); e.style.setProperty('--hy', '0%'); e.style.setProperty('--hs', 1) }
    if (!/^[\w-]{11}$/.test(v)) return; const T = [`https://i.ytimg.com/vi/${v}/hq720.jpg`, `https://i.ytimg.com/vi/${v}/hqdefault.jpg`], im = new Image(); im.crossOrigin = 'anonymous'; const go = () => { const u = T.shift(); if (u) im.src = u };
    im.onload = () => { if (HK !== v) return; if (im.naturalWidth < 200) return go(); let h = null; try { h = hole(im) } catch (x) { return } const e = SV(); if (!h || !e || (Math.abs(h.dx) < .012 && Math.abs(h.dy) < .012)) return; const s = 1 + 2 * Math.max(Math.abs(h.dx), Math.abs(h.dy)) + .02;
      e.style.setProperty('--hs', s.toFixed(3)); e.style.setProperty('--hx', (-h.dx * s * 100).toFixed(2) + '%'); e.style.setProperty('--hy', (-h.dy * s * 100).toFixed(2) + '%') }; im.onerror = go; go() }, 1200);
  /* Anton, 27 Dec, 02:17: without the info button the dial read as an open circle. Its place stays, and it opens the record's page */
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#about'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); cover(!B.classList.contains('lvcover')) }, true);
  addEventListener('keydown', e => { if (e.code === 'KeyI' && !e.metaKey && !e.ctrlKey && !e.altKey && !/input|textarea/i.test(e.target.tagName) && !e.target.isContentEditable) { e.preventDefault(); e.stopImmediatePropagation(); cover(!B.classList.contains('lvcover')) } }, true);
  addEventListener('keydown', e => { if (e.code === 'Escape' && B.classList.contains('lvcover')) { SHUT = performance.now(); cover(false) } });
  sheet.addEventListener('click', e => { if (e.target.closest('a,button')) return; SHUT = performance.now(); cover(false) });
  for (const ev of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, () => { ACT = performance.now() }, { capture: true, passive: true });
   /* the sleeve in front goes back at the next touch, wherever it is */
  let sv = null; cv.addEventListener('pointerdown', e => { sv = { x: e.clientX, y: e.clientY, t: performance.now() } });
  cv.addEventListener('pointerup', e => { if (!sv) return; const dx = e.clientX - sv.x, dy = e.clientY - sv.y; if (Math.abs(dy) > 60 && Math.abs(dy) > Math.abs(dx) * 1.4) { cover(dy < 0); sv = 'swiped' } else sv = null });
  document.addEventListener('click', e => { if (!(lv === 1 || lv === 2) || !e.target.closest || !e.target.closest('#sleeve')) return; e.preventDefault(); e.stopPropagation(); if (performance.now() - SHUT > 500) cover(true) }, true);   /* the label is the cover: a tap on it brings the sleeve forward */
  addEventListener('keydown', e => { if (e.code === 'Escape' && B.classList.contains('lvcover')) cover(false) });
  cv.addEventListener('click', e => { if (sv === 'swiped') { sv = null; return } if (performance.now() - SHUT < 500) return; const q = pick(e.clientX, e.clientY), C = window.CRUISE; if (q && q.cover) return cover(); if (!q || !C) return; if (q.p) C.go(q.p.id); else if (hot && hot.k === q.s.k && P[q.s.k]) C.go(P[q.s.k][0]); else hot = q.s });

  /* level 2: a swipe along the strip of records */
  let sw = null; addEventListener('pointerdown', e => { sw = lv === 2 && e.target.closest && e.target.closest('#strip') ? { x: e.clientX, y: e.clientY } : null }, true);
  addEventListener('pointerup', e => { if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null; if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx)) return; e.preventDefault(); e.stopPropagation(); (dx < 0 ? $('#next') : $('#prev')).click() }, true);

  const apply = n => { for (const k of [1, 2, 3]) B.classList.toggle('lv' + k, k === n) };
  const plat = n => { const C = window.CRUISE; if (C && C.platform) try { C.platform(n === 2) } catch (e) { } };
  /* the switch to and from the Player is one move of the camera: out of the axis to the side, the ride's picture coming up under it
     at the end; or back the same way, the stations coming out on the ribs once the camera looks down the tunnel again */
  /* the Ride starts on the platform at once, not on the way out of a place */
  const toPlat = () => { const C = window.CRUISE; plat(2); try { if (C && C.G && C.G.out) C.G.out() } catch (e) { } };
  const SCN = () => $('#scn'), slide = (on, ms) => { const c = SCN(); if (!c) return; c.style.webkitMaskImage = c.style.maskImage = 'linear-gradient(90deg,transparent,#000 18%)'; c.style.transition = 'none'; c.style.transform = on ? 'translateX(' + Math.round(innerWidth * .6) + 'px)' : 'none';
    requestAnimationFrame(() => requestAnimationFrame(() => { c.style.transition = 'transform ' + ms + 'ms cubic-bezier(.2,.7,.2,1)'; c.style.transform = on ? 'none' : 'translateX(' + Math.round(innerWidth * .6) + 'px)' })) };
  const unslide = () => { const c = SCN(); if (c) c.style.transition = c.style.transform = c.style.webkitMaskImage = c.style.maskImage = '' };
  function set(n, quiet) {
    const C = window.CRUISE; if (n === 4) { const d = $('#mydepot'); if (d) d.click(); return }
    if (M) return; const was = lv, from0 = stage(), move = !quiet && !calm && was !== n && B.classList.contains('lv' + was) && from0, from = move && (was === 1 || n === 1) ? from0 : null; if (DBG) document.title = 'lv ' + was + '>' + n + (move ? ' move' : from0 ? ' cut' : ' no camera');
    lv = n; put('rr-level', String(n)); for (const b of nav.children) b.setAttribute('aria-pressed', +b.dataset.lv === n);
    const end = (ms, f) => setTimeout(() => { f && f(); B.classList.remove('lvx'); M = null }, ms);
    if (move && was === 1 && n === 2) {   /* Player to Ride: the camera stays, the platform comes in from the right */
      M = { dir: 'rin', t0: performance.now(), dur: 1400 * SLOW }; toPlat(); apply(2); slide(true, 1300 * SLOW); end(1400 * SLOW, unslide);
    } else if (move && was === 2 && n === 1) {   /* and away again to the right */
      Z1 = Math.round(from0.z / STEP) * STEP; M = { dir: 'rout', t0: performance.now(), dur: 1100 * SLOW }; B.classList.add('lvx'); slide(false, 1000 * SLOW); end(1100 * SLOW, () => { apply(1); plat(1); unslide() });
    } else if (move && was === 2 && n === 3) {   /* Ride to City: the stage's camera turns to the side by itself (rrstage), the stations go */
      M = { dir: 'gone', t0: performance.now(), dur: 700 * SLOW }; B.classList.add('lvx'); apply(3); plat(3); end(700 * SLOW);
    } else if (move && was === 3 && n === 2) {
      M = { dir: 'come', t0: performance.now(), dur: 1200 * SLOW }; apply(2); plat(2); end(1200 * SLOW);
    } else if (from && was === 1) {
      Z1 = Math.round((from.z - 3.6) / STEP) * STEP; M = { dir: 'out', t0: performance.now(), dur: 1700 * SLOW }; B.classList.add('lvgo'); plat(n);
      setTimeout(() => { apply(n); B.classList.remove('lvgo'); B.classList.add('lvx'); cv.style.transition = 'opacity .6s'; cv.style.opacity = '0';
        setTimeout(() => { B.classList.remove('lvx'); cv.style.transition = cv.style.opacity = ''; M = null }, 650) }, 1700 * SLOW);
    } else if (from && n === 1) {
      Z1 = Math.round((from.z - 3.6) / STEP) * STEP; M = { dir: 'in', from, t0: performance.now() + 450, dur: 1500 * SLOW }; cv.style.transition = 'none'; cv.style.opacity = '0'; B.classList.add('lvx');
      requestAnimationFrame(() => requestAnimationFrame(() => { cv.style.transition = 'opacity .45s'; cv.style.opacity = '1' }));
      setTimeout(() => { B.classList.add('lvin'); apply(1); plat(1); requestAnimationFrame(() => requestAnimationFrame(() => B.classList.remove('lvin'))) }, 450);
      setTimeout(() => { B.classList.remove('lvx'); cv.style.transition = cv.style.opacity = ''; M = null }, 450 + 1530 * SLOW);
    } else { apply(n); if (n === 2) toPlat(); else plat(n) }
    if (!quiet && C && C.ch) { const h = $('#hint'); if (h) { h.textContent = n === 1 ? 'Player: the music and the map. Point at a station to see its places' : n === 2 ? 'Ride: the platform, and the map over it' : 'City: the whole ride'; h.classList.add('on'); setTimeout(() => h.classList.remove('on'), 4000) } }
  }
  addEventListener('keydown', e => { if (!e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; const n = { Digit1: 1, Digit2: 2, Digit3: 3, Digit4: 4 }[e.code]; if (n) { e.preventDefault(); e.stopImmediatePropagation(); set(n) } }, true);
  /* the level is set once the ride has begun (the platform needs a started game) */
  const wait = setInterval(() => { if ($('#door.gone')) { clearInterval(wait); B.classList.add('started'); if (get('rr-welcomed')) set(lv, true); else welcome() } }, 400);
  /* the first visit: whoever comes for the first time lands in the Arrivals hall and is shown, lightly, only how to steer.
     It comes once by itself; Skip ends it. Kept in this browser as rr-welcomed and nothing else */
  const STEPS = [['You have just landed in the Arrivals hall.', 'The camera rides by itself. Drag, or turn the phone, to look round.', null],
    ['Play is in the middle.', 'Focus, above it, keeps this sound. Not the vibe, below it, changes the mood.', '#play'],
    ['The heart is more like this.', 'The cross: never here again. The arrows go back and on.', '#keep'],
    ['The stations are on the line at the top.', 'Player, Ride and City change how much of the city you see. Have a good trip.', '#lv']];
  function welcome() {
    if (get('rr-welcomed')) return; put('rr-welcomed', '1'); const C = window.CRUISE, at = new URLSearchParams(location.search).get('at'); set(3, true); if (at) STEPS[0][0] = 'You are in the city.'; else if (C && C.go) try { C.go((P.fresh && P.fresh[0]) || 'fresh/gate-a') } catch (e) { }
    const w = document.createElement('section'); w.id = 'hello'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'How to steer'); document.body.append(w); let i = 0, tm = 0;
    const css = document.createElement('style'); css.textContent = `#hello{position:fixed;left:50%;top:calc(104px + env(safe-area-inset-top));transform:translateX(-50%);width:min(420px,calc(100vw - 32px));padding:16px 18px 12px;border-radius:16px;background:#0b0b0ce8;box-shadow:0 0 0 1px #ffffff26,0 10px 40px #000a;z-index:30;color:var(--ink,#eee)}#hello b{display:block;font-size:17px;margin-bottom:4px}#hello p{margin:0 0 12px;color:var(--soft,#bbb);font-size:14px;line-height:1.4}#hello div{display:flex;justify-content:space-between;align-items:center}#hello small{color:var(--soft,#999)}#hello button{min-height:34px;padding:0 14px;border-radius:17px;background:#ffffff1c}#hello .go{background:var(--ink,#eee);color:#111}.lit{box-shadow:0 0 0 2px var(--ring,#fc0),0 0 18px var(--ring,#fc0)!important;border-radius:22px}`; document.head.append(css);
    const show = () => { clearTimeout(tm); document.querySelectorAll('.lit').forEach(e => e.classList.remove('lit')); if (i >= STEPS.length) { w.remove(); return } const [h, t, at] = STEPS[i], el = at && $(at); if (el) el.classList.add('lit');
      w.innerHTML = `<b>${h}</b><p>${t}</p><div><small>${i + 1} of ${STEPS.length}</small><span><button class="skip">Skip</button> <button class="go">${i < STEPS.length - 1 ? 'Next' : 'Done'}</button></span></div>`;
      w.querySelector('.go').onclick = () => { i++; show() }; w.querySelector('.skip').onclick = () => { i = STEPS.length; show() } };
    setTimeout(show, 1200);
  }
  window.RRLevels = { set, welcome, get level() { return lv }, axis: () => (lv === 2 || (M && M.dir === 'rout')) && AXV ? AXV : null };
})();
