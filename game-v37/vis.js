/* vis.js, v37 · 27.12.2026. Visuals (Anton, 02:26–02:28: «стильный эмулятор визуалов… психоделия 60-х, Баухаус, оп-арт, настраиваемая
   интенсивность… не мегаинтенсивно, но юзабельно как визуализация в 3D на всех станциях в режиме City… и возможность тотального
   пребывания в дриммашине»). It grew out of the Dreamachine (dream.js, kept for its warning text and the machine itself).
   Two depths:
   - Ambient: in City, at every station, a quiet 3D layer between the city and the controls, low by default, listening to the music
     (RRPlay.energy: the analyser where the sound is ours, a soft pulse where it plays in YouTube's frame). Four styles:
       Op art   rings of a tunnel rippling like a Bridget Riley, black and white, thin
       Bauhaus  circle, square and triangle in red, blue and yellow, turning on planes in space, sized by the bands of the music
       Liquid   the oil-light shows of 1966: soft coloured pools drifting towards you
       Ribs     the city's own thin ribs breathing with the bass
   - Dive in: the same, full screen, for a long stay. Its warning is confirmed every time. Inside it the Dreamachine's flicker can be
     added, only by its own switch, and only after the Dreamachine warning: soft sine light, a change in brightness under 9% of the
     screen's range (WCAG's flash limit is 10%), 8 to 13 a second, warm amber, 12 minutes at most.
   Always: never started by itself; nothing changes brightness more than about 3 times a second outside the flicker; Stop is always
   there and any key or tap on the picture stops a dive; hidden page stops it; with reduce motion asked it is not offered at all.
   YouTube's player stays above everything here, whole. About 30 frames a second, none while the page is hidden. */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const TAU = Math.PI * 2, LAKE = new Set(['tube/pier', 'tube/lido', 'tube/boathouse', 'tube/fog', 'tube/weir', 'tube/croft']), B = document.body;
  const ST = ['Op art', 'Bauhaus', 'Liquid', 'Ribs'], K = 'rr-vis';
  let P = { s: 0, a: .35, amb: false }; try { Object.assign(P, JSON.parse(localStorage.getItem(K) || '{}')) } catch (e) { }
  const save = () => { try { localStorage.setItem(K, JSON.stringify(P)) } catch (e) { } };
  const css = document.createElement('style'); css.textContent = `
#rrvisl{position:fixed;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;display:none;mix-blend-mode:screen}body.lv3.rrvis #rrvisl{display:block}
#rrvisb{position:fixed;left:calc(16px + env(safe-area-inset-left));bottom:calc(236px + env(safe-area-inset-bottom));z-index:9;display:none;gap:8px;align-items:center;padding:6px 8px;border-radius:20px;background:#0b0b0cb3;box-shadow:0 0 0 1px #ffffff1c;color:var(--ink,#eee);font-size:13px}
#rrvisb.on{display:flex}@media(max-width:699px){#rrvisb{bottom:auto;top:calc(150px + env(safe-area-inset-top));flex-wrap:wrap;max-width:calc(100vw - 32px)}}#rrvisb button{font:inherit;border:0;border-radius:14px;padding:6px 12px;background:#ffffff14;color:inherit;cursor:pointer}#rrvisb button[aria-pressed="true"]{background:#f3e6d6;color:#111}#rrvisb input{width:90px}
#rrvisb .more{display:none;gap:8px;align-items:center}body.rrvis #rrvisb .more{display:flex}
#rrdive{position:fixed;inset:0;z-index:65;display:none;background:#060607;color:#f3e6d6}#rrdive.on{display:block}#rrdive canvas{position:absolute;inset:0;width:100%;height:100%}
#rrdive .warn{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(520px,calc(100vw - 32px));background:#0b0a09f2;padding:22px 22px 18px;border-radius:16px;box-shadow:0 0 0 1px #ffffff26;font-size:15px;line-height:1.55}
#rrdive .warn h2{margin:0 0 8px;font-size:20px}#rrdive .warn b{color:#ffd29a}#rrdive button{font:inherit;padding:9px 16px;border-radius:20px;border:0;margin:12px 8px 0 0;cursor:pointer;background:#ffffff1f;color:inherit}#rrdive .go{background:#f3e6d6;color:#111;font-weight:600}
#rrdive .ctl{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(18px + env(safe-area-inset-bottom));display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;font-size:13px;background:#0b0a09b3;padding:8px 12px;border-radius:24px;transition:opacity 1.2s}
#rrdive .ctl button{margin:0}#rrdive .ctl .stop{background:#f3e6d6;color:#111;font-weight:700;padding:9px 20px}#rrdive .ctl input{width:100px}#rrdive.calm .ctl{opacity:.18}#rrdive .ctl:hover{opacity:1}#rrdive .ctl [aria-pressed="true"]{background:#ffd29a;color:#111}`;
  document.head.append(css);
  const lay = document.createElement('canvas'); lay.id = 'rrvisl'; lay.setAttribute('aria-hidden', 'true');
  const bar = document.createElement('div'); bar.id = 'rrvisb'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Visuals');
  bar.innerHTML = `<button type="button" class="tog" aria-pressed="false">Visuals</button><span class="more"><button type="button" class="sty"></button><label>Strength <input type="range" min="0.1" max="1" step="0.05" aria-label="Strength of the visuals"></label><button type="button" class="dive">Dive in</button></span>`;
  const dive = document.createElement('div'); dive.id = 'rrdive'; dive.setAttribute('role', 'dialog'); dive.setAttribute('aria-label', 'Visuals, full screen');
  dive.innerHTML = `<canvas></canvas><div class="warn"><h2>Dive in</h2><p>The visuals fill the screen and move with the music. <b>Moving patterns and light can make some people unwell</b>, and in rare cases bring on a seizure in people with photosensitive epilepsy. If that is you, or if flashing light has ever made you dizzy or sick, please don't. Stop at once if you feel strange.</p><p>Any key, a tap on the picture or Stop ends it. It ends by itself after 30 minutes.</p><button class="go" type="button">I understand, dive in</button><button class="no" type="button">Not now</button></div>
<div class="warn dm" hidden><h2>Dreamachine</h2><p><b>Flickering light.</b> Do not use it if you or anyone in your family has epilepsy, or if flashing light has ever made you unwell. Stop at once if you feel dizzy, sick or strange.</p><p>Brion Gysin and Ian Sommerville made the first one in Paris around 1960, at the Beat Hotel: a slotted cylinder turning on a record player around a light bulb, watched with closed eyes. This is its soft copy: sit about 30 cm from the screen, close your eyes and face it. The light stays soft and low and stops by itself after 12 minutes.</p><button class="go" type="button">I understand, start the flicker</button><button class="no" type="button">No flicker</button></div>
<div class="ctl" hidden><button class="stop" type="button">Stop</button><button type="button" class="sty"></button><label>Strength <input type="range" min="0.1" max="1" step="0.05" aria-label="Strength"></label><button type="button" class="dm" aria-pressed="false">Dreamachine</button><label class="sp" hidden>Speed <input type="range" min="8" max="13" step="0.5" value="10" aria-label="Flickers a second"></label></div>`;
  const $ = (r, q) => r.querySelector(q), dcv = $(dive, 'canvas'), w1 = $(dive, '.warn'), w2 = $(dive, '.warn.dm'), ctl = $(dive, '.ctl'), sp = $(dive, '.sp input');
  const sliders = [$(bar, 'input'), $(ctl, 'input')], stys = [$(bar, '.sty'), $(ctl, '.sty')];
  const show = () => { for (const b of stys) b.textContent = ST[P.s]; for (const s of sliders) s.value = P.a; $(bar, '.tog').setAttribute('aria-pressed', P.amb); B.classList.toggle('rrvis', !!P.amb) };
  for (const b of stys) b.onclick = e => { e.stopPropagation(); P.s = (P.s + 1) % ST.length; save(); show() };
  for (const s of sliders) s.oninput = e => { P.a = +e.target.value; save(); show() };
  $(bar, '.tog').onclick = () => { P.amb = !P.amb; save(); show() };
  /* the music: smoothed so that nothing jumps; beats only nudge */
  const E = { b: 0, f: 0, s: new Float32Array(32) };
  const hear = () => { let e = null; try { e = window.RRPlay && RRPlay.energy && RRPlay.energy(performance.now()) } catch (x) { } if (!e) return; E.b += ((e.bass || 0) - E.b) * .12; E.f += ((e.flux || 0) - E.f) * .1; if (e.spec) for (let i = 0; i < 32; i++) E.s[i] += ((e.spec[i] || 0) - E.s[i]) * .1 };
  /* ---------- the four styles, drawn in a simple perspective: (x, y, z) → screen ---------- */
  function paint(g, w, h, t, A, full) {
    const cx = w / 2, cy = h * .5, F = Math.min(w, h) * .9, pr = (x, y, z) => [cx + F * x / z, cy + F * y / z, F / z];
    g.clearRect(0, 0, w, h); if (full) { g.fillStyle = '#060607'; g.fillRect(0, 0, w, h) }
    const ink = full ? [243, 230, 214] : [235, 232, 226], cap = full ? (P.s === 0 ? .5 : .75) : .24, al = a => Math.max(0, Math.min(cap, a * A));
    if (P.s === 0) {   /* op art: rings of a tunnel coming at you, each bent by a slow wave; the bass deepens the wave */
      const N = 34, sp0 = .35, z0 = (t * .22) % sp0;
      for (let i = N; i > 0; i--) { const z = i * sp0 - z0; if (z < .12) continue; const [x, y, s] = pr(0, 0, z), R = s * .55, amp = (.04 + .09 * E.b) * R, ph = t * .5 + i * .45;
        g.strokeStyle = `rgba(${ink},${al(Math.min(1, 1.8 / z))})`; g.lineWidth = Math.max(.6, Math.min(5, 2.2 / z)); g.beginPath();
        for (let k = 0; k <= 96; k++) { const a = k / 96 * TAU, r = R + amp * Math.sin(a * 6 + ph) * Math.sin(a * 2 - ph * .6); const X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r * .92; k ? g.lineTo(X, Y) : g.moveTo(X, Y) } g.stroke() } }
    else if (P.s === 1) {   /* bauhaus: three primaries on turning planes, the bands of the music give their size */
      const C = [[220, 52, 38], [28, 74, 168], [236, 186, 34], [235, 232, 226]], ry = t * .12, rx = Math.sin(t * .07) * .4;
      const L = []; for (let i = 0; i < 18; i++) { const u = i / 18 * TAU, r = 1 + .6 * Math.sin(i * 1.7), x0 = Math.cos(u) * r, y0 = Math.sin(i * 2.3) * .7, z0 = Math.sin(u) * r;
        const x1 = x0 * Math.cos(ry) - z0 * Math.sin(ry), z1 = x0 * Math.sin(ry) + z0 * Math.cos(ry), y1 = y0 * Math.cos(rx) - z1 * Math.sin(rx), z2 = y0 * Math.sin(rx) + z1 * Math.cos(rx) + 3.2; L.push([z2, x1, y1, i]) }
      L.sort((a, b) => b[0] - a[0]);
      for (const [z, x, y, i] of L) { const [X, Y, s] = pr(x, y, z), k = .07 + .1 * (E.s[(i * 5) % 32] || 0) + .02 * Math.sin(t * .6 + i), r = s * k, c = C[i % 4], sh = i % 3, rot = t * .2 * (i % 2 ? 1 : -1) + i;
        g.save(); g.translate(X, Y); g.rotate(rot); g.fillStyle = `rgba(${c},${al(.9)})`; g.strokeStyle = `rgba(${ink},${al(.6)})`; g.lineWidth = 1; g.beginPath();
        if (sh === 0) g.arc(0, 0, r, 0, TAU); else if (sh === 1) g.rect(-r, -r, r * 2, r * 2); else { g.moveTo(0, -r * 1.15); g.lineTo(r, r * .7); g.lineTo(-r, r * .7); g.closePath() }
        i % 4 === 3 ? g.stroke() : g.fill(); g.restore() }
      g.strokeStyle = `rgba(${ink},${al(.35)})`; g.lineWidth = 1; for (let k = -3; k <= 3; k++) { const [a, b] = pr(k * .5, 1.1, 3.2), [c, d] = pr(k * .5, -1.1, 3.2); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke() } }
    else if (P.s === 2) {   /* liquid: the oil-light pools of the sixties, drifting through depth, warm */
      const C = [[255, 80, 150], [255, 150, 40], [40, 200, 190], [160, 90, 255], [255, 220, 80]]; g.globalCompositeOperation = full ? 'lighter' : 'source-over';
      for (let i = 0; i < 9; i++) { const z = 1.2 + ((i * .37 + t * .03) % 1) * 3, x = Math.sin(t * .05 + i * 2.1) * 1.1, y = Math.cos(t * .043 + i * 1.3) * .7, [X, Y, s] = pr(x, y, z), r = s * (.45 + .25 * E.b + .1 * Math.sin(t * .3 + i)), c = C[i % 5];
        const gr = g.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, `rgba(${c},${al(.55)})`); gr.addColorStop(.6, `rgba(${c},${al(.18)})`); gr.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2) }
      g.globalCompositeOperation = 'source-over' }
    else {   /* ribs: the thin ribs of the city's tunnel, breathing with the bass, a meridian line turning slowly */
      const N = 22, z0 = (t * .15) % .45; g.lineWidth = 1;
      for (let i = N; i > 0; i--) { const z = i * .45 - z0; if (z < .2) continue; const [x, y, s] = pr(0, 0, z), R = s * .6 * (1 + .05 * E.b); g.strokeStyle = `rgba(169,207,220,${al(Math.min(1, 1.5 / z))})`; g.beginPath(); g.ellipse(x, y, R, R * .96, 0, 0, TAU); g.stroke() }
      for (let m = 0; m < 6; m++) { const a = m / 6 * TAU + t * .05; g.strokeStyle = `rgba(169,207,220,${al(.25)})`; g.beginPath(); for (let i = 1; i <= 30; i++) { const z = i * .3, [X, Y] = pr(Math.cos(a) * .6, Math.sin(a) * .6, z); i > 1 ? g.lineTo(X, Y) : g.moveTo(X, Y) } g.stroke() } }
  }
  /* the Dreamachine's soft flicker, laid over the dive (from dream.js): beams from a slotted cylinder sweeping the room */
  const CAPF = .085, BASE = [1, .402, .045], YB = .2126 * BASE[0] + .7152 * BASE[1] + .0722 * BASE[2], enc = v => Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055)), col = Y => `rgb(${BASE.map(c => enc(Math.min(1, c * Y / YB))).join(',')})`;
  function flicker(g, w, h, t, A) { const N = 8, f = +sp.value, a0 = TAU * f / N * t, cx = w / 2, cy = h * .58, Rr = Math.hypot(w, h), half = Math.PI / N * .55; g.globalCompositeOperation = 'lighter';
    for (const [k, a] of [[1, .35], [.7, .35], [.4, .3]]) { g.globalAlpha = a; g.fillStyle = col(CAPF * A); g.beginPath(); for (let n = 0; n < N; n++) { const c = a0 + n * TAU / N, hw = half * k; g.moveTo(cx, cy); g.arc(cx, cy, Rr, c - hw, c + hw); g.closePath() } g.fill() }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }
  /* ---------- the loop: ambient in City, or the dive ---------- */
  let last = 0, diving = false, dm = false, t0 = 0, dmt = 0, calm = 0;
  const fit = c => { const d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight; if (c.width !== Math.round(w * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d) } return d };
  function loop(now) { requestAnimationFrame(loop); if (document.hidden || now - last < 32) return; last = now;
    const amb = P.amb && B.classList.contains('lv3') && !diving; if (!amb && !diving) return; hear(); const t = now / 1000;
    if (diving) { if (now - t0 > 30 * 60e3) return stop(); if (dm && now - dmt > 12 * 60e3) setDm(false); const d = fit(dcv), g = dcv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); paint(g, innerWidth, innerHeight, t, P.a, true); if (dm) flicker(g, innerWidth, innerHeight, (now - dmt) / 1000, P.a);
      dive.classList.toggle('calm', now - calm > 4000) }
    else { const d = fit(lay), g = lay.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); paint(g, innerWidth, innerHeight, t, P.a, false) } }
  requestAnimationFrame(loop);
  const setDm = v => { dm = v; dmt = performance.now(); $(ctl, '.dm').setAttribute('aria-pressed', v); $(ctl, '.sp').hidden = !v };
  const stop = () => { diving = false; setDm(false); dive.classList.remove('on'); ctl.hidden = true; w1.hidden = false; w2.hidden = true; try { if (document.fullscreenElement) document.exitFullscreen() } catch (e) { } };
  $(bar, '.dive').onclick = e => { e.stopPropagation(); dive.classList.add('on'); w1.hidden = false; w2.hidden = true; ctl.hidden = true };
  $(w1, '.go').onclick = e => { e.stopPropagation(); w1.hidden = true; ctl.hidden = false; diving = true; t0 = calm = performance.now(); show() };
  $(w1, '.no').onclick = e => { e.stopPropagation(); stop() };
  $(ctl, '.stop').onclick = e => { e.stopPropagation(); stop() };
  $(ctl, '.dm').onclick = e => { e.stopPropagation(); if (dm) return setDm(false); w2.hidden = false };
  $(w2, '.go').onclick = e => { e.stopPropagation(); w2.hidden = true; setDm(true) }; $(w2, '.no').onclick = e => { e.stopPropagation(); w2.hidden = true };
  dive.addEventListener('pointerdown', e => { calm = performance.now(); if (diving && e.target === dcv) stop() });
  dive.addEventListener('pointermove', () => { calm = performance.now() });
  addEventListener('keydown', e => { if (!dive.classList.contains('on')) return; if (diving && !(e.target.tagName === 'INPUT' && /Arrow/.test(e.key)) && e.key !== 'Tab') { e.preventDefault(); e.stopImmediatePropagation(); stop() } else if (e.key === 'Escape') stop() }, true);
  addEventListener('visibilitychange', () => { if (document.hidden && diving) stop() });
  const put = () => { if (!bar.isConnected) document.body.append(lay, bar, dive); show() };
  if (document.readyState !== 'loading') put(); else addEventListener('DOMContentLoaded', put);
  /* offered in City at every station, and at Lakefield's six places on any level, where the Dreamachine was first */
  setInterval(() => { const C = window.CRUISE; bar.classList.toggle('on', !B.classList.contains('rrmini') && (B.classList.contains('lv3') || !!(C && LAKE.has(C.now)))) }, 1000);
  window.RRVis = { get on() { return !!P.amb }, dive: () => $(bar, '.dive').click() };
})();
