/* levels.js — v30 stage 4, first cut. One engine, four levels (PRODUCT.md, section 4):
     1 Player: the tunnel of the ride with fewer ribs, the stations on the ribs of their rings, the record in the light at its end;
       pointing at a station brings its places out along its half-rib. A tap goes there.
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
body.lv1 #sleeve{left:var(--lvx,50%)!important;top:var(--lvy,40%)!important;width:var(--lvd,120px)!important;height:var(--lvd,120px)!important;transform:translate(-50%,-50%)!important;opacity:1!important;visibility:visible!important;border-radius:50%;overflow:hidden;z-index:3;box-shadow:0 0 0 1px #ffffff30,0 0 40px #ffffff18}
body.lv2 #strip{transform:scale(1.06);transform-origin:50% 100%}body.lv2 #strip{touch-action:pan-y}
@media(max-width:699px){#lv{top:calc(96px + env(safe-area-inset-top))}#lv button{padding:0 8px}}`;
  document.head.append(st);

  /* level 1: the same tunnel as the ride, with fewer ribs, seen from its mouth (Anton, 26 Dec). Every station sits on the rib of its ring,
     on the half of it that is its own, in the direction the city map gives it (city.py of the review board): the centre is Union Sq,
     ring 1 Global Groove (east) and State Library (west), ring 2 Lakefield (north) and Haunted Powerhouse (south), ring 3 Arrivals
     (north-west) and Deepot (south-east, the end of the line). A station's places come out along its own half-rib.
     The deepest rib is Union Sq: the world clock of its square. The record plays in the light at the end of the tunnel, round like a
     label, its six places stand round it as the hours, and the tram goes round the square. */
  cv = document.createElement('canvas'); cv.id = 'lvmap'; cv.setAttribute('aria-hidden', 'true'); ($('#stage') || document.body).append(cv); g = cv.getContext('2d');
  const RING = { club: [0, 0], global: [1, 0], clock: [1, 180], tube: [2, -90], cellar: [2, 90], fresh: [3, -135], taste: [3, 45] }, DEPTH = [3.2, 2.05, 1.42, 1];
  const MOTTO = { club: ['Six doors, one downbeat.', 'Шесть дверей, одна доля.'], global: ['Every quarter plays for the neighbours.', 'Каждый квартал играет для соседей.'], clock: ['They lend out states of mind, not books.', 'Здесь выдают состояния, а не книги.'], tube: ['Guitars dry on the washing lines.', 'Гитары сохнут на верёвках.'], cellar: ['The light stays on while someone listens.', 'Свет горит, пока кто-то слушает.'], fresh: ['The ear is always ahead of the eye.', 'Ухо всегда опережает глаз.'], taste: ['Here you do not listen, you tune.', 'Здесь не слушают, а настраивают.'] };
  const ru = () => (get('rr-live-lang') || (/^ru|^uk|^be/i.test(navigator.language || '') ? 'ru' : 'en')) === 'ru', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* the bend of the track: deeper ribs sit a little off the axis, as in the ride */
  const bend = (z, R) => [Math.sin(z * 1.7) * .05 * R * (z - 1), (Math.cos(z * 1.3) - Math.cos(1.3)) * .045 * R * (z - 1)];
  function frame() {
    const W = innerWidth, H = innerHeight, ph = W < 700, cx = W / 2, cy = H * (ph ? .33 : .38), R = Math.min(W * (ph ? .44 : .4), H * (ph ? .25 : .3)), ky = ph ? 1.12 : .82;
    const rib = z => { const o = bend(z, R); return { x: cx + o[0], y: cy + o[1], r: R / z, z } };
    const ribs = DEPTH.map(rib), S = Object.keys(RING).map(k => { const [n, deg] = RING[k], b = ribs[n], a = deg * Math.PI / 180; return { k, n, a, b, x: b.x + Math.cos(a) * b.r, y: b.y + Math.sin(a) * b.r * ky } });
    return { W, H, ph, cx, cy, R, ky, ribs, rib, S };
  }
  const col = k => { try { return getComputedStyle(document.documentElement).getPropertyValue('--c-' + k).trim() || null } catch (e) { return null } };
  const rgb = (c, a) => { const m = /^#?([0-9a-f]{6})$/i.exec(c || ''); if (!m) return `rgba(255,255,255,${a})`; const v = parseInt(m[1], 16); return `rgba(${v >> 16},${v >> 8 & 255},${v & 255},${a})` };
  /* the places of a station along its half-rib (Union Sq: all round its small rib, as the hours) */
  const spots = (F, s) => { const L = P[s.k] || [], n = L.length, b = s.b; if (!n) return []; return L.map((id, j) => { const a = s.k === 'club' ? -Math.PI / 2 + j * TAU / n : s.a + (n > 1 ? (j / (n - 1) - .5) * 2.4 : 0); return { id, a, x: b.x + Math.cos(a) * b.r, y: b.y + Math.sin(a) * b.r * F.ky } }) };
  let last = '';
  function draw() {
    requestAnimationFrame(draw); if (lv !== 1) return; const F = frame(), { W, H, ky, ribs } = F, d = Math.min(2, devicePixelRatio || 1); if (cv.width !== W * d || cv.height !== H * d) { cv.width = W * d; cv.height = H * d } g.setTransform(d, 0, 0, d, 0, 0);
    const t = (performance.now() - t0) / 1000, C = window.CRUISE, here = C && C.ch, ink = getComputedStyle(B).color || '#eee', Q = window.RRPulse || {}, spec = Q.spec || [], bz = Q.bass || 0;
    g.fillStyle = '#070708'; g.fillRect(0, 0, W, H);
    /* the light at the end of the tunnel, breathing with the bass */
    const core = ribs[0], gl = g.createRadialGradient(core.x, core.y, 0, core.x, core.y, core.r * 2.6); gl.addColorStop(0, `rgba(255,255,255,${.09 + .08 * bz})`); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, W, H);
    /* a rib is the tunnel's ring: one line that kinks where a band is loud; deeper ribs hold older, quieter sound */
    const ring = (b, a0, a1, style, lw, amp) => { g.beginPath(); const n = Math.max(24, Math.round(96 * (a1 - a0) / TAU)); for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n, band = Math.floor(((a % TAU) + TAU) % TAU / TAU * 32), r = b.r * (1 + (spec[band] || 0) * amp), x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r * ky; i ? g.lineTo(x, y) : g.moveTo(x, y) } g.strokeStyle = style; g.lineWidth = lw; g.stroke() };
    /* the ribs between the stations: few, and they drift towards you slowly, as the ride's do */
    const drift = calm ? 0 : (t * .05) % 1;
    for (let i = 0; i < 9; i++) { const z = 3.2 * Math.pow(.62, (i + drift) * .55 + .2), b = F.rib(z), u = (3.2 - z) / 3.2; if (DEPTH.some(D => Math.abs(D - z) < .05)) continue; ring(b, 0, TAU, `rgba(255,255,255,${.035 + .045 * (1 - u)})`, 1, .05 * (1 - u)) }
    /* the line: from the square out to every station, the rails of the ride */
    for (const s of F.S) if (s.k !== 'club') { g.beginPath(); g.moveTo(core.x, core.y); g.lineTo(s.x, s.y); g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1; g.stroke() }
    /* the station ribs: each ring in two halves, one per station, in its colour, with a small gap where they meet */
    for (const s of F.S) { const on = s.k === here, h = hot && hot.k === s.k, c = col(s.k), gap = s.k === 'club' ? 0 : .05, half = s.k === 'club' ? Math.PI : Math.PI / 2;
      ring(s.b, s.a - half + gap, s.a + half - gap, rgb(c, on || h ? .85 : .32), on ? 1.8 : 1.2, .07 / s.b.z) }
    g.textBaseline = 'middle';
    /* Union Sq: the hours of the world clock, and the tram going round the square on the beat */
    if (P.club) { const n = P.club.length; for (let j = 0; j < n; j++) { const a = -Math.PI / 2 + j * TAU / n, c1 = Math.cos(a), s1 = Math.sin(a); g.beginPath(); g.moveTo(core.x + c1 * core.r * .9, core.y + s1 * core.r * .9 * ky); g.lineTo(core.x + c1 * core.r * 1.12, core.y + s1 * core.r * 1.12 * ky); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1.4; g.stroke() }
      const a = calm ? -Math.PI / 2 : -Math.PI / 2 + t * TAU / 24; g.beginPath(); g.arc(core.x + Math.cos(a) * core.r * 1.22, core.y + Math.sin(a) * core.r * 1.22 * ky, 2.6 + 1.4 * bz, 0, TAU); g.fillStyle = rgb(col('club'), .95); g.fill() }
    for (const s of F.S) {
      const on = s.k === here, h = hot && hot.k === s.k, nm = C && C.names ? C.names[s.k] : s.k, out = s.k === 'club' ? -Math.PI / 2 : s.a, ox = Math.cos(out), oy = Math.sin(out);
      if (s.k !== 'club') { const r = 4 + (on ? 2 : 0) + (h ? 1.5 : 0) + (calm ? 0 : .7 * Math.sin(t * 1.3 + s.a * 3)); g.fillStyle = on || h ? ink : 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(s.x, s.y, r, 0, TAU); g.fill(); if (on) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 1; g.beginPath(); g.arc(s.x, s.y, r + 6, 0, TAU); g.stroke() } }
      /* the name sits outside the rib, away from the centre; Union Sq's above its small rib */
      const lx = s.k === 'club' ? s.b.x : s.x + ox * 16, ly = s.k === 'club' ? s.b.y - s.b.r * ky - 26 : s.y + oy * 16 * ky, al = s.k === 'club' || Math.abs(ox) < .3 ? 'center' : ox > 0 ? 'left' : 'right';
      g.textAlign = al; g.font = `${on || h ? 600 : 500} 12.5px Inter, system-ui, sans-serif`; g.fillStyle = on || h ? ink : 'rgba(255,255,255,.6)'; const ty = ly + (oy < -.3 && s.k !== 'club' ? -4 : 0); g.fillText(nm, lx, ty);
      if (h) { const m = MOTTO[s.k]; if (m) { g.font = 'italic 11px Inter, system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,.5)'; g.fillText(m[ru() ? 1 : 0], lx, ty + (oy < -.3 && s.k !== 'club' ? -15 : 15)) } }
      /* its places, on its own half-rib */
      if (h) { s.pl = spots(F, s); for (const p of s.pl) { const o = over === p.id, px = Math.cos(p.a), py = Math.sin(p.a); g.fillStyle = o ? ink : 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(p.x, p.y, o ? 3.6 : 2.6, 0, TAU); g.fill();
          const pn = (window.RRGrow && RRGrow.place(p.id) || {}).name || p.id.split('/')[1]; g.font = `${o ? 600 : 400} 11px Inter, system-ui, sans-serif`; g.fillStyle = o ? ink : 'rgba(255,255,255,.62)';
          const inward = s.k !== 'club' && s.b.z > 1.2, sg = inward ? -1 : 1; g.textAlign = Math.abs(px) < .3 ? 'center' : (px * sg > 0 ? 'left' : 'right'); g.fillText(pn, p.x + px * 9 * sg, p.y + py * 11 * ky * sg) } } else s.pl = null;
    }
    /* the record in the light at the end: the sleeve is set into the deepest rib */
    const dd = Math.round(core.r * 2 * .8), k = `${Math.round(core.x)},${Math.round(core.y)},${dd}`; if (k !== last) { last = k; const st = document.documentElement.style; st.setProperty('--lvx', core.x + 'px'); st.setProperty('--lvy', core.y + 'px'); st.setProperty('--lvd', dd + 'px') }
  }
  requestAnimationFrame(draw);
  const pick = (x, y) => { const F = frame(); for (const s of F.S) if (s.pl) for (const p of s.pl) if (Math.hypot(p.x - x, p.y - y) < 18) return { s, p };
    const c = F.ribs[0], rr = Math.hypot(x - c.x, (y - c.y) / F.ky); if (rr > c.r * .7 && rr < c.r * 1.45) return { s: F.S[0] };
    let best = null, bd = 44; for (const s of F.S) { if (s.k === 'club') continue; const dist = Math.hypot(s.x - x, s.y - y); if (dist < bd) { bd = dist; best = s } } return best ? { s: best } : null };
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
