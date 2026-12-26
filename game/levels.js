/* levels.js — v30 stage 4, first cut. One engine, four levels (PRODUCT.md, section 4):
     1 Player: the record big in the middle, the controls, the queue; behind them the rings of the tunnel and over them the map of the
       city as a constellation: the six stations always, the places of a station floating in round it when you point at it. A tap goes there.
     2 Ride: the platform and the tunnel; a swipe along the strip of records moves through the queue (left: next, right: back).
     3 City: the game as it was.
     4 Lab (for supporters, later): opens your Deepot; nothing is closed to anybody yet.
   The choice is kept in this browser (rr-level) and nothing else. Keys: Shift+1 … Shift+4. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), B = document.body, TAU = Math.PI * 2, get = k => { try { return localStorage.getItem(k) } catch (e) { return null } }, put = (k, v) => { try { localStorage.setItem(k, v) } catch (e) { } };
  const SIX = ['fresh', 'tube', 'global', 'club', 'clock', 'cellar'], HERE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
  let lv = +get('rr-level') || 3, P = {}, hot = null, over = null, cv, g, t0 = performance.now();
  fetch(HERE + 'places.json').then(r => r.json()).then(j => { for (const id of Object.keys(j)) if (id.includes('/')) (P[id.split('/')[0]] = P[id.split('/')[0]] || []).push(id) }).catch(() => { });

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
body.lv1 #sleeve{left:50%!important;top:42%!important;width:min(34vmin,320px)!important;height:min(34vmin,320px)!important;transform:translate(-50%,-50%)!important;opacity:1!important;visibility:visible!important;border-radius:6px;overflow:hidden;z-index:3}
body.lv2 #strip{transform:scale(1.06);transform-origin:50% 100%}body.lv2 #strip{touch-action:pan-y}
@media(max-width:699px){#lv{top:calc(96px + env(safe-area-inset-top))}#lv button{padding:0 8px}body.lv1 #sleeve{top:36%!important;width:58vw!important;height:58vw!important}}`;
  document.head.append(st);

  /* level 1: the constellation over the rings */
  cv = document.createElement('canvas'); cv.id = 'lvmap'; cv.setAttribute('aria-hidden', 'true'); ($('#stage') || document.body).append(cv); g = cv.getContext('2d');
  /* the stations on the rings of the tunnel (Anton, 26.12): Union Sq in the deep middle; the ring of culture and tradition, Global Groove
     on the left and the Library on the right; the ring of deep roots, Lakefield on the left (the light pole) and the Powerhouse on the
     right (the dark pole); the nearest ring is the start and the end, Arrivals (just out of the press) and Deepot (what you dug yourself) */
  const RING = { club: [0, 0], global: [1, -1], clock: [1, 1], tube: [2, -1], cellar: [2, 1], fresh: [3, -1], taste: [3, 1] }, TILT = [0, 0, -.22, .2];
  /* the middle of the tunnel is where the player and the cover sit; the rings go round them, so no station hides behind the player */
  const box = () => { let l = 1e9, t = 1e9, r = -1e9, b = -1e9; const sv = $('#sleeve'), sc = sv && sv.getBoundingClientRect(); for (const q of ['#sleeve', '#player']) { const e = $(q), c = e && e.getBoundingClientRect(); if (!c || c.width < 40 || (q === '#player' && sc && (c.left > sc.right || c.right < sc.left || c.top > sc.bottom || c.bottom < sc.top)) || getComputedStyle(e).visibility === 'hidden' || getComputedStyle(e).display === 'none') continue; l = Math.min(l, c.left); t = Math.min(t, c.top); r = Math.max(r, c.right); b = Math.max(b, c.bottom) } return r > l ? { l, t, r, b } : null };
  const where = () => { const W = innerWidth, H = innerHeight, f = $('footer'), fy = f ? f.getBoundingClientRect().top : H * .7, k = box();
    let cx = W / 2, cy = H * (W < 700 ? .34 : .38), r0 = Math.min(W * .16, H * .12);
    if (k) { cx = (k.l + k.r) / 2; cy = (k.t + k.b) / 2; r0 = Math.hypot((k.r - k.l) / 2, (k.b - k.t) / 2 / .82) + 18 }
    const R = Math.max(r0 * 1.55, Math.min(W / 2 - 40, r0 + 260)), rad = [0, r0 + (R - r0) * .12, r0 + (R - r0) * .55, R];
    const mid = k ? { x: cx, y: k.b + 22 < fy - 30 ? k.b + 22 : k.t - 16 } : { x: cx, y: cy };
    return [...SIX, 'taste'].map(key => { const [n, side] = RING[key], a = n ? (side < 0 ? Math.PI - TILT[n] : TILT[n]) : Math.PI / 2, rr = rad[n]; let x = n ? cx + Math.cos(a) * rr : mid.x, y = n ? cy + Math.sin(a) * rr * .82 : mid.y; x = Math.max(56, Math.min(W - 56, x)); y = Math.max(70, Math.min(fy - 24, y)); return { k: key, n, side, rr, x, y, a } }).map(q => Object.assign(q, { cx, cy, R, rad, fy })) };
  const col = k => { try { return getComputedStyle(document.documentElement).getPropertyValue('--c-' + k).trim() || null } catch (e) { return null } };
  function draw() {
    requestAnimationFrame(draw); if (lv !== 1) return; const W = innerWidth, H = innerHeight, d = Math.min(2, devicePixelRatio || 1); if (cv.width !== W * d || cv.height !== H * d) { cv.width = W * d; cv.height = H * d } const o = cv.getBoundingClientRect(), sx = cv.width / Math.max(1, o.width), sy = cv.height / Math.max(1, o.height); g.setTransform(sx, 0, 0, sy, -o.left * sx, -o.top * sy); /* draw in page coordinates, wherever the stage puts the canvas */
    const t = (performance.now() - t0) / 1000, S = where(), { cx, cy, R } = S[0], C = window.CRUISE, here = C && C.ch, ink = getComputedStyle(B).color || '#eee';
    g.fillStyle = '#070708'; g.fillRect(o.left, o.top, o.width, o.height);
    /* the tunnel: rings that come towards you, slowly */
    g.lineWidth = 1; for (let i = 0; i < 14; i++) { const u = ((i + t * .08) % 14) / 14, r = 20 + Math.pow(u, 2.2) * Math.hypot(W, H) * .7, al = .04 + .05 * (1 - u); g.strokeStyle = `rgba(255,255,255,${al})`; g.beginPath(); g.ellipse(cx, cy, r, r * .82, 0, 0, TAU); g.stroke();
      /* the dark pole, to the right: ribs like vertebrae of an old machine; the light pole, to the left: small lights over the water */
      g.strokeStyle = `rgba(255,255,255,${al * 1.6})`; g.beginPath(); for (let j = -5; j <= 5; j++) { const b = j * .26, x = cx + Math.cos(b) * r, y = cy + Math.sin(b) * r * .82, l = r * (.025 + .02 * Math.abs(Math.sin(j + i))); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * l, y + Math.sin(b) * l * .82) } g.stroke();
      g.fillStyle = `rgba(255,236,190,${al * 2.2})`; for (let j = -4; j <= 4; j++) { const b = Math.PI + j * .3 + .04 * Math.sin(t * .7 + j), x = cx + Math.cos(b) * r, y = cy + Math.sin(b) * r * .82; g.beginPath(); g.arc(x, y, 1 + (1 - u) * 1.2, 0, TAU); g.fill() } }
    for (let n = 1; n < 4; n++) { g.strokeStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.ellipse(cx, cy, S[0].rad[n], S[0].rad[n] * .82, 0, 0, TAU); g.stroke() }
    /* the line between the stations, in the order of the metro */
    const gr = g.createLinearGradient(S[0].x, 0, S[6].x, 0); gr.addColorStop(0, 'rgba(255,236,190,.4)'); gr.addColorStop(.5, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(180,200,255,.4)'); g.strokeStyle = gr; g.beginPath(); S.forEach((s, i) => i ? g.lineTo(s.x, s.y) : g.moveTo(s.x, s.y)); g.stroke();
    /* the legend: from what is fresh out of the press to what you have dug up in your own lab */
    { const y = S[0].fy - 12, f = W < 700 ? 10.5 : 11.5; g.font = `${f}px Inter, system-ui, sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = 'rgba(255,236,190,.6)'; g.fillText('← fresh out of the press', 16, y); g.textAlign = 'right'; g.fillStyle = 'rgba(190,205,255,.6)'; g.fillText('dug up in your lab →', W - 16, y) }
    
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const s of S) {
      const on = s.k === here, h = hot && hot.k === s.k, been = !window.RRTicket || !RRTicket.m || (RRTicket.m.been || []).includes(s.k) || on, r = (been ? 4.5 : 2.6) + (on ? 2 : 0) + (h ? 1.5 : 0) + .8 * Math.sin(t * 1.3 + s.a * 3);
      g.fillStyle = on || h ? ink : 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(s.x, s.y, r, 0, TAU); g.fill(); if (on) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc(s.x, s.y, r + 6, 0, TAU); g.stroke() }
      g.font = `${s.n === 3 ? 11.5 : 12.5}px Inter, system-ui, sans-serif`; g.fillStyle = on || h ? ink : been ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,.38)'; g.fillText(C && C.names ? C.names[s.k] || (s.k === 'taste' ? 'Deepot' : s.k) : s.k, s.x, s.y + (s.n === 0 ? -20 : s.y < cy ? -18 : 20));
      /* the places of the station float in round it, outwards from the middle */
      if (h && P[s.k]) { const n = P[s.k].length; s.pl = P[s.k].map((id, j) => { if (!s.n) return { id, x: s.x + (j - (n - 1) / 2) * 92, y: s.y + 22 + (j % 2) * 14 }; const b = s.a + (j - (n - 1) / 2) * (.5 / s.n), x = cx + Math.cos(b) * s.rr, y = cy + Math.sin(b) * s.rr * .82; return { id, x: x + Math.cos(b) * (j % 2 ? 14 : -14), y: y + Math.sin(b) * (j % 2 ? 11 : -11) } });
        for (const p of s.pl) { const o = over === p.id; g.strokeStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(p.x, p.y); g.stroke(); g.fillStyle = o ? ink : 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(p.x, p.y, o ? 3.5 : 2.4, 0, TAU); g.fill();
          const nm = (window.RRGrow && RRGrow.place(p.id) || {}).name || p.id; g.font = '11px Inter, system-ui, sans-serif'; g.fillStyle = o ? ink : 'rgba(255,255,255,.6)'; g.fillText(nm, p.x, p.y + 12) } } else s.pl = null;
    }
  }
  requestAnimationFrame(draw);
  const pick = (x, y) => { const S = where(); for (const s of S) if (s.pl) for (const p of s.pl) if (Math.hypot(p.x - x, p.y - y) < 22) return { s, p }; let best = null, bd = 60; for (const s of S) { const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = s } } return best ? { s: best } : null };
  cv.addEventListener('pointermove', e => { const q = pick(e.clientX, e.clientY); if (q) { if (!hot || hot.k !== q.s.k) hot = q.s; over = q.p ? q.p.id : null } else if (hot && !hot.pl) { hot = null; over = null } else if (!q) over = null; cv.style.cursor = q ? 'pointer' : 'default' });
  cv.addEventListener('click', e => { const q = pick(e.clientX, e.clientY), C = window.CRUISE; if (!q || !C) return; if (q.p) C.go(q.p.id); else if (hot && hot.k === q.s.k && P[q.s.k]) C.go(P[q.s.k][0]); else hot = q.s });

  /* level 2: a swipe along the strip of records */
  let sw = null; addEventListener('pointerdown', e => { sw = lv === 2 && e.target.closest && e.target.closest('#strip') ? { x: e.clientX, y: e.clientY } : null }, true);
  addEventListener('pointerup', e => { if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null; if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx)) return; e.preventDefault(); e.stopPropagation(); (dx < 0 ? $('#next') : $('#prev')).click() }, true);

  function set(n, quiet) {
    const C = window.CRUISE; if (n === 4) { const d = $('#mydepot'); if (d) d.click(); return }
    lv = n; put('rr-level', String(n)); for (const k of [1, 2, 3]) B.classList.toggle('lv' + k, k === n); for (const b of nav.children) b.setAttribute('aria-pressed', +b.dataset.lv === n);
    if (C && C.platform) try { C.platform(n === 2) } catch (e) { }
    if (!quiet && C && C.ch) { const h = $('#hint'); if (h) { h.textContent = n === 1 ? 'Player: the music and the map. Point at a station to see its places' : n === 2 ? 'Ride: swipe the records to move through the queue' : 'City: the whole ride'; h.classList.add('on'); setTimeout(() => h.classList.remove('on'), 4000) } }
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
    if (get('rr-welcomed')) return; put('rr-welcomed', '1'); const C = window.CRUISE; set(3, true); if (C && C.go) try { C.go((P.fresh && P.fresh[0]) || 'fresh/gate-a') } catch (e) { }
    const w = document.createElement('section'); w.id = 'hello'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-label', 'How to steer'); document.body.append(w); let i = 0, tm = 0;
    const css = document.createElement('style'); css.textContent = `#hello{position:fixed;left:50%;top:calc(104px + env(safe-area-inset-top));transform:translateX(-50%);width:min(420px,calc(100vw - 32px));padding:16px 18px 12px;border-radius:16px;background:#0b0b0ce8;box-shadow:0 0 0 1px #ffffff26,0 10px 40px #000a;z-index:30;color:var(--ink,#eee)}#hello b{display:block;font-size:17px;margin-bottom:4px}#hello p{margin:0 0 12px;color:var(--soft,#bbb);font-size:14px;line-height:1.4}#hello div{display:flex;justify-content:space-between;align-items:center}#hello small{color:var(--soft,#999)}#hello button{min-height:34px;padding:0 14px;border-radius:17px;background:#ffffff1c}#hello .go{background:var(--ink,#eee);color:#111}.lit{box-shadow:0 0 0 2px var(--ring,#fc0),0 0 18px var(--ring,#fc0)!important;border-radius:22px}`; document.head.append(css);
    const show = () => { clearTimeout(tm); document.querySelectorAll('.lit').forEach(e => e.classList.remove('lit')); if (i >= STEPS.length) { w.remove(); return } const [h, t, at] = STEPS[i], el = at && $(at); if (el) el.classList.add('lit');
      w.innerHTML = `<b>${h}</b><p>${t}</p><div><small>${i + 1} of ${STEPS.length}</small><span><button class="skip">Skip</button> <button class="go">${i < STEPS.length - 1 ? 'Next' : 'Done'}</button></span></div>`;
      w.querySelector('.go').onclick = () => { i++; show() }; w.querySelector('.skip').onclick = () => { i = STEPS.length; show() } };
    setTimeout(show, 1200);
  }
  window.RRLevels = { set, welcome, get level() { return lv } };
})();
