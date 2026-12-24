/* rrroom — the rooms listeners make for themselves in Deepot (rooms.js), drawn. Six buildings that stand round the depot; the seed of a
   room furnishes it, so two rooms in the same building do not look alike. In each building the music moves one thing:
     wagon   a carriage nobody took away        the lamps of the yard outside its windows
     vault   a brick cellar full of shelves     single records on the shelves
     works   the old workshop                   the panes of the big window
     cabin   the signal box over the tracks     its levers
     tank    an empty water tank                rings on the wet floor
     roof    the roof of the engine shed        a string of bulbs under the sky
   The people in the picture are as many as really are in the room (up to six).
   It plugs into rrstops.js:  RRRoom.now = { look, seed, people }, then the place 'taste/room' is that room */
(function (G) {
  'use strict';
  const TAU = Math.PI * 2, S = Math.sin, K = Math.cos, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
  const seeded = s => { s = (s % 2147483646) + 1; const f = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }; f(); f(); return f };
  const lev = (s, u) => s ? s[Math.min(31, Math.max(0, Math.floor(u * 32)))] || 0 : 0;
  /* walls, floor and wood, light: three palettes for each building, the seed takes one */
  const STUFF = {
    wagon: [['#6d7f63', '#8a5a34', '#ffd9a0'], ['#7d4a3e', '#5d5148', '#ffe2b8'], ['#56707f', '#94683e', '#ffcf8a']],
    vault: [['#a45c40', '#74513a', '#ffc27a'], ['#8f7f6b', '#5b4a3c', '#ffd49a'], ['#7a4b48', '#8a6a48', '#ffb070']],
    works: [['#7f8a86', '#9a6a3c', '#cfe6f0'], ['#8d8574', '#6d5a48', '#ffe6bc'], ['#66788a', '#a3683a', '#dcecff']],
    cabin: [['#8a9a86', '#8c5a38', '#ff8a5a'], ['#a08a68', '#6a4c3a', '#ffbf6a'], ['#5f7f88', '#9a7048', '#9fe0c8']],
    tank: [['#8a6048', '#5a6a6c', '#bfeaf0'], ['#5f7c84', '#4e5a5c', '#e6f4ff'], ['#7d8668', '#5c5648', '#ffe9b0']],
    roof: [['#5a6484', '#7a6a5c', '#ffd58a'], ['#74586e', '#6a625c', '#ffc09a'], ['#46707a', '#75685a', '#fff0b8']]
  };
  const NAME = { wagon: 'Wagon', vault: 'Cellar', works: 'Workshop', cabin: 'Signal box', tank: 'Water tank', roof: 'Shed roof' };
  const rgb = c => { const m = String(c).match(/\d+/g); return c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : m.slice(0, 3).map(Number) };
  function inks(I, me, L) {
    const one = me.o.col('club') === me.o.col('fresh') && !me.o.many; const bg = rgb(I.B()), fg = rgb(I.F()), g = I.light ? .72 : 1, of = w => (l, m = 0, a) => `rgba(${bg.map((v, i) => { const q = v + (fg[i] - v) * l * g, z = v + (w[i] - v) * Math.min(1, l * (I.light ? 1.1 : 1.35)); return Math.round(q + (z - q) * Math.min(1, m * 1.5)) })},${a == null ? 1 : clamp(a).toFixed(3)})`;
    const A = l => of(rgb(I.C(1)))(l * .95, 1); if (one) return { ...I, K: I.T, X: I.T, A }; const [T, Q, X] = L.map(c => of(rgb(c))); return { ...I, T, K: Q, X, A };   /* A: the accent as solid paint */
  }

  /* ---------- the furniture ---------- */
  const Z = 3.9;   /* where the decks stand */
  function spines(V, I, X, y, z0, z1, side, r, e, k) {   /* a shelf of records along a side wall: their spines, one of them lit by its band */
    const n = Math.round((z1 - z0) / .075); for (let i = 0; i < n; i++) { const z = z0 + (i + .5) * (z1 - z0) / n, h = .29 + .02 * r(), q = r(), lit = q > .93 ? lev(e.spec, (i * 5 + k * 7) % 28 / 32) : 0; V.line([[X, y, z], [X, y + h, z]], q > .93 ? I.C(.35 + .65 * lit) : q > .55 ? I.K(.3 + q * .5, .8) : I.T(.3 + q, .3), Math.max(1, .05 * V.c.f / Math.max(1.2, z - V.c.z) * .8)) }
    void side;
  }
  function shelf(V, I, side, w, z0, z1, rows, r, e) {
    const X = side * w, d = .34, F = X - side * d; for (let j = 0; j <= rows; j++) { const y = .12 + j * .38; V.box((X + F) / 2, y - .02, (z0 + z1) / 2, d, .03, z1 - z0, k => I.K([.5, .34, .62][k], .8)) }
    V.poly([[F, .1, z0], [X, .1, z0], [X, .14 + rows * .38, z0], [F, .14 + rows * .38, z0]], I.K(.3, .8), I.F(.12)); for (let j = 0; j < rows; j++) { V.poly([[F + side * .03, .12 + j * .38, z0], [F + side * .03, .12 + j * .38, z1], [F + side * .03, .46 + j * .38, z1], [F + side * .03, .46 + j * .38, z0]], I.T(.07, .3)); spines(V, I, F + side * .01, .125 + j * .38, z0 + .03, z1 - .03, side, r, e, j) }
  }
  function speaker(V, I, X, z, h, e, two) {
    const w = h * .46, u = .7 + .6 * e.b; V.box(X, 0, z, w, h, .4, k => I.K([.2, .12, .34][k], .5), I.F(.16)); const f = z - .2; const cone = (y, r, q) => { const p = V.p(X, y, f); if (!p) return; const x = V.x, R = r * p[2]; x.beginPath(); x.arc(p[0], p[1], R, 0, TAU); x.fillStyle = I.T(.06, .3); x.fill(); x.strokeStyle = I.F(.55); x.lineWidth = Math.max(1, R * .07); x.stroke(); x.beginPath(); x.arc(p[0], p[1], R * (.34 + .16 * q), 0, TAU); x.fillStyle = I.C(.5 + .5 * clamp(q)); x.fill() };
    if (two) { cone(h * .74, w * .26, lev(e.spec, .5) * 1.4); cone(h * .33, w * .38, u * e.b * 1.6) } else cone(h * .5, w * .4, e.b * 1.6);
  }
  function decks(V, I, e, r, X) {   /* two turntables on whatever stands there */
    const kind = Math.floor(r() * 3), w = 1.75, h = .92; if (kind === 0) { V.box(X, 0, Z, w, h, .62, k => I.K([.34, .22, .5][k], .85), I.F(.14)); for (let i = 1; i < 6; i++) V.line([[X - w / 2 + i * w / 6, .04, Z - .312], [X - w / 2 + i * w / 6, h - .06, Z - .312]], I.B(.4), 1) }
    else if (kind === 1) { V.box(X, h - .08, Z, w + .1, .08, .66, k => I.K([.6, .36, .7][k], .8)); [-1, 1].forEach(s => { V.rod([X + s * w * .42, 0, Z - .24], [X + s * w * .3, h - .08, Z], .028, I.T(.5, .2)); V.rod([X + s * w * .18, 0, Z - .24], [X + s * w * .3, h - .08, Z], .028, I.T(.5, .2)) }) }
    else for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) V.box(X - w / 2 + (i + .5) * w / 4, j * h / 2, Z, w / 4 - .02, h / 2 - .02, .5, k => I.K([.3 + .09 * ((i + j) % 2), .2, .44][k], .8), I.F(.18));
    [-1, 1].forEach(s => { V.box(X + s * .52, h, Z, .5, .1, .42, k => I.T([.5, .3, .62][k], .15)); const P = []; for (let a = 0; a < 26; a++) P.push([X + s * .52 + K(a / 26 * TAU) * .17, h + .115, Z + S(a / 26 * TAU) * .17]); V.poly(P, I.B(1), I.F(.6)); const a = e.t * 3.49 * (s > 0 ? 1 : .98); V.line([[X + s * .52, h + .118, Z], [X + s * .52 + K(a) * .16, h + .118, Z + S(a) * .16]], I.C(.9), 1.6) });
    V.box(X, h, Z, .3, .1, .36, k => I.T([.26, .18, .34][k], .2)); for (let i = 0; i < 8; i++) { const on = lev(e.spec, i / 9) > .16 + i * .02; V.dot(X - .1 + i * .029, h + .05, Z - .185, .009, on ? I.C(1) : I.F(.25)) }
  }
  function rug(V, I, r, X) {
    const k = Math.floor(r() * 4), z0 = -.1, z1 = 3.1, w = 1.15; V.poly([[X - w, .004, z0], [X + w, .004, z0], [X + w, .004, z1], [X - w, .004, z1]], k === 3 ? I.K(.36, .9) : I.C(.42), I.F(.2));
    if (k === 0) for (let i = 1; i < 9; i++) { const z = mix(z0, z1, i / 9); V.poly([[X - w, .006, z], [X + w, .006, z], [X + w, .006, z + .12], [X - w, .006, z + .12]], I.B(.62)) }
    else if (k === 1) for (let i = 5; i > 0; i--) { const P = [], q = i / 5; for (let a = 0; a < 40; a++) P.push([X + K(a / 40 * TAU) * w * .92 * q, .006, (z0 + z1) / 2 + S(a / 40 * TAU) * 1.45 * q]); V.poly(P, i % 2 ? I.B(.66) : I.C(.6)) }
    else if (k === 2) { for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) { const a = X - w + i * w / 2, z = mix(z0, z1, j / 6), q = (z1 - z0) / 6; V.poly([[a, .006, z], [a + w / 2, .006, z], [a + w / 2, .006, z + q], [a, .006, z + q]], I.B(.6)) } }
    else for (let i = 0; i < 3; i++) { const q = .12 + i * .24; V.poly([[X - w + q, .006, z0 + q], [X + w - q, .006, z0 + q], [X + w - q, .006, z1 - q], [X - w + q, .006, z1 - q]], null, I.X(.9, .8, .7), 1.6) }
  }
  function sofa(V, I, X, z, s, r) { const c = r() > .5, t = k => c ? I.A([.5, .34, .66][k]) : I.K([.42, .28, .54][k], .9); V.box(X, .1, z, .8, .32, 1.7, t, I.F(.1)); V.box(X + s * .32, .3, z, .2, .5, 1.7, t, I.F(.1)); [-1, 1].forEach(q => V.box(X, .1, z + q * .8, .8, .5, .16, t, I.F(.1))) }
  function plant(V, I, X, z, r) { V.box(X, 0, z, .3, .3, .3, k => I.K([.5, .34, .6][k], .8)); for (let i = 0; i < 11; i++) { const a = r() * TAU, h = .7 + r() * .8, q = .25 + .3 * r(), P = []; for (let j = 0; j <= 6; j++) { const u = j / 6; P.push([X + K(a) * q * u * u * 1.5, .3 + h * S(u * 1.9) * .8, z + S(a) * q * u * u * .8]) } V.line(P, I.T(.35 + .4 * r(), .6), 2.4) } }
  function lamp(V, I, r, X, top, z, e) {
    const k = Math.floor(r() * 3), y = k === 1 ? 1.75 : 2.05, a = .3 + .22 * e.b; if (k === 1) { V.rod([X + .5, 0, z], [X + .5, y, z], .018, I.F(.6)); V.poly([[X + .28, y - .02, z], [X + .72, y - .02, z], [X + .6, y + .26, z], [X + .4, y + .26, z]], I.X(1, .8)); V.glow(X + .5, y, z, 1.9, q => I.X(1, 1, q), a); return }
    V.line([[X, top, z], [X, y, z]], I.F(.5), 1.2); if (k === 0) { V.poly([[X - .3, y, z], [X + .3, y, z], [X + .08, y + .24, z], [X - .08, y + .24, z]], I.T(.4, .5), I.F(.3)); V.dot(X, y - .02, z, .06, I.X(1, .5)) } else V.dot(X, y, z, .15, I.X(1, .55)); V.glow(X, y, z, 2.3, q => I.X(1, 1, q), a);
  }
  function posters(V, I, r, zb, y, w, n) {   /* on the back wall: sleeves, each a different simple figure */
    for (let i = 0; i < n; i++) { const X = -w + (i + .5) * 2 * w / n, s = .27, k = Math.floor(r() * 5), z = zb - .02; V.poly([[X - s, y - s, z], [X + s, y - s, z], [X + s, y + s, z], [X - s, y + s, z]], k % 2 ? I.C(.8) : I.T(.86, .2), I.F(.3)); const f = k % 2 ? I.B(.9) : I.C(.95);
      if (k < 2) { const q = V.p(X, y, z); if (q) { const x = V.x; for (let j = 3; j > 0; j--) { x.beginPath(); x.arc(q[0], q[1], s * .27 * j * q[2], 0, TAU); x.fillStyle = j % 2 ? f : k ? I.C(.8) : I.T(.86, .2); x.fill() } } } else if (k === 2) V.poly([[X - s * .7, y - s * .6, z], [X + s * .7, y - s * .6, z], [X, y + s * .7, z]], f); else for (let j = -2; j <= 2; j++) V.poly([[X - s, y + j * s * .36 - .02, z], [X + s, y + j * s * .36 - .02 + (k === 4 ? .12 : 0), z], [X + s, y + j * s * .36 + .025 + (k === 4 ? .12 : 0), z], [X - s, y + j * s * .36 + .025, z]], f) }
  }
  const floor = (V, I, w, zb, l, boards) => { V.poly([[-w, 0, -5], [w, 0, -5], [w, 0, zb], [-w, 0, zb]], I.K(l, .75)); if (boards) for (let i = 1; i < boards; i++) { const X = -w + i * 2 * w / boards; V.line([[X, 0, -4], [X, 0, zb]], I.B(.3), 1) } };
  const yard = (V, e, I, side, X, y0, y1, z0, z1) => {   /* the lamps of the depot in the dark: far away, each on its band */
    const r = seeded(77 + side), x = V.x, q = V.clip([[X, y0, z0], [X, y0, z1], [X, y1, z1], [X, y1, z0]]); if (q.length < 3) return; x.save(); x.beginPath(); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fillStyle = I.T(.045, .7); x.fill(); x.clip();
    for (let i = 0; i < 34; i++) { const p = V.p(X + side * (2 + 16 * r()), 1.2 + 1.5 * r(), 2 + 26 * r()); const v = lev(e.spec, i / 35); if (p) { x.beginPath(); x.arc(p[0], p[1], 1.6 + 5 * v, 0, TAU); x.fillStyle = i % 4 ? I.X(1, .7, .35 + .6 * v) : I.C(.5 + .5 * v); x.fill() } } x.restore() };

  /* ---------- the six buildings: the walls only. Each gives back how wide it is and where the back wall stands ---------- */
  const SHELL = {
    wagon(V, I, e) {
      const w = 1.62, H = 2.3, zb = 6.4, P = 1.5; V.sky([[0, I.T(.16, .7)], [1, I.T(.1, .6)]]); floor(V, I, w, zb, .24, 9);
      for (const s of [-1, 1]) { const X = s * w; V.poly([[X, 0, -5], [X, 0, zb], [X, H, zb], [X, H, -5]], I.T(s > 0 ? .3 : .24, .8)); V.poly([[X, 0, -5], [X, 0, zb], [X, .8, zb], [X, .8, -5]], I.K(s > 0 ? .34 : .28, .8)); V.line([[X, .8, -5], [X, .8, zb]], I.X(.8, .5), 2); for (let z = -4.2; z < zb - .6; z += P) { yard(V, e, I, s, X, .98, 1.82, z, z + P - .28); V.poly([[X, .98, z], [X, .98, z + P - .28], [X, 1.82, z + P - .28], [X, 1.82, z]], null, I.F(.5), 1.6); V.line([[X, 1.6, z], [X, 1.6, z + P - .28]], I.F(.3), 1) } V.line([[X * .92, 2.02, -5], [X * .92, 2.02, zb]], I.T(.85, .1), 2.4) }
      const A = []; for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; A.push([-K(a) * w, H + S(a) * .42]) } for (let i = 0; i < 10; i++) V.poly([[...A[i], -5], [...A[i + 1], -5], [...A[i + 1], zb], [...A[i], zb]], I.T(.2 + .22 * S(Math.PI * (i + .5) / 10), .5)); for (let z = -3; z < zb; z += 1.5) V.line(A.map(p => [...p, z]), I.F(.22), 1.2);
      V.poly([...A.map(p => [...p, zb]), [w, 0, zb], [-w, 0, zb]], I.T(.2, .8)); V.poly([[-.48, 0, zb - .01], [.48, 0, zb - .01], [.48, 1.98, zb - .01], [-.48, 1.98, zb - .01]], I.K(.36, .8), I.F(.4)); const q = V.p(0, 1.5, zb - .02); if (q) { V.x.beginPath(); V.x.arc(q[0], q[1], .24 * q[2], 0, TAU); V.x.fillStyle = I.X(.9, .8); V.x.fill() } V.glow(0, 1.5, zb - .02, 1.1, a => I.X(1, 1, a), .3); return { w, zb, top: H + .4, shelf: 0, y: 0 };
    },
    vault(V, I, e, r) {
      const w = 2.6, y0 = 1.15, zb = 6.6, A = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * i / 16; A.push([-K(a) * w, y0 + S(a) * 1.9]) } V.sky([[0, I.T(.08, .6)], [1, I.T(.08, .6)]]); floor(V, I, w, zb, .2, 0);
      for (let z = -4; z < zb; z += .9) V.line([[-w, 0, z], [w, 0, z]], I.B(.3), 1); for (const s of [-1, 1]) V.poly([[s * w, 0, -5], [s * w, 0, zb], [s * w, y0, zb], [s * w, y0, -5]], I.T(.24, .85)); for (let i = 0; i < 16; i++) V.poly([[...A[i], -5], [...A[i + 1], -5], [...A[i + 1], zb], [...A[i], zb]], I.T(.17 + .15 * Math.abs(K(Math.PI * (i + .5) / 16)), .85));
      /* bricks: the courses, and the joints of every second row */
      for (let i = 1; i < 16; i++) V.line([[...A[i], -4], [...A[i], zb]], I.B(.36), 1); for (let i = 0; i < 16; i++) for (let z = -2 + (i % 2) * .3; z < zb; z += .6) V.line([[...A[i], z], [...A[i + 1], z]], I.B(.28), 1);
      for (let z = -1.6; z < zb; z += 2.6) V.poly([...A.map(p => [...p, z]), ...A.slice().reverse().map(p => [p[0] * .92, y0 + (p[1] - y0) * .92, z])], I.T(.42, .7), I.F(.14)); V.poly([...A.map(p => [...p, zb]), [w, 0, zb], [-w, 0, zb]], I.T(.2, .85), I.F(.2)); for (let y = .2; y < 2.9; y += .2) V.line([[-w * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, y - y0) / 1.9, 2))), y, zb - .01], [w * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, y - y0) / 1.9, 2))), y, zb - .01]], I.B(.3), 1);
      shelf(V, I, -1, w, .4, 5.4, 4, r, e); shelf(V, I, 1, w, .4, 5.4, 4, r, e); return { w: w - .35, zb, top: 2.95, shelf: 1, y: 2.1 };
    },
    works(V, I, e) {
      const w = 3.3, H = 3.7, zb = 7; V.sky([[0, I.X(.1, .5)], [1, I.T(.12, .6)]]); floor(V, I, w, zb, .19, 0); for (let z = -4; z < zb; z += 1.4) V.line([[-w, 0, z], [w, 0, z]], I.B(.25), 1); for (let X = -2.2; X <= 2.2; X += 2.2) V.line([[X, 0, -4], [X, 0, zb]], I.B(.25), 1); V.line([[-w * .72, .01, -4], [-w * .72, .01, zb]], I.C(.7), 3);
      for (const s of [-1, 1]) V.poly([[s * w, 0, -5], [s * w, 0, zb], [s * w, H, zb], [s * w, H, -5]], I.T(s > 0 ? .28 : .2, .75)); V.poly([[-w, 0, zb], [w, 0, zb], [w, H + 1, zb], [-w, H + 1, zb]], I.T(.24, .75));
      /* the big window: 11 by 7 panes, a wave of light */
      for (let i = 0; i < 11; i++) for (let j = 0; j < 7; j++) { const X = -2.42 + i * .44, y = 1.15 + j * .36, v = lev(e.spec, Math.abs(i - 5) / 7), on = clamp(v * 9 - j * .9); V.poly([[X + .02, y + .02, zb - .02], [X + .42, y + .02, zb - .02], [X + .42, y + .34, zb - .02], [X + .02, y + .34, zb - .02]], (i * 7 + j * 3) % 23 === 0 ? I.B(.7) : I.X(.34 + .62 * on, .75)) } V.glow(0, 2.3, zb - .1, 4.4, a => I.X(1, 1, a), .16 + .16 * e.b);
      /* a saw for a roof: glass, slope, glass */
      for (let z = -1.5; z < zb; z += 2.1) { V.poly([[-w, H, z], [w, H, z], [w, H + 1.1, z + .5], [-w, H + 1.1, z + .5]], I.X(.42, .6)); for (let X = -w; X <= w; X += .82) V.line([[X, H, z], [X, H + 1.1, z + .5]], I.B(.6), 1.4); V.poly([[-w, H + 1.1, z + .5], [w, H + 1.1, z + .5], [w, H, z + 2.1], [-w, H, z + 2.1]], I.T(.16, .7)); V.box(0, H - .16, z, 2 * w, .16, .12, k => I.K([.5, .3, .4][k], .5)) }
      V.box(1.5, H - .5, 3.1, .3, .3, .3, k => I.A([.8, .5, .95][k])); V.line([[1.5, H - .5, 3.1], [1.5, 2.35, 3.1]], I.F(.6), 1.6); { const q = V.p(1.5, 2.26, 3.1); if (q) { V.x.beginPath(); V.x.arc(q[0], q[1], .09 * q[2], -.6, Math.PI * 1.1); V.x.strokeStyle = I.F(.8); V.x.lineWidth = 2.4; V.x.stroke() } }
      for (const s of [-1, 1]) V.box(s * (w - .4), 0, 2.4, .7, .88, 3.4, k => I.K([.4, .28, .56][k], .8), I.F(.14)); return { w: w - .75, zb, top: H, shelf: 0, y: 0 };
    },
    cabin(V, I, e) {
      const w = 2.4, H = 2.55, zb = 5.6, x = V.x; V.set({ ...V.c, y: 1.6 }); const hor = V.hy; V.sky([[0, I.T(.05, .5)], [.7, I.T(.2, .8)], [1, I.X(.36, .7)]], 0, hor); x.fillStyle = I.T(.07, .5); x.fillRect(0, hor, V.W, V.H - hor);
      /* the yard below: tracks that fan out, their signals */
      for (let i = -9; i <= 9; i++) { const P = []; for (let j = 0; j <= 14; j++) { const z = 7 + j * j * .9; P.push([i * (.7 + j * .22) + S(i) * .3, -3.2, z]) } V.line(P, I.F(.26), 1.2) } const r = seeded(31); for (let i = 0; i < 17; i++) { const X = -17 + i * 2.1 + r(), z = 14 + r() * 22, v = lev(e.spec, i / 18); V.rod([X, -3.2, z], [X, -1.4 + r(), z], .05, I.T(.3, .4)); V.dot(X, -.6, z, .11 + .1 * v, i % 3 ? I.X(1, .8, .5 + .5 * v) : I.C(.6 + .4 * v)); V.glow(X, -.6, z, 1.6, a => (i % 3 ? I.X(1, 1, a) : I.C(a)), .2 + .4 * v) }
      floor(V, I, w, zb, .26, 14); for (const s of [-1, 1]) { V.poly([[s * w, 0, -5], [s * w, 0, zb], [s * w, .92, zb], [s * w, .92, -5]], I.T(.3, .75)); V.poly([[s * w, .92, -5], [s * w, .92, zb], [s * w, 2.2, zb], [s * w, 2.2, -5]], I.T(.12, .6, .55)); for (let z = -3; z <= zb; z += .95) V.line([[s * w, .92, z], [s * w, 2.2, z]], I.K(.8, .5), 3); V.line([[s * w, 1.75, -5], [s * w, 1.75, zb]], I.K(.8, .5), 2) }
      V.poly([[-w, 0, zb], [w, 0, zb], [w, .92, zb], [-w, .92, zb]], I.T(.26, .75)); for (let i = 0; i <= 6; i++) V.line([[-w + i * w / 3, .92, zb], [-w + i * w / 3, 2.2, zb]], I.K(.85, .5), 3.4); for (const y of [.92, 1.75, 2.2]) V.line([[-w, y, zb], [w, y, zb]], I.K(.85, .5), 3); V.poly([[-w, 2.2, zb], [w, 2.2, zb], [w, H, zb], [-w, H, zb]], I.T(.3, .75)); V.poly([[-w, H, -5], [w, H, -5], [w, H, zb], [-w, H, zb]], I.K(.2, .8)); for (let z = -3; z < zb; z += .7) V.line([[-w, H, z], [w, H, z]], I.B(.3), 1);
      /* the levers: each leans over with its band */
      V.box(0, 0, zb - .5, 3.9, .34, .4, k => I.K([.3, .2, .4][k], .6), I.F(.2)); for (let i = 0; i < 19; i++) { const X = -1.8 + i * .2, a = -.32 + 1.1 * lev(e.spec, i / 20); V.rod([X, .3, zb - .55], [X, .3 + 1.02 * K(a), zb - .55 - .5 * S(a)], .017, I.T(.95, .1)); V.rod([X, .3 + .72 * K(a), zb - .55 - .35 * S(a)], [X, .3 + 1.02 * K(a), zb - .55 - .5 * S(a)], .027, i % 5 === 2 ? I.X(1, 1) : i % 3 ? I.C(1) : I.T(.85, .1)) }
      return { w: w - .1, zb, top: H, shelf: 0, y: 0 };
    },
    tank(V, I, e) {
      const R = 3.3, zc = 2.8, H = 4.6, N = 36, at = (a, r) => [S(a) * r, zc - K(a) * r]; V.sky([[0, I.T(.06, .6)], [1, I.T(.1, .6)]]); V.poly(Array.from({ length: N }, (_, i) => { const q = at(i / N * TAU, R); return [q[0], 0, q[1]] }), I.K(.14, .8));
      for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, p = at(a, R), q = at(b, R); if (p[1] < V.c.z + .4 && q[1] < V.c.z + .4) continue; const l = .14 + .2 * Math.pow(.5 - .5 * K(a + .7), 2); V.poly([[p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], H, q[1]], [p[0], H, p[1]]], I.T(l, .85)); if (i % 3 === 0) { V.line([[p[0], 0, p[1]], [p[0], H, p[1]]], I.B(.45), 1.6); for (let y = .15; y < H; y += .3) V.dot(p[0] * .995, y, p[1], .018, I.F(.32)) } }
      for (const y of [1.1, 2.3, 3.5]) { const P = []; for (let i = 6; i <= N - 6; i++) { const q = at(i / N * TAU, R * .99); P.push([q[0], y, q[1]]) } V.line(P, I.T(.6, .5), 3) } for (let i = 0; i < 4; i++) { const P = []; for (let j = 8; j <= N - 8; j++) { const q = at(j / N * TAU, R * .985); P.push([q[0], .3 + i * .09 + .02 * S(j), q[1]]) } V.line(P, I.K(.5, .9, .5 - i * .1), 1.2) }
      /* light falls through the hatch and stands on the floor */
      { const c = [0, H, zc], f = V.p(...c), x = V.x, g0 = V.p(-.55, H, zc), g1 = V.p(.55, H, zc), h0 = V.p(-1.35, 0, zc), h1 = V.p(1.35, 0, zc); if (g0 && h0) { const g = x.createLinearGradient(0, g0[1], 0, h0[1]); g.addColorStop(0, I.X(1, .7, .34 + .15 * e.b)); g.addColorStop(1, I.X(1, .7, .04)); x.beginPath(); x.moveTo(g0[0], g0[1]); x.lineTo(g1[0], g1[1]); x.lineTo(h1[0], h1[1]); x.lineTo(h0[0], h0[1]); x.closePath(); x.fillStyle = g; x.fill() } void f }
      for (let i = 0; i < 8; i++) { const q = (i / 8 + e.t * .04) % 1, P = [], v = lev(e.spec, i / 9); for (let a = 0; a <= 48; a++) { const b = a / 48 * TAU, r = .2 + q * 2.9 + .05 * v * S(b * 6 + e.t); P.push([S(b) * r, .006, zc + K(b) * r]) } V.line(P, I.X(1, .7, (1 - q) * (.18 + .7 * v)), 1 + 2.4 * v) }
      { const q = at(Math.PI * .72, R * .96); [-.2, .2].forEach(d => V.rod([q[0] + d, 0, q[1]], [q[0] + d, H, q[1]], .02, I.F(.6))); for (let y = .3; y < H; y += .3) V.line([[q[0] - .2, y, q[1]], [q[0] + .2, y, q[1]]], I.F(.6), 2) } return { w: 2.2, zb: 6, top: H, shelf: 0, y: 0, bare: 1 };
    },
    roof(V, I, e) {
      const w = 3.2, zb = 6.4, x = V.x, hor = V.hy; V.sky([[0, I.T(.05, .7)], [.6, I.T(.16, .9)], [1, I.X(.44, .8)]], 0, hor + V.H * .03); const r = seeded(91); for (let i = 0; i < 70; i++) { x.fillStyle = I.F(.12 + .5 * r() * (.6 + .4 * S(e.t * .8 + i))); const q = 1 + 1.3 * r(); x.fillRect(r() * V.W, Math.pow(r(), 1.6) * hor * .8, q, q) }
      { const X = V.W * .74, y = hor * .34, R = V.H * .05; x.beginPath(); x.arc(X, y, R, 0, TAU); x.fillStyle = I.X(.95, .5); x.fill(); x.beginPath(); x.arc(X + R * .4, y - R * .2, R * .9, 0, TAU); x.fillStyle = I.T(.09, .8); x.fill() }
      x.fillStyle = I.T(.06, .5); x.fillRect(0, hor, V.W, V.H - hor); for (let i = 0; i < 26; i++) { const X = -34 + i * 2.7, h = .5 + 3.4 * r(), z = 24 + 8 * r(); V.box(X, -2, z, 2.4, 2 + h, 2, k => I.T([.12, .08, .16][k], .7)); if (r() > .4) V.poly([[X - .3, h * .5, z - 1.01], [X + .1, h * .5, z - 1.01], [X + .1, h * .5 + .4, z - 1.01], [X - .3, h * .5 + .4, z - 1.01]], I.X(.9, .8, .3 + .6 * lev(e.spec, i / 27))) }
      { const X = -5.2, z = 13; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => V.rod([X + a * 1.1, -1, z + b * .8], [X + a * .8, 3.2, z + b * .6], .06, I.T(.32, .3))); V.box(X, 3.2, z, 2.3, 1.9, 1.8, k => I.K([.3, .2, .38][k], .8), I.F(.2)); V.poly([[X - 1.3, 5.1, z - .9], [X + 1.3, 5.1, z - .9], [X, 5.9, z]], I.T(.3, .4)) }
      floor(V, I, w, zb, .2, 0); for (let z = -4; z < zb; z += .8) V.line([[-w, 0, z], [w, 0, z]], I.B(.35), 1); for (const s of [-1, 1]) V.box(s * w, 0, 1, .24, .7, 11, k => I.T([.4, .26, .5][k], .6)); V.box(0, 0, zb, 2 * w + .24, .7, .24, k => I.T([.28, .2, .46][k], .6));
      V.rod([2.4, 0, 5.4], [2.4, 4.6, 5.4], .035, I.T(.7, .1)); for (let i = 0; i < 5; i++) V.line([[2.4 - .75 + i * .08, 2.9 + i * .38, 5.4], [2.4 + .75 - i * .08, 2.9 + i * .38, 5.4]], I.T(.7, .1), 2); for (let q = 0; q < 2; q++) { const P = [], a = [-w, 2.7, 1.2 + q * 2.6], b = [w * .9, 3.05, 2.6 + q * 2.6]; for (let j = 0; j <= 18; j++) { const u = j / 18; P.push([mix(a[0], b[0], u), mix(a[1], b[1], u) - .5 * S(u * Math.PI), mix(a[2], b[2], u)]) } V.rod([a[0], 0, a[2]], a, .025, I.T(.4, .3)); V.rod([b[0], 0, b[2]], b, .025, I.T(.4, .3)); V.line(P, I.F(.4), 1.2); P.forEach((p, j) => { if (!j || j === 18) return; const v = lev(e.spec, (j + q * 9) % 27 / 28); V.dot(p[0], p[1] - .07, p[2], .045 + .03 * v, j % 5 === 2 ? I.C(1) : I.X(1, .6)); V.glow(p[0], p[1] - .07, p[2], .5, c => j % 5 === 2 ? I.C(c) : I.X(1, 1, c), .16 + .6 * v) }) }
      return { w: w - .3, zb, top: 0, shelf: 0, y: 0, open: 1 };
    }
  };
  /* who is there: [who, what, X, z, face]; the first keeps the decks */
  const FOLK = [['teo', 'nod', 0, Z + .62, Math.PI], ['aya', 'dance', -.85, 2.2, .5], ['otto', 'nod', 1.1, 2.7, .7], ['mei', 'talk', .95, 1.3, -1.9], ['sol', 'step', -1.3, 1.0, 1.2], ['vic', 'phone', -1.45, 3.1, 1.6]];

  function draw(V, I0, e, me) {
    const R = e.room || api.now || { look: 'wagon', seed: 1, people: 0 }, look = SHELL[R.look] ? R.look : 'wagon', r = seeded(R.seed || 1), I = inks(I0, me, STUFF[look][Math.floor(r() * 3)]), port = V.H > V.W, m = r() > .5 ? 1 : -1;
    V.set({ x: m * (.1 + .16 * e.move), y: 1.52, z: -2.9 + .9 * e.move, f: port ? V.W * 1.22 : Math.min(V.W * .7, V.H * 1.12), hy: port ? .47 : .45, yaw: -m * .03 });
    const s = SHELL[look](V, I, e, r), side = Math.min(s.w - .5, port ? 1.25 : 2.1); rug(V, I, r, 0);
    if (s.y && !s.open) posters(V, I, r, s.zb, s.y, 1.25, 4)
    const big = 1 + r() * .75; [-1, 1].forEach(q => speaker(V, I, q * Math.min(s.w - .35, 1.35), Z + .35, look === 'wagon' ? 1.05 : big, e, big > 1.35));
    if (r() > .35) plant(V, I, -m * Math.min(s.w - .25, 1.9), 3, r); const P = FOLK.slice(0, clamp(R.people || 0, 0, port ? 5 : 6)), W = me.o.crowd, one = i => { const p = P[i]; if (p && W && W.up) me.man(V, I, e, 'room' + i, W.act(p[0], p[1], e.t + i * 5, e.t + i * 5), clamp(p[2] * m, -s.w + .35, s.w - .35), 0, p[3], 1.74, p[4] * (i ? m : 1)) };
    one(0); decks(V, I, e, r, 0); if (s.w > 1.9) sofa(V, I, m * side, 1.5, m, r); else V.box(m * (s.w - .28), 0, 1.2, .5, .44, 2.2, k => I.A([.5, .34, .62][k]), I.F(.12));
    if (!s.open) lamp(V, I, r, s.w > 1.9 ? -m * .9 : 0, s.top, 2.6, e); P.map((p, i) => i).slice(1).sort((a, b) => P[b][3] - P[a][3]).forEach(one);
  }
  const api = G.RRRoom = { LOOKS: Object.keys(SHELL), NAME, now: null, draw };
  if (G.RRStops) { RRStops.PLACE['taste/room'] = draw; const at = RRStops.at; RRStops.at = s => /^taste\/room/.test(s) ? { id: 'taste/room', turn: 0 } : at(s) }
})(typeof window !== 'undefined' ? window : this);
