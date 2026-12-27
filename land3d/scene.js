/* land3d/scene.js (27 Dec 2026). The landing's 3D: one canvas behind the page, drawn from the scroll.
   0 the record with its tonearm, turning   ·   1 the camera dives into its grooves, which become the rings of the tunnel
   2 the seven stations come onto the rings, names outside   ·   3 the city's outlines rise along the rings
   4 the way narrows to one warm point: the offer.
   Battery: it draws on scroll, and otherwise about 24 times a second only while the page is seen; with reduce motion asked, it draws
   still frames from the scroll alone. Thin lines only, the game's design code. */
(function () {
  'use strict';
  const cv = document.getElementById('l3'); if (!cv) return; const g = cv.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2;
  const ST = [['Arrivals', '#9d9cf2', 1, -1], ['Lakefield', '#5fb6b4', 2, -1], ['Global Groove', '#e9b44c', 1, -1], ['Union Sq', '#e8653f', 0, 0], ['State Library', '#d9ad55', 1, 1], ['Haunted Powerhouse', '#69c3b1', 2, 1], ['Deepot', '#9490f0', 3, 1]];
  const sm = (a, b, v) => { const u = Math.max(0, Math.min(1, (v - a) / (b - a))); return u * u * (3 - 2 * u) };
  const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x) };
  let p = 0, t0 = performance.now(), W = 0, H = 0, d = 1, LS = 0, PU = 0;
  const size = () => { d = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d) };
  const prog = () => { const m = document.documentElement.scrollHeight - innerHeight; p = m > 0 ? Math.max(0, Math.min(1, scrollY / m)) : 0 };
  function draw(now) {
    const t = still ? 0 : (now - t0) / 1000, ph = W < 760; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const cx = ph ? W / 2 : W * .73, cy = ph ? H * .3 : H * .5, R = Math.min(W, H) * .3;
    const A = 1 - sm(.05, .2, p), B = sm(.07, .22, p) * (1 - .45 * sm(.9, 1, p)), S = sm(.26, .38, p) * (1 - sm(.62, .74, p)), C = sm(.44, .58, p) * (1 - sm(.82, .95, p)), F = sm(.72, 1, p);
    g.lineCap = 'round';
    /* 0: the record, its grooves, the label and the tonearm */
    /* the record lies on its platter, seen from the side at first; the scroll lifts it to face you as the camera dives in */
    const k = .42 + .58 * sm(0, .14, p); if (A > .003) { g.setTransform(d, 0, 0, d * k, 0, cy * d * (1 - k)); g.globalAlpha = ph ? .55 : 1 }
    if (A > .003) { const spin = t * TAU * 33.333 / 60;
      for (let i = 0; i < 30; i++) { const r = R * (.36 + .64 * i / 29); g.strokeStyle = `rgba(255,255,255,${(.07 + .06 * hash(i)) * A})`; g.lineWidth = .8; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke() }
      g.save(); g.translate(cx, cy); g.rotate(spin); const lb = g.createRadialGradient(0, 0, 0, 0, 0, R * .32); lb.addColorStop(0, `rgba(232,101,63,${.9 * A})`); lb.addColorStop(1, `rgba(233,180,76,${.75 * A})`); g.fillStyle = lb; g.beginPath(); g.arc(0, 0, R * .32, 0, TAU); g.fill();
      g.fillStyle = `rgba(8,9,11,${A})`; g.font = `600 ${Math.round(R * .07)}px Geologica, system-ui`; g.textAlign = 'center'; g.fillText('rrradio', 0, -R * .1); g.beginPath(); g.arc(0, 0, R * .025, 0, TAU); g.fill(); g.restore();
      const px = cx + R * 1.18, py = cy - R * .78, tx = cx + R * .62, ty = cy + R * .58, na = Math.atan2(ty - py, tx - px), L = Math.hypot(tx - px, ty - py) * (1 - .015 * Math.sin(t * .4));
      const nx = px + Math.cos(na) * L, ny = py + Math.sin(na) * L; g.strokeStyle = `rgba(255,255,255,${.75 * A})`; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
      g.lineWidth = 1.2; g.beginPath(); g.arc(px, py, R * .09, 0, TAU); g.stroke(); g.beginPath(); g.arc(px, py, R * .03, 0, TAU); g.stroke();
      const bx = px - Math.cos(na) * R * .2, by = py - Math.sin(na) * R * .2; g.beginPath(); g.arc(bx, by, R * .05, 0, TAU); g.stroke();
      g.save(); g.translate(nx, ny); g.rotate(na + .5); g.strokeRect(-R * .05, -R * .025, R * .12, R * .05); g.restore();
      g.strokeStyle = `rgba(255,255,255,${.1 * A})`; g.lineWidth = 1; g.strokeRect(cx - R * 1.32, cy - R * 1.12, R * 2.78, R * 2.24) }
    g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = 1;
    /* 1: the tunnel. Its rings come towards you as you scroll, and the scene breathes */
    const dz = p * 9 + (still ? 0 : t * .04), K = R * 1.1, ring = [];
    if (B > .003) for (let i = 0; i < 26; i++) { const z = (i - (dz % 1)) * .6 + .5; if (z < .25) continue; const r = K / z * (1 - .7 * F), a = Math.min(1, 2.2 / z) * B; ring.push([r, z]); g.strokeStyle = `rgba(255,255,255,${.22 * a})`; g.lineWidth = Math.min(1.6, .5 + 1 / z); g.beginPath(); g.ellipse(cx, cy, r, r * (ph ? .9 : .96), 0, 0, TAU); g.stroke() }
    /* 2: the seven stations on three rings, names outside */
    if (S > .003) { const rr = [R * .55, R * 1.05, R * 1.5, R * 1.95];
      for (const [nm, c, n, side] of ST) { const r = rr[n], a = n ? (side < 0 ? Math.PI : 0) + (n === 3 ? .5 : n === 2 ? -.35 : -.1) * (side < 0 ? -1 : 1) : Math.PI / 2, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * .96;
        g.globalAlpha = S; g.strokeStyle = c; g.lineWidth = 1.2; g.beginPath(); n ? g.arc(cx, cy, r, side < 0 ? Math.PI / 2 + .05 : -Math.PI / 2 + .05, side < 0 ? Math.PI * 1.5 - .05 : Math.PI / 2 - .05) : g.arc(cx, cy, r, 0, TAU); g.stroke();
        g.fillStyle = '#111'; g.beginPath(); g.arc(x, y, 5.5, 0, TAU); g.fill(); g.stroke(); g.fillStyle = c; g.font = `500 ${ph ? 12 : 14}px Geologica, system-ui`; g.textAlign = n ? (side < 0 ? 'right' : 'left') : 'center'; g.fillText(nm, x + (n ? side * 12 : 0), y + (n ? 4 : 22)) }
      g.globalAlpha = 1 }
    /* 3: the city: its outlines rise along the rings, thin, like scaffolding */
    if (C > .003) for (const [r, z] of ring) { if (z > 6) continue; const n = 36, a0 = (z * .7) % TAU; g.strokeStyle = `rgba(169,207,220,${.28 * C * Math.min(1, 2 / z)})`; g.lineWidth = .8; g.beginPath();
      for (let k = 0; k < n; k++) { const a = a0 + k * TAU / n, h = (6 + 26 * hash(k + Math.round(z * 10))) / z * C, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * .96; g.moveTo(x, y); g.lineTo(x - Math.cos(a) * h, y - Math.sin(a) * h) } g.stroke() }
    /* the tunnel's pupil: its empty middle looks back. It widens a little when you stop and stay on something, and at the end, in the warm
       light, it is the way in: the Void looking at you (Anton, 02:48–02:50, said through the picture, never in words) */
    if (B > .003) { const dw = still ? 0 : Math.min(1, Math.max(0, (now - LS - 900) / 2600)); PU += ((.35 * dw + .65 * F) - PU) * .05; const pr = R * (.07 + .012 * Math.sin(t * .8) + .07 * PU) * (1 + .6 * F);
      const gp = g.createRadialGradient(cx, cy, pr * .5, cx, cy, pr * 2.2); gp.addColorStop(0, `rgba(0,0,0,${.95 * B})`); gp.addColorStop(.45, `rgba(0,0,0,${.7 * B})`); gp.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gp; g.beginPath(); g.arc(cx, cy, pr * 2.2, 0, TAU); g.fill();
      g.strokeStyle = `rgba(242,239,232,${.3 * B})`; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, pr, 0, TAU); g.stroke() }
    /* 4: the way narrows to one warm point */
    if (F > .003) { const gl = g.createRadialGradient(cx, cy, 0, cx, cy, R * (.2 + .5 * F)); gl.addColorStop(0, 'rgba(233,180,76,0)'); gl.addColorStop(.35, `rgba(233,180,76,${.55 * F})`); gl.addColorStop(1, 'rgba(233,180,76,0)'); g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, R * (.2 + .5 * F), 0, TAU); g.fill() }
  }
  let req = 0; const frame = () => { req = 0; draw(performance.now()) }, ask = () => { if (!req) req = requestAnimationFrame(frame) };
  addEventListener('scroll', () => { LS = performance.now(); prog(); ask() }, { passive: true }); addEventListener('resize', () => { size(); prog(); ask() });
  size(); prog(); ask();
  const io = 'IntersectionObserver' in window && new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target) } }, { threshold: .12 });
  document.querySelectorAll('main>section:not(.hero)>.wrap').forEach(w => { if (io) { w.classList.add('l3in'); io.observe(w) } });
  if (!still) { const loop = () => { if (!document.hidden) ask(); setTimeout(loop, 42) }; loop() }
})();
