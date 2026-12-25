/* rooms.js — six places that had only a flat picture, drawn all the way round so that the camera can fly through them.
   Same kit and same drawing as rrsites_*.js of the app; only the game loads this file. */
(function (G) {
  'use strict';
  const RS = G.RRSites, { S, K, PI, TAU, m, go, mix, A } = RS.tools;
  /* the flat picture of the same name steps aside; without WebGL it stays */
  const add = (id, o) => { if (!RS.able()) return; delete G.RRStops.PLACE[id]; RS.add(id, Object.assign({}, RS.PLACE[id], o)) };

  /* the cooling tower: a shell open to the sky, steam going up the middle, water on the floor and one walk across it */
  add('cellar/cooling', { ink: ['#6b7076', '#8c7a68', '#dfe9ec'], in: k => {
    const R = y => 15 * Math.sqrt(.34 + Math.pow((y - 26) / 26, 2) * .66), C = 14;
    k.surf((u, v) => { const a = u * TAU, y = 3 + v * 37, r = R(y); return [S(a) * r, y, C + K(a) * r] }, 48, 18, (u, v, i, j) => m('T', .32 + .3 * v + (i % 2) * .07));
    for (let j = 0; j < 9; j++) k.hoop(0, 3 + j * 4.4, C, R(3 + j * 4.4) - .06, .55 - j * .04, j, 'X');
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, b = a + TAU / 48, r = R(3), q = r + 1.4; for (const e of [b, a - TAU / 48]) k.rod([S(a) * r, 3.1, C + K(a) * r], [S(e) * q, -.4, C + K(e) * q], .16, m('K', .75)); if (i % 2) k.glow(S(b) * q, .5, C + K(b) * q, 1.3, .3, i % 6 === 1 ? 'C' : 'X', i % 16) }
    k.water(-15, 15, -1, 29, -.3, .05, m('K', .4), 34);
    k.box(0, -.14, C, 2.4, .14, 31, m('F', .3)); for (const s of [-1.2, 1.2]) { k.rod([s, 1, -1], [s, 1, 29], .03, m('X', .8), 5); for (let z = -1; z < 30; z += 2) k.rod([s, 0, z], [s, 1, z], .025, m('X', .6), 4) }
    k.lathe(0, C, [[4.4, -.3], [4.4, .1], [4, .1], [4, -.1]], m('K', .7), 40); k.disc(0, .02, C, 4, m('T', .4)); k.hoop(0, .1, C, 4.2, 1, 0, 'C');
    k.beam([0, 0, C], 3.4, [0, 38, C], 8.4, .07, m('X', 1, 1)); k.beam([0, 0, C], 1.4, [0, 38, C], 5, .06, m('C', 1, 1));
    for (let i = 0; i < 120; i++) { const a = k.rnd() * TAU, r = 3.4 * Math.sqrt(k.rnd()); k.box(S(a) * r, 0, C + K(a) * r, .014, .5, .014, A(m('X', 1, 1, i % 16), go.rise(30, 2 + 3 * k.rnd()))) }
    return { wide: 14, cam: { z: 0, y: 1.6, pitch: .1 }, to: { z: 5, y: 1.9 }, light: [0, 2.6, C, 1.5], light2: [0, 34, C, 1.6], range: 13, amb: .13, fog: .009, sky: [[0, 'T', .5], [1, 'X', .5]], beat: .6, men: [['kwame', 'proud', -2.4, C - 1.4, 1.2, .02, 1.85], ['nana', 'dance2', 2.2, C + 1.6, -2.2, .02, 1.7], ['jonas', 'look', 0, 24, PI, 0, 1.8], ['mei', 'talk', .5, 8.6, .4, 0, 1.68]] };
  } });

  /* the cable tunnel: ribs, cables on brackets, a drum that turns, and an open car that runs through all of it */
  add('cellar/cable', { ink: ['#5c5a58', '#7c5a3e', '#ffd9a0'], in: k => {
    const P = k.arch(3.6, 1.7, 3.2, 22); k.pull(P, -3, 46, m('T', .42), 26); k.box(0, -.12, 21, 7.2, .12, 49, m('T', .28));
    for (let i = 0; i < 16; i++) { const z = -2 + i * 3; k.pipe(P.map(p => [p[0] * .985, p[1] * .985, z]), .11, m('K', .6), 5); k.lamp((i % 2 ? 1 : -1) * 2.6, 3.9, z + 1.5, .1, i % 4 ? 'X' : 'C', i % 16, 11) }
    for (const s of [-1, 1]) for (let j = 0; j < 5; j++) { const L = []; for (let i = 0; i <= 96; i++) L.push([s * (3.32 - .05 * j), 1 + j * .34 + .09 * Math.pow(S(i / 96 * 16 * PI), 2) * -1, -3 + i * .51]); k.pipe(L, .055 + (j % 2) * .03, m(j === 2 ? 'C' : j % 2 ? 'K' : 'X', .75, .2, j * 3), 5) }
    for (const s of [-.75, .75]) k.rod([s, .06, -3], [s, .06, 46], .045, m('X', .9), 5); for (let z = -3; z < 46; z += 1.1) k.box(0, 0, z, 2.1, .06, .26, m('K', .5));
    for (const z of [9, 22, 35]) { const x = z === 22 ? 2.3 : -2.3; for (const s of [-.42, .42]) { k.ring(x + s, 1.15, z, 1.05, .07, A(m('K', .85), [0, 0, 0, 0]), 'x', 30, 5); k.disc(x + s, 1.15, z, 1.02, m('K', .55), 'x') } for (let i = 0; i < 9; i++) k.ring(x - .34 + i * .085, 1.15, z, .74, .05, m('C', .5 + .06 * (i % 3)), 'x', 24, 4); k.rod([x - .7, 1.15, z], [x + .7, 1.15, z], .07, m('F', .8)); k.glow(x, 1.2, z, 1.7, .25, 'X', z % 16) }
    /* the car: three of them on the way, one after another */
    for (let i = 0; i < 3; i++) { const a = go.run(96, i * 32, 3.2); k.box(0, .2, -3, 1.8, .2, 3, A(m('K', .9), a)); k.box(0, .4, -4.3, 1.7, .6, .1, A(m('C', .9), a)); k.box(0, .4, -2.6, 1.1, .7, 1, A(m('T', .8), a)); k.box(0, .62, -1.46, .5, .22, .06, A(m('X', 1, 1, 0), a)) }
    k.disc(0, 2.3, 45.6, 2.9, m('X', .9, 1, 0), 'z'); k.glow(0, 2.3, 45, 4, .5, 'X', 0);
    return { cam: { z: 0, y: 1.65 }, to: { z: 5 }, light: [0, 3.6, 9, 1.1], light2: [0, 2.4, 36, 1.4], range: 7, amb: .13, fog: .022, beat: .5, men: [['bo', 'walk', 1.5, 20, PI], ['gil', 'phone', -1.6, 12.5, 1.2, 0, 1.82], ['ines', 'hurry', -1.5, 30, PI], ['oskar', 'smoke', 1.9, 16.4, -1.2, 0, 1.8]] };
  } });

  /* the boathouse: wooden trusses, boats in slings, the lake looks in through the open gate */
  add('tube/boathouse', { ink: ['#7a5f48', '#4f6470', '#ffe0ae'], in: k => {
    const W = 5.6, z1 = 24; for (const s of [-W, W]) for (let i = 0; i < 27; i++) k.quad([s, 0, -3 + i], [s, 0, -2.04 + i], [s, 3.4, -2.04 + i], [s, 3.4, -3 + i], m('T', .42 + .16 * k.rnd()));
    for (const s of [-1, 1]) k.surf((u, v) => [s * W * (1 - v), 3.4 + v * 2.9, mix(-3, z1, u)], 27, 6, (u, v, i) => m('T', .3 + (i % 2) * .08)); for (let i = 0; i < 9; i++) { const z = -2.6 + i * 3.3; k.box(0, 3.3, z, W * 2, .24, .22, m('T', .8)); for (const s of [-1, 1]) { k.rod([s * W, 3.4, z], [0, 6.2, z], .12, m('T', .8), 4); k.rod([s * 2.2, 3.4, z], [0, 5.1, z], .08, m('T', .7), 4); k.box(s * (W - .1), 0, z, .24, 3.4, .24, m('T', .7)) } }
    for (const s of [-1, 1]) { k.box(s * 3.9, -.1, 10.5, 3.3, .16, 27, m('T', .55)); for (let z = -2; z < z1; z += .5) k.line([[s * 2.3, .07, z], [s * 5.5, .07, z]], .14) } k.box(0, -.1, -1.4, 5, .16, 3.4, m('T', .55)); k.water(-2.3, 2.3, .3, z1, -.4, .05, m('K', .5), 26); k.water(-90, 90, z1, 130, -.45, .12, m('K', .6), 40);
    const boat = (x, y, z, r, L, q, a) => k.at(x, y, z, r, () => { const Z = a ? A(m(q, .85, .12), a) : m(q, .85, .12); k.surf((u, v) => { const w = .52 * Math.pow(Math.max(0, S(u * PI)), .6), t = (v - .5) * 2; return [t * w, .42 * Math.pow(Math.abs(t), 2.2) + .22 * Math.pow(Math.abs(u - .5) * 2, 3), mix(-L, L, u)] }, 16, 8, Z); for (const u of [-.4, .15, .55]) k.box(0, .28, u * L, .84, .05, .26, m('X', .8)) });
    boat(-3.2, 2.45, 8, 0, 2.5, 'X'); boat(3.3, 2.5, 12, 0, 2.7, 'C'); boat(-3.4, 2.4, 17, 0, 2.6, 'K'); boat(.9, -.42, 7, .05, 2.4, 'C', go.level ? go.water(.05) : 0); boat(-.9, -.42, 14.5, -.08, 2.5, 'X', go.water(.05)); boat(5, -.45, 40, 1.1, 3, 'X', go.water(.12));
    for (const [x, z] of [[-3.2, 8], [3.3, 12], [-3.4, 17]]) for (const e of [-1.4, 1.4]) for (const s of [-.5, .5]) k.rod([x + s, 2.85, z + e], [x, 3.6, z + e], .02, m('F', .6), 4);
    for (let i = 0; i < 7; i++) k.rod([5.35, .1, 3 + i * .34], [5.45, 3, 3.1 + i * .34], .035, m(i % 2 ? 'X' : 'K', .8), 5); const a = go.sway(3.4, .05, 1); k.rod([0, 3.3, 10], [0, 2.75, 10], .015, A(m('F', .5), a)); k.ball(0, 2.62, 10, .16, A(m('X', 1, 1, 0), a), 12); k.glow(0, 2.62, 10, 2.8, .5, 'X', 0);
    for (let j = 0; j < 2; j++) k.surf((u, v) => { const x = mix(-110, 110, u); return [x, -1 + v * (8 + j * 9) * (.5 + .3 * S(x * .05 + j) + .2 * S(x * .12 + j * 3)), 100 + j * 24] }, 50, 1, m('T', .5 + j * .2));
    return { wide: 5.6, cam: { z: 0, y: 1.65 }, to: { z: 5 }, light: [0, 2.7, 10, 1.4], light2: [6, 16, 48, 1.4], range: 9, amb: .15, fog: .007, sky: [[0, 'K', .2], [.7, 'K', .6], [1, 'X', .9]], moon: [4, 9, 118, 4, 'X'], men: [['otto', 'sweep', -3.8, 6.2, 1.2, .06, 1.75], ['mira', 'sit', 2.7, 9, -1.5, .06, 1.7, { pin: 'seat' }], ['sol', 'stroll', 3.9, 17, 0, .06, 1.72, { v: .5 }], ['jonas', 'look', -3, 21.5, .3, .06, 1.8]] };
  } });

  /* the fog station: a tower on the shore, its light goes round, rings of sound leave the horn */
  add('tube/fog', { ink: ['#7d8b92', '#5d6468', '#f2f1e4'], in: k => {
    k.floor(m('K', .5), 60, 22, 0, 6); k.water(-90, 90, 17, 130, .03, .1, m('T', .5), 44); const X = 1.6, Z = 22;
    k.lathe(X, Z, [[4.6, -.5], [4.2, .9], [2.4, .9], [2, 6], [1.55, 11.4], [2.3, 11.6], [2.3, 11.9], [1.2, 11.9]], m('X', .8), 30); for (const y of [3.4, 7, 10]) k.lathe(X, Z, [[2.28 - y * .06, y], [2.22 - y * .06, y + 1.1]], m('C', .85), 30); k.lathe(X, Z, [[1.2, 11.9], [1.2, 13.7]], Object.assign(m('X', 1, 1), { l: 1 }), 16); k.lathe(X, Z, [[1.7, 13.7], [1, 14.7], [.03, 15.2]], m('K', .8), 20); k.hoop(X, 12.8, Z, 2.3, .9, 0, 'F'); k.glow(X, 12.8, Z - 1.2, 5, .8, 'X', 0);
    const t = go.turn(X, Z, .45); for (const s of [-1, 1]) k.surf((u, v) => { const a = u * TAU, r = mix(.4, 5.4, v); return [X + s * mix(1, 60, v), 12.8 + S(a) * r - v * 3, Z + K(a) * r] }, 16, 1, Object.assign(m('X', 1, 1), { l: .2, a: t }), k.air);
    k.pipe([[X - 1.8, 4.6, Z - 1.4], [X - 2.6, 4.7, Z - 3]], .35, m('K', .7), 10); k.surf((u, v) => { const a = u * TAU, r = .35 + v * v * 1.1; return [X - 2.6 + S(a) * r, 4.7 + K(a) * r, Z - 3 - v * 1.7] }, 22, 5, m('C', .8, .2)); for (let i = 0; i < 10; i++) k.hoop(X - 2.6, 4.7, Z - 5 - i * 1.5, 1.5 + i * .55, .6 - i * .05, i, 'X', 'z');
    for (let i = 0; i < 46; i++) { const a = k.rnd() * TAU, r = 7 + 22 * k.rnd(), x = S(a) * r, z = 6 + K(a) * r * .5; if (Math.abs(x) > 3.4) k.lathe(x, z, [[.7 * k.rnd() + .3, 0], [.5, .3 + .3 * k.rnd()], [.02, .5 + .4 * k.rnd()]], m('K', .5 + .3 * k.rnd()), 7) }
    for (let i = 0; i < 26; i++) k.box((k.rnd() > .5 ? 1 : -1) * (4 + 14 * k.rnd()), .6 + 3 * k.rnd(), 2 + 22 * k.rnd(), 5 + 5 * k.rnd(), .02, .02, A(m('F', .5, 1, i % 16), go.pass(60, i * 5, 1.4 + k.rnd()))); for (let i = 0; i < 7; i++) { k.rod([-2.6, 0, 2 + i * 2.6], [-2.6, 1.1, 2 + i * 2.6], .05, m('F', .5)); if (i) k.line([[-2.6, 1, -.6 + i * 2.6], [-2.6, .86, .7 + i * 2.6], [-2.6, 1, 2 + i * 2.6]], .5) }
    k.at(-9, .1, 20, .6, () => k.surf((u, v) => [(v - .5) * 2.4 * Math.pow(Math.max(0, S(u * PI)), .6), Math.pow(Math.abs(v - .5) * 2, 2) * .9, mix(-3, 3, u)], 14, 6, A(m('C', .7), go.water(.1))));
    return { cam: { z: -1, y: 1.65, pitch: .06 }, to: { z: 5 }, light: [X, 12.8, Z - 3, 1.7], light2: [-10, 9, 0, .8], range: 20, amb: .28, fog: .038, sky: [[0, 'T', .45], [1, 'X', .5]], moon: [-16, 14, 90, 4, 'X'], men: [['ade', 'wait2', -1.2, 8.8, .5, 0, 1.82], ['amma', 'stroll', 1.6, 12, 2.6, 0, 1.7, { v: .5 }], ['hugo', 'phone', -3.4, 14.5, -.4, 0, 1.8], ['fay', 'walk', 4.6, 7, -1.2, 0, 1.7]] };
  } });

  /* the weir: concrete steps, sheets of water that fall into them, a footbridge over the edge */
  add('tube/weir', { ink: ['#7b8388', '#4a5a66', '#dcecf4'], in: k => {
    k.water(-34, 34, 8, 20, -.35, .09, m('K', .6), 26); k.box(0, -.7, 2.4, 68, .7, 11.4, m('T', .55)); for (let i = 0; i < 3; i++) k.box(0, -.5, 20 + i * 2.4, 68, 2 + i * 1.8, 2.5, m('T', .5 + .1 * i));
    for (let i = -8; i < 8; i++) { const x = i * 3.9 + 1.95; k.box(x + 1.95, -.4, 24.4, .7, 8.6, 6, m('T', .72)); for (let j = 0; j < 3; j++) { const z = 18.7 + j * 2.4, y0 = j ? -.5 + 2 + (j - 1) * 1.8 : -.3, y1 = 1.5 + j * 1.8; k.surf((u, v) => [x - 1.6 + 3.2 * u, mix(y0, y1, v), z - .06 - .3 * (1 - v)], 7, 4, Object.assign(m('X', .85, .6, (i + 8 + j * 5) % 16), { e: .5 })) } for (let q = 0; q < 12; q++) k.box(x - 1.5 + 3 * k.rnd(), 0, 18.2 + 1.4 * k.rnd(), .03, .7, .03, A(m('X', 1, 1, q), go.rise(6, -5 - 3 * k.rnd()))); k.glow(x, .1, 18, 1.5, .2, 'X', (i + 8) % 16) }
    k.box(0, 8.2, 23.4, 68, .25, 2.2, m('K', .8)); for (const z of [22.4, 24.4]) { k.rod([-34, 9.4, z], [34, 9.4, z], .05, m('F', .8), 5); for (let x = -34; x <= 34; x += 2) k.rod([x, 8.4, z], [x, 9.4, z], .035, m('F', .6), 4) } for (let i = -4; i <= 4; i++) k.lamp(i * 7.8, 9.9, 23.4, .16, i % 3 ? 'X' : 'C', i + 4, 14);
    for (const [x, z, w, h] of [[-6, 4.5, 3, .55], [5.4, 6, 3.6, .55], [-9, 1, 1.4, 2.6], [9.6, 2, 1.4, 3.4]]) { k.box(x, 0, z, w, h, 1.2, m('T', .8)); k.edge(x, 0, z, w, h, 1.2, .4) } for (let x = -26; x <= 26; x += 3.2) for (let z = -2; z < 8; z += 3.2) k.line([[x, .015, z], [x + 3.2, .015, z]], .12); k.box(-4.5, 0, 7.9, 16, .12, .16, m('C', .9, .4, 2)); k.box(12, 0, 7.9, 12, .12, .16, m('C', .9, .4, 6));
    k.rod([3, 0, 1.6], [3, 4.4, 1.6], .07, m('K', .8)); k.rod([3, 4.4, 1.6], [2.2, 4.6, 1.6], .05, m('K', .8)); k.lamp(2.2, 4.5, 1.6, .16, 'X', 1, 9);
    return { cam: { z: -1, y: 1.7, pitch: .05 }, to: { z: 3.4 }, light: [2.2, 4.4, 2, 1.1], light2: [0, 12, 14, 1.7], range: 17, amb: .16, fog: .01, sky: [[0, 'K', .18], [1, 'X', .55]], moon: [-20, 26, 120, 6, 'X'], beat: .4, men: [['jonas', 'smoke', -4.6, 6.2, .5, 0, 1.82], ['yuki', 'russian', 1.3, 6.1, -.6, 0, 1.66], ['vic', 'sit', 5, 5.6, -.4, .1, 1.8, { pin: 'seat' }], ['lin', 'hurry', -7, 3, 1.5, 0, 1.7], ['ade', 'walk', 9, 23.4, -1.57, 8.45, 1.8]] };
  } });

  /* the lido at night: lanes that bend, a tower of three boards, cabins all the same */
  add('tube/lido', { ink: ['#5e8a96', '#b9a58c', '#f4f0dc'], in: k => {
    const wavy = (z, q) => .16 * S(z * 1.1 + q) + .12 * S(z * .5 + q * .7); k.box(-8.6, -.3, 11, 9.4, .3, 34, m('K', .6)); k.box(8.6, -.3, 11, 9.4, .3, 34, m('K', .6)); k.box(0, -.3, -2.4, 8, .3, 7.2, m('K', .6)); k.box(0, -.3, 25.6, 8, .3, 5, m('K', .6));
    k.water(-3.9, 3.9, 1.2, 23.1, -.16, .035, m('T', .75, .35), 30); for (let q = 0; q <= 10; q++) k.surf((u, v) => { const z = mix(1.3, 23, u); return [-3.7 + q * .74 + (v - .5) * .16 + wavy(z, q), -.1, z] }, 44, 1, Object.assign(m('X', .95, .7, q), { a: go.water(.035) })); for (const s of [-3.95, 3.95]) k.box(s, 0, 12.2, .22, .09, 22, m('X', .95)); k.box(0, 0, 1.1, 8.1, .09, .22, m('X', .95)); k.box(0, 0, 23.2, 8.1, .09, .22, m('X', .95));
    for (let x = -13; x <= 13; x++) if (Math.abs(x) > 4) k.line([[x, .01, -5], [x, .01, 27]], .13); for (let z = -5; z <= 27; z++) for (const s of [-1, 1]) k.line([[s * 4.1, .01, z], [s * 13, .01, z]], .13); for (let i = 0; i < 12; i++) k.glow((i % 2 ? 1 : -1) * 3.7, -.2, 2.6 + i * 1.7, 1.5, .28, i % 5 ? 'X' : 'C', i);
    for (let i = 0; i < 15; i++) for (const s of [-1, 1]) { const z = -4 + i * 2.05; k.box(s * 11.4, 0, z, 2, 2.6, 1.9, m('T', .5 + .16 * (i % 2))); k.quad([s * 10.38, .1, z - .5], [s * 10.38, .1, z + .5], [s * 10.38, 2.1, z + .5], [s * 10.38, 2.1, z - .5], (i * 3 + (s > 0 ? 1 : 0)) % 4 ? m('X', .7) : m('C', 1, .8, i)); k.box(s * 10.9, 2.6, z, 3.1, .1, 2.06, m('X', .75)) }
    for (const x of [-.6, .6]) k.rod([x, 0, 25.6], [x, 6.8, 25.6], .08, m('X', .9), 8); for (const y of [2, 4, 6]) { k.box(0, y, 24.4, 1.5, .1, 3, m(y === 4 ? 'C' : 'X', .9)); for (const s of [-.72, .72]) k.rod([s, y + .8, 25.8], [s, y + .8, 23.8], .025, m('F', .7), 4) } for (let y = .3; y < 6; y += .32) k.rod([-.6, y, 25.65], [.6, y, 25.65], .025, m('F', .7), 4);
    for (const [x, z] of [[-6.4, 6], [6.5, 9], [-6.6, 15.5], [6.3, 19]]) { k.rod([x, 0, z], [x, 2.6, z], .035, m('F', .7), 6); k.lathe(x, z, [[1.5, 2.15], [.8, 2.55], [.02, 2.75]], m((z | 0) % 2 ? 'C' : 'X', .9), 16, 0, TAU, .3); k.box(x + 1, .3, z, .7, .06, 1.9, m('X', .8)); k.quad([x + .65, .34, z + .9], [x + 1.35, .34, z + .9], [x + 1.35, .9, z + 1.4], [x + .65, .9, z + 1.4], m('X', .8)) }
    return { cam: { z: -1, y: 1.9 }, to: { z: 4 }, light: [0, 7, 12, 1.3], light2: [0, .4, 9, 1], range: 12, amb: .17, fog: .008, sky: [[0, 'T', .12], [1, 'T', .5]], moon: [-3, 17, 95, 7, 'X'], beat: .4, men: [['lin', 'look', 0, 23.6, PI, 6.1, 1.7], ['amma', 'salsa2', -5.1, 8.6, 1.1, 0, 1.7], ['ade', 'lambada', 5.2, 5.6, -1.2, 0, 1.8], ['ines', 'stroll', 5, 15, PI, 0, 1.7, { v: .5 }], ['otto', 'sit', -5.6, 15.4, 1.4, .1, 1.7, { pin: 'seat' }]] };
  } });
})(window);
