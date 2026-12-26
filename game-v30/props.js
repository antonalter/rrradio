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
  const RS = window.RRSites; if (!RS) return; const S = Math.sin, K = Math.cos, PI = Math.PI, m = (...a) => RS.tools.m(...a), N = 14;
  const hash = s => { let n = 7; for (const c of String(s)) n = (n * 31 + c.charCodeAt(0)) % 999983; return n }, hold = (v, a, b) => Math.max(a, Math.min(b, v));

  /* is this box of space free of the room? x, z: middle; hw, hd: half sizes; y0 … y1: height. Floors (all below 3 cm) do not count */
  function free(k, x, z, hw, hd, y0 = .03, y1 = 2) {
    for (const F of [k.f, k.air]) for (let i = 0; i + 3 * N <= F.length; i += 3 * N) {
      let a = 1e9, b = -1e9, c = 1e9, d = -1e9, e = 1e9, f = -1e9; for (let j = 0; j < 3; j++) { const o = i + j * N, X = F[o], Y = F[o + 1], Z = F[o + 2]; if (X < a) a = X; if (X > b) b = X; if (Y < c) c = Y; if (Y > d) d = Y; if (Z < e) e = Z; if (Z > f) f = Z }
      if (d < .03 || c > y1 || d < y0) continue; if (b < x - hw || a > x + hw || f < z - hd || e > z + hd) continue; return false;
    } return true;
  }
  RS.free = free;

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
    tv: (k, z, y, hm, c) => { const w = hm * 16 / 9, ch = y - hm / 2 - .06; k.box(0, 0, z + .05, w + .3, ch, .45, m('F', .2)); for (const x of [-(w + .3) / 4, (w + .3) / 4]) k.box(x, .06, z - .175, (w + .3) / 2 - .06, ch - .12, .01, m('K', .3)); k.box(0, ch, z + .05, .3, .06, .2, m('F', .15));
      k.at(-w / 2 - .05, ch, z, 0, () => T.plant(k)); k.at(w / 2 - .2, ch, z + .05, 0, () => T.books(k)); k.at(0, 0, z - 2.1, PI, () => T.sofa(k, c)); return { w, h: hm, frame: [m('F', .08), .03] } },
    monitor: (k, z, y, hm, c) => { const w = hm * 16 / 9; k.rod([0, 0, z + .08], [0, y + hm / 2, z + .08], .05, m('F', .35), 8); k.disc(0, .01, z + .08, .3, m('F', .25)); k.box(0, y + hm / 2 + .04, z + .02, w + .14, .14, .1, m(c, .8, .5)); const n = k.words.length; k.word('DEPARTURES', 0, y + hm / 2 + .11, z - .04, .07, 'F', .9); if (k.words[n]) k.words[n][5] = z;
      for (const [x, q] of [[-w / 2 - .5, 'C'], [w / 2 + .45, 'K']]) k.at(x, 0, z - .3, (x < 0 ? .4 : -.3), () => T.suitcase(k, q)); return { w, h: hm, frame: [m('F', .12), .06] } },
    crt: (k, z, y, hm, c) => { const w = hm * 4 / 3; k.at(0, 0, z + .2, .05, () => T.crates(k, 2)); k.at(-.45, 0, z + .25, -.1, () => T.crates(k, 1)); const b = y - hm / 2 - .08; k.box(0, b, z + .2, w + .22, hm + .16, .55, m('F', .2)); k.at(0, 0, z - 1.25, PI + .15, () => T.chair(k, 'K')); return { w, h: hm, frame: null } }
  };
  /* which rooms have an arrival, and which kind, and how high its screen is */
  const ARRIVE = [[/^club\/(mirror|flat|jacks|silvercity|dungeon|laundry|hangar|sub|press|wire|lens|echo|kiosk)$/, 'booth', 1.3], [/^clock\/(film|archive|terminal|micro)$/, 'cinema', 1.5], [/^taste\/(soul|velvet|midnight|lofi|loft|turntable|nightcar|glass|aurora|sugar)$/, 'tv', 1.0],
    [/^fresh\/(gate-[abcd]|transit|layover|cabin|window|customs)$/, 'monitor', .78], [/^cellar\/(tape|control|relay|fuse|nightshift|shaft|bench)$/, 'crt', .55]];
  const SIZE = { booth: [3.3, 1.6], cinema: [3.4, .9], tv: [2.4, 2.8], monitor: [1.8, .8], crt: [1.3, 1.7] };   /* [width, depth] that the arrival needs */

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

  const SCREENS = {};
  function props(k, key, seam, bx, o) {
    if (!bx || !k || typeof k.box !== 'function') return; const st = key.split('/')[0]; if (!PASS[st]) return;
    let h = hash(key); const R = () => (h = h * 48271 % 2147483647) / 2147483647, fl = window.RRFolk && RRFolk.FLOOR && RRFolk.FLOOR[key];
    const floor = (x, z) => !fl || fl.some(f => x >= f[0] && x <= f[1] && z >= f[2] && z <= f[3]), inside = (x, z, hw, hd) => Math.abs(x) + hw < bx.x - .2 && z - hd > seam + .5 && z + hd < bx.b - .2;
    const put = (x, z, hw, hd, hgt, yaw, f) => { if (!inside(x, z, hw, hd) || !floor(x - hw, z) || !floor(x + hw, z) || !free(k, x, z, hw, hd, .03, hgt)) return false; k.at(x, 0, z, yaw, f); return true };
    /* the ride, in the measures cruise.js uses */
    const r = hold(bx.x * .34, 1, 3), z0 = seam + 1.3, deep = hold(Math.min(bx.b - r - 1.6, bx.mid + 1), z0 + 4, z0 + 19), eye = (o && o.cam && o.cam.y) || 1.6, c = 'XCK'[hash(key) % 3];
    const f = Math.min(innerWidth * .62, innerHeight * 1.15) || 800;
    /* 2. the arrival first: it is what the shot is for */
    const A = ARRIVE.find(a => a[0].test(key)); let hero = null;
    if (A && bx.x > 2.2) { const [, kind, hm0] = A, [W, Dp] = SIZE[kind], hm = kind === 'cinema' ? Math.min(hm0, (bx.x * 2 - .8) * 9 / 16) : hm0, want = hm * f / 300, back = bx.b - .4 - deep - Dp / 2, D = hold(want, 1.6, back), z = deep + D;
      if (back > 1.4 && W / 2 < bx.x - .2 && floor(0, z) && free(k, 0, z - Dp / 2 + .2, W / 2, Dp / 2, .03, eye + hm / 2 + .6)) {
        const y = kind === 'cinema' ? Math.max(eye, .95 + hm / 2) : eye, sc = HERO[kind](k, z, y, hm, c, z0 + .6); hero = { z };
        if (sc.frame) { const [M, t] = sc.frame; k.box(0, y - sc.h / 2 - t, z + .03, sc.w + 2 * t, sc.h + 2 * t, .06, M) } k.quad([-sc.w / 2, y - sc.h / 2, z - .005], [sc.w / 2, y - sc.h / 2, z - .005], [sc.w / 2, y + sc.h / 2, z - .005], [-sc.w / 2, y + sc.h / 2, z - .005], m('K', .04, .15));
        SCREENS[key] = { c: [0, y, z - .006], w: sc.w, h: sc.h, deep, kind } } }
    /* 1. the way in: one thing the camera passes close by, low, at the edge of the frame; and lights on the floor to where it goes */
    const side = h % 2 ? 1 : -1, pz = z0 + 1.6 + R() * 1.2, p = PASS[st];
    put(side * (.95 + .2 * R()), pz, .32, .3, 1.2, side * (.4 + .3 * R()), () => { if (p === 'chair') T.chair(k, 'F'); else if (p === 'crates') T.crates(k, 2); else if (p === 'books') { T.table(k, .5, .5); k.at(0, .5, 0, .4, () => T.books(k)) } else T[p](k, 'K') });
    const L = LINE[st]; if (L && (!fl || fl.length === 1)) { const end = hero ? hero.z - 1.4 : deep, x = Math.min(r * .75, bx.x - .6); for (const s of [-1, 1]) for (let z = z0 + .8; z < end; z += 1.15) if (floor(s * x, z) && inside(s * x, z, .06, .06) && free(k, s * x, z, .06, .06, .03, .2)) { const b = st === 'club' ? Math.floor(z) % 16 : -1; k.box(s * x, 0, z, .1, .025, .1, m(L[0], 1, 1, b)); k.glow(s * x, .05, z, .7, L[1] * 4, L[0], b) } }
    /* 3. the turn: corners of life round the deep point, at the sides, never on the way back to the door or in front of the arrival */
    const nooks = NOOK[st] || [], ring = r + 1.7; let n = 0;
    for (const a0 of [PI / 2 + .35, -PI / 2 - .35, PI / 2 - .5, -PI / 2 + .5]) { if (n >= Math.min(2, nooks.length)) break; const a = a0 + (R() - .5) * .3, x = S(a) * ring * (bx.x > 6 ? 1.2 : 1), z = deep + K(a) * ring; if (hero && z > hero.z - 2.6 && Math.abs(x) < 2.4) continue;
      const build = nooks[(n + h) % nooks.length]; if (put(x, z, .75, .55, 1.6, Math.atan2(x, z - deep), () => build(k))) n++ }
  }
  const before = RS.around; RS.around = function (k, key, z, box, o) { if (before) before.apply(this, arguments); try { props(k, key, z, box, o) } catch (e) { } };
  RS.props = { T, HERO, ARRIVE }; RS.screens = SCREENS;
})();
