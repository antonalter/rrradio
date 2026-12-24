/* rrradio · the city the metro runs under (Anton, 24.12.2026: the map is the city from above). Used by rrmetro.js; needs rrgrow.js.
   Streets and houses on the ground, a camera that leans and turns, and a lot for every small station: an outline on the ground
   while nobody plays that music, a house that goes up as it grows, a lit one once it is open.
     RRCity.at(k) → the station on the ground, [x, y];  RRCity.lot(id) → { p, h, side, row, road } of a small station;  RRCity.leg(id), .run(a, b), .walk(a, b) → points
     RRCity.path(a, b) → the real way between any two places, door to door: [{ by: 'foot' | 'train', from, to, m, road, turns: [{ at, side, deg }] }]
       m and at in metres; side 1 is a turn to the right, -1 to the left. Whatever draws a way takes its length and its corners from here
     cam = { x, y, s, a, t }: the ground point in the middle of the picture, scale, turn, lean (1 = straight down, .5 = low)
     RRCity.project(cam, W, H) → (p, height) → [x, y] on the screen;  RRCity.draw(ctx, cam, W, H, state) */
(function (root) {
  'use strict';
  const G = root.RRGrow || require('./rrgrow.js'), L = G.LINE, TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /* the line is an S with Union Sq in its middle; the farther out, the deeper: three roads round the centre at 410, 800 and 1066 */
  const POS = { fresh: [-490, -950], tube: [-570, -562], global: [-290, -290], club: [0, 0], clock: [290, 290], cellar: [570, 562], taste: [490, 950] }, ROAD = [0, 410, 800, 1066];
  const curve = [], mark = {}, turn = {};
  { const P = [[-260, -1330], ...L.map(k => POS[k]), [260, 1330]], n = 26;
    for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; if (i) mark[L[i - 1]] = curve.length;
      for (let j = 0; j < n; j++) { const t = j / n, q = m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3); curve.push([q(0), q(1)]) } }
    curve.push(P[P.length - 1]); for (const k of L) { const a = curve[mark[k] - 2], b = curve[mark[k] + 2]; turn[k] = Math.atan2(b[0] - a[0], b[1] - a[1]) } }   /* turned by this, the line runs straight down the screen */
  /* a district has its own axes: u along the line, v across it, to the right when the line runs down */
  const local = (k, u, v) => { const a = turn[k], c = Math.cos(a), s = Math.sin(a); return [POS[k][0] + v * c + u * s, POS[k][1] - v * s + u * c] };
  const rnd = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x) };

  const near = (x, y) => { let d = 1e9; for (const p of curve) d = Math.min(d, (p[0] - x) ** 2 + (p[1] - y) ** 2); return Math.sqrt(d) };

  /* what stands on each lot, in the order of rrgrow.js PLACES */
  const SHAPES = {
    fresh: 'slab slab tower hall slab yard garden slab shed stairs mast hall', tube: 'shed pier pier yard garden mast pier dome hall garden stairs slab stairs shed',
    global: 'garden hall tower slab stairs hall stairs yard shed dome silo yard yard mast', club: 'hall dome stairs tower stairs mast silo yard slab silo shed slab',
    clock: 'hall yard tower shed tower hall tower garden dome yard dome', cellar: 'silo tower shed hall silo yard slab mast hall silo dome tower', taste: 'shed hall shed slab hall shed tower shed silo shed slab hall'
  };
  const HIGH = { slab: 9, tower: 58, hall: 26, yard: 13, garden: 3, shed: 17, stairs: 30, mast: 74, pier: 4, dome: 24, silo: 36 }, LOT = {};
  /* No two buildings are the same: a shape, what stands on its roof and how broad it is are given out once. Seven lots to a row, then a
     second row behind the first with a lane of its own; at Lakefield the second row on the west side stands on piers in the water */
  const TOPS = ['', 'tank', 'sign', 'aerial', 'light', 'flue', 'hut'], ROW = 7, ROAD_OF = { fresh: ['apron', 'terminal'], tube: ['pier', 'path'], global: ['street', 'street'], club: ['square', 'square'], clock: ['gallery', 'gallery'], cellar: ['yard', 'yard'], taste: ['tracks', 'tracks'] }, given = new Set();
  for (const k of L) { const S = SHAPES[k].split(' '), n = G.PLACES[k].length;
    G.PLACES[k].forEach((p, i) => { const id = k + '/' + p[0], side = i % 2 ? 1 : -1, q = i >> 1, all = side < 0 ? Math.ceil(n / 2) : n >> 1, row = q / ROW | 0, m = Math.min(ROW, all - row * ROW), u = (q % ROW - (m - 1) / 2) * 48 + side * 6; let v = side * ((row ? 148 + (row - 1) * 60 : 84) + 14 * rnd(i * 3 + n + k.length));
      while (near(...local(k, u, v)) < 56) v += side * 4;
      let shape = S[q % S.length], top = '', wide = 1; for (let t = i * 5 + k.length, c = 0; c < 400; c++, t++) { shape = S[(i + (c / 21 | 0)) % S.length]; top = TOPS[t % 7]; wide = [1, .8, 1.16][(t / 7 | 0) % 3]; if (!given.has(shape + top + wide)) break } given.add(shape + top + wide);
      LOT[id] = { k, u, v, side, row, p: local(k, u, v), shape, top, wide, h: HIGH[shape] * (.8 + .5 * rnd(i * 7 + k.charCodeAt(1))), round: !!(G.isMix && G.isMix(id)), road: ROAD_OF[k][side < 0 ? 0 : 1] } }) }

  const inv = (k, x, y) => { const a = turn[k], c = Math.cos(a), s = Math.sin(a), dx = x - POS[k][0], dy = y - POS[k][1]; return [dx * s + dy * c, dx * c - dy * s] };
  /* the lake lies west of Lakefield, the park north-east of Union Sq */
  const LAKE = []; for (let i = 0; i <= 40; i++) { const u = -330 + i * 16.5, q = u / 330; LAKE.push(local('tube', u, -112 - 26 * Math.sin(u / 47) - 150 * q ** 4)) } LAKE.push(local('tube', 330, -900), local('tube', -330, -900));
  const PARK = [[190, -470], [520, -520], [610, -260], [420, -150], [230, -210]], TREES = [];
  const within = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c };
  for (let i = 0; i < 90; i++) { const x = 190 + rnd(i) * 420, y = -520 + rnd(i + 400) * 370; if (within(PARK, x, y)) TREES.push([x, y, 7 + rnd(i + 9) * 7]) }
  /* what a station is known by, in its own axes: [u0, u1, v0, v1] is kept free of houses */
  const FREE = { fresh: [-230, 230, -560, 0], tube: [-10, 10, -10, 10], global: [-10, 10, -10, 10], club: [-90, 10, 150, 250], clock: [-150, 150, 165, 330], cellar: [-170, 170, 165, 390], taste: [150, 470, -190, 190] };
  const HOUSES = [];
  for (let r = -18; r < 18; r++) for (let c = -17; c < 17; c++) { const s = r * 40 + c + 900, x = c * 100 + 50 + (r % 2) * 11, y = r * 100 + 50, R = Math.hypot(x, y);
    if (near(x, y) < 74 || ROAD.some(q => q && Math.abs(R - q) < 50) || within(PARK, x, y) || within(LAKE, x + 40, y) || within(LAKE, x - 40, y) || within(LAKE, x, y - 40) || within(LAKE, x, y + 40)) continue;
    if (L.some(k => { const [u, v] = inv(k, x, y), f = FREE[k]; return (Math.abs(u) < 225 && Math.abs(v) < 206) || (u > f[0] - 40 && u < f[1] + 40 && v > f[2] - 40 && v < f[3] + 40) })) continue;
    const h = 10 + rnd(s) ** 2 * 44, a = rnd(s + 5); if (a > .6) HOUSES.push([x - 19, y, 30, 68, h], [x + 19, y, 30, 68, h * .7]); else if (a > .4) HOUSES.push([x, y - 18, 68, 30, h]); else if (a > .08) HOUSES.push([x, y, 68, 68, h]) }

  function project(cam, W, H) {
    const c = Math.cos(cam.a), s = Math.sin(cam.a), up = Math.sqrt(1 - cam.t * cam.t) * cam.s, X = W / 2, Y = H / 2, kx = cam.s, ky = cam.s * cam.t;
    return (p, h) => { const dx = p[0] - cam.x, dy = p[1] - cam.y; return [X + (dx * c - dy * s) * kx, Y + (dx * s + dy * c) * ky - (h || 0) * up] };
  }
  /* the ground under a point of the screen */
  const ground = (cam, W, H, x, y) => { const c = Math.cos(cam.a), s = Math.sin(cam.a), u = (x - W / 2) / cam.s, v = (y - H / 2) / (cam.s * cam.t); return [cam.x + u * c + v * s, cam.y - u * s + v * c] };

  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, q) => { a = hex(a); b = hex(b); return `rgb(${a.map((v, i) => Math.round(v * q + b[i] * (1 - q))).join()})` };
  /* st: { bg, fg, c: [ring colours], open: Map(id → { on, p }), sel: station whose district is open, own: station you are at } */
  function draw(x, cam, W, H, st) {
    const P = project(cam, W, H), C = Math.cos(cam.a), S = Math.sin(cam.a), ink = q => mix(st.fg, st.bg, q), flat = st.c.every(c => c === st.c[0]), z = clamp((cam.s - .3) / .9, 0, 1), dimm = st.sel ? .62 : 1;
    x.fillStyle = st.bg; x.fillRect(0, 0, W, H); x.lineJoin = x.lineCap = 'round';
    const trace = (pts, close) => { pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); if (close) x.closePath() }, poly = (pts, fill, line, w) => { x.beginPath(); trace(pts, true); if (fill) { x.fillStyle = fill; x.fill() } if (line) { x.strokeStyle = line; x.lineWidth = w || .8; x.stroke() } };
    const flatP = (pts, fill, line, w) => { x.beginPath(); trace(pts.map(p => P(p)), !!fill); if (fill) { x.fillStyle = fill; x.fill() } if (line) { x.strokeStyle = line; x.lineWidth = w || .8; x.stroke() } };
    const out = p => { const q = P(p), m = 120 * cam.s + 20; return q[0] < -m || q[0] > W + m || q[1] < -m || q[1] > H + m };
    const tint = (h, q) => flat ? ink(q * .55) : mix(h, st.bg, q);
    /* water, park, the roads that mark the depth: only a piece of each */
    flatP(LAKE, tint('#1d8a99', .3 * dimm)); for (let i = 0; i < 8; i++) { const u = -230 + i * 62, w = []; for (let j = 0; j < 12; j++) w.push(local('tube', u + Math.sin(j * 1.3 + i) * 7, -190 - j * 34)); flatP(w, null, ink(.2 * dimm), .9) }
    flatP(PARK, tint('#5a8f4e', .22 * dimm));
    ROAD.forEach((r, i) => { if (!r) return; const own = st.depth === i; for (let j = 0; j < 9; j++) { const a0 = -Math.PI / 3 - .3 + j * .066, b = []; for (let q = 0; q < 4; q++) b.push([r * Math.cos(a0 + q * .023), r * Math.sin(a0 + q * .023)]); flatP(b, null, ink((own ? .75 : .32) * (1 - Math.abs(j - 4) / 4.6) * (st.sel ? .4 : 1)), own ? 2 : 1.2) } });
    /* houses: all walls of one light at once, then all roofs; streets keep them apart */
    const box = (cx, cy, w, d, h, a) => { const c = Math.cos(a || 0), s = Math.sin(a || 0); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [cx + i * w / 2 * c - j * d / 2 * s, cy + i * w / 2 * s + j * d / 2 * c]) };
    const walls = (B, h, A, F, lo) => { for (let i = 0; i < 4; i++) { const p = B[i], q = B[(i + 1) % 4], nx = q[1] - p[1], ny = p[0] - q[0]; if (nx * S + ny * C <= 0) continue; const pts = [P(p, lo), P(q, lo), P(q, h), P(p, h)]; (nx * C - ny * S > 0 ? A : F).push(pts) } };
    const A = [], F = [], T = []; for (const b of HOUSES) { if (out(b)) continue; const B = box(b[0], b[1], b[2], b[3]); walls(B, b[4], A, F); T.push(B.map(p => P(p, b[4]))) }
    const edge = ink((.17 + .1 * z) * dimm), all = (L2, f) => { x.beginPath(); L2.forEach(p => trace(p, true)); x.fillStyle = f; x.fill(); if (cam.s < .3) return; /* from this high an outline is only noise */ x.strokeStyle = edge; x.lineWidth = .7; x.stroke() }; all(A, ink(.045 * dimm)); all(F, ink(.08 * dimm)); all(T, ink(.135 * dimm));

    /* solid things that may hide each other: from the far edge of the picture to the near one */
    const things = [], put = (p, f) => { if (!out(p)) things.push([P(p)[1], f]) }, solid = (cx, cy, w, d, h, a, o = {}) => { const B = box(cx, cy, w, d, h, a), A2 = [], F2 = [], lo = o.lo || 0; walls(B, lo + h, A2, F2, lo); const e = o.e || ink(.3 * dimm), roof = B.map(p => P(p, lo + h)); A2.forEach(p => poly(p, o.dark || ink(.055 * dimm), e)); F2.forEach(p => poly(p, o.wall || ink(.1 * dimm), e)); poly(roof, o.top || ink(.16 * dimm), e); return { F2, roof } };
    const disc = (p, r, h, f, e, w) => { const q = P(p, h); x.beginPath(); x.ellipse(q[0], q[1], Math.max(.1, r * cam.s), Math.max(.1, r * cam.s * cam.t), 0, 0, TAU); if (f) { x.fillStyle = f; x.fill() } if (e) { x.strokeStyle = e; x.lineWidth = w || .8; x.stroke() } };
    const tube = (p, r, h, o = {}, waist = 1) => { const a = P(p), b = P(p, h), R = r * cam.s, m = (a[1] + b[1]) / 2, e = o.e || ink(.3 * dimm); x.beginPath(); x.moveTo(b[0] - R, b[1]); x.quadraticCurveTo(a[0] - R * (2 * waist - 1), m, a[0] - R, a[1]); x.ellipse(a[0], a[1], R, R * cam.t, 0, Math.PI, 0, true); x.quadraticCurveTo(a[0] + R * (2 * waist - 1), m, b[0] + R, b[1]); x.fillStyle = o.wall || ink(.09 * dimm); x.fill(); x.strokeStyle = e; x.lineWidth = .8; x.stroke(); disc(p, r, h, o.top || ink(.16 * dimm), e) };
    const pole = (p, h, w, c, lo) => { const a = P(p, lo), b = P(p, h); x.beginPath(); trace([a, b]); x.strokeStyle = c; x.lineWidth = Math.max(.6, w * cam.s); x.stroke() };
    const loc = (k, u, v) => local(k, u, v), ang = k => -turn[k];

    /* Arrivals: two runways with lamps, a terminal with its fingers */
    [[-190, -330], [150, -390]].forEach(([u, v], i) => { const a = loc('fresh', u - 40, v + 230), b = loc('fresh', u + 60, v - 250), n = 15; flatP([a, b], null, ink(.1 * dimm), 30 * cam.s); flatP([a, b], null, ink(.17 * dimm), .8); for (let j = 0; j <= n; j++) disc([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n], 2.4, 0, ink((j % 5 ? .5 : .85) * dimm)) });
    put(loc('fresh', 0, -250), () => { [-70, -20, 30, 80].forEach(u => { const q = loc('fresh', u, -285); solid(q[0], q[1], 46, 8, 10, ang('fresh')) }); const q = loc('fresh', 5, -245); solid(q[0], q[1], 26, 210, 20, ang('fresh')); pole(loc('fresh', 125, -245), 74, 9, ink(.34 * dimm)); disc(loc('fresh', 125, -245), 13, 74, ink(.3 * dimm), ink(.6 * dimm)) });
    /* Global: a round square, a fountain, a ring of figures; Union Sq: paving and the tower with the ball */
    disc(POS.global, 66, 0, ink(.085 * dimm), edge); disc(POS.global, 44, 0, null, ink(.2 * dimm)); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, p = [POS.global[0] + Math.cos(a) * 57, POS.global[1] + Math.sin(a) * 57]; put(p, () => { pole(p, 13, 3.4, ink(.55 * dimm)); const q = P(p, 16); x.beginPath(); x.arc(q[0], q[1], Math.max(.6, 2.6 * cam.s), 0, TAU); x.fillStyle = ink(.7 * dimm); x.fill() }) }
    { const q = [[-64, -64], [64, -64], [64, 64], [-64, 64]].map(([u, v]) => loc('club', u, v)); flatP(q, ink(.085 * dimm), edge); if (cam.s > .5) for (let i = 1; i < 8; i++) { const m = -64 + i * 16; flatP([loc('club', m, -64), loc('club', m, 64)], null, ink(.14 * dimm), .7); flatP([loc('club', -64, m), loc('club', 64, m)], null, ink(.14 * dimm), .7) } }
    { const p = loc('club', -40, 200); put(p, () => { tube(p, 17, 14); pole(p, 190, 7, ink(.5 * dimm)); const b = P(p, 128); x.beginPath(); x.arc(b[0], b[1], 14 * cam.s, 0, TAU); x.fillStyle = ink(.24 * dimm); x.fill(); x.strokeStyle = ink(.75 * dimm); x.lineWidth = 1; x.stroke(); pole(p, 236, 2, ink(.7 * dimm), 190) }) }
    /* Library: a long house with columns under a dome; Powerhouse: cooling towers, a shed, chimneys; Deepot: a fan of tracks into the shed */
    { const p = loc('clock', 0, 245); put(p, () => { solid(p[0], p[1], 78, 210, 30, ang('clock')); for (let i = -6; i < 7; i++) pole(loc('clock', i * 16, 203), 27, 3, ink(.42 * dimm)); tube(p, 36, 42); const q = P(p, 42), R = 36 * cam.s; x.beginPath(); x.ellipse(q[0], q[1], R, R * .95, 0, Math.PI, 0); x.ellipse(q[0], q[1], R, R * cam.t, 0, 0, Math.PI); x.fillStyle = ink(.2 * dimm); x.fill(); x.strokeStyle = ink(.5 * dimm); x.lineWidth = .9; x.stroke() }) }
    [[-90, 225], [-20, 300]].forEach(([u, v]) => { const p = loc('cellar', u, v); put(p, () => tube(p, 34, 86, {}, .62)) }); { const p = loc('cellar', 100, 250); put(p, () => { solid(p[0], p[1], 120, 70, 30, ang('cellar')); [-34, 0, 34].forEach(d => { const q = loc('cellar', 100, 250 + d); pole(q, 124, 7, ink(.46 * dimm), 30); pole(q, 108, 7, st.bg, 102) }) }) }
    for (let i = -4; i < 5; i++) flatP([loc('taste', 60, i * 5), loc('taste', 190, i * 24), loc('taste', 330, i * 26)], null, ink(.32 * dimm), 1); { const p = loc('taste', 390, 0); put(p, () => { for (let i = -2; i < 3; i++) { const q = loc('taste', 390, i * 47); solid(q[0], q[1], 45, 130, 26, ang('taste')) } }) }
    TREES.forEach(t => put(t, () => { pole(t, t[2], 1.6, ink(.3 * dimm)); const q = P(t, t[2] * 1.4); x.beginPath(); x.arc(q[0], q[1], t[2] * .62 * cam.s, 0, TAU); x.fillStyle = tint('#5a8f4e', .5 * dimm); x.fill() }));

    /* the streets of the open district: one on each side of the line, one before every second row, alleys between them */
    if (st.sel) Object.values(WAYS[st.sel]).forEach(w => flatP(w, null, ink(.17), Math.max(1, 5 * cam.s)));

    /* the lots of the small stations */
    for (const id in LOT) {
      const l = LOT[id], own = l.k === st.sel, w = st.open.get(id), hue = st.c[G.LEVEL[l.k]]; if (!own && !w) continue;
      put(l.p, () => {
        const a = ang(l.k), lit = own || l.k === st.own, e = w && w.on ? (lit ? hue : ink(.6)) : ink(own ? .42 : .3), g = w ? w.on ? 1 : Math.max(.12, w.p) : 0, [cx, cy] = l.p; const W = l.wide, plot = l.round ? Array.from({ length: 16 }, (_, i) => [cx + 18 * Math.cos(i * TAU / 16), cy + 18 * Math.sin(i * TAU / 16)]) : box(cx, cy, 36, 30, 0, a);
        x.setLineDash(w && w.on ? [] : [3, 3]); flatP(plot, ink(.03)); flatP([...plot, plot[0]], null, e, .9); x.setLineDash([]); if (!g) return;
        const on = w.on, o = { e, top: on ? lit ? mix(hue, st.bg, .5) : ink(.3) : ink(.13), wall: on ? lit ? mix(hue, st.bg, .26) : ink(.17) : ink(.08), dark: on ? lit ? mix(hue, st.bg, .15) : ink(.1) : ink(.05) }, h = l.h * g, at = (u, v) => { const c = Math.cos(a), s = Math.sin(a); return [cx + u * c - v * s, cy + u * s + v * c] }, B = (u, v, w2, d, hh, lo) => { const p = at(u, v); return solid(p[0], p[1], w2, d, hh, a, { ...o, lo }) };
        const rows = r => { if (!on || cam.s < .7) return; r.F2.forEach(q => { const n = 3; for (let i = 0; i < n; i++) { const f = (i + .5) / n, X = q[0][0] + (q[1][0] - q[0][0]) * f, Y0 = q[0][1] + (q[1][1] - q[0][1]) * f, Y1 = q[3][1] + (q[2][1] - q[3][1]) * f; x.beginPath(); x.moveTo(X, Y0 + (Y1 - Y0) * .25); x.lineTo(X, Y0 + (Y1 - Y0) * .8); x.strokeStyle = lit ? hue : ink(.7); x.lineWidth = Math.max(.8, 2.2 * cam.s); x.lineCap = 'butt'; x.stroke(); x.lineCap = 'round' } }) };
        switch (l.shape) {
          case 'slab': rows(B(0, 0, 32 * W, 25, h)); break; case 'pier': B(l.side * 14, 0, 40, 9 * W, h); B(l.side * 30, 0, 10, 22 * W, h + 3); break;
          case 'tower': rows(B(0, 0, 20 * W, 20, h)); break; case 'mast': B(0, 0, 14, 14, 6); pole(l.p, h, 2.6, e, 6); disc(l.p, 6, h * .8, null, e); disc(l.p, 9, h * .55, null, e); break;
          case 'hall': rows(B(0, 0, 29 * W, 24, h)); break; case 'shed': [-10, 0, 10].forEach(v => B(0, v, 30 * W, 8.5, h)); break;
          case 'yard': B(0, -11, 34, 5, h); B(-14.5, 0, 5, 17, h); B(14.5, 0, 5, 17, h); B(0, 11, 34, 5, h); break;
          case 'stairs': [0, 1, 2, 3].forEach(i => B(-12 + i * 8, 0, 8, 24 * W, h * (i + 1) / 4)); break;
          case 'silo': tube(l.p, 13 * W, h, o); break; case 'dome': { tube(l.p, 15, h * .5, o); const q = P(l.p, h * .5), R = 15 * cam.s; x.beginPath(); x.ellipse(q[0], q[1], R, R * .95 * g, 0, Math.PI, 0); x.ellipse(q[0], q[1], R, R * cam.t, 0, 0, Math.PI); x.fillStyle = o.top; x.fill(); x.strokeStyle = e; x.stroke(); break }
          default: B(0, 0, 34, 26, h); for (let i = 0; i < 5; i++) { const p = at(-11 + (i % 3) * 11, i < 3 ? -6 : 7), q = P(p, 13 * g); pole(p, 12 * g, 1.6, e, 3); x.beginPath(); x.arc(q[0], q[1], 4.4 * cam.s, 0, TAU); x.fillStyle = o.top; x.fill(); x.strokeStyle = e; x.lineWidth = .7; x.stroke() }
        }
        /* what stands on the roof tells it from its neighbours */
        const R = ['yard', 'garden', 'pier', 'mast'].includes(l.shape) ? 0 : l.shape === 'dome' ? h + 6 : h, V = R ? 0 : 8; if (g < .6 || cam.s < .35) return;
        if (l.top === 'tank') tube(at(5, V), 4.5, R + 9, { ...o, wall: o.dark }); else if (l.top === 'hut') B(-5, V, 9, 9, 8, R);
        else if (l.top === 'sign') { const p = at(0, V); pole(p, R + 15, 1.4, e, R); const q = P(p, R + 13); x.fillStyle = e; x.fillRect(q[0] - 7 * cam.s, q[1] - 3 * cam.s, 14 * cam.s, 5 * cam.s) }
        else if (l.top === 'aerial') [-5, 0, 5].forEach((d, i) => pole(at(d, V), R + 10 + i * 5, 1, e, R)); else if (l.top === 'light') B(0, V, 16, 6, 4, R); else if (l.top === 'flue') { const p = at(8, V - 5); pole(p, R + 20, 3.6, o.wall, R); disc(p, 1.8, R + 20, st.bg, e) }
      });
    }
    things.sort((p, q) => p[0] - q[0]).forEach(t => t[1]());
  }

  /* the way on the ground: along the line, and from a station to a lot by its street */
  const run = (a, b) => { const i = mark[a], j = mark[b]; return i <= j ? curve.slice(i, j + 1) : curve.slice(j, i + 1).reverse() };
  /* every way on foot: out of the station, along the street beside the line, for the second row through an alley and along its lane */
  const leg = id => { const l = LOT[id], k = l.k, s = l.side, g = Math.sign(l.u) || 1, P = [POS[k], local(k, g * 20, s * 34)]; if (!l.row) return P.concat([local(k, l.u, s * 34), l.p]);
    const a = l.u - g * 24, v = s * (122 + (l.row - 1) * 60); return P.concat([local(k, a, s * 34), local(k, a, v), local(k, l.u, v), l.p]) };
  const WAYS = {}; for (const id in LOT) { const w = leg(id); (WAYS[LOT[id].k] = WAYS[LOT[id].k] || {})[id] = w }
  /* from door to door inside one district: on the same side nobody goes down to the platform first */
  const walk = (a, b) => { const A = LOT[a], B = LOT[b]; if (!A) return leg(b); if (!B) return leg(a).reverse(); const p = leg(a).reverse(), q = leg(b); return A.side === B.side ? p.slice(0, -2).concat(q.slice(2)) : p.concat(q.slice(1)) };
  const M = 1.5, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) * M;   /* one unit of the plan is a metre and a half: 600 m between stations */
  const part = (by, from, to, P, road) => { const turns = []; let m = 0; P = P.filter((p, i) => !i || dist(p, P[i - 1]) > .5); for (let i = 1; i < P.length; i++) { m += dist(P[i - 1], P[i]); if (i < P.length - 1) { const a = Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]), b = Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]), d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); if (Math.abs(d) > .35) turns.push({ at: Math.round(m), side: Math.sign(d), deg: Math.round(Math.abs(d) * 57.3) }) } } return { by, from, to, m: Math.round(m), road, turns } };
  function path(a, b) {
    if (a === b) return []; const ka = a.split('/')[0], kb = b.split('/')[0]; if (ka === kb) return [part('foot', a, b, walk(a, b), (LOT[b] || LOT[a]).road)];
    const out = []; if (LOT[a]) out.push(part('foot', a, ka, leg(a).reverse(), LOT[a].road)); const i = L.indexOf(ka), j = L.indexOf(kb), d = Math.sign(j - i); for (let q = i; q !== j; q += d) out.push(part('train', L[q], L[q + d], run(L[q], L[q + d]), 'tunnel'));
    if (LOT[b]) out.push(part('foot', kb, b, leg(b), LOT[b].road)); return out;
  }
  const API = { at: k => POS[k], lot: id => LOT[id], leg, run, walk, path, curve, turn, project, ground, draw, ROAD, houses: HOUSES.length };
  if (typeof module === 'object' && module.exports) module.exports = API; root.RRCity = API;
})(typeof globalThis === 'object' ? globalThis : this);
