/* rrmove — the way out. DRAFT, not loaded by any build yet.
   Every station has one vehicle of its own, and it goes from the platform out into the place seen in the windows.
   How far out you are is the depth of the search: 0 the platform, 1 the farthest stop. Three rings of lamps lie across
   the way, the same three as on the map; the ones you have crossed stay lit.

     Arrivals     an apron bus         along the runway, off it by the taxiway, past the parked planes to the terminal
     Lakefield    a boat               along the pier, then out over the lake
     Global       a cable car          over the roofs, from mast to mast
     Union Sq     a night tram         out of the centre, from square to square
     Library      a book trolley       down the hall, past the alcoves
     Powerhouse   an inspection car    along the line, under the cables
     Deepot       an ore train         down the groove, terrace by terrace

     const M = new RRMove(places);
     M.draw(ctx, k, { cx, cy, h, z, t, spec, bz, fig, stops: [{ z, x, name, on }], rings: [z1, z2, z3], covers })
   z is the distance from the platform in metres of this world; RRMove.WAY[k].end is the far end. */
(function (G) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const soft = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v) };
  const seeded = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 };
  const lev = (s, u) => s ? s[Math.min(31, Math.max(0, Math.floor(u * 32)))] || 0 : 0;
  const HULL = 2.7;                                    /* how far ahead of the eye the vehicle runs */

  /* keep: the layers of the place that stay, each with its distance; they come nearer as you go.
     eye: height of the eye over the ground; turn: how the way winds */
  let BR = 0;                                          /* the way taken where the way forks: -1 left, 0 straight on, 1 right */
  const LANE = { '-1': -6.4, 0: 2.1, 1: 6.4 }, fork = (b, z) => mix(-1.35, LANE[b], soft(9, 27, z));      /* Union Sq: three streets */
  const WAY = {
    tube: { end: 60, vx: .3, keep: [[0, 1e6], [1, 900], [2, 330], [3, 210], [4, 140]], near: [[7, 5.2], [9, 1.05]], eye: () => .5, turn: z => .55 * Math.sin(z * .085) * soft(14, 26, z) },
    fresh: { end: 90, vx: .62, keep: [[0, 1e6], [1, 700], [2, 160]], near: [[6, 7], [7, 3], [8, 3]], eye: () => .5, turn: z => 5.4 * soft(12, 34, z) + .7 * Math.sin((z - 34) * .07) * soft(34, 46, z) },
    global: { end: 60, vx: .3, keep: [[0, 1e6], [1, 420], [2, 300]], near: [[3, 60], [4, 30], [5, 15], [6, 7], [7, 6], [8, 2.4], [9, 2.4]], eye: z => .6 + 2.1 * soft(1, 15, z), turn: z => .5 * Math.sin(z * .07) },
    club: { end: 60, vx: 0, keep: [[0, 1e6], [1, 260]], near: [], eye: () => .52, turn: z => fork(BR, z) },
    clock: { end: 60, vx: 0, keep: [[0, 1e6], [1, 130]], near: [], eye: () => .5, turn: z => BR * 5 * soft(15, 28, z) },
    cellar: { end: 60, vx: -.1, keep: [[0, 1e6], [1, 400], [2, 300], [3, 90]], near: [[4, 24]], eye: () => .5, turn: z => .5 * Math.sin(z * .08) * soft(6, 16, z) },
    taste: { end: 60, vx: -.18, keep: [[0, 1e6]], near: [], eye: () => .5, turn: () => 0 }
  };

  const SEA = { tube: 1, fresh: .25, global: .55, club: .25, clock: .12, cellar: .3, taste: .3 };   /* how much each vehicle gives */
  function RRMove(places) { this.places = places }
  RRMove.WAY = WAY; RRMove.HULL = HULL;

  RRMove.prototype.draw = function (x, k, o) {
    BR = o.branch || 0; const W = WAY[k], D = G.RRPlaces.PLACES[k], h = o.h, dpr = x.getTransform().a || 1, M = this.places.make(k, Math.min(1400, h * dpr)), I = M.I, z0 = o.z || 0, hz = D.hz, vx = W.vx;
    const e = { t: o.t || 0, s: o.spec, b: o.bz || 0, prog: o.prog, fig: (g, X, Y, hh, kind, t) => { if (o.fig && h * hh > 7) o.fig(g, X, Y, hh, kind, t, I) } };
    const eye = W.eye(z0), ex = W.turn(z0), yaw = (W.turn(z0 + 6) - W.turn(z0 - .01)) / 6 * .55 + (o.look || 0), P = G.RRPlaces.pen(x), g = x;
    /* the ride answers the music: the low end is a swell, let through a soft curve, so a hard riff rocks the boat and a quiet
       song only breathes. The view leans with the vehicle, a little less than it does */
    const low = o.spec ? (o.spec[0] + o.spec[1] + o.spec[2] + o.spec[3]) / 4 : 0, dt = clamp(e.t - (this.t0 == null ? e.t : this.t0), 0, .2); this.t0 = e.t; this.sw = (this.sw || 0) + (low - (this.sw || 0)) * (1 - Math.exp(-dt * (low > (this.sw || 0) ? 3.2 : .9))); const sw = e.sw = this.sw, sea = SEA[k] || .3; e.hit = Math.exp(-Math.pow((1 - e.b) / .45, 2));
    const roll = (Math.sin(e.t * .9) + .5 * Math.sin(e.t * 1.63 + 1)) * .014 * sea * (.2 + 5 * sw), lift = (Math.sin(e.t * 1.25) * .010 + Math.sin(e.t * 2.1 + .7) * .004) * sea * (.2 + 5 * sw);
    x.save(); x.translate(o.cx, o.cy); x.rotate(roll); x.scale(1 + Math.abs(roll) * 1.8, 1 + Math.abs(roll) * 1.8); x.translate(-o.cx, -o.cy + lift * h); x.translate(o.cx - vx * h, o.cy - .5 * h); x.scale(h, h); x.lineJoin = 'round'; x.globalAlpha = 1;
    const V = vx - yaw;                                /* where the way meets the horizon on the picture */
    const S = (X, Y, Z) => { const s = 1 / Math.max(.02, Z - z0); return [V + (X - ex) * s, hz + (eye - Y) * s, s] };
    const seen = Z => clamp((Z - z0 - .3) / .5), far = (Z, R) => 1 - soft(R * .45, R, Z - z0);
    const layer = (i, zl, a) => { const l = D.L[i], s = zl / (zl - z0); if (zl - z0 < .25 || a <= .01) return; x.save(); x.globalAlpha = a; x.translate(V + (i ? 0 : yaw), hz + (zl < 1e5 && eye > 1 ? (eye - W.eye(0)) / (zl - z0) : 0)); x.scale(s, s); x.translate(-vx, -hz);
      if (M.C[i]) { const b = l.box; x.drawImage(M.C[i], b[0], b[1], M.C[i].width / M.u, M.C[i].height / M.u) } if (l.live) l.live.call(l, P, I, e); x.restore() };
    W.keep.forEach(([i, zl]) => layer(i, zl, 1));
    const A = [], add = (z, f, R) => { const a = seen(z) * far(z, R || 46); if (a > .01) A.push([z, f, a]) };
    const T = { x, g, P, I, e, S, add, z0, ex, eye, hz, V, W, o, k, far, seen };
    WORLD[k](T);
    W.near.forEach(([i, zl]) => { const a = clamp((zl - z0 - .3) / (zl * .3 + .3)); if (a > 0) A.push([zl, () => layer(i, zl, a), 1]) });
    (o.rings || []).forEach((R, n) => ring(T, R, n));
    (o.stops || []).forEach(s => add(s.z, () => (STOP[k] || STOP.any)(T, s), 60));
    /* once on the way the letter stands over it, hollow, and we ride through its bowl */
    if (o.letter) add(o.letter, () => { const Z = o.letter, X = W.turn(Z), hh = 6.4, w = clamp((Z - z0) / 3), P0 = G.RRCrowd && G.RRCrowd.R; if (!P0) return; P0.forEach(q => P.poly(q.map(([a, b]) => S(X + (a - .38) * hh, eye + (b - .7) * hh, Z)), null, I.F(.4 * w), .0024)) }, 40);
    if (o.covers) o.covers.forEach((c, i) => { const Z = c.z, X = W.turn(Z) + (c.x == null ? -1.5 : c.x); add(Z, () => { const [a, b, s] = S(X, 1.02, Z), w = .62 * s, y0 = S(X, W.eye(0) > 0 && k === 'tube' ? 0 : 0, Z)[1]; P.lines([[a + w * .25, b + w, a + w * .25, y0], [a + w * .75, b + w, a + w * .75, y0]], I.F(.5), .008 * s); x.drawImage(c.im, a, b, w, w); P.rect(a, b, w, w, I.B(clamp((Z - z0) / 30) * .6), I.F(.6), .006 * s) }, 30) });
    if (o.vehicle !== false) A.push([z0 + HULL + .02, () => VEHICLE[k](T, z0 + HULL), 1]);
    A.sort((a, b) => b[0] - a[0]); for (const [, f, a] of A) { x.save(); x.globalAlpha = a; f(a); x.restore() }
    x.restore();
  };

  /* a ring of the map, lying in the place: lamps on an arc round the platform */
  const RCOL = (T, on) => on ? a => T.I.C(a) : a => T.I.F(a * .8);
  function ring(T, R, n) {
    const { S, P, I, e, z0, x, W, k } = T, on = z0 + HULL > R, y = k === 'fresh' ? .02 : k === 'global' ? .1 : .05, C = R < 26 && k === 'club' ? -4 : -22, rr = R - C, pts = []; if (R - z0 > 44) return;
    const near = 1 - soft(26, 44, R - z0), wall = k === 'club' ? (R < 30 ? 60 : 1.6) : k === 'clock' ? (R > 14 && R < 27 ? 60 : 1.4) : 60;
    if (k === 'taste') return;
    for (let i = -30; i <= 30; i++) { const a = i / 30 * (wall < 9 ? 1.4 / rr : .62), X = W.turn(R) + Math.sin(a) * rr, Z = C + Math.cos(a) * rr; if (Z - z0 < .45 || Math.abs(X - W.turn(R)) > wall) { pts.push(null); continue } pts.push([...S(X, y, Z), i]) }
    x.save(); x.globalAlpha = near; let run = []; const flush = () => { if (run.length > 1) P.curve(run, on ? I.C(.75) : I.F(.28), on ? .0028 : .0014); run = [] };
    pts.forEach(p => p ? run.push(p) : flush()); flush();
    pts.forEach(p => { if (!p) return; const s = Math.min(p[2], 1.2), v = lev(e.s, Math.abs(p[3]) / 30), c = RCOL(T, on); P.disc(p[0], p[1] - .03 * s, .02 * s + .0012, on ? I.T(1, .35) : I.F(.45)); if (on) P.glow(p[0], p[1] - .03 * s, (.16 + .16 * v) * s + .006, c, .55) }); x.restore();
  }

  /* ---------- the stops: small, always the same grammar: a stage, a lamp, a name, somebody waiting ---------- */
  function sign(T, s, X, Y, w) {
    const { S, P, I, x } = T, [a, b, u] = S(X, Y, s.z), hh = .115 * u; if (hh < .006 || !s.name) return; const px = clamp(hh, .021, .075);
    x.save(); x.font = `600 ${40}px Geologica, sans-serif`; const q = px / 40, tw = x.measureText(s.name).width * q; x.translate(a - tw / 2, b); x.scale(q, q); x.fillStyle = s.on ? I.C(1) : I.F(.95); x.fillText(s.name, 0, 0); x.restore(); void P; void w;
  }
  const lamp = (T, X, Y, Z, a, big) => { const { S, P, I, e } = T, [p, q, s] = S(X, Y, Z); P.glow(p, q, (big || .5) * s, I.C, a + .3 * e.b); P.disc(p, q, .035 * s + .0012, I.T(1, .25)) };
  const box = (T, x0, x1, y0, y1, za, zb, c0, c1, st) => { const { S, P, I } = T, a = S(x0, y0, za), b = S(x1, y1, za), c = S(x0, y0, zb), d = S(x1, y1, zb); if (zb - T.z0 > .3) { const m = (x0 + x1) / 2; if (m > T.ex) { if (c[0] < a[0]) P.poly([[a[0], a[1]], [c[0], c[1]], [c[0], d[1]], [a[0], b[1]]], c1) } else if (d[0] > b[0]) P.poly([[b[0], a[1]], [d[0], c[1]], [d[0], d[1]], [b[0], b[1]]], c1); if (T.eye > y1) P.poly([[a[0], b[1]], [b[0], b[1]], [d[0], d[1]], [c[0], d[1]]], I.T(.5, .4)) } P.rect(a[0], b[1], b[0] - a[0], a[1] - b[1], c0, st, .006 * a[2]); return a };
  const STOP = {
    any(T, s) {
      const { S, P, I, e, x } = T, X = T.W.turn(s.z) + s.x, Z = s.z;
      P.poly([S(X - .75, .1, Z - .5), S(X + .75, .1, Z - .5), S(X + .75, .1, Z + .6), S(X - .75, .1, Z + .6)], I.T(.42, .4), I.F(.7), .008 * S(0, 0, Z)[2]);
      const [a, b, u] = S(X + .55, .1, Z), t = S(X + .55, 1.25, Z); P.lines([[a, b, t[0], t[1]], [t[0], t[1], t[0] - .2 * u, t[1]]], I.F(.9), .016 * u); lamp(T, X + .37, 1.2, Z, .7, 1); const f = S(X - .2, .1, Z); e.fig(x, f[0], f[1], .62 * f[2], s.fig || 'listener', e.t); sign(T, s, X, 1.62, 1);
    },
    tube(T, s) {
      const { S, P, I, e, x } = T, X = T.W.turn(s.z) + s.x, Z = s.z, u = S(X, 0, Z)[2];
      if (s.kind === 'signal') {        /* a horn and a slow beam in its own fog */
        const top = S(X, 1.9, Z), a = e.t * .55, r = 3.2 * u * Math.cos(a), w = .1 + .24 * Math.abs(Math.sin(a)); P.poly([S(X - .2, 0, Z), S(X + .2, 0, Z), S(X + .13, 1.75, Z), S(X - .13, 1.75, Z)], P.across(top[0] - .2 * u, top[0] + .2 * u, [[0, I.T(.75, .3)], [1, I.T(.2, .5)]])); for (const y of [.45, .95, 1.4]) { const p = S(X, y, Z); P.rect(p[0] - .17 * u, p[1], .34 * u, .09 * u, I.C(.7)) }
        P.poly([S(X - .14, 1.75, Z), S(X + .14, 1.75, Z), S(X + .14, 2, Z), S(X - .14, 2, Z)], I.T(1, .25)); const g1 = x.createLinearGradient(top[0], 0, top[0] + r, 0); g1.addColorStop(0, I.T(1, .4, .5)); g1.addColorStop(1, I.T(1, .4, 0)); P.poly([[top[0], top[1]], [top[0] + r, top[1] - w * u], [top[0] + r, top[1] + w * u]], g1); P.glow(top[0], top[1], 1.5 * u, I.C, .8);
        for (let i = 0; i < 7; i++) { const p = S(X + Math.sin(i * 2.3 + e.t * .1) * 1.8, .12 + i * .13, Z - .3); P.oval(p[0], p[1], 1.5 * u, .055 * u, I.T(.75, .35, .13)) } sign(T, s, X + 1, 1.25);
      } else if (s.kind === 'mile') {   /* one straight line of posts, and the pulse that runs along it */
        for (let i = 13; i >= 0; i--) { const zz = Z + i * 1.1, p = S(X - .35, .72, zz), q = S(X - .35, 0, zz); if (zz - T.z0 < .5) continue; const on = Math.pow(.5 + .5 * Math.sin(e.t * 5.2 - i * .9), 3); P.lines([[p[0], p[1], q[0], q[1]]], I.F(.75), .02 * p[2]); P.disc(p[0], p[1], .05 * p[2], I.T(1, .3)); P.glow(p[0], p[1], .55 * p[2], I.C, .25 + .7 * on) }
        P.poly([S(X - .3, .06, Z - .5), S(X + .5, .06, Z - .5), S(X + .5, .06, Z + 14), S(X - .3, .06, Z + 14)], I.T(.4, .4), I.F(.6), .004); const f = S(X + .1, .06, Z); e.fig(x, f[0], f[1], .55 * u, 'raver', e.t); sign(T, s, X + .3, 1.25);
      } else STOP.any(T, s);
      for (let i = 0; i < 6; i++) { const p = S(X, 0, Z - .8 - i * .28); if (Z - .8 - i * .28 > T.z0 + .4) P.rect(p[0] - .16 * p[2], p[1], .32 * p[2], .012 * p[2], I.C(.4 - i * .05)) }
    }
  };

  STOP.club = (T, s) => {
    const { S, P, I, e, x } = T, X = T.W.turn(s.z) + s.x, Z = s.z, sd = Math.sign(s.x) || 1, u = S(X, 0, Z)[2], bx = (a, b, h, l, m, z) => box(T, X + a, X + b, 0, h, z || Z, (z || Z) + 1.6, I.T(l, m), I.T(l * .5, m), I.F(.7)), put = (dx, z, k, h) => { const p = S(X + dx, 0, z); if (z - T.z0 > .5) e.fig(x, p[0], p[1], (h || .58) * p[2], k, e.t + dx * 3) };
    if (s.kind === 'silver') { bx(-.8, .8, 3.3, .3, .3); for (let f = 0; f < 11; f++) for (let j = 0; j < 6; j++) { const p = S(X - .74 + j * .25, .62 + f * .24, Z), on = lev(e.s, j / 8) * 1.5 > f / 11; P.rect(p[0], p[1] - .19 * u, .2 * u, .19 * u, on ? I.T(1, .25) : I.T(.2 + .12 * ((f + j) % 3), .4)) } const d = S(X - .16, .46, Z); P.rect(d[0], d[1], .32 * u, .46 * u, I.C(1)); P.glow(d[0] + .16 * u, d[1] + .3 * u, .8 * u, I.C, .6); put(-.45, Z - .4, 'listener'); put(.5, Z - .5, 'traveller') }
    else if (s.kind === 'dungeon') { bx(-1.3, 1.3, 2.9, .15, .2); for (let j = 0; j < 5; j++) { const p = S(X - 1.08 + j * .46, 2.6, Z); P.rect(p[0], p[1], .2 * u, 1.55 * u, j === 1 || j === 3 ? I.C(.2 + .8 * lev(e.s, .05 * j)) : I.T(.03, .2), I.F(.35), .005 * u) } const d = S(X - sd * .95 - .14, .55, Z); P.rect(d[0], d[1], .28 * u, .55 * u, I.T(.01, 0), I.F(.8), .008 * u); P.disc(d[0] + .14 * u, d[1] - .12 * u, .03 * u, I.C(1)); P.glow(d[0] + .14 * u, d[1] - .1 * u, .5 * u, I.C, .8); for (let i = 0; i < 6; i++) put(-sd * (.95 + i * .02), Z - .35 - i * .42, ['traveller', 'listener', 'raver', 'smoker'][i % 4]) }
    else { bx(-1.15, 1.15, 1.35, .32, .6); const c = S(X, 1.95, Z); P.glow(c[0], c[1], 1.6 * u, I.C, .5 + .5 * e.b); P.disc(c[0], c[1], .34 * u, I.T(.9, .3)); for (let j = -3; j <= 3; j++) P.oval(c[0], c[1], Math.abs(j) * .1 * u, .34 * u, null, I.B(.6), .006 * u); for (let j = 0; j < 4; j++) { const p = S(X - .98 + j * .52, 0, Z); x.beginPath(); P.arch(p[0], p[1], .4 * u, .95 * u); x.fillStyle = I.C(.5 + .5 * lev(e.s, j / 6)); x.fill() } put(-.5, Z - .4, 'dancer'); put(.1, Z - .5, 'raver'); put(.7, Z - .35, 'jumper') }
    sign(T, s, X, s.kind === 'silver' ? 3.55 : s.kind === 'dungeon' ? 3.12 : 2.5);
  };

  /* ---------- the seven ways ---------- */
  const water = (T, col) => {
    const { S, P, I, e, z0, x, hz, V, eye } = T, step = .55, n0 = Math.ceil((z0 + .75) / step); void eye;
    for (let i = 46; i >= 0; i--) { const n = n0 + (i < 24 ? i : 24 + (i - 24) * 3), Z = n * step, s = 1 / (Z - z0), y = hz + T.eye * s; if (y > 1.1) continue; const q = clamp((y - hz) / .44), v = lev(e.s, .8 - q * .8), amp = (.0007 + q * .006) * (.4 + 1.8 * v + 9 * e.sw * e.sw), al = i < 24 || n % 3 === 0 ? 1 : .5; x.beginPath(); for (let j = 0; j <= 90; j++) { const X = V + (-2.6 + j / 90 * 5.2), wx = (X - V) / s; x[j ? 'lineTo' : 'moveTo'](X, y + Math.sin(wx * 2.1 + e.t * 1.1 + n * 1.9) * amp + Math.sin(X * 5 - e.t * .6 + n) * amp * .7) } x.strokeStyle = I.F((.07 + .16 * q + .28 * v) * al); x.lineWidth = .0010 + q * .0014; x.stroke() }
    if (col) for (let i = 0; i < 34; i++) { const q = i / 34, y = hz + .008 + Math.pow(q, 1.4) * .42, w = (.03 + .1 * q) * (.55 + .45 * Math.sin(i * 2.3 + e.t * 1.2)); P.rect(col + Math.sin(i * 1.7 + e.t * .8) * .012 * (1 + q * 2) - w, y, w * 2, .0022 + q * .0034, I.T(.95, .35, .7 - q * .45)) }
  };
  const rails = (T, X, y = .02, R = 40, dx = .24) => { const { S, P, I, z0, W } = T, L = [], A = [], B = []; for (let n = Math.ceil((z0 + .7) / .42), i = 0; i < 60; i++, n++) { const Z = n * .42, a = S(W.turn(Z) + X - dx * 1.4, y, Z), b = S(W.turn(Z) + X + dx * 1.4, y, Z); L.push([a[0], a[1], b[0], b[1]]) } for (let i = 0; i <= 50; i++) { const Z = z0 + .6 + Math.pow(i / 50, 2) * R, a = S(W.turn(Z) + X - dx, y, Z), b = S(W.turn(Z) + X + dx, y, Z); A.push(a); B.push(b) } P.lines(L, I.F(.22), .0022); P.curve(A, I.F(.85), .0032); P.curve(B, I.F(.85), .0032) };
  const every = (T, step, R, f, from = 0, off = 0) => { for (let n = Math.max(from, Math.ceil((T.z0 + .32 - off) / step)); n * step + off < T.z0 + R; n++) f(n * step + off, n) };

  const WORLD = {
    tube(T) {
      const { S, P, I, e, add, W, x } = T; water(T, T.V);
      /* the pier, plank by plank, till its end lamp */
      const END = 13, X0 = 1.02, X1 = 1.72; for (let Z = END; Z > T.z0 - 1; Z -= 1) add(Math.max(Z, T.z0 + .34), () => { const za = Math.max(T.z0 + .34, Z - 1); if (za >= Z) return; for (const X of [X0, X1]) { const a = S(X, .16, Z), b = S(X, -.05, Z); P.lines([[a[0], a[1], b[0], b[1]]], I.T(.1, .4), .05 * a[2]) } P.poly([S(X0, .16, za), S(X1, .16, za), S(X1, .16, Z), S(X0, .16, Z)], I.T(.44, .4)); const L = []; for (let i = 0; i < 7; i++) { const z = Z - i / 7; if (z < za) break; const a = S(X0, .16, z), b = S(X1, .16, z); L.push([a[0], a[1], b[0], b[1]]) } P.lines(L, I.B(.5), .0014); const a = S(X0, .16, za), b = S(X0, .16, Z); P.lines([[a[0], a[1], b[0], b[1]]], I.F(.75), .002) }, 40);
      for (const Z of [2.9, 6.2, 9.5, 12.9]) add(Z - .01, () => { const a = S(X1, .16, Z), b = S(X1, 1.15, Z), u = a[2]; P.lines([[a[0], a[1], b[0], b[1]], [b[0], b[1], b[0] - .2 * u, b[1]]], I.F(.9), .022 * u); lamp(T, X1 - .2, 1.1, Z, .5 + .5 * lev(e.s, Z / 14), .9) }, 40);
      add(8.2, () => { const a = S(1.32, .16, 8.2); e.fig(x, a[0], a[1], .62 * a[2], 'fisher', e.t) }, 40);
      /* far lights of people who went out before you */
      const r = seeded(33); for (let i = 0; i < 16; i++) { const Z = 20 + r() * 60, X = (r() < .5 ? -1 : 1) * (2.5 + r() * 11); add(Z, () => { const a = S(X, .12, Z); P.disc(a[0], a[1], .02 * a[2] + .001, I.T(1, .4)); P.glow(a[0], a[1], .3 * a[2], I.C, .5); P.rect(a[0] - .04 * a[2], a[1] + .1 * a[2], .08 * a[2], .3 * a[2], I.C(.16)) }, 50) }
    },
    fresh(T) {
      /* on the ground all the way: the runway you landed on goes straight ahead, the taxiway leaves it with one curve, planes sleep
         on both sides, and at the end stands the terminal, lit from inside, with people waiting behind the glass */
      const { S, P, I, e, add, z0, hz, W, x } = T; P.rect(-6, hz, 12, 1, P.down(hz, 1, [[0, I.T(.26, .7)], [.25, I.T(.13, .55)], [1, I.T(.05, .4)]]));
      const L = []; every(T, 4, 90, Z => { const a = S(-60, 0, Z), b = S(60, 0, Z); L.push([a[0], a[1], b[0], b[1]]) }); P.lines(L, I.F(.07), .0012);
      const strip = (at, w, z, zb, f, st) => { const l = [], q = []; for (let i = 0; i <= 28; i++) { const Z = Math.max(z, z0 + .3) + (zb - Math.max(z, z0 + .3)) * Math.pow(i / 28, 2); l.push(S(at(Z) - w, 0, Z)); q.push(S(at(Z) + w, 0, Z)) } if (zb > z0 + .4) { P.poly(l.concat(q.reverse()).map(p => [p[0], p[1]]), f); P.curve(l, st, .0018); P.curve(q, st, .0018) } };
      const run = () => 0, taxi = Z => W.turn(Z); strip(run, 1.5, -1, 120, I.T(.1, .35), I.F(.55)); strip(taxi, .95, 12, 88, I.T(.15, .4), I.F(.4));
      every(T, 1.6, 44, Z => { P.poly([S(-.05, 0, Z), S(.05, 0, Z), S(.05, 0, Z + .8), S(-.05, 0, Z + .8)], I.F(.7)); for (const X of [-1.5, 1.5]) { const a = S(X, .03, Z), on = Math.pow(.5 + .5 * Math.sin(e.t * 2.4 - Z * .5), 3); P.disc(a[0], a[1], .028 * a[2] + .001, I.T(1, .1)); P.glow(a[0], a[1], .3 * a[2], I.F, .16 + .3 * on) } });
      { const y = []; for (let i = 0; i <= 40; i++) { const Z = z0 + .5 + Math.pow(i / 40, 2) * 60; if (Z > 9) y.push(S(taxi(Z), 0, Z)) } if (y.length > 1) P.curve(y, I.C(.95), .0036) }
      every(T, 1.4, 40, (Z, n) => { if (Z < 15) return; for (const s of [-1, 1]) { const a = S(taxi(Z) + s * .95, .05, Z), v = lev(e.s, (n % 13) / 14); P.disc(a[0], a[1], .024 * a[2] + .001, I.C(1)); P.glow(a[0], a[1], (.24 + .3 * v) * a[2], I.C, .3 + .6 * v) } });
      /* a plane asleep, nose to you */
      const plane = (X, Z, k, n) => add(Z, () => { const c = S(X, .62 * k, Z), u = c[2] * k; x.save(); x.translate(c[0], c[1]); x.scale(u, u); P.oval(0, .62, 1.5, .05, I.B(.45)); P.poly([[-.05, -.3], [.05, -.3], [.02, -1.15], [-.02, -1.15]], I.C(.95)); P.poly([[-.6, -.34], [.6, -.34], [.6, -.31], [-.6, -.31]], I.T(.55, .3));
        P.poly([[-2, -.06], [-.2, .1], [.2, .1], [2, -.06], [2, -.02], [.2, .22], [-.2, .22], [-2, -.02]], P.down(-.06, .22, [[0, I.T(.8, .2)], [1, I.T(.32, .4)]])); for (const s of [-1, 1]) { P.disc(s * .74, .22, .13, I.T(.16, .4), I.F(.85), .012); P.disc(s * .74, .22, .05, I.T(.6, .2)); P.lines([[s * .22, .2, s * .24, .6]], I.F(.7), .03) } P.lines([[0, .3, 0, .6]], I.F(.7), .03);
        P.disc(0, 0, .34, P.across(-.34, .34, [[0, I.T(.95, .1)], [.55, I.T(.7, .2)], [1, I.T(.28, .4)]]), I.F(.7), .008); P.poly([[-.17, -.12], [.17, -.12], [.13, -.2], [-.13, -.2]], I.T(.06, .3)); P.glow(0, -1.15, .5, I.C, .3 + .6 * Math.pow(Math.max(0, Math.sin(e.t * 1.7 + n * 2)), 8)); x.restore() }, 60);
      [[-6.2, 17, 1.5], [9.6, 21, 1.6], [-3.6, 30, 1.7], [12.4, 32, 1.7], [-1.4, 43, 1.6]].forEach(([X, Z, k], n) => plane(X, Z, k, n));
      /* masts with their lamps, a sock for the wind */
      for (let i = 0; i < 8; i++) { const Z = 10 + i * 8, X = taxi(Z) + (i % 2 ? 2.6 : -2.6); add(Z, () => { const a = S(X, 0, Z), b = S(X, 4.6, Z), u = a[2]; P.lines([[a[0], a[1], b[0], b[1]], [b[0] - .4 * u, b[1], b[0] + .4 * u, b[1]]], I.T(.6, .2), .05 * u); for (const q of [-.35, 0, .35]) P.disc(b[0] + q * u, b[1], .07 * u, I.T(1, .1)); P.glow(b[0], b[1], 1.1 * u, I.F, .26); const g = S(X, 0, Z); P.oval(g[0], g[1], 1.8 * u, .16 * u, I.T(1, .1, .07)) }, 60) }
      add(8, () => { const a = S(-2.4, 0, 8), b = S(-2.4, 1.9, 8), u = a[2], w = Math.sin(e.t * .7) * .1; P.lines([[a[0], a[1], b[0], b[1]]], I.F(.8), .03 * u); for (let j = 0; j < 5; j++) { const q = j / 5, h = .2 - q * .1, y = b[1] + (.12 + q * q * .3 + w * q) * u; P.poly([[b[0] + q * .9 * u, y - h * u], [b[0] + (q + .2) * .9 * u, y - (h - .02) * u + .03 * u], [b[0] + (q + .2) * .9 * u, y + (h - .02) * u], [b[0] + q * .9 * u, y + h * u - .03 * u]], j % 2 ? I.F(.85) : I.C(1)) } }, 40);
      /* the terminal: one long room of light across the way, the tower beside it */
      const Zt = 66, C = W.turn(Zt); add(Zt + 3, () => { const a = S(C + 9, 0, Zt + 3), b = S(C + 9, 9, Zt + 3), u = a[2]; P.poly([[a[0] - .5 * u, a[1]], [a[0] + .5 * u, a[1]], [b[0] + .35 * u, b[1]], [b[0] - .35 * u, b[1]]], I.T(.4, .4)); P.poly([[b[0] - .9 * u, b[1]], [b[0] + .9 * u, b[1]], [b[0] + 1.2 * u, b[1] - 1.1 * u], [b[0] - 1.2 * u, b[1] - 1.1 * u]], I.C(.8)); P.rect(b[0] - 1.35 * u, b[1] - 1.3 * u, 2.7 * u, .22 * u, I.T(.7, .3)); P.glow(b[0], b[1] - .5 * u, 3 * u, I.C, .5) }, 80);
      add(Zt, () => { const a = S(C - 12, 0, Zt), b = S(C + 7, 4.2, Zt), u = a[2]; P.rect(a[0], b[1], b[0] - a[0], a[1] - b[1], P.down(b[1], a[1], [[0, I.T(.95, .25)], [.75, I.T(.62, .5)], [1, I.T(.4, .6)]])); for (let i = 0; i < 38; i++) { const v = lev(e.s, (i % 19) / 20), X = a[0] + (i + .5) / 38 * (b[0] - a[0]); if (v > .22) P.rect(X - .22 * u, b[1], .44 * u, (a[1] - b[1]), I.C(.25 + .5 * v)) }
        for (let i = 0; i < 17; i++) { const X = a[0] + ((i * 5.31 + e.t * (i % 3 - 1) * .1) % 19 + 19) % 19 * u; e.fig(x, X, a[1] - .25 * u, 1.5 * u, ['traveller', 'listener', 'smoker'][i % 3], e.t + i) }
        const M = []; for (let i = 0; i <= 19; i++) { const X = a[0] + i * u; M.push([X, b[1], X, a[1]]) } P.lines(M, I.B(.75), .06 * u); P.rect(a[0] - .6 * u, b[1] - .5 * u, b[0] - a[0] + 1.2 * u, .5 * u, I.T(.18, .5), I.F(.7), .02 * u); word(T, 'ARRIVALS', (a[0] + b[0]) / 2, b[1] - .75 * u, 1.3 * u, I.F(1));
        for (const q of [C - 9.4, C + 4.6]) { const p = S(q, 2.9, Zt - 6), h = S(q, 1.7, Zt - 6), t = S(q, 1.7, Zt); P.poly([[p[0], p[1]], [p[0] + .9 * p[2], p[1]], [p[0] + .9 * p[2], h[1]], [p[0], h[1]]], I.T(.5, .4), I.F(.7), .02 * u); void t } }, 100);
    },
    global(T) {
      const { S, P, I, e, add, W, z0, hz } = T; P.rect(-6, hz, 12, 1, P.down(hz, 1, [[0, I.T(.3, .8)], [.4, I.T(.12, .6)], [1, I.T(.05, .5)]]));
      const r = seeded(7); for (let i = 0; i < 190; i++) { const Z = 5 + i * .36, sd = i % 2 ? 1 : -1, X = sd * (.9 + r() * r() * 8.5), w = .5 + r() * .55, hill = Math.min(3.4, .15 + (Math.abs(X) - .5) * .42), H = hill + .3 + r() * .7, l = .16 + .26 * r(), wn = r(), dp = .6 + r() * .4; add(Z, () => {
        const a = box(T, X - w / 2, X + w / 2, -.2, H, Z, Z + dp, I.T(l + .08, .5), I.T(l * .5, .6), I.F(.22)), u = a[2]; const b = S(X - w / 2, H, Z); for (let j = 0; j < 3; j++) for (let q = 0; q < 2; q++) { const v = lev(e.s, ((i * 5 + j) % 13) / 13), on = v > .16 + wn * .3 || (i + j + q) % 5 === 0; P.rect(b[0] + w * u * (.18 + q * .4), b[1] + (.13 + j * .27) * u, .13 * w * u * 1.6, .13 * u, on ? ((i + q) % 3 ? I.C(.95) : I.T(1, .1, .95)) : I.T(.03, .4)) } }, 44) }
      const CY = z => 3.05 + .0 * z; every(T, 9, 50, (Z, n) => add(Z, () => { const X = W.turn(Z), a = S(X + .95, 0, Z), b = S(X + .95, 4, Z), u = a[2], L = [[a[0] - .16 * u, a[1], b[0], b[1]], [a[0] + .16 * u, a[1], b[0], b[1]], [S(X - .45, 3.9, Z)[0], S(0, 3.9, Z)[1], b[0] + .3 * u, S(0, 3.9, Z)[1]]]; for (let j = 0; j < 8; j++) { const y0 = mix(a[1], b[1], j / 8), y1 = mix(a[1], b[1], (j + 1) / 8), w = .16 * u * (1 - j / 8), q = .16 * u * (1 - (j + 1) / 8); L.push([a[0] - w, y0, a[0] + q, y1], [a[0] + w, y0, a[0] - q, y1]) } P.lines(L, I.T(.75, .2), .018 * u); lamp(T, X + .95, 4.05, Z, .5, .6); void n }, 44), 1);
      /* the cable */
      for (const X of [-.02, .62]) { const pts = []; for (let i = 0; i <= 60; i++) { const Z = z0 + .5 + Math.pow(i / 60, 2) * 44, u = (Z % 9) / 9, y = 3.9 - Math.sin(u * Math.PI) * .32; if (Z < 8.8) { if (Z < 3) continue; const q = (Z - 3) / 6; pts.push(S(W.turn(Z) + X, mix(1.7, 3.9, Math.min(1, q)), Z)); continue } pts.push(S(W.turn(Z) + X, y, Z)) } P.curve(pts, I.F(.8), .0026) } void CY;
    },
    club(T) {
      /* an open square, the tower in the middle, the party round its foot; three streets leave it, each with its own clubs */
      const { S, P, I, add, e, x, hz, z0, W } = T, TZ = 17; floor(T); const g = x;
      const r = seeded(41); for (let i = 0; i < 34; i++) { const Z = 33 + r() * 32, X = (i - 17) * 1.5 + r(), H = 1.4 + r() * 3.4, w = 1 + r(); if ([-6.4, 2.1, 6.4].some(c => Math.abs(X - c) < 2.4)) continue; add(Z, () => { const a = box(T, X - w / 2, X + w / 2, 0, H, Z, Z + 1.5, I.T(.15, .7), I.T(.08, .7), I.F(.25)), b = S(X - w / 2, H, Z), u = a[2]; for (let j = 0; j < 12; j++) if ((i * 7 + j * 5) % 11 / 11 < .15 + 1.3 * lev(e.s, (i % 12) / 13)) P.rect(b[0] + w * u * (.12 + (j % 3) * .28), b[1] + (.16 + (j / 3 | 0) * .3) * u, .14 * w * u, .14 * u, (i + j) % 4 ? I.C(.8) : I.T(1, .15)) }, 76) }
      add(TZ, () => {                  /* a needle, a mirror ball for a head, a mast: seen from every street in town */
        const q = (X, Y) => S(X, Y, TZ), u = q(0, 0)[2], c = q(0, 6.6), R = .95 * u; for (let i = 0; i < 12; i++) { const an = i / 12 * TAU + e.t * .1, d = 5 + 3 * Math.sin(i * 2.4), p = S(Math.cos(an) * d, 0, TZ + Math.sin(an) * d); if (TZ + Math.sin(an) * d - z0 > .8) { P.poly([[c[0], c[1]], [p[0] - .16 * p[2], p[1]], [p[0] + .16 * p[2], p[1]]], I.C(.03 + .08 * e.b)); P.oval(p[0], p[1], .5 * p[2], .09 * p[2], I.C(.18 + .4 * e.b)) } }
        P.poly([q(-.42, 0), q(-.17, 1.4), q(-.12, 6), q(.12, 6), q(.17, 1.4), q(.42, 0)], P.across(c[0] - .4 * u, c[0] + .4 * u, [[0, I.T(.8, .25)], [.5, I.T(.5, .4)], [1, I.T(.16, .6)]])); P.lines([[...q(0, 7.4).slice(0, 2), ...q(0, 10.6).slice(0, 2)]], I.T(.9, .2), .07 * u); for (const y of [8.4, 9.1]) P.lines([[...q(-.09, y).slice(0, 2), ...q(.09, y).slice(0, 2)]], I.C(1), .1 * u);
        P.glow(c[0], c[1], 4 * u, I.C, .35 + .5 * e.b); P.disc(c[0], c[1], R, I.T(.14, .5)); g.save(); g.beginPath(); g.arc(c[0], c[1], R, 0, TAU); g.clip(); for (let j = 0; j < 9; j++) { const v0 = (j / 9 - .5) * Math.PI, v1 = ((j + 1) / 9 - .5) * Math.PI, y0 = Math.sin(v0) * R, y1 = Math.sin(v1) * R, rr = Math.cos((v0 + v1) / 2) * R; for (let i = 0; i < 18; i++) { const a0 = ((i / 18 + e.t * .012) % 1) * TAU; if (Math.cos(a0) < 0) continue; const X0 = Math.sin(a0) * rr, X1 = Math.sin(a0 + TAU / 18 * .84) * rr, sp = Math.pow(.5 + .5 * Math.sin(i * 12.9 + j * 7.3 + e.t * .7), 5); g.fillStyle = I.T(.3 + .7 * sp, .75 - .7 * sp); g.fillRect(c[0] + X0, c[1] + y0, X1 - X0, (y1 - y0) * .84) } } g.restore(); P.disc(c[0], c[1], R, null, I.F(.6), .0016); P.oval(c[0], c[1] + R * .12, R * 1.12, R * .16, null, I.F(.9), .05 * u) }, 90);
      /* the crowd, all on the same beat, and it parts for the tram */
      const kick = Math.pow(Math.max(0, Math.sin(e.t * 6.4)), 3) * (.3 + e.b), q = seeded(5), way = [-1, 0, 1]; for (let i = 0; i < 230; i++) { const an = q() * TAU, d = 1.1 + 9.5 * Math.sqrt(q()), X = Math.cos(an) * d * 1.05, Z = TZ + Math.sin(an) * d * 1.35, c = q(), l = q(); if (way.some(b => Math.abs(X - fork(b, Z)) < .75)) continue; add(Z, () => { const p = S(X, 0, Z), h = (.5 + .1 * c) * p[2], up = kick * .1 * p[2] * (l > .4 ? 1 : .3); if (h > .07) { e.fig(x, p[0], p[1] - up * .5, h, ['raver', 'jumper', 'dancer', 'listener'][i % 4], e.t + i); return } g.fillStyle = c > .88 ? I.C(1) : I.T(.4 + .5 * l, .25); g.beginPath(); g.ellipse(p[0], p[1] - h * .42 - up, h * .13, h * .36, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(p[0], p[1] - h * .88 - up, h * .1, 0, TAU); g.fill(); if (l > .66) P.lines([[p[0] - h * .1, p[1] - h * .65 - up, p[0] - h * .2, p[1] - h * 1.08 - up], [p[0] + h * .1, p[1] - h * .65 - up, p[0] + h * .2, p[1] - h * 1.08 - up]], g.fillStyle, h * .07) }, 46) }
      for (const b of way) { const at = Z => fork(b, Z); track(T, at, b === BR ? .85 : .3); street(T, { x: LANE[b], from: 30, w: 1.75, top: b > 0 ? 3 : 2.5, step: 1.3, skin: b > 0 ? 'concrete' : b < 0 ? 'arcade' : 'glass' }) } void hz; void W;
    },
    clock(T) {
      const { S, P, I, add, e, z0, x } = T; floor(T); track(T, Z => 0 * Z, BR ? .3 : .85); for (const b of [-1, 1]) track(T, Z => b * 5 * soft(15, 28, Z), b === BR ? .85 : .3, 13);
      street(T, { x: 0, from: -2, to: 15.5, w: 1.5, top: 2.1, step: 1.5, skin: 'books', vault: 1 });
      street(T, { x: -5, from: 28, w: 1.5, top: 2.1, step: 1.5, skin: 'ambient', vault: 1 }); street(T, { x: 0, from: 28, w: 1.5, top: 2.1, step: 1.5, skin: 'calm', vault: 1 }); street(T, { x: 5, from: 28, w: 1.5, top: 2.1, step: 1.5, skin: 'micro', vault: 1 });
      ['1960s', '1970s', '1980s', '1990s'].forEach((n, i) => add(4.4 + i * 3, () => { const Z = 4.4 + i * 3, a = S(-.52, 2.28, Z), b = S(.52, 1.95, Z), u = a[2]; P.lines([[a[0] + .1 * u, a[1], a[0] + .1 * u, a[1] - .8 * u], [b[0] - .1 * u, a[1], b[0] - .1 * u, a[1] - .8 * u]], I.F(.4), .01 * u); P.rect(a[0], a[1], b[0] - a[0], b[1] - a[1], I.T(.09, .5), I.F(.7), .01 * u); word(T, n, (a[0] + b[0]) / 2, b[1] - .09 * u, .22 * u, i === 1 ? I.C(1) : I.F(.95)) }, 30));
      for (const Z of [3.2, 6.2, 9.2, 12.2]) for (const sd of [-1, 1]) add(Z, () => { const X = sd * 1.05; box(T, X - .22, X + .22, 0, .3, Z, Z + 1, I.T(.34, .5), I.T(.15, .5), I.F(.4)); lamp(T, X, .5, Z + .3, .3 + .6 * lev(e.s, (Z * 3 % 9) / 9), .7) }, 30);
      const wall = [[-14, -6.5], [-3.5, -1.5], [1.5, 3.5], [6.5, 14]]; add(28.02, () => { for (const [a, b] of wall) { const p = S(a, 3.4, 28), q = S(b, 0, 28), u = p[2]; P.rect(p[0], p[1], q[0] - p[0], q[1] - p[1], I.T(.2, .5), I.F(.35), .0016); const L = [], r = seeded(Math.round(a * 9) + 200); for (let f = 0; f < 8; f++) for (let X = a + .15; X < b - .15; X += .12) { const y = .15 + f * .38, m = S(X, y, 28), h = .2 + .1 * r(); L.push([m[0], m[1], m[0], m[1] - h * u]) } P.lines(L, I.T(.42, .45), .06 * u) }
        for (const [X, n] of [[-5, 'ambient'], [0, 'meditation'], [5, 'micro']]) { const p = S(X, 3.6, 28); word(T, n, p[0], p[1], clamp(.42 * p[2], .02, .07), BR * 5 === X && T.z0 > 11 ? I.C(1) : I.F(.9)) } }, 40);
      /* the round room between the halls: one ring of lamps, somebody making up their mind */
      add(26.9, () => { const p = S(-2.6, 0, 26.9); e.fig(x, p[0], p[1], .6 * p[2], 'reader', e.t); const q = S(2.7, 0, 26.9); e.fig(x, q[0], q[1], .6 * q[2], 'librarian', e.t + 2) }, 30); void z0;
    },
    cellar(T) {
      const { S, P, I, add, e, W, hz } = T; P.rect(-6, hz, 12, 1, P.down(hz, 1, [[0, I.T(.24, .5)], [.35, I.T(.1, .4)], [1, I.T(.04, .3)]]));
      const arms = Z => [-1, 1].flatMap(s => [0, 1, 2].map(a => [W.turn(Z) + s * (1.75 - a * .3), 3.0 - a * -.45, Z]));
      every(T, 7, 56, Z => add(Z, () => { const X = W.turn(Z), u = S(0, 0, Z)[2], L = [], l = (a, b) => { const p = S(X + a[0], a[1], Z), q = S(X + b[0], b[1], Z); L.push([p[0], p[1], q[0], q[1]]) }; for (const s of [-1, 1]) { l([s * 1.15, 0], [s * .28, 2.7]); l([s * .28, 2.7], [0, 4.3]); for (let j = 0; j < 6; j++) { const f = j / 6, g = (j + 1) / 6, w = v => mix(1.15, .28, v); l([s * w(f), 2.7 * f], [-s * w(g), 2.7 * g]) } for (let a = 0; a < 3; a++) { const y = 3.15 + a * .45, r = 1.75 - a * .3; l([0, y], [s * r, y]); l([s * r, y], [0, y + .2]); l([s * r, y], [s * r, y - .15]) } } P.lines(L, I.T(.7, .15), .022 * u) }, 56), 1); void arms;
      for (const s of [-1, 1]) for (let a = 0; a < 3; a++) { const pts = [], i = a * 2 + (s > 0 ? 1 : 0), v = lev(e.s, i / 7); for (let j = 0; j <= 70; j++) { const Z = T.z0 + .4 + Math.pow(j / 70, 2) * 52, u = (Z % 7) / 7; pts.push(S(W.turn(Z) + s * (1.75 - a * .3) + Math.sin(u * Math.PI * (2 + i)) * Math.sin(e.t * (9 + i * 2.3)) * v * .1, 3 + a * .45 - Math.sin(u * Math.PI) * .35, Z)) } P.curve(pts, v > .3 ? I.C(.55 + v * .4) : I.F(.5), .0016 + v * .002) }
      const r = seeded(19); for (let i = 0; i < 22; i++) { const Z = 8 + i * 3, X = (i % 2 ? 1 : -1) * (2.6 + r() * 3), w = .8 + r(), H = .7 + r() * 1.1; add(Z, () => { const a = box(T, X - w / 2, X + w / 2, 0, H, Z, Z + 1.4, I.T(.2, .45), I.T(.09, .45), I.F(.35)), u = a[2], b = S(X - w / 2, H, Z); for (let j = 0; j < 4; j++) P.rect(b[0] + w * u * (.1 + j * .22), b[1] + .16 * u, w * u * .13, .34 * u, (i + j) % 4 ? I.C(.15 + .8 * lev(e.s, ((i + j) % 9) / 9)) : I.C(.95)) }, 46) }
      rails(T, 0);
    },
    taste(T) {
      const { S, P, I, e, add, z0, hz, V, x } = T, q = clamp(z0 / 60);
      /* the other side of the hole: it goes up while you go down, and turns the other way round */
      const sh = z0 * .055; for (let i = 0; i < 26; i++) { const y = hz - .62 + (i * .1 - (sh % .1)) * (1 + i * .02), n = i + Math.floor(sh / .1); if (y > hz + .7) break; const rx = 2.5 - .02 * i, b = i / 26; P.oval(.5, y - .1, rx, .16 + .1 * b, P.across(-2, 3, [[0, I.T(.06, .5)], [.5, I.T(.17 + .1 * b, .75)], [1, I.T(.34, .6)]]), I.F(.32), .0016); const L = [], r = seeded(60 + n * 7); for (let a = 0; a < 80; a++) { const w = (a + r()) / 80, an = .15 + ((w + z0 * .006) % 1) * 2.84, X = .5 + Math.cos(an) * rx, Y = y - .1 + Math.sin(an) * (.16 + .1 * b); L.push([X, Y, X, Y + .05 + .02 * r()]) } P.lines(L, I.F(.13), .0014); const an = e.t * .1 + n * 1.7; P.oval(.5, y - .1, rx, .16 + .1 * b, null, I.C(.25 + .7 * lev(e.s, (n % 12) / 12)), .004, (an % 1.6) + .5, (an % 1.6) + .9) }
      P.glow(.62, hz - .1, .9, I.C, .3 + .3 * e.b); P.poly([[.56, 1.2], [.6, -.6], [.64, -.6], [.7, 1.2]], P.across(.56, .7, [[0, I.T(1, .25)], [.45, I.T(.8, .5)], [.5, I.T(.35, .6)], [1, I.T(.12, .7)]]));
      /* the shelf the train runs on, and its wall of record spines */
      const bend = Z => { const d = Z - z0; return d * d * .034 }, B = (X, Y, Z) => S(X + bend(Z), Y - (Z - z0) * .03, Z); T.B = B; const R = 26, D = [], N = 26, zz = i => z0 + .32 + Math.pow(i / N, 1.7) * R;
      for (let i = 0; i <= N; i++) D.push(zz(i)); P.poly([...D.map(Z => B(-1.5, 0, Z)), ...D.slice().reverse().map(Z => B(.95, 0, Z))], P.down(hz, 1, [[0, I.T(.16, .7)], [1, I.T(.34, .55)]])); P.curve(D.map(Z => B(.95, 0, Z)), I.F(.8), .0026); P.poly([...D.map(Z => B(.95, 0, Z)), ...D.slice().reverse().map(Z => B(.95, -1.4, Z))], I.T(.05, .6));
      P.poly([...D.map(Z => B(-1.5, 0, Z)), ...D.slice().reverse().map(Z => B(-1.5, 3.4, Z))], P.down(-.2, .9, [[0, I.T(.1, .6)], [1, I.T(.24, .7)]])); const L = [], H = []; for (let n = Math.ceil((z0 + .4) / .17), i = 0; i < 130; i++, n++) { const Z = n * .17, r = seeded(n * 91 + 5); r(); const hot = r() > .955; for (let f = 0; f < 3; f++) { const a = B(-1.5, .12 + f * 1.05, Z), b = B(-1.5, .95 + f * 1.05 + .1 * r(), Z); if (Z - z0 < R) (hot && f === n % 3 ? H : L).push([a[0], a[1], b[0], b[1]]) } } P.lines(L, I.F(.2), .0018); P.lines(H, I.C(1), .005); for (const y of [.06, 1.1, 2.15]) P.curve(D.map(Z => B(-1.5, y, Z)), I.F(.5), .002);
      const A1 = D.map(Z => B(-.62, .02, Z)), A2 = D.map(Z => B(-.14, .02, Z)), sl = []; for (let n = Math.ceil((z0 + .5) / .42), i = 0; i < 44; i++, n++) { const a = B(-.74, .02, n * .42), b = B(-.02, .02, n * .42); sl.push([a[0], a[1], b[0], b[1]]) } P.lines(sl, I.F(.22), .0022); P.curve(A1, I.F(.85), .003); P.curve(A2, I.F(.85), .003);
      every(T, 4, 24, Z => add(Z, () => { const a = B(.8, 0, Z), b = B(.8, .7, Z); P.lines([[a[0], a[1], b[0], b[1]]], I.F(.8), .018 * a[2]); P.glow(b[0], b[1], .7 * a[2], I.C, .6); P.disc(b[0], b[1], .045 * a[2], I.T(1, .3)) }, 26)); void q; void V; void x;
    }
  };
  /* two walls to one point: the arcades of the square, or the shelves of the hall */
  function floor(T) {
    const { S, P, I, hz, z0, ex } = T, L = [], q = Math.round(ex); P.rect(-6, hz, 12, 1, P.down(hz, 1, [[0, I.T(.34, .7)], [.3, I.T(.16, .6)], [1, I.T(.07, .4)]])); for (let i = -24; i <= 24; i++) { const a = S(q + i * .6, 0, z0 + .4), b = S(q + i * .6, 0, z0 + 70); L.push([a[0], a[1], b[0], b[1]]) } every(T, .9, 34, Z => { const a = S(ex - 20, 0, Z), b = S(ex + 20, 0, Z); L.push([a[0], a[1], b[0], b[1]]) }); P.lines(L, I.F(.09), .0012);
  }
  const word = (T, s, X, Y, h, c) => { if (h < .006) return; const { x } = T, q = h / 40; x.save(); x.font = '600 40px Geologica, sans-serif'; x.textAlign = 'center'; x.translate(X, Y); x.scale(q, q); x.fillStyle = c; x.fillText(s, 0, 0); x.restore() };
  function track(T, at, a, from = -9) {
    const { S, P, I, z0 } = T, A = [], B = [], L = [], z1 = Math.max(from, z0 + .6); for (let i = 0; i <= 56; i++) { const Z = z1 + Math.pow(i / 56, 2) * 46, X = at(Z); A.push(S(X - .24, .02, Z)); B.push(S(X + .24, .02, Z)) } if (a > .5) for (let n = Math.ceil(z1 / .42), i = 0; i < 50; i++, n++) { const Z = n * .42, u = S(at(Z) - .33, .02, Z), v = S(at(Z) + .33, .02, Z); L.push([u[0], u[1], v[0], v[1]]) } P.lines(L, I.F(.2), .0022); P.curve(A, I.F(a), .003); P.curve(B, I.F(a), .003);
  }
  /* walls: arcade (warm houses), concrete (few slits, much bass), glass (a tower that hums); books, ambient, micro, calm */
  const SKIN = {
    arcade(T, p, n) { const { P, I, e } = T, a = []; for (let j = 0; j <= 14; j++) { const u = j / 14; a.push(p(.15 + .7 * u, .62 + .3 * Math.sin(u * Math.PI))) } P.poly([p(.15, 0), ...a, p(.85, 0)], I.T(.025, .4), I.F(.5), .0018); for (let f = 0; f < 4; f++) for (const u of [.18, .58]) { const v = lev(e.s, ((n * 5) % 15) / 16) * 5; P.poly([p(u, 1.12 + f * .34), p(u + .24, 1.12 + f * .34), p(u + .24, 1.34 + f * .34), p(u, 1.34 + f * .34)], f + .4 < v || (n * 7 + f) % 9 === 0 ? (f + 1.4 >= v ? I.T(1, .15, .95) : I.C(.85)) : I.T(.05, .4)) } },
    concrete(T, p, n) { const { P, I, e } = T; P.poly([p(0, 0), p(1, 0), p(1, 3), p(0, 3)], I.T(.13, .25)); for (const u of [.14, .42, .7]) P.poly([p(u, .9), p(u + .13, .9), p(u + .13, 2.7), p(u, 2.7)], (n * 3 + u * 10 | 0) % 3 ? I.T(.03, .2) : I.C(.25 + .75 * lev(e.s, (n % 6) / 16)), I.F(.25), .0014); P.lines([.5, 1].map(y => [...p(0, y * .8).slice(0, 2), ...p(1, y * .8).slice(0, 2)]), I.F(.16), .0014) },
    glass(T, p, n) { const { P, I, e } = T, L = []; P.poly([p(0, 0), p(1, 0), p(1, 2.5), p(0, 2.5)], I.T(.3, .35)); for (let f = 0; f < 9; f++) for (let j = 0; j < 4; j++) { const v = lev(e.s, ((n * 3 + j) % 14) / 15), on = v * 1.4 > ((f * 5 + j * 3 + n) % 9) / 9; P.poly([p(j / 4 + .02, f * .28 + .03), p(j / 4 + .23, f * .28 + .03), p(j / 4 + .23, f * .28 + .25), p(j / 4 + .02, f * .28 + .25)], on ? I.T(.95, .3, .9) : I.T(.12 + .1 * ((f + n) % 3), .5)) } P.lines(L, I.F(.2), .001) },
    books(T, p, n, s, d) { const { P, I } = T, r = seeded(n * 31 + (s > 0 ? 7 : 3) + 200), B = [], H = [], lw = .034 / Math.max(.5, d); for (let f = 0; f < 5; f++) { const y = .12 + f * .36; for (let j = 0; j < 17; j++) { const u = .1 + .8 * j / 17, a = p(u, y), b = p(u, y + .22 + .08 * r()); (r() > .955 ? H : B).push([a[0], a[1], b[0], b[1]]) } const a = p(.08, y), b = p(.92, y); P.lines([[a[0], a[1], b[0], b[1]]], I.F(.4), .0016) } P.lines(B, I.T(.46, .45), lw); P.lines(H, I.C(1), lw) },
    ambient(T, p, n) { const { P, I, e } = T; for (let f = 0; f < 9; f++) { const y = .1 + f * .22, v = .5 + .5 * Math.sin(e.t * .35 - n * .5 + f * .55); P.poly([p(0, y), p(1, y), p(1, y + .2), p(0, y + .2)], I.T(.34 + .5 * v, .75 - .3 * v, .16 + .5 * v)) } },
    calm(T, p, n) { const { P, I, e } = T, v = .5 + .5 * Math.sin(e.t * .5 - n * .35), a = []; for (let j = 0; j <= 28; j++) { const q = j / 28 * TAU; a.push(p(.5 + .3 * Math.cos(q), 1.05 + .45 * Math.sin(q))) } P.poly(a, I.T(1, .4, .1 + .55 * v), I.F(.4), .0014) },
    micro(T, p, n, s) { const { P, I, e, x } = T, r = seeded(n * 77 + (s > 0 ? 5 : 9) + Math.floor(e.t * 7 + n) * 13 + 400); for (const f of [I.T(.75, .3), I.C(1), I.T(1, .1)]) { x.beginPath(); for (let i = 0; i < 34; i++) { const u = .04 + .9 * r(), y = .06 + 1.9 * r(), w = .01 + .07 * r() * r(), h = .02 + .12 * r() * r(), q = [p(u, y), p(u + w, y), p(u + w, y + h), p(u, y + h)]; q.forEach((c, j) => x[j ? 'lineTo' : 'moveTo'](c[0], c[1])); x.closePath() } x.fillStyle = f; x.fill() } const L = []; for (let i = 1; i < 8; i++) { const a = p(0, i * .26), b = p(1, i * .26); L.push([a[0], a[1], b[0], b[1]]) } P.lines(L, I.F(.12), .001) }
  };
  function street(T, c) {
    const { S, P, I, add, z0 } = T, w = c.w, C = c.x || 0;
    every(T, c.step, 40, (Z, n) => { if (Z < c.from || (c.to != null && Z + c.step > c.to)) return; const zf = Z + c.step, gap = q => (T.o.stops || []).some(o => o.kind && Math.sign(o.x) === q && Math.abs(T.W.turn(o.z) - C) < .6 && zf > o.z - 1.2 && Z < o.z + 1.7);
      for (const s of [-1, 1]) if (!gap(s)) add(zf, () => { const za = Math.max(Z, z0 + .3); if (za >= zf) return; const p = (u, y) => S(C + s * w, y, Math.max(za, mix(Z, zf, u))), d = clamp((Z - z0) / 40), face = (C + s * w - T.ex) * s < 0; if (face) { P.poly([p(0, 0), p(1, 0), p(1, c.top), p(0, c.top)], I.T(.1, .5)); return }
        P.poly([p(0, 0), p(1, 0), p(1, c.top), p(0, c.top)], I.T(.2 + (s > 0 ? .07 : 0) + d * .12, .5)); SKIN[c.skin](T, p, n, s, (Z + zf) / 2 - z0); P.lines([[p(0, c.top), p(1, c.top)], [p(0, 0), p(0, c.top)]].map(([a, b]) => [a[0], a[1], b[0], b[1]]), I.F(.4), .0018); if (Z - c.step < c.from && Z > z0 + .5) { const a = S(C + s * w, 0, Z), b = S(C + s * (w + .9), c.top, Z); P.rect(Math.min(a[0], b[0]), b[1], Math.abs(b[0] - a[0]), a[1] - b[1], I.T(.2, .6), I.F(.5), .0018) } }, 42);
      if (c.vault) add(zf + .01, () => { const pts = [], u = S(0, 0, zf)[2]; for (let j = 0; j <= 24; j++) { const a = Math.PI * j / 24; pts.push(S(C - Math.cos(a) * w, c.top + Math.sin(a) * 1.0, zf)) } P.curve(pts, I.T(.55, .4), .05 * u); P.curve(pts, I.F(.5), .008 * u) }, 42) });
  }

  /* ---------- the vehicles, seen from behind ---------- */
  const rock = (T, a, sp) => Math.sin(T.e.t * sp) * a * (.5 + 2.4 * (T.e.sw || 0));
  const VEHICLE = {
    tube(T, Z) {
      const { S, P, I, e, x, W } = T, X = W.turn(Z) - .02, y = rock(T, .012, 1.1), u = S(X, 0, Z)[2], mv = T.o.speed == null ? 1 : T.o.speed; for (const s of [-1, 1]) for (let j = 0; j < 4; j++) { const pts = []; for (let i = 0; i <= 14; i++) { const q = i / 14, zz = Z - q * 2.1; pts.push(S(X + s * (.2 + j * .07 + q * (.62 + j * .16)) + .02 * Math.sin(i + e.t * 5), 0, zz)) } P.curve(pts, I.F(.42 * mv * (1 - j * .2)), .0024) }
      x.save(); const c = S(X, y, Z); x.translate(c[0], c[1]); x.rotate(rock(T, .018, .8)); x.scale(u, u); P.oval(0, .02, .42, .035, I.B(.45)); P.poly([[-.36, -.2], [.36, -.2], [.27, .02], [-.27, .02]], P.across(-.36, .36, [[0, I.T(.3, .45)], [.5, I.T(.13, .5)], [1, I.T(.06, .45)]]), I.F(.85), .008); P.oval(0, -.2, .36, .055, I.T(.5, .4), I.F(.9), .008); P.lines([[-.31, -.1, .31, -.1]], I.C(.9), .016);
      e.fig(x, -.02, -.12, .56, 'sitter', e.t); P.lines([[.25, -.2, .25, -.62]], I.F(.9), .014); P.glow(.25, -.66, .5, I.C, .65); P.disc(.25, -.66, .04, I.T(1, .2)); x.restore(); for (let i = 0; i < 5; i++) { const p = S(X + .25, 0, Z - .25 - i * .2); P.rect(p[0] - .06 * p[2], p[1], .12 * p[2], .012 * p[2], I.C(.55 - i * .1)) }
    },
    fresh(T, Z) {   /* the bus that fetches you from the plane: low, wide, mostly glass, everybody stands */
      const { S, P, I, x, W, e } = T, c = S(W.turn(Z), .1, Z), u = c[2], w = .44, h = .78; x.save(); x.translate(c[0], c[1] + rock(T, .0016, 5) * u); x.rotate(rock(T, .012, .9)); x.scale(u, u); P.oval(0, .06, w * 1.15, .04, I.B(.55));
      for (const s of [-1, 1]) P.rect(s * w * .74 - .07, -.06, .14, .13, I.T(.05, .2)); x.beginPath(); x.roundRect(-w, -h, w * 2, h, .07); x.fillStyle = P.across(-w, w, [[0, I.T(.92, .12)], [.6, I.T(.66, .2)], [1, I.T(.3, .35)]]); x.fill();
      P.rect(-w * .9, -h * .88, w * 1.8, h * .56, I.T(.1, .5)); P.rect(-w * .9, -h * .88, w * 1.8, h * .56, P.down(-h * .88, -h * .3, [[0, I.T(1, .3, .75)], [1, I.T(.6, .5, .5)]])); [[-.3, 'traveller'], [-.06, 'listener'], [.24, 'smoker']].forEach(([X, k], i) => e.fig(x, X, -h * .26, .46, k, e.t + i * 2)); P.lines([[-w * .9, -h * .8, w * .9, -h * .8]], I.B(.7), .014);
      P.rect(-w, -h * .33, w * 2, h * .2, P.across(-w, w, [[0, I.T(.92, .12)], [.6, I.T(.66, .2)], [1, I.T(.3, .35)]])); P.rect(-w, -h * .31, w * 2, .03, I.C(1)); for (const s of [-1, 1]) { P.rect(s * w * .84 - .045, -h * .2, .09, .05, I.C(1)); P.glow(s * w * .84, -h * .17, .3, I.C, .6) } P.disc(0, -h - .04, .035, I.T(1, .1)); P.glow(0, -h - .04, .5, I.C, .35 + .5 * Math.pow(Math.max(0, Math.sin(e.t * 3)), 6));
      x.save(); x.font = '700 40px Geologica, sans-serif'; x.scale(.0021, .0021); x.fillStyle = I.B(1); x.textAlign = 'center'; x.fillText('GATE', 0, -h * .155 / .0021); x.restore(); x.restore();
    },
    global(T, Z) {
      const { S, P, I, x, W, e } = T, up = soft(1, 12, T.z0), u0 = (Z % 9) / 9, yc = Z < 9 ? mix(1.7, 3.9, clamp((Z - 3) / 6)) : 3.9 - Math.sin(u0 * Math.PI) * .32, c = S(W.turn(Z), yc, Z), u = c[2] * .86; void up; x.save(); x.translate(c[0], c[1]); x.rotate(rock(T, .03, .9)); x.scale(u, u); P.lines([[0, 0, 0, .34], [-.09, 0, .09, 0]], I.F(.95), .022); P.poly([[-.36, .34], [.36, .34], [.42, .44], [.42, .98], [.34, 1.08], [-.34, 1.08], [-.42, .98], [-.42, .44]], I.T(.16, .6), I.F(.9), .01); P.rect(-.35, .47, .7, .36, I.C(.22), I.F(.5), .006); e.fig(x, -.15, 1.02, .5, 'traveller', e.t); e.fig(x, .16, 1.02, .46, 'listener', e.t + 2); P.rect(-.42, .86, .84, .22, P.across(-.42, .42, [[0, I.T(.6, .5)], [1, I.T(.22, .6)]])); P.rect(-.42, .86, .84, .025, I.C(1)); P.lines([[0, .47, 0, .84]], I.F(.4), .008); P.glow(0, .42, .5, I.C, .45); x.restore();
    },
    club(T, Z) { tram(T, Z, { w: .43, h: 1.12, y: .07, line: 'N 1', fig: ['raver', 'listener'] }) },
    clock(T, Z) {
      const { S, P, I, x, e } = T, c = S(T.W.turn(Z), .05, Z), u = c[2]; x.save(); x.translate(c[0], c[1] + rock(T, .0006, 9)); x.scale(u, u); P.oval(0, .03, .4, .03, I.B(.5)); P.disc(-.22, 0, .055, I.T(.1, .4), I.F(.8), .01); P.disc(.22, 0, .055, I.T(.1, .4), I.F(.8), .01); P.poly([[-.34, -.06], [.34, -.06], [.34, -.12], [-.34, -.12]], I.T(.55, .4), I.F(.8), .006); const r = seeded(17); let X = -.3; while (X < .22) { const w = .03 + .035 * r(), h = .2 + .13 * r(); P.rect(X, -.12 - h, w, h, r() > .8 ? I.C(1) : I.T(.35 + .5 * r(), .4), I.B(.6), .005); X += w + .004 } P.lines([[-.34, -.12, -.34, -.56], [.34, -.12, .34, -.56], [-.34, -.5, .34, -.5]], I.F(.9), .014); X = -.27; while (X < .24) { const w = .03 + .03 * r(), h = .12 + .1 * r(); P.rect(X, -.5 - h, w, h, r() > .85 ? I.C(1) : I.T(.35 + .5 * r(), .4), I.B(.6), .005); X += w + .004 } P.lines([[.34, -.56, .34, -.86]], I.F(.9), .012); P.glow(.34, -.9, .5, I.C, .6); P.disc(.34, -.9, .035, I.T(1, .2)); x.restore(); void e;
    },
    cellar(T, Z) {
      const { S, P, I, x, W, e } = T, c = S(W.turn(Z), .06, Z), u = c[2]; x.save(); x.translate(c[0], c[1]); x.scale(u, u); P.oval(0, .03, .5, .035, I.B(.5)); P.disc(-.26, 0, .07, I.T(.08, .3), I.F(.8), .01); P.disc(.26, 0, .07, I.T(.08, .3), I.F(.8), .01); P.poly([[-.44, -.06], [.44, -.06], [.44, -.16], [-.44, -.16]], P.across(-.44, .44, [[0, I.T(.55, .4)], [1, I.T(.2, .5)]]), I.F(.8), .008); e.fig(x, -.16, -.15, .56, 'stoker', e.t); P.lines([[-.4, -.16, -.4, -.46], [.4, -.16, .4, -.46], [-.4, -.44, .4, -.44], [.12, -.16, .12, -.5], [.04, -.5, .2, -.5]], I.F(.85), .014); P.disc(.4, -.52, .045, I.T(1, .2)); P.glow(.4, -.52, .6, I.C, .7); P.rect(-.44, -.12, .88, .018, I.C(1)); x.restore();
    },
    taste(T, Z) {
      const { P, I, x, B, e } = T; for (const [d, end] of [[1.75, 0], [.87, 0], [0, 1]]) { const c = B(-.38, .05, Z + d), u = c[2]; x.save(); x.translate(c[0], c[1]); x.scale(u, u); P.disc(-.2, 0, .06, I.T(.08, .3), I.F(.8), .01); P.disc(.2, 0, .06, I.T(.08, .3), I.F(.8), .01); P.poly([[-.36, -.5], [.36, -.5], [.27, -.06], [-.27, -.06]], P.across(-.36, .36, [[0, I.T(.5, .5)], [1, I.T(.16, .6)]]), I.F(.85), .01); const r = seeded(7 + d * 10); for (let i = 0; i < 11; i++) { const X = -.29 + i * .057, h = .08 + .08 * r(); P.rect(X, -.5 - h, .03, h, r() > .75 ? I.C(1) : I.T(.3 + .6 * r(), .4)) } if (end) { P.rect(-.3, -.3, .6, .02, I.C(1)); P.disc(0, -.18, .035, I.T(1, .2)); P.glow(0, -.18, .4, I.C, .65); e.fig(x, .2, -.3, .5, 'digger', e.t) } x.restore() }
    }
  };
  function tram(T, Z, c) {
    const { S, P, I, x, e } = T, p = S(T.W.turn(Z), c.y, Z), u = p[2], w = c.w, h = c.h; x.save(); x.translate(p[0] + rock(T, .0012, 6), p[1] - .03 * u * e.hit); x.rotate(rock(T, .02, 3.1)); x.scale(u * (1 + .012 * e.hit), u * (1 - .02 * e.hit)); P.oval(0, .05, w * 1.1, .035, I.B(.55)); P.rect(-w, -h, w * 2, h, P.across(-w, w, [[0, I.T(.62, .5)], [.5, I.T(.34, .6)], [1, I.T(.16, .6)]]), I.F(.9), .01); P.rect(-w * .86, -h * .86, w * 1.72, h * .42, I.T(.9, .25), I.F(.8), .008); e.fig(x, -w * .4, -h * .4, .52, c.fig[0], e.t); e.fig(x, w * .42, -h * .4, .52, c.fig[1], e.t + 1); P.rect(-w, -h * .44, w * 2, h * .44, P.across(-w, w, [[0, I.T(.5, .7)], [1, I.T(.14, .7)]])); P.rect(-w, -h * .44, w * 2, .02, I.C(1)); for (const s of [-1, 1]) { P.disc(s * w * .7, -h * .16, .035, I.C(1)); P.glow(s * w * .7, -h * .16, .3, I.C, .6) } P.glow(0, -h * .65, .8, I.C, .3); P.lines([[-.12, -h, 0, -h - .28], [.12, -h, 0, -h - .28], [-.2, -h - .28, .2, -h - .28]], I.F(.9), .012); x.font = '600 40px Geologica, sans-serif'; x.save(); x.scale(.0022, .0022); x.fillStyle = I.B(1); x.textAlign = 'center'; x.fillText(c.line, 0, -h * .2 / .0022); x.restore(); x.restore();
  }
  /* the same tram from behind, for a street that is not a picture (rrstreet.js): u is one metre-and-a-bit on the screen */
  RRMove.tram = (x, X, Y, u, o) => { const T = { S: () => [X, Y, u], P: G.RRPlaces.pen(x), I: o.I, x, e: { t: o.t, b: o.kick, sw: .25 + .3 * o.kick, hit: Math.exp(-Math.pow((1 - o.kick) / .45, 2)), fig: o.fig || (() => { }) }, W: { turn: () => 0 } }; tram(T, 0, { w: .43, h: 1.12, y: 0, line: 'N 1', fig: ['raver', 'listener'] }) };
  G.RRMove = RRMove;
})(typeof window !== 'undefined' ? window : this);
