/* nav.js (v32, Anton 26 Dec): the way to every small station.
   1. The line of stations at the top: a station no longer starts a ride when you press it. Its places slide out under it as a menu,
      each with what plays there; a place goes there, "On the map" opens the map on that station.
   2. Go (and C) open the map of the city in 3D, the same city as the 3D map of places (rrcity.js), steered like a globe app:
      drag moves the ground, right drag or Shift+drag turns and tilts it, the wheel and two fingers zoom, a double click goes closer.
      From the whole city to a station: its places come out of it as a menu and stand lit on their lots; pointing at one draws the way
      there from where you are, with its length; a click goes there.
   It replaces RRAtlas (atlas.js) for the game, under the same name, so every key and button that opened the old map opens this one.
   Nothing is drawn over the YouTube player: the map lies under it. */
(function () {
  'use strict';
  const $ = q => document.querySelector(q), TAU = Math.PI * 2, C = () => window.CRUISE, G = window.RRGrow, CITY = window.RRCity, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  if (!G || !CITY) return;
  const LINE = ['fresh', 'tube', 'global', 'club', 'clock', 'cellar', 'taste'], HUE = ['#ff5b2e', '#eab54e', '#62b3bd', '#a3a0f5'], BG = '#070708', FG = '#f3eee5';
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e };
  const home = id => String(id || '').split('/')[0], name = k => (C() && C().names && C().names[k]) || ({ taste: 'Deepot' })[k] || k;
  const open = () => { const L = (C() && C().lists) || {}; return Object.keys(L).filter(id => id.includes('/') && CITY.lot(id)) };
  /* v38: the small rooms of a station: a dot on its lot, the name when you point at it */
  const smallOf = k => { const L = (C() && C().lists) || {}, P = (window.RRSites && RRSites.PLACE) || {}; return Object.keys(P).filter(id => home(id) === k && P[id].in && !L[id] && CITY.lot(id) && G.place(id)) };
  const placesOf = k => open().filter(id => home(id) === k);
  const pname = id => (G.place(id) || {}).name || id.split('/')[1];
  const plays = id => { const L = (C() && C().lists && C().lists[id]) || []; return [...new Set(L.map(t => t.a))].slice(0, 3).join(', ') };
  const colOf = k => HUE[G.LEVEL[k] || 0];

  const css = el('style'); css.textContent = `
#line .sub{position:absolute;top:100%;left:50%;transform:translate(-50%,-6px);min-width:230px;max-width:300px;padding:6px;border-radius:14px;background:#0b0b0df2;box-shadow:0 0 0 1px #ffffff22,0 14px 40px #000c;opacity:0;pointer-events:none;transition:opacity .18s,transform .22s cubic-bezier(.2,.8,.2,1);z-index:13;text-align:left}
#line .sub.on{opacity:1;transform:translate(-50%,6px);pointer-events:auto}
body.quiet #line:has(.sub.on){opacity:1!important;pointer-events:auto!important;transform:none}
#line .sub b{display:block;padding:6px 10px 4px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--c)}
#line .sub button{display:block;width:100%;min-height:0;padding:7px 10px;border-radius:9px;text-align:left;background:none;color:var(--ink,#eee);font-size:13.5px;text-shadow:none;white-space:normal}
#line .sub button::after{display:none}#line .sub button:hover,#line .sub button:focus-visible{background:#ffffff14}
#line .sub button small{display:block;color:var(--soft,#999);font-size:11.5px;margin-top:1px}
#line .sub button.here{box-shadow:inset 2px 0 0 var(--c)}#line .sub .map{color:var(--soft,#aaa);font-size:12.5px;border-top:1px solid #ffffff14;border-radius:0 0 9px 9px;margin-top:4px}
#nav{position:fixed;inset:0;z-index:8;background:${BG};color:${FG};animation:navin .35s ease;touch-action:none;user-select:none;-webkit-user-select:none}
@keyframes navin{from{opacity:0}to{opacity:1}}
#nav canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab}#nav canvas.drag{cursor:grabbing}
#nav .crumb{position:absolute;left:16px;top:calc(14px + env(safe-area-inset-top));display:flex;gap:4px;align-items:center;flex-wrap:wrap;max-width:calc(100% - 120px)}
#nav .crumb button{min-height:34px;padding:0 12px;border-radius:17px;background:#16161ad9;box-shadow:0 0 0 1px #ffffff22;color:${FG};font-size:13px}
#nav .crumb button:last-child{background:#f3eee5;color:#111}#nav .crumb i{opacity:.45;font-style:normal}
#nav .tools{position:absolute;right:16px;bottom:calc(20px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:6px}
#nav .tools button,#nav .x{width:42px;height:42px;min-height:0;padding:0;border-radius:50%;background:#16161ad9;box-shadow:0 0 0 1px #ffffff26;color:${FG};font-size:19px;line-height:1}
#nav .x{position:absolute;left:auto;right:16px;top:calc(14px + env(safe-area-inset-top))}
#nav .tools .cmp svg{width:22px;height:22px;transition:transform .2s}
#nav .menu{position:absolute;width:250px;padding:6px;border-radius:14px;background:#0b0b0df0;box-shadow:0 0 0 1px #ffffff22,0 14px 40px #000c;max-height:calc(100dvh - 150px);overflow-y:auto;transform-origin:0 0;animation:menu .28s cubic-bezier(.2,.8,.2,1)}
@keyframes menu{from{opacity:0;transform:scale(.9) translateY(-6px)}to{opacity:1;transform:none}}
#nav .menu b{display:block;padding:6px 10px 2px;font-size:15px}#nav .menu p{margin:0 10px 6px;font-size:12px;color:#aaa;line-height:1.35}
#nav .menu button{display:block;width:100%;padding:7px 10px;border-radius:9px;text-align:left;background:none;color:${FG};font-size:13.5px}
#nav .menu button:hover,#nav .menu button.on{background:#ffffff16}#nav .menu button small{display:block;color:#999;font-size:11.5px;margin-top:1px}
#nav .tip{position:absolute;left:50%;bottom:calc(22px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:8px 14px;border-radius:16px;background:#16161ae6;font-size:12.5px;color:#ccc;pointer-events:none;max-width:calc(100% - 140px);text-align:center}
@media(max-width:699px){#nav .menu{left:10px!important;right:74px;top:auto!important;bottom:calc(18px + env(safe-area-inset-bottom));width:auto;display:flex;gap:4px;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;padding:6px;transform-origin:50% 100%}#nav .menu b,#nav .menu p{display:none}#nav .menu button{flex:0 0 auto;width:auto;max-width:62vw;scroll-snap-align:start;background:#ffffff0c;white-space:nowrap}#nav .menu button small{white-space:normal;max-width:52vw}#nav .tip{display:none}}`;
  document.head.append(css);

  /* ---------- 1. the line at the top: a station opens its places ---------- */
  let shown = null, hoverT = 0;
  function sub(b) {
    const k = b.dataset.k; if (!k || k === 'deep') return null; let s = b.querySelector('.sub'); if (s) return s;
    s = el('div', 'sub'); s.setAttribute('role', 'menu'); s.append(el('b', '', name(k)));
    for (const id of placesOf(k)) { const it = el('button'); it.setAttribute('role', 'menuitem'); it.append(pname(id)); const w = plays(id); if (w) it.append(el('small', '', w)); if (C() && C().micro === id) it.classList.add('here'); it.onclick = e => { e.stopPropagation(); hide(); C().go(id) }; s.append(it) }
    const m = el('button', 'map', 'On the map of the city'); m.onclick = e => { e.stopPropagation(); hide(); NAV.open(k) }; s.append(m);
    b.append(s); return s;
  }
  function show(b) { if (shown && shown.parentNode === b) return; hide(); const s = sub(b); if (!s) return; s.querySelectorAll('button').forEach(x => x.classList.toggle('here', !!(C() && C().micro && x.textContent.startsWith(pname(C().micro)) && home(C().micro) === b.dataset.k))); requestAnimationFrame(() => s.classList.add('on')); shown = s; b.setAttribute('aria-expanded', 'true') }
  function hide() { if (!shown) return; shown.classList.remove('on'); shown.parentNode.setAttribute('aria-expanded', 'false'); shown = null }
  function wire() {
    const bs = [...document.querySelectorAll('#line > button')]; if (!bs.length) return false;
    for (const b of bs) { if (!b.dataset.k || b.dataset.k === 'deep') continue; b.setAttribute('aria-haspopup', 'menu'); b.onclick = e => { if (e.target.closest('.sub')) return; e.preventDefault(); shown && shown.parentNode === b ? hide() : show(b) };
      b.addEventListener('pointerenter', e => { if (e.pointerType !== 'mouse') return; clearTimeout(hoverT); hoverT = setTimeout(() => show(b), 160) }); b.addEventListener('pointerleave', e => { if (e.pointerType !== 'mouse') return; clearTimeout(hoverT); hoverT = setTimeout(() => { if (shown && shown.parentNode === b) hide() }, 380) }) }
    return true;
  }
  addEventListener('pointerdown', e => { if (shown && !e.target.closest('#line')) hide() }, true);
  addEventListener('keydown', e => { if (e.key === 'Escape' && shown) { hide(); e.stopImmediatePropagation() } }, true);
  const w0 = setInterval(() => { if (C() && C().lists && wire()) clearInterval(w0) }, 500);

  /* ---------- 2. the map in 3D ---------- */
  let box = null, cv = null, g = null, cam = null, fly = null, sel = null, hot = null, menu = null, dirty = true, raf = 0, W = 0, H = 0, D = 1, tip = null, crumb = null, cmp = null;
  /* the part of the screen the YouTube player leaves free: the map centres what it shows there */
  const free = () => { const pl = $('#player'), b = pl && !pl.hidden && pl.getBoundingClientRect(), m = menu && W < 700 ? menu.getBoundingClientRect().top - 10 : H; if (!b || !b.width) return [0, 0, W, m];
    return [[0, 0, b.left - 10, m], [b.right + 10, 0, W, m], [0, b.bottom + 10, W, m], [0, 0, W, Math.min(m, b.top - 10)]].sort((p, q) => (q[2] - q[0]) * (q[3] - q[1]) - (p[2] - p[0]) * (p[3] - p[1]))[0] };
  const aim = (p, a, t, s) => { const f = free(), fx = (f[0] + f[2]) / 2, fy = (f[1] + f[3]) / 2, c = { x: p[0], y: p[1], a, t, s }, q = CITY.ground(c, W, H, W - fx, H - fy); return Object.assign(c, { x: q[0], y: q[1] }) };
  const WHOLE = () => { const f = free(), fw = f[2] - f[0], fh = f[3] - f[1]; return aim([0, 0], .35, .62, Math.min(fw / 2500, fh / (2900 * .62)) * .95) };
  const at = k => k.includes('/') ? CITY.lot(k).p : CITY.at(k);
  const P = () => CITY.project(cam, W, H);
  const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  function flyTo(to, ms = 900) { const from = Object.assign({}, cam); let da = to.a - from.a; da = Math.atan2(Math.sin(da), Math.cos(da)); fly = { from, to: Object.assign({}, to, { a: from.a + da }), t0: performance.now(), ms }; dirty = true }
  const view = id => { if (!id) return WHOLE(); const p = at(id), sm = id.includes('/') ? 1.9 : 1, f = free(); return aim(p, cam.a, clamp(cam.t, .5, .8), Math.min(f[2] - f[0], f[3] - f[1], 900) / 900 * sm) };

  /* the way from where you are to a place: on foot out of the station, by train along the line, on foot to the door */
  function way(to) {
    const now = C() && (C().micro || C().ch); if (!now || !to || now === to) return null; const a = home(now), b = home(to), lotA = CITY.lot(now), lotB = CITY.lot(to); let pts = [];
    try { if (a === b) pts = lotA && lotB ? CITY.walk(now, to) : lotB ? CITY.leg(to) : CITY.leg(now).reverse(); else { if (lotA) pts = pts.concat(CITY.leg(now).reverse()); pts = pts.concat(CITY.run(a, b)); if (lotB) pts = pts.concat(CITY.leg(to)) } } catch (e) { return null }
    const m = (CITY.path(now, to) || []).reduce((s, q) => s + q.m, 0), stops = Math.abs(LINE.indexOf(b) - LINE.indexOf(a)); return { pts, m, stops };
  }
  function paint() {
    const now = performance.now(); if (fly) { const u = clamp((now - fly.t0) / fly.ms, 0, 1), e = ease(u); cam = {}; for (const k of ['x', 'y', 'a', 't']) cam[k] = fly.from[k] + (fly.to[k] - fly.from[k]) * e; cam.s = Math.exp(Math.log(fly.from.s) + (Math.log(fly.to.s) - Math.log(fly.from.s)) * e); if (u >= 1) { fly = null } dirty = true }
    if (!dirty) return; dirty = false; g.setTransform(D, 0, 0, D, 0, 0);
    const lit = new Map(); for (const id of open()) lit.set(id, { on: 1 });
    CITY.draw(g, cam, W, H, { bg: BG, fg: FG, c: HUE, open: lit, sel: sel ? home(sel) : null, own: C() && C().ch, depth: sel ? null : undefined });
    const pr = P(), line = CITY.curve.map(p => pr(p));
    /* the line, bright, and the way to where you point */
    g.lineJoin = g.lineCap = 'round'; g.beginPath(); line.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.strokeStyle = 'rgba(243,238,229,.85)'; g.lineWidth = Math.max(1.6, 9 * cam.s); g.stroke();
    const target = hot || (sel && sel.includes('/') ? sel : null), w = target ? way(target) : null;
    if (w && w.pts.length > 1) { const q = w.pts.map(p => pr(p)); g.beginPath(); q.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.strokeStyle = colOf(home(target)); g.lineWidth = Math.max(2.4, 7 * cam.s); g.setLineDash([]); g.globalAlpha = .95; g.stroke(); g.globalAlpha = 1;
      const e2 = q[q.length - 1]; g.beginPath(); g.arc(e2[0], e2[1], 6, 0, TAU); g.fillStyle = colOf(home(target)); g.fill() }
    /* the stations: a disc in the colour of its ring, its name on a pill */
    g.textBaseline = 'middle'; g.textAlign = 'center';
    for (const k of LINE) { const q = pr(CITY.at(k)), here = C() && C().ch === k, on = sel && home(sel) === k, c = colOf(k), r = 7 + (on ? 3 : 0);
      g.beginPath(); g.arc(q[0], q[1], r + 4, 0, TAU); g.fillStyle = BG; g.fill(); g.beginPath(); g.arc(q[0], q[1], r, 0, TAU); g.fillStyle = c; g.fill();
      if (here) { const u = (now / 1600) % 1; g.beginPath(); g.arc(q[0], q[1], r + 6 + u * 18, 0, TAU); g.strokeStyle = `rgba(243,238,229,${.7 * (1 - u)})`; g.lineWidth = 1.5; g.stroke(); dirty = true }
      const t = name(k) + (here ? '  · you are here' : ''); g.font = `${on ? 700 : 600} 13px Inter, system-ui, sans-serif`; const tw = g.measureText(t).width + 18, ty = q[1] - r - 20;
      g.fillStyle = on ? FG : 'rgba(22,22,26,.88)'; rr(q[0] - tw / 2, ty - 12, tw, 24, 12); g.fill(); g.strokeStyle = c; g.lineWidth = 1; g.stroke(); g.fillStyle = on ? '#111' : FG; g.fillText(t, q[0], ty) }
    /* the places of the open station, on their lots */
    if (sel) for (const id of smallOf(home(sel))) { const l = CITY.lot(id), q = pr(l.p, l.h + 8), h = hot === id || sel === id; g.beginPath(); g.arc(q[0], q[1], h ? 6 : 3.5, 0, TAU); g.fillStyle = h ? FG : colOf(home(id)); g.globalAlpha = h ? 1 : .7; g.fill(); g.globalAlpha = 1; if (h) { g.font = '700 12px Inter, system-ui, sans-serif'; g.textAlign = 'left'; const n = pname(id), tw = g.measureText(n).width + 14; g.fillStyle = FG; rr(q[0] + 9, q[1] - 11, tw, 22, 11); g.fill(); g.fillStyle = '#111'; g.fillText(n, q[0] + 16, q[1]); g.textAlign = 'center' } }
    if (sel) { const k = home(sel); for (const id of placesOf(k)) { const l = CITY.lot(id), q = pr(l.p, l.h + 8), h = hot === id || sel === id, c = colOf(k);
      g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0], q[1] - 16); g.strokeStyle = c; g.lineWidth = 1.2; g.stroke(); g.beginPath(); g.arc(q[0], q[1] - 18, h ? 6 : 4, 0, TAU); g.fillStyle = h ? FG : c; g.fill();
      g.font = `${h ? 700 : 500} 12px Inter, system-ui, sans-serif`; g.textAlign = 'left'; const n = pname(id), tw = g.measureText(n).width + 14; g.fillStyle = h ? FG : 'rgba(11,11,13,.86)'; rr(q[0] + 9, q[1] - 29, tw, 22, 11); g.fill(); g.fillStyle = h ? '#111' : FG; g.fillText(n, q[0] + 16, q[1] - 18); g.textAlign = 'center' } }
    if (cmp) cmp.style.transform = `rotate(${-cam.a}rad)`;
    if (menu) place();
    tip.textContent = w ? `${pname(target)}: ${w.stops ? `${w.stops} stop${w.stops > 1 ? 's' : ''} by train, ` : ''}${Math.max(50, Math.round(w.m / 10) * 10)} m from where you are. A click goes there` : sel ? 'Point at a place to see the way there. A click goes there' : 'Drag to move, right drag to turn and tilt, the wheel to zoom. Click a station';
  }
  function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath() }
  function loop() { raf = requestAnimationFrame(loop); paint() }

  /* the menu that slides out of a station */
  /* the menu sits beside the station, on the side away from its lots, never under the YouTube player */
  function place() { const k = home(sel), pr = P(), q = pr(CITY.at(k)), r = menu.getBoundingClientRect(), mw = r.width, mh = r.height;
    let l = q[0], t = q[1], rt = q[0], b = q[1]; for (const id of placesOf(k)) { const L = CITY.lot(id), p = pr(L.p, L.h + 30); l = Math.min(l, p[0]); rt = Math.max(rt, p[0] + 120); t = Math.min(t, p[1]); b = Math.max(b, p[1]) }
    const pl = $('#player'), pb = pl && !pl.hidden && pl.getBoundingClientRect(), y0 = clamp(q[1] - mh / 2, 64, H - mh - 80);
    const free = (x, y) => x >= 12 && x + mw <= W - 64 && !(pb && pb.width && x < pb.right + 8 && x + mw > pb.left - 8 && y < pb.bottom + 8 && y + mh > pb.top - 8);
    const C2 = [[rt + 24, y0], [l - 24 - mw, y0], [q[0] + 24, y0], [q[0] - 24 - mw, y0], [16, 64], [16, H - mh - 80]]; const c = C2.find(([x, y]) => free(x, y)) || C2[4];
    menu.style.left = c[0] + 'px'; menu.style.top = c[1] + 'px' }
  function openMenu(k) {
    if (menu) menu.remove(); menu = el('div', 'menu'); menu.setAttribute('role', 'menu'); menu.append(el('b', '', name(k)));
    const idea = (G.place(k) || {}).idea; if (idea) menu.append(el('p', '', idea));
    for (const id of placesOf(k)) { const b = el('button'); b.dataset.id = id; b.append(pname(id)); const w = plays(id); if (w) b.append(el('small', '', w)); b.onpointerenter = () => { hot = id; dirty = true; mark() }; b.onpointerleave = () => { if (hot === id) { hot = null; dirty = true; mark() } }; b.onclick = () => go(id); menu.append(b) }
    const S = smallOf(k); if (S.length) { const b = el('button', 'more', `${S.length} small rooms`); b.append(el('small', '', 'Dots on the map, or press here for the list')); b.onclick = () => { b.remove(); for (const id of S) { const r = el('button'); r.dataset.id = id; r.append(pname(id)); r.onpointerenter = () => { hot = id; dirty = true; mark() }; r.onpointerleave = () => { if (hot === id) { hot = null; dirty = true; mark() } }; r.onclick = () => go(id); menu.append(r) } place() }; menu.append(b) }
    box.append(menu); place();
  }
  const mark = () => menu && menu.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.id === hot));
  function crumbs() { crumb.textContent = ''; const add = (t, f) => { if (crumb.children.length) crumb.append(el('i', '', '›')); const b = el('button', '', t); b.onclick = f; crumb.append(b) };
    add('City', () => pick(null)); if (sel) add(name(home(sel)), () => pick(home(sel))); if (sel && sel.includes('/')) add(pname(sel), () => go(sel)) }
  function pick(k) { sel = k; hot = null; if (menu) { menu.remove(); menu = null } if (k) openMenu(home(k)); flyTo(view(k)); crumbs(); dirty = true }
  function go(id) { sel = id; crumbs(); flyTo(view(id), 650); setTimeout(() => { close(); const c = C(); if (c) c.go(id) }, 700) }

  /* fingers, mouse and keys, as in a globe app */
  const ptr = new Map(); let drag = null, moved = 0, last = 0;
  const ground = (x, y) => CITY.ground(cam, W, H, x, y);
  function hit(x, y) { const pr = P(); if (sel) for (const id of placesOf(home(sel))) { const l = CITY.lot(id), q = pr(l.p, l.h + 8); if (Math.hypot(q[0] - x, q[1] - 18 - y) < 16 || (x > q[0] + 6 && x < q[0] + 140 && Math.abs(y - (q[1] - 18)) < 12)) return id }
    if (sel) { let b = null, m = 13; for (const id of smallOf(home(sel))) { const l = CITY.lot(id), q = pr(l.p, l.h + 8), d = Math.hypot(q[0] - x, q[1] - y); if (d < m) { m = d; b = id } } if (b) return b }
    let best = null, bd = 30; for (const k of LINE) { const q = pr(CITY.at(k)), d = Math.min(Math.hypot(q[0] - x, q[1] - y), Math.hypot(q[0] - x, q[1] - 27 - y) * 1.3); if (d < bd) { bd = d; best = k } } return best }
  function zoomAt(x, y, f) { const a = ground(x, y); cam.s = clamp(cam.s * f, .1, 3.2); const b = ground(x, y); cam.x += a[0] - b[0]; cam.y += a[1] - b[1]; dirty = true }
  function wireMap() {
    cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY }); fly = null; moved = 0; drag = { turn: e.button === 2 || e.shiftKey || e.ctrlKey, x: e.clientX, y: e.clientY }; cv.classList.add('drag') });
    cv.addEventListener('pointermove', e => {
      const p = ptr.get(e.pointerId);
      if (!p) { const h = hit(e.clientX, e.clientY); const hp = h && h.includes('/') ? h : null; if (hp !== hot) { hot = hp; dirty = true; mark() } cv.style.cursor = h ? 'pointer' : 'grab'; return }
      const dx = e.clientX - p.x, dy = e.clientY - p.y; moved += Math.abs(dx) + Math.abs(dy);
      if (ptr.size === 2) { const [A, B] = [...ptr.values()], d0 = Math.hypot(A.x - B.x, A.y - B.y), a0 = Math.atan2(B.y - A.y, B.x - A.x), my0 = (A.y + B.y) / 2; p.x = e.clientX; p.y = e.clientY; const [A2, B2] = [...ptr.values()], d1 = Math.hypot(A2.x - B2.x, A2.y - B2.y), a1 = Math.atan2(B2.y - A2.y, B2.x - A2.x), my1 = (A2.y + B2.y) / 2;
        zoomAt((A2.x + B2.x) / 2, my1, d1 / Math.max(1, d0)); cam.a -= Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)); if (Math.abs(d1 - d0) < 3) cam.t = clamp(cam.t - (my1 - my0) / 400, .38, 1); dirty = true; return }
      p.x = e.clientX; p.y = e.clientY;
      if (drag && drag.turn) { cam.a -= dx / 260; cam.t = clamp(cam.t - dy / 320, .38, 1) } else { const a = ground(e.clientX - dx, e.clientY - dy), b = ground(e.clientX, e.clientY); cam.x += a[0] - b[0]; cam.y += a[1] - b[1] } dirty = true });
    const up = e => { ptr.delete(e.pointerId); cv.classList.remove('drag'); if (ptr.size) return; const was = drag; drag = null; if (moved > 6 || !was) return;
      const h = hit(e.clientX, e.clientY), t = performance.now(); if (h) { if (h.includes('/')) go(h); else if (sel && home(sel) === h && t - last < 900) go(placesOf(h)[0] || h); else pick(h) } last = t };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('dblclick', e => { const a = ground(e.clientX, e.clientY); flyTo({ x: a[0], y: a[1], a: cam.a, t: cam.t, s: clamp(cam.s * 2, .1, 3.2) }, 500) });
    cv.addEventListener('wheel', e => { e.preventDefault(); fly = null; zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY / 400)) }, { passive: false });
  }
  const KEYS = { ArrowLeft: () => pan(-1, 0), ArrowRight: () => pan(1, 0), ArrowUp: () => pan(0, -1), ArrowDown: () => pan(0, 1), Equal: () => zoomAt(W / 2, H / 2, 1.25), NumpadAdd: () => zoomAt(W / 2, H / 2, 1.25), Minus: () => zoomAt(W / 2, H / 2, .8), NumpadSubtract: () => zoomAt(W / 2, H / 2, .8),
    KeyQ: () => { cam.a -= .15; dirty = true }, KeyE: () => { cam.a += .15; dirty = true }, PageUp: () => { cam.t = clamp(cam.t - .08, .38, 1); dirty = true }, PageDown: () => { cam.t = clamp(cam.t + .08, .38, 1); dirty = true }, Digit0: () => pick(null), KeyN: () => flyTo(Object.assign({}, cam, { a: 0 }), 500) };
  function pan(x, y) { const a = ground(W / 2, H / 2), b = ground(W / 2 + x * 120, H / 2 + y * 120); cam.x += b[0] - a[0]; cam.y += b[1] - a[1]; dirty = true }
  addEventListener('keydown', e => { if (!box || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code, d = /^Digit([1-7])$/.exec(c);
    if (c === 'Escape' || c === 'KeyC') { e.preventDefault(); e.stopImmediatePropagation(); return sel ? pick(sel.includes('/') ? home(sel) : null) : close() }
    if (d) { e.preventDefault(); e.stopImmediatePropagation(); return pick(LINE[d[1] - 1]) }
    if (c === 'Enter' && hot) { e.preventDefault(); e.stopImmediatePropagation(); return go(hot) }
    if (KEYS[c]) { e.preventDefault(); e.stopImmediatePropagation(); KEYS[c]() } }, true);

  function size() { if (!cv) return; D = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * D; cv.height = H * D; dirty = true }
  function openNav(id) {
    if (box) return close(); const c = C(); if (c && c.shut) try { c.shut() } catch (e) { } hide();
    box = el('section'); box.id = 'nav'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Map of the city');
    cv = el('canvas'); cv.setAttribute('aria-label', 'The city in 3D. Drag to move it, right drag to turn it, the wheel to zoom'); g = cv.getContext('2d'); box.append(cv);
    crumb = el('nav', 'crumb'); crumb.setAttribute('aria-label', 'Where on the map'); box.append(crumb);
    const x = el('button', 'x', '\u00d7'); x.setAttribute('aria-label', 'Close the map'); x.onclick = close; box.append(x);
    const tools = el('div', 'tools'), b = (t, l, f) => { const q = el('button', '', t); q.setAttribute('aria-label', l); q.title = l; q.onclick = f; tools.append(q); return q };
    b('+', 'Closer', () => flyTo(Object.assign({}, cam, { s: clamp(cam.s * 1.6, .1, 3.2) }), 350)); b('\u2212', 'Farther', () => flyTo(Object.assign({}, cam, { s: clamp(cam.s / 1.6, .1, 3.2) }), 350));
    cmp = b('', 'North up (N)', () => flyTo(Object.assign({}, cam, { a: 0 }), 500)); cmp.classList.add('cmp'); cmp.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l4 9h-8z" fill="#ff5b2e"/><path d="M12 21l-4-9h8z" fill="#f3eee5"/></svg>';
    b('3D', 'Tilt the map', () => flyTo(Object.assign({}, cam, { t: cam.t > .8 ? .55 : 1 }), 500)); b('\u2302', 'The whole city', () => pick(null));
    box.append(tools); tip = el('div', 'tip'); box.append(tip); document.body.append(box); document.documentElement.classList.add('atlas');
    size(); cam = WHOLE(); wireMap(); sel = null; crumbs(); const p = $('#places'); if (p) p.setAttribute('aria-expanded', 'true');
    const start = id || (c && c.ch); if (start) setTimeout(() => pick(start.includes('/') ? home(start) : start), 250);
    loop();
  }
  function close() { if (!box) return; cancelAnimationFrame(raf); box.remove(); box = cv = g = menu = null; sel = hot = null; document.documentElement.classList.remove('atlas'); const p = $('#places'); if (p) p.setAttribute('aria-expanded', 'false') }
  addEventListener('resize', size);
  const NAV = { open: openNav, close, get on() { return !!box } };
  window.RRNav = NAV; window.RRAtlas = NAV;
})();
