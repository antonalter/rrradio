/* props.js — v30 · 26.12.2026, second cut. Things in a room are placed for the ride of the camera, not along the walls.
   Every room is ridden the same way (cruise.js lobe): in down the middle from the door (z0) to the deep point, a turn there round a small
   circle, back to a third of the way, and out through the ring. So every room gets the same three kinds of shot, dressed by its station:
     1. the way in: one thing close to the path that the camera passes low at the edge of the frame, and lights on the floor that lead the eye
        to where it is going;
     2. the arrival: what the way in was going to: a DJ booth with its screen, a cinema screen with the projector behind you, a TV past the back
        of a sofa, a departures monitor, a cold TV on crates. The camera stops on it for a few seconds, and while it faces you the YouTube player
        is what plays on it (cruise.js wallFit);
     3. the turn: one or two small corners of life round the deep point, each a group (a chair, its bag and its coat; a table with glasses).
   Nothing goes where the room already has something: every thing is tried against the room's own triangles first and left out if it touches
   them. Nothing floats: all of it stands on the floor, where there is floor. Called once by rrsites.js while a room is built, after around.js. */
(function () {
  'use strict';
  const RS = window.RRSites; if (!RS) return; const S = Math.sin, K = Math.cos, PI = Math.PI, TAU = PI * 2, m = (...a) => RS.tools.m(...a), N = 14;
  const hash = s => { let n = 7; for (const c of String(s)) n = (n * 31 + c.charCodeAt(0)) % 999983; return n }, hold = (v, a, b) => Math.max(a, Math.min(b, v));

  /* is this box of space free of the room? x, z: middle; hw, hd: half sizes; y0 … y1: height. Floors (all below 3 cm) and light (beams, haze) do not count */
  function free(k, x, z, hw, hd, y0 = .03, y1 = 2) {
    for (const F of [k.f]) for (let i = 0; i + 3 * N <= F.length; i += 3 * N) {
      let a = 1e9, b = -1e9, c = 1e9, d = -1e9, e = 1e9, f = -1e9; for (let j = 0; j < 3; j++) { const o = i + j * N, X = F[o], Y = F[o + 1], Z = F[o + 2]; if (X < a) a = X; if (X > b) b = X; if (Y < c) c = Y; if (Y > d) d = Y; if (Z < e) e = Z; if (Z > f) f = Z }
      if (d < .03 || c > y1 || d < y0 || d - c < .02 && d < .4) continue; if (b < x - hw || a > x + hw || f < z - hd || e > z + hd) continue; return false;
    } return true;
  }
  /* the height of the floor at x, z: the highest flat thing below 40 cm under it (a stage, a dance floor), 0 for the floor itself */
  function under(k, x, z) {
    let top = 0; const F = k.f; for (let i = 0; i + 3 * N <= F.length; i += 3 * N) { const y = F[i + 1]; if (y < .03 || y > .4 || Math.abs(F[i + N + 1] - y) > .01 || Math.abs(F[i + 2 * N + 1] - y) > .01 || y <= top) continue;
      const ax = F[i], az = F[i + 2], bx = F[i + N], bz = F[i + N + 2], cx = F[i + 2 * N], cz = F[i + 2 * N + 2], d1 = (x - bx) * (az - bz) - (ax - bx) * (z - bz), d2 = (x - cx) * (bz - cz) - (bx - cx) * (z - cz), d3 = (x - ax) * (cz - az) - (cx - ax) * (z - az);
      if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) top = y } return top;
  }
  /* one level under the whole footprint, or null where it stands on an edge */
  function level(k, x, z, hw, hd) { const h = [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => under(k, x + a * hw, z + b * hd)); return Math.max(...h) - Math.min(...h) > .03 ? null : h[0] }
  /* does anything of the room stand between a and b? (a ray against its triangles, Möller–Trumbore) */
  function seen(k, a, b) {
    const F = k.f, d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), u = d.map(v => v / L);
    for (let i = 0; i + 3 * N <= F.length; i += 3 * N) { const p0 = [F[i], F[i + 1], F[i + 2]], e1 = [F[i + N] - p0[0], F[i + N + 1] - p0[1], F[i + N + 2] - p0[2]], e2 = [F[i + 2 * N] - p0[0], F[i + 2 * N + 1] - p0[1], F[i + 2 * N + 2] - p0[2]];
      const h = [u[1] * e2[2] - u[2] * e2[1], u[2] * e2[0] - u[0] * e2[2], u[0] * e2[1] - u[1] * e2[0]], det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2]; if (Math.abs(det) < 1e-9) continue; const f = 1 / det, sv = [a[0] - p0[0], a[1] - p0[1], a[2] - p0[2]], U = f * (sv[0] * h[0] + sv[1] * h[1] + sv[2] * h[2]); if (U < 0 || U > 1) continue;
      const q = [sv[1] * e1[2] - sv[2] * e1[1], sv[2] * e1[0] - sv[0] * e1[2], sv[0] * e1[1] - sv[1] * e1[0]], V = f * (u[0] * q[0] + u[1] * q[1] + u[2] * q[2]); if (V < 0 || U + V > 1) continue; const t = f * (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]); if (t > .05 && t < L - .05) return false }
    return true;
  }
  RS.free = free; RS.level = level;

  /* ---- the things, each round its own foot, front to -z (towards the camera coming in) ---- */
  const legs = (k, w, d, h, M, r = .022) => { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.rod([x * w / 2, 0, z * d / 2], [x * w / 2, h, z * d / 2], r, M, 5) };
  const T = {
    chair: (k, c) => { legs(k, .42, .4, .45, m('F', .28)); k.box(0, .45, 0, .46, .05, .44, m(c, .55)); k.box(0, .5, .2, .46, .48, .04, m(c, .5)) },
    armchair: (k, c) => { const M = m(c, .5); k.box(0, .08, 0, .8, .34, .78, M); k.box(0, .42, .3, .8, .5, .18, M); for (const x of [-.34, .34]) k.box(x, .42, 0, .12, .2, .78, M); for (const x of [-.32, .32]) for (const z of [-.32, .32]) k.box(x, 0, z, .05, .08, .05, m('F', .2)) },
    sofa: (k, c) => { const M = m(c, .48); k.box(0, .08, 0, 1.8, .34, .82, M); k.box(0, .42, .32, 1.8, .46, .18, M); for (const x of [-.82, .82]) k.box(x, .42, 0, .16, .2, .82, M); k.box(-.42, .42, .03, .7, .12, .6, m(c, .56)); k.box(.38, .42, .03, .7, .12, .6, m(c, .56)); k.box(.6, .54, .2, .36, .3, .1, m('X', .7)) },
    table: (k, h = .72, w = .7) => { legs(k, w - .08, w - .08, h, m('F', .25)); k.box(0, h, 0, w, .04, w, m('K', .45)) },
    high: k => { k.lathe(0, 0, [[0, 0], [.24, 0], [.24, .03], [.03, .05], [.03, 1.04], [.32, 1.04], [.32, 1.08], [0, 1.08]], m('F', .32), 22) },
    glass: (k, x, y, z, c = 'X') => k.lathe(x, z, [[0, y], [.03, y], [.032, y + .11], [0, y + .11]], m(c, .9, .35), 10),
    bottle: (k, x, y, z, c = 'T') => k.lathe(x, z, [[0, y], [.036, y], [.036, y + .2], [.013, y + .27], [.013, y + .32], [0, y + .32]], m(c, .7, .15), 10),
    bag: (k, c) => { k.box(0, 0, 0, .44, .32, .2, m(c, .45)); k.rod([-.12, .32, 0], [-.07, .44, 0], .012, m('F', .3), 4); k.rod([-.07, .44, 0], [.07, .44, 0], .012, m('F', .3), 4); k.rod([.07, .44, 0], [.12, .32, 0], .012, m('F', .3), 4) },
    suitcase: (k, c) => { k.box(0, .06, 0, .42, .64, .24, m(c, .55)); for (const x of [-.12, .12]) k.rod([x, .7, 0], [x, .9, 0], .01, m('F', .5), 4); k.box(0, .9, 0, .28, .025, .03, m('F', .4)); for (const x of [-.16, .16]) k.ball(x, .035, .09, .035, m('F', .2), 8) },
    coat: (k, c) => { const M = m(c, .42); k.quad([-.24, 1, .2], [.24, 1, .2], [.26, .5, .12], [-.26, .5, .12], M); k.quad([-.25, .51, .12], [.25, .51, .12], [.27, .53, -.18], [-.27, .53, -.18], M); k.quad([-.27, .53, -.18], [.27, .53, -.18], [.25, .1, -.24], [-.25, .1, -.24], M) },
    lamp: k => { k.disc(0, .01, 0, .16, m('F', .3)); k.rod([0, 0, 0], [0, 1.48, 0], .014, m('F', .4), 5); k.lathe(0, 0, [[.07, 1.4], [.21, 1.6], [.09, 1.6]], m('X', .9, .6), 16); k.glow(0, 1.42, 0, 1.8, .32, 'X') },
    lantern: k => { k.box(0, 0, 0, .2, .03, .2, m('F', .3)); for (const [x, z] of [[-.09, -.09], [.09, -.09], [.09, .09], [-.09, .09]]) k.rod([x, .03, z], [x, .34, z], .008, m('F', .4), 4); k.ball(0, .17, 0, .07, m('X', 1, 1), 10); k.glow(0, .2, 0, 1.4, .4, 'X'); k.box(0, .34, 0, .22, .03, .22, m('F', .3)) },
    speaker: (k, h = 1.05) => { k.box(0, 0, 0, .58, h, .5, m('F', .15)); for (const y of h > .9 ? [.3, h - .24] : [h / 2]) { k.disc(0, y, -.252, .21, m('K', .22), 'z'); k.disc(0, y, -.256, .08, m('X', .6, .3, 4), 'z') } },
    wedge: k => { k.quad([-.3, 0, -.25], [.3, 0, -.25], [.3, .42, .1], [-.3, .42, .1], m('F', .16)); k.box(0, 0, .1, .6, .42, .2, m('F', .14)) },
    crates: (k, n = 2) => { for (let i = 0; i < n; i++) { const y = i * .33; k.box(0, y, 0, .38, .31, .38, m('T', .32 + .08 * i)); for (let j = 0; j < 5; j++) k.box(-.14 + j * .07, y + .03, 0, .012, .3, .3, m('XCKT'[(i + j) % 4], .7)) } },
    plant: k => { k.lathe(0, 0, [[0, 0], [.16, 0], [.19, .34], [0, .34]], m('T', .4), 14); for (let i = 0; i < 8; i++) { const a = i * 2.4, r = .22 + (i % 3) * .07; k.rod([0, .33, 0], [S(a) * r, .78 + (i % 2) * .28, K(a) * r], .018, m('K', .7), 4) } },
    books: k => { for (let i = 0; i < 4; i++) k.box((i % 2) * .03, i * .06, 0, .26 - i * .02, .055, .19, m('XCKT'[i], .6)) },
    cable: (k, z0, z1, x) => { let p = [x, .015, z0]; for (let z = z0 + .5; z <= z1; z += .5) { const q = [x + .08 * S(z * 1.7), .015, z]; k.rod(p, q, .012, m('F', .12), 4); p = q } }
  };

  /* ---- the arrivals: what the way in goes to. y: the middle of the screen, at the height of the eye; hm: its height ---- */
  const HERO = {
    booth: (k, z, y, hm, c) => { const w = hm * 16 / 9, dz = z - 1.05, top = y + hm / 2 + .55; for (const x of [-w / 2 - .25, w / 2 + .25]) { k.rod([x, 0, z + .1], [x, top, z + .1], .035, m('F', .3), 6); k.disc(x, .01, z + .1, .26, m('F', .2)) } k.rod([-w / 2 - .25, top, z + .1], [w / 2 + .25, top, z + .1], .035, m('F', .3), 6);
      for (let i = 0; i < 4; i++) { const x = -w / 2 + (i + .5) * w / 4, q = 'XCXT'[i]; k.box(x, top - .25, z + .12, .14, .2, .16, m('F', .18)); k.ball(x, top - .19, z + .03, .05, m(q, 1, 1, i * 3), 10); k.glow(x, top - .45, z - .6, 2.2, .26, q, i * 3) }
      k.box(0, 0, dz, 1.9, .98, .7, m('F', .17)); k.quad([-.95, .18, dz - .352], [.95, .18, dz - .352], [.95, .9, dz - .352], [-.95, .9, dz - .352], m(c, .6, .45)); k.box(0, .98, dz, 1.92, .05, .74, m('K', .28));
      for (const x of [-.6, .6]) { k.disc(x, 1.035, dz, .2, m('F', .5), 'y'); k.disc(x, 1.04, dz, .13, m('T', .3, .1, 2), 'y'); k.rod([x + .16, 1.05, dz + .17], [x + .1, 1.05, dz - .08], .008, m('F', .8), 4) } k.box(0, 1.03, dz, .34, .05, .44, m('F', .34)); for (let i = 0; i < 6; i++) k.ball(-.12 + (i % 3) * .12, 1.09, dz - .1 + Math.floor(i / 3) * .18, .022, m('X', 1, 1, i), 6);
      for (const s of [-1, 1]) k.at(s * 1.35, 0, dz + .1, -s * .35, () => T.speaker(k, 1.2)); return { w, h: hm, frame: [m('F', .1), .05] } },
    cinema: (k, z, y, hm, c, at) => { const w = hm * 16 / 9, top = y + hm / 2 + .1; for (const x of [-w / 2 - .06, w / 2 + .06]) { k.rod([x, 0, z + .05], [x, top, z + .05], .025, m('F', .3), 5); for (const s of [-1, 1]) k.rod([x, 0, z + .05 + s * .4], [x, .9, z + .05], .015, m('F', .3), 4) } k.rod([-w / 2 - .06, top, z + .05], [w / 2 + .06, top, z + .05], .03, m('F', .3), 5);
      k.quad([-w / 2 - .05, y - hm / 2 - .05, z + .01], [w / 2 + .05, y - hm / 2 - .05, z + .01], [w / 2 + .05, y + hm / 2 + .05, z + .01], [-w / 2 - .05, y + hm / 2 + .05, z + .01], m('F', .85, .2));
      /* the projector stands behind you as you come in, at the side; its beam crosses the way in, and you ride through it */
      const px = 1.1, pz = at, py = 1.95; k.at(px, 0, pz, 0, () => { k.lathe(0, 0, [[0, 0], [.24, 0], [.03, .05], [.03, py - .05], [.2, py - .05], [.2, py], [0, py]], m('F', .3), 16); k.box(0, py, 0, .34, .2, .46, m('F', .2)); k.disc(0, py + .1, -.235, .07, m('X', 1, 1), 'z') }); k.glow(px, py + .1, pz - .3, 1.2, .4, 'X');
      const o = [px, py + .1, pz + .24]; for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) k.pane(o, [a[0] * w / 2, y + a[1] * hm / 2, z - .01], [b[0] * w / 2, y + b[1] * hm / 2, z - .01], o, .035, m('X', 1, 1));
      return { w, h: hm, frame: null } },
    /* a black slab standing on the floor, the screen in its face, a thin line of light at its foot: for the dark rooms of the clock (code, the micro sounds) */
    slab: (k, z, y, hm, c) => { const w = hm * 16 / 9, top = y + hm / 2 + .22; k.box(0, 0, z + .06, w + .3, top, .12, m('K', .1)); k.box(0, 0, z - .01, w + .3, .02, .02, m('X', 1, 1)); k.glow(0, .05, z - .1, 1.4, .5, 'X');
      k.quad([-w / 2 - .02, y - hm / 2 - .02, z - .002], [w / 2 + .02, y - hm / 2 - .02, z - .002], [w / 2 + .02, y + hm / 2 + .02, z - .002], [-w / 2 - .02, y + hm / 2 + .02, z - .002], m('X', .4, .5)); return { w, h: hm, frame: null } },
    /* the baggage belt: a round carousel in front, the belt's monitor behind it (the player goes there); on the belt bags from everywhere go round,
       some of them funny but kind: a double bass case, a cat carrier, a box from grandma tied with string, a surfboard, a crate of mangoes */
    belt: (k, z, y, hm, c) => { const R = 1.55, cz = z - 2.3, sc = HERO.monitor(k, z, y, hm, c); const n0 = k.words.length; k.word('BELT 3 · ALL FLIGHTS', 0, y + hm / 2 + .11, z - .045, .06, 'F', .9);
      k.lathe(0, cz, [[0, 0], [R + .25, 0], [R + .25, .38], [R + .05, .42], [0, .42]], m('F', .3), 40); const wc = k.w([0, 0, cz]), spin = k.go.turn(wc[0], wc[2], .16), on = (p, l = .6, e = 0) => m(p, l, e, -1, spin);
      k.lathe(0, cz, [[R - .45, .43], [R + .2, .43]], on('K', .45), 40); k.lathe(0, cz, [[.0, .43], [.5, .43], [.5, .9], [.0, .9]], m('F', .22), 24);
      const things = [['case', 'X'], ['suit', 'C'], ['cat', 'F'], ['suit', 'K'], ['box', 'T'], ['surf', 'X'], ['suit', 'X'], ['mango', 'C'], ['bag', 'F'], ['suit', 'C']];
      things.forEach(([w, cc], i) => { const a = i / things.length * TAU, x = Math.sin(a) * (R - .12), zz = cz + Math.cos(a) * (R - .12), yaw = a + PI / 2; k.at(x, .44, zz, yaw, () => {
        if (w === 'suit') { k.box(0, 0, 0, .5, .2, .34, on(cc, .55)); k.box(-.06, .2, 0, .14, .01, .06, on('F', .9)); k.box(.12, .2, .06, .1, .006, .08, on('CXK'[i % 3], .9, .3)) }
        else if (w === 'case') { k.box(0, 0, 0, .3, .16, 1.05, on('K', .4)); k.box(0, .02, .32, .42, .14, .34, on('K', .4)) }
        else if (w === 'cat') { k.box(0, 0, 0, .44, .32, .3, on('F', .7)); for (let j = 0; j < 4; j++) k.box(-.15 + j * .1, .05, -.152, .015, .22, .01, on('K', .2)); k.ball(0, .14, -.12, .06, on('X', .8, .6), 8) }
        else if (w === 'box') { k.box(0, 0, 0, .4, .3, .4, on('T', .7)); k.box(0, .3, 0, .41, .012, .02, on('F', .9)); k.box(0, .3, 0, .02, .012, .41, on('F', .9)) }
        else if (w === 'surf') k.box(0, 0, 0, .34, .06, 1.15, on(cc, .8, .2));
        else if (w === 'mango') { k.box(0, 0, 0, .44, .22, .3, on('T', .5)); for (let j = 0; j < 3; j++) k.ball(-.12 + j * .12, .26, 0, .07, on('C', .9, .2), 8) }
        else k.box(0, 0, 0, .46, .26, .22, on(cc, .5)) }) });
      return sc },
    tv: (k, z, y, hm, c) => { const w = hm * 16 / 9, ch = y - hm / 2 - .06; k.box(0, 0, z + .05, w + .3, ch, .45, m('F', .2)); for (const x of [-(w + .3) / 4, (w + .3) / 4]) k.box(x, .06, z - .175, (w + .3) / 2 - .06, ch - .12, .01, m('K', .3)); k.box(0, ch, z + .05, .3, .06, .2, m('F', .15));
      k.at(-w / 2 - .05, ch, z, 0, () => T.plant(k)); k.at(w / 2 - .2, ch, z + .05, 0, () => T.books(k)); k.at(0, 0, z - 2.1, PI, () => T.sofa(k, c)); return { w, h: hm, frame: [m('F', .08), .03] } },
    monitor: (k, z, y, hm, c) => { const w = hm * 16 / 9; k.rod([0, 0, z + .08], [0, y + hm / 2, z + .08], .05, m('F', .35), 8); k.disc(0, .01, z + .08, .3, m('F', .25)); k.box(0, y + hm / 2 + .04, z + .02, w + .14, .14, .1, m(c, .8, .5)); const n = k.words.length; k.word('DEPARTURES', 0, y + hm / 2 + .11, z - .04, .07, 'F', .9); if (k.words[n]) k.words[n][5] = z;
      for (const [x, q] of [[-w / 2 - .5, 'C'], [w / 2 + .45, 'K']]) k.at(x, 0, z - .3, (x < 0 ? .4 : -.3), () => T.suitcase(k, q)); return { w, h: hm, frame: [m('F', .12), .06] } },
    /* a wall of old televisions, three by two, on crates, a chair turned to it: the player spans the six faces */
    crt: (k, z, y, hm, c) => { const w = hm * 16 / 9, cw = w / 3, ch = hm / 2, b = y - hm / 2 - .06; k.box(0, 0, z + .3, w + .3, b, .62, m('F', .25)); for (let i = 0; i < 3; i++) k.box(-w / 3 + i * cw, 0, z + .3, cw - .04, .02, .6, m('K', .3));
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const x = -w / 3 + i * cw, yy = b + j * (ch + .06); k.box(x, yy, z + .28, cw + .05, ch + .06, .5 + .06 * ((i + j) % 2), m('F', .18 + .05 * ((i * 2 + j) % 3))); k.box(x + cw * .36, yy + .04, z + .02, .05, .02, .02, m('X', 1, 1, (i + j * 3) % 16)) }
      k.at(.3, 0, z - 1.5, PI + .2, () => T.chair(k, 'K')); return { w, h: hm, frame: null } }
  };
  /* which rooms have an arrival, and which kind, and how high its screen is */
  const ARRIVE = [[/^club\/(mirror|flat|jacks|silvercity|dungeon|laundry|hangar|sub|press|wire|lens|echo|kiosk)$/, 'booth', 1.3], [/^clock\/(film|archive)$/, 'cinema', 1.5], [/^clock\/(terminal|micro)$/, 'slab', 1.1], [/^taste\/(soul|velvet|midnight|lofi|loft|turntable|nightcar|glass|aurora|sugar)$/, 'tv', 1.0],
    [/^fresh\/gate-d$/, 'belt', 1.4], [/^fresh\/(gate-[abc]|transit|layover|cabin|window|customs)$/, 'monitor', .78], [/^cellar\/(tape|control|relay|fuse|nightshift|shaft|bench)$/, 'crt', .95]];
  const SIZE = { booth: [3.3, 1.6], cinema: [3.4, .9], slab: [2.4, .5], tv: [2.4, 2.8], monitor: [1.8, .8], belt: [3.7, 4.9], crt: [2.0, 2.2] };   /* [width, depth] that the arrival needs */

  /* ---- what the way in passes, what lines its floor, and the corners of life round the deep point ---- */
  const PASS = { club: 'wedge', global: 'crates', clock: 'books', cellar: 'chair', tube: 'lantern', fresh: 'suitcase', taste: 'crates' };
  const LINE = { club: ['C', .06], fresh: ['X', .05], taste: ['X', .05], global: ['X', .04] };
  const NOOK = {
    club: [k => { T.high(k); T.glass(k, -.1, 1.08, .05); T.glass(k, .09, 1.08, -.06, 'C'); T.bottle(k, .02, 1.08, .12) }, k => { k.box(0, 0, 0, 1.4, .42, .42, m('F', .2)); k.at(-.3, .42, 0, .2, () => T.bag(k, 'K')); k.at(.35, .42, -.05, 0, () => T.coat(k, 'C')) }],
    global: [k => { T.table(k, .5, .6); T.glass(k, -.12, .5, .1, 'C'); T.glass(k, .1, .5, -.08); k.at(-.55, 0, .1, .5, () => T.crates(k, 1)) }, k => { T.speaker(k, 1.3); k.at(.6, 0, -.1, -.2, () => T.speaker(k, .8)) }],
    clock: [k => { T.armchair(k, 'C'); k.at(.7, 0, .15, 0, () => T.lamp(k)); k.at(-.6, 0, -.1, .3, () => T.books(k)) }, k => { T.table(k); k.at(.05, .72, 0, .3, () => T.books(k)); for (const s of [-1, 1]) k.at(s * .55, 0, .05, -s * PI / 2, () => T.chair(k, 'K')) }],
    cellar: [k => { T.speaker(k, .8); k.at(.5, 0, .1, -.6, () => T.crates(k, 1)); T.cable(k, -1.6, 0, .2) }, k => { T.chair(k, 'F'); k.at(.05, .5, .1, .2, () => T.coat(k, 'K')) }],
    tube: [k => { T.chair(k, 'X'); k.at(.6, 0, -.1, 0, () => T.lantern(k)); k.at(-.45, 0, .05, .4, () => T.bag(k, 'C')) }],
    fresh: [k => { for (let i = 0; i < 3; i++) k.at(-.55 + i * .55, 0, 0, 0, () => T.chair(k, 'K')); k.at(.8, 0, -.2, .3, () => T.suitcase(k, 'C')); k.at(-.1, .5, .02, .3, () => T.coat(k, 'X')) }, k => { T.table(k, .74, .6); T.glass(k, .1, .74, 0, 'F'); k.at(-.55, 0, 0, .9, () => T.bag(k, 'K')) }],
    taste: [k => { T.armchair(k, 'K'); k.at(-.7, 0, .1, .2, () => T.crates(k, 2)) }, k => { T.table(k, .45, .8); T.bottle(k, -.15, .45, .05, 'X'); T.glass(k, .12, .45, -.1, 'C'); k.at(.7, 0, 0, -.5, () => T.lamp(k)) }]
  };

  const OUT = {}; RS.outdoor = id => id in OUT ? OUT[id] : null;
  const TONE = { 'club/silvercity': [3, 2] }, SCREENS = {}, SKIP = /^fresh\/(layover|transit)$/;   /* the layover has its own departures board at the end, the transit an escalator over the arrival: nothing goes there */
  /* screens the rooms already have (rrsites_clock.js): middle, width, height of the 16:9 part of them */
  const OWN = { 'clock/film': { c: [0, 4.35, 25.79], w: 9.4, h: 5.29 }, 'clock/terminal': { c: [0, 1.43, 9.22], w: 1.36, h: .77 } };
  function props(k, key, seam, bx, o) {
    if (o) OUT[key] = !!(o.sky || o.moon || o.open);   /* open to the sky: sky.js shows sun, moon and weather there */
    if (!bx || !k || typeof k.box !== 'function') return; const st = key.split('/')[0]; if (!PASS[st]) return;
    /* Silvercity is a tower of glass and silver: the red of Union Sq in its lit windows flooded the picture (Anton, 26.12), so they shine silver */
    const tone = TONE[key]; if (tone) for (const F of [k.f, k.air]) for (let i = 6; i < F.length; i += N) if (F[i] === tone[0]) F[i] = tone[1];
    let h = hash(key); const R = () => (h = h * 48271 % 2147483647) / 2147483647, fl = window.RRFolk && RRFolk.FLOOR && RRFolk.FLOOR[key];
    const floor = (x, z) => !fl || fl.some(f => x >= f[0] && x <= f[1] && z >= f[2] && z <= f[3]), inside = (x, z, hw, hd) => Math.abs(x) + hw < bx.x - .2 && z - hd > seam + .5 && z + hd < bx.b - .2;
    const put = (x, z, hw, hd, hgt, yaw, f) => { if (!inside(x, z, hw, hd) || !floor(x - hw, z) || !floor(x + hw, z) || !free(k, x, z, hw, hd, .03, hgt)) return false; const g = level(k, x, z, hw, hd); if (g == null) return false; k.at(x, g, z, yaw, f); return true };
    /* the ride, in the measures cruise.js uses */
    const r = hold(bx.x * .34, 1, 3), z0 = seam + 1.3, deep = hold(Math.min(bx.b - r - 1.6, bx.mid + 1), z0 + 4, z0 + 19), eye = (o && o.cam && o.cam.y) || 1.6, c = 'XCK'[hash(key) % 3];
    const f = Math.min(innerWidth * .62, innerHeight * 1.15) || 800;
    /* 2. the arrival first: it is what the shot is for */
    const A = ARRIVE.find(a => a[0].test(key)); let hero = null; const own = OWN[key];
    /* a room that was drawn with a screen of its own (the cinema, the terminal) keeps it: the player goes onto that, nothing is put in front of it */
    if (own && own.c[2] > deep + 1.2) { SCREENS[key] = { c: own.c.slice(), w: own.w, h: own.h, deep, kind: 'own' }; hero = { z: own.c[2] } }
    else if (A && bx.x > 2.2) { const [, kind, hm0] = A, [W, Dp] = SIZE[kind], hm = kind === 'cinema' ? Math.min(hm0, (bx.x * 2 - .8) * 9 / 16) : hm0, want = hm * f / 300, back = bx.b - .4 - deep - Dp / 2, D = hold(Math.max(want, Dp / 2 + Math.sqrt(Math.max(0, (r + .5) ** 2 - Math.max(0, r - W / 2) ** 2))), 1.6, back), ok = z => floor(0, z) && free(k, 0, z - Dp / 2 + .2, W / 2, Dp / 2, .03, eye + hm / 2 + .6);
      /* where something already stands there (rows of seats, a bar), it goes further back, as far as the room allows */
      let z = deep + D; while (z < deep + back && !ok(z)) z += .4;
      /* it is only an arrival if the camera, stopped at the deep point, sees it whole and not from too close */
      const yc = kind === 'cinema' ? Math.max(eye, .95 + hm / 2) : eye, sw = (kind === 'crt' ? hm * 16 / 9 : hm * 16 / 9) / 2, from = [0, eye, deep + .35], fine = z - deep - .35 >= Math.max(2.6, hm * f / 420) && seen(k, from, [0, yc, z - .05]) && [[-sw, -hm / 2], [sw, -hm / 2], [sw, hm / 2], [-sw, hm / 2]].filter(([x, y]) => seen(k, from, [x * .9, yc + y * .9, z - .05])).length >= 3;   /* a hoop or a beam across one corner frames it; more hides it */
      if (back > 1.4 && W / 2 < bx.x - .2 && z <= deep + back && ok(z) && fine && !SKIP.test(key)) {
        const y = kind === 'cinema' ? Math.max(eye, .95 + hm / 2) : eye, lv = level(k, 0, z, W / 2, Dp / 2), g = lv || 0, c0 = [k.f.length, k.air.length, k.l.length], g0 = k.glows.length, w0 = k.words.length; let sc = null; if (lv != null) k.at(0, g, 0, 0, () => { sc = HERO[kind](k, z, y - g, hm, c, z0 + .6) }); if (sc) { hero = { z };
        if (sc.frame) { const [M, t] = sc.frame; k.box(0, y - sc.h / 2 - t, z + .03, sc.w + 2 * t, sc.h + 2 * t, .06, M) } k.quad([-sc.w / 2, y - sc.h / 2, z - .005], [sc.w / 2, y - sc.h / 2, z - .005], [sc.w / 2, y + sc.h / 2, z - .005], [-sc.w / 2, y + sc.h / 2, z - .005], m('K', .04, .15));
        SCREENS[key] = { c: [0, y, z - .006], w: sc.w, h: sc.h, deep, kind };
        /* v32: where the screen sits, so that it can go out of the picture with the player when something outside the game (a blocker) takes the YouTube frame away (Anton, 26.12) */
        k.cut = [c0.map(n => n / N), [k.f.length, k.air.length, k.l.length].map(n => n / N)]; k.hb = new Set(k.glows.slice(g0).concat(k.words.slice(w0)));
        if (kind === 'belt' && o) { const cz = z - 2.3; o.men = (o.men || []).concat([['amma', 'wait2', -2.2, cz - .3, .9], ['lin', 'look', 2.1, cz + .2, -1.2], ['kwame', 'wait2', -1.4, cz - 2, .4], ['teo', 'nod', 1.6, cz - 1.8, -.5]]) } } } }
    /* 1. the way in: one thing the camera passes close by, low, at the edge of the frame; and lights on the floor to where it goes */
    const side = h % 2 ? 1 : -1, pz = z0 + 1.6 + R() * 1.2, p = PASS[st];
    put(side * (.95 + .2 * R()), pz, .32, .3, 1.2, side * (.4 + .3 * R()), () => { if (p === 'chair') T.chair(k, 'F'); else if (p === 'crates') T.crates(k, 2); else if (p === 'books') { T.table(k, .5, .5); k.at(0, .5, 0, .4, () => T.books(k)) } else T[p](k, 'K') });
    const L = tone ? ['X', LINE[st] ? LINE[st][1] : .05] : LINE[st]; if (L && (!fl || fl.length === 1)) { const end = hero ? hero.z - 1.4 : deep, x = Math.min(r * .75, bx.x - .6); for (const s of [-1, 1]) for (let z = z0 + .8; z < end; z += 1.15) if (floor(s * x, z) && inside(s * x, z, .06, .06) && free(k, s * x, z, .06, .06, .03, .2)) { const b = st === 'club' ? Math.floor(z) % 16 : -1; const g = under(k, s * x, z); k.box(s * x, g, z, .1, .025, .1, m(L[0], 1, 1, b)); k.glow(s * x, g + .05, z, .7, L[1] * 4, L[0], b) } }
    /* 3. the turn: corners of life round the deep point, at the sides, never on the way back to the door or in front of the arrival */
    /* the turn round the deep point (cruise.js lobe) is a circle of radius r beside the path, to one side or the other, the camera looking along it:
       a quarter in, it stands at (±r, deep + r) and looks out to the side wall; three quarters in, at (±r, deep − r), looking across the path.
       So a corner stands where each of those looks fall, about 5 m from the camera (nearer, its foot falls out of the frame), facing it; in a narrow room the camera only swings,
       so two corners stand at the sides of the deep point, facing the middle */
    const nooks = NOOK[st] || []; let n = 0; const spots = bx.x < 9 ? [[1, deep + .4, -PI / 2], [-1, deep - .3, PI / 2]].map(([s2, z, yaw]) => [s2 * Math.min(r * .95 + 1.4, bx.x - 1), z, yaw])
      : [[r + 5, deep + r, -PI / 2], [-r - 5, deep + r, PI / 2], [r - 5, deep - r, PI / 2], [5 - r, deep - r, -PI / 2]].map(([x, z, yaw]) => [hold(x, -bx.x + 1, bx.x - 1), z, yaw]);
    for (const [x, z, yaw] of spots) { if (n >= nooks.length * 2) break; if (hero && z > hero.z - 2.2 && Math.abs(x) < 2.4) continue;
      const build = nooks[(n + h) % nooks.length]; if (put(x, z, .75, .55, 1.6, yaw, () => build(k))) n++ }
  }
  const before = RS.around; RS.around = function (k, key, z, box, o) { if (before) before.apply(this, arguments); try { props(k, key, z, box, o) } catch (e) { } };
  RS.props = { T, HERO, ARRIVE }; RS.screens = SCREENS;
})();
