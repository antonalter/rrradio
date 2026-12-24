/* The page as a network in space. Six junctions on one line, side stops below them, thin tracks around.
     const n = new Net(canvas); n.go(from, to) flies along the track; n.pose('map') steps back; n.draw(t) → { screen positions } */
(() => {
  'use strict';
  const V = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l) }, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const P = { start: [0, 0, 0], depth: [14, 0, 6], try: [27, 2, -1], city: [41, 2, 7], where: [54, 0, 0], price: [67, 0, 6],
    about: [-5, -7, 8], learn: [11, -7, 11], taste: [18, -7, 1], install: [50, -7, -5], incl: [62, -7, 12], year: [68, -9, 0], music: [74, -7, 9], vow: [79, -5, 1] };
  const MAIN = ['start', 'depth', 'try', 'city', 'where', 'price'], KIDS = { start: ['about'], depth: ['learn', 'taste'], where: ['install'], price: ['incl', 'year', 'music', 'vow'] }, UP = {}; for (const k in KIDS) KIDS[k].forEach(c => UP[c] = k);
  if (/^#s=/.test(location.hash)) { P.shared = [36, -7, 0]; KIDS.city = ['shared']; UP.shared = 'city' }   /* a station somebody sent you */
  /* a track: straight, a diagonal, straight again, the corners rounded, as on a transit plan */
  function track(a, b) {
    const d = sub(b, a), m = Math.max(Math.abs(d[1]), Math.abs(d[2])), run = Math.max(0, Math.abs(d[0]) - m) / 2, sx = Math.sign(d[0]) || 1, c = [a, [a[0] + sx * run, a[1], a[2]], [b[0] - sx * run, b[1], b[2]], b];
    return round(c);
  }
  function round(c, r = 1.6) {
    const out = [c[0]]; for (let i = 1; i < c.length - 1; i++) { const p = c[i], u = sub(c[i - 1], p), w = sub(c[i + 1], p), k = Math.min(r, len(u) / 2, len(w) / 2), a = add(p, unit(u), k), b = add(p, unit(w), k); if (k < .05) { out.push(p); continue } for (let q = 0; q <= 8; q++) { const t = q / 8; out.push(V(V(a, p, t), V(p, b, t), t)) } } out.push(c[c.length - 1]);
    const f = [out[0]]; for (let i = 1; i < out.length; i++) { const n = Math.ceil(len(sub(out[i], out[i - 1])) / .8); for (let q = 1; q <= n; q++) f.push(V(out[i - 1], out[i], q / n)) } return f;
  }
  const E = {}; MAIN.slice(1).forEach((k, i) => E[MAIN[i] + '>' + k] = track(P[MAIN[i]], P[k])); for (const k in KIDS) KIDS[k].forEach(c => E[k + '>' + c] = track(P[k], P[c]));
  /* the rest of the city: quiet tracks that go somewhere else */
  let s = 41; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, DEC = [];
  for (let i = 0; i < 30; i++) { let p = [rnd() * 96 - 14, Math.round(rnd() * 7 - 4) * 2.2, rnd() * 40 - 12]; const c = [p]; const dir = rnd() < .5 ? 1 : -1; for (let q = 0; q < 4; q++) { const l = 4 + rnd() * 9, m = rnd(); p = m < .5 ? [p[0] + dir * l, p[1], p[2]] : m < .8 ? [p[0] + dir * l * .7, p[1], p[2] + l * .7] : [p[0] + dir * l * .7, p[1] + (rnd() < .5 ? -1 : 1) * l * .35, p[2]]; c.push(p) } const L = round(c); DEC.push({ L, dots: L.filter((_, j) => j && j % 13 === 0), v: .6 + rnd(), o: rnd() * 60 }) }
  const near = k => ({ eye: add(P[k], [-2.6, 2.1, -7.5]), at: add(P[k], [0, UP[k] ? -.1 : -.6, 0]), roll: 0 });

  function Net(cv) { this.c = cv; this.x = cv.getContext('2d'); this.cam = near('start'); this.f = null; this.at = 'start' }
  Net.P = P; Net.MAIN = MAIN; Net.KIDS = KIDS; Net.UP = UP;
  Net.prototype.map = function () { const w = this.c.clientWidth, h = this.c.clientHeight, tall = h > w * 1.05, c = [37, -3, 3]; 
    const F = this.F(), span = tall ? h - 230 : w - 220, D = 84 * F / Math.max(200, span); return { eye: [c[0], c[1] + D * .42, c[2] - D * .9], at: c, roll: tall ? Math.PI / 2 : 0 } };
  Net.prototype.F = function () { return Math.min(this.c.clientWidth, this.c.clientHeight) * .5 + 380 };
  /* route between two places, over their common junctions */
  Net.route = (a, b) => { const up = k => UP[k] ? [k, UP[k]] : [k], A = up(a), B = up(b), i = MAIN.indexOf(A[A.length - 1]), j = MAIN.indexOf(B[B.length - 1]), mid = []; if (UP[a] && UP[a] === b) return [a, b]; if (UP[b] === a) return [a, b]; for (let q = i; i <= j ? q <= j : q >= j; q += i <= j ? 1 : -1) mid.push(MAIN[q]); return [...(UP[a] ? [a] : []), ...mid, ...(UP[b] ? [b] : [])] };
  const seg = (a, b) => E[a + '>' + b] || [...(E[b + '>' + a] || [P[a], P[b]])].reverse();
  Net.prototype.go = function (to, ms) {
    const r = Net.route(this.at, to), L = r.slice(1).flatMap((k, i) => seg(r[i], k)), from = { eye: this.cam.eye, at: this.cam.at, roll: this.cam.roll }; this.trail = L; this.at = to; this.f = { t0: 0, ms: ms == null ? 1500 + 260 * Math.max(0, r.length - 2) : ms, from, to: near(to), L };
  };
  Net.prototype.pose = function (ms) { this.f = { t0: 0, ms, from: { ...this.cam }, to: this.map(), L: null } };
  Net.prototype.step = function (now) {
    const f = this.f; if (!f) return 1; if (!f.t0) f.t0 = now; const u = f.ms ? clamp((now - f.t0) / f.ms) : 1, e = ease(u), w = f.L ? Math.pow(Math.sin(Math.PI * u), 1.2) * .92 : 0; let eye = V(f.from.eye, f.to.eye, e), at = V(f.from.at, f.to.at, e);
    if (w && f.L.length > 2) { const n = f.L.length - 1, g = q => { const i = clamp(q) * n, a = Math.floor(i); return V(f.L[a], f.L[Math.min(n, a + 1)], i - a) }, c = g(e), a = g(e + 5 / n), d = unit(sub(a, g(e - .02))); eye = V(eye, add(add(c, d, -4.2), [0, 1.1, -.9]), w); at = V(at, add(a, d, 2), w) }
    this.cam = { eye, at, roll: f.from.roll + (f.to.roll - f.from.roll) * e }; this.u = u; if (u >= 1) this.f = null; return u;
  };
  Net.prototype.draw = function (now, o) {
    const cv = this.c, x = this.x, dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr) }
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); const C = this.cam, fw = unit(sub(C.at, C.eye)), rt = unit([fw[2], 0, -fw[0]]), up = [fw[1] * rt[2] - fw[2] * rt[1], fw[2] * rt[0] - fw[0] * rt[2], fw[0] * rt[1] - fw[1] * rt[0]], F = this.F(), cx = W / 2 + (o.dx || 0), cy = o.cy, cr = Math.cos(C.roll), sr = Math.sin(C.roll);
    const v = p => { const d = sub(p, C.eye); return [d[0] * rt[0] + d[1] * rt[1] + d[2] * rt[2], d[0] * up[0] + d[1] * up[1] + d[2] * up[2], d[0] * fw[0] + d[1] * fw[1] + d[2] * fw[2]] }, s = q => { const X = F * q[0] / q[2], Y = -F * q[1] / q[2]; return [cx + X * cr - Y * sr, cy + X * sr + Y * cr, F / q[2]] };
    const Zm = o.map ? 400 : 46, far = z => clamp(1 - z / Zm) * clamp((z - .4) / 1.6), line = (L, col, a, lw) => { let p = null, pz = 0; x.strokeStyle = col; x.lineWidth = lw; let open = 0, la = -1; for (const q of L) { const w = v(q); if (w[2] < .4) { p = null; if (open) { x.stroke(); open = 0 } continue } const S = s(w), al = Math.round(far(w[2]) * a * 12) / 12; if (al !== la || !p) { if (open) x.stroke(); x.globalAlpha = al; x.beginPath(); if (p) x.moveTo(p[0], p[1]); else x.moveTo(S[0], S[1]); open = 1; la = al } if (p) x.lineTo(S[0], S[1]); p = S; pz = w[2] } if (open) x.stroke(); void pz };
    x.lineCap = 'round'; x.lineJoin = 'round'; const dim = o.dim == null ? 1 : o.dim;
    for (const d of DEC) { line(d.L, o.ink, .3 * dim, .8); for (const q of d.dots) { const w = v(q); if (w[2] < 1) continue; const S = s(w); x.globalAlpha = far(w[2]) * .55 * dim; x.beginPath(); x.arc(S[0], S[1], Math.min(5, .075 * S[2]) + .6, 0, 7); x.fillStyle = o.bg; x.fill(); x.strokeStyle = o.ink; x.lineWidth = .8; x.stroke() }
      if (o.move) { const n = d.L.length, i = (now / 1000 * d.v * 3 + d.o) % (n + 30); if (i < n - 1) line(d.L.slice(Math.max(0, Math.floor(i) - 3), Math.floor(i) + 1), o.st, .8 * dim, 1.6) } }
    for (const k in E) line(E[k], o.ink, (UP[k.split('>')[1]] ? .55 : .9) * dim, UP[k.split('>')[1]] ? 1 : 1.5);
    /* the way you are taking draws itself just ahead of you */
    if (this.trail) { const L = this.trail, n = this.f && this.f.L ? Math.ceil(L.length * clamp(this.u * 1.5 + .12)) : L.length; line(L.slice(0, n), o.st, 1 * dim, 2.6) }
    const out = {}; for (const k in P) { const w = v(P[k]); if (w[2] < .6) continue; const S = s(w), r = clamp((UP[k] ? .16 : .26) * S[2], 3.2, 26), here = k === this.at; out[k] = [S[0], S[1], r, w[2]]; const a = Math.max(here ? .6 : 0, far(w[2])) * (o.map ? 1 : dim); x.globalAlpha = a; x.beginPath(); x.arc(S[0], S[1], r, 0, 7); x.fillStyle = o.bg; x.fill(); x.strokeStyle = here ? o.st : o.ink; x.lineWidth = here ? 2.4 : 1.6; x.stroke();
      if (here) { x.fillStyle = o.st; x.beginPath(); x.arc(S[0], S[1], r * .42, 0, 7); x.fill(); x.lineWidth = .8; for (let i = 1; i < 4; i++) { x.globalAlpha = a * (.5 - i * .11); x.beginPath(); x.arc(S[0] - r * i * .55, S[1], r * (1 + i * .95), 0, 7); x.stroke() } } }
    x.globalAlpha = 1; return out;
  };
  window.Net = Net;
})();
