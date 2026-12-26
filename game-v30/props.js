/* props.js — v30 · 26.12.2026. Things in the rooms, and our own posters on their walls.
   Every place gets a few things of the sort its station would leave about: a DJ booth and lights where people dance, chairs, cushions and lamps
   where they read, bags, jackets and drinks where they wait, a lone chair and a speaker where it is haunted. They stand along the walls, never
   in the middle where people walk and the camera rides. On the walls hang the posters of the city: what rrradio can do, in a few words,
   in the drawing of the logo: one dark panel, one big word in Geologica, the three rings of (o), a stripe in the colour of the station.
   Called once by rrsites.js while a room is built, after around.js; the same room always gets the same things. */
(function () {
  'use strict';
  const RS = window.RRSites; if (!RS) return; const S = Math.sin, K = Math.cos, PI = Math.PI, m = (...a) => RS.tools.m(...a);
  const hash = s => { let n = 7; for (const c of String(s)) n = (n * 31 + c.charCodeAt(0)) % 999983; return n };

  /* ---- the things, each built round its own foot, looking along +z ---- */
  const legs = (k, w, d, h, M, r = .025) => { for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.rod([x * w / 2, 0, z * d / 2], [x * w / 2, h, z * d / 2], r, M, 5) };
  const T = {
    chair: (k, R) => { const M = m(R() < .5 ? 'K' : 'X', .55 + .3 * R()); legs(k, .44, .42, .44, m('F', .3)); k.box(0, .44, 0, .46, .05, .44, M); k.quad([-.23, .49, -.21], [.23, .49, -.21], [.23, .95, -.26], [-.23, .95, -.26], M) },
    stool: k => { k.lathe(0, 0, [[.03, 0], [.2, 0], [.03, .05], [.03, .66], [.19, .66], [.19, .72], [0, .72]], m('F', .4), 18) },
    table: k => { legs(k, .62, .62, .72, m('F', .3)); k.box(0, .72, 0, .74, .04, .74, m('K', .5)) },
    cushion: (k, R) => { const c = 'XCKT'[Math.floor(R() * 4)]; k.lathe(0, 0, [[0, 0], [.3, .02], [.33, .08], [.28, .15], [0, .17]], m(c, .7), 18); if (R() < .6) k.at(.3, .14, .1, R(), () => k.lathe(0, 0, [[0, 0], [.22, .02], [.24, .06], [.2, .11], [0, .12]], m('XCKT'[Math.floor(R() * 4)], .8), 16)) },
    bag: (k, R) => { const M = m(R() < .5 ? 'K' : 'C', .45 + .3 * R()); k.box(0, 0, 0, .42, .3, .2, M); k.rod([-.12, .3, 0], [-.06, .42, 0], .012, m('F', .3), 4); k.rod([-.06, .42, 0], [.06, .42, 0], .012, m('F', .3), 4); k.rod([.06, .42, 0], [.12, .3, 0], .012, m('F', .3), 4) },
    suitcase: (k, R) => { const M = m('XCK'[Math.floor(R() * 3)], .6); k.box(0, .06, 0, .42, .62, .24, M); k.rod([0, .68, 0], [0, .92, 0], .012, m('F', .5), 4); k.box(0, .92, 0, .14, .025, .03, m('F', .4)); for (const x of [-.16, .16]) k.ball(x, .04, .08, .035, m('F', .2), 8) },
    jacket: (k, R) => { T.chair(k, R); const M = m(R() < .5 ? 'C' : 'K', .45); k.quad([-.25, .97, -.27], [.25, .97, -.27], [.27, .5, -.15], [-.27, .5, -.15], M); k.quad([-.26, .5, -.15], [.26, .5, -.15], [.28, .52, .16], [-.28, .52, .16], M) },
    drinks: (k, R) => { k.box(0, 0, 0, .5, .3, .36, m('T', .45)); const n = 3 + Math.floor(R() * 4); for (let i = 0; i < n; i++) { const x = -.18 + (i % 3) * .18, z = -.09 + Math.floor(i / 3) * .18, c = 'XCT'[i % 3]; k.lathe(x, z, [[0, .3], [.035, .3], [.035, .46], [.012, .52], [.012, .57], [0, .57]], m(c, .85, .2), 10) } },
    cups: k => { T.table(k); for (const [x, z] of [[-.15, .1], [.17, -.08]]) k.lathe(x, z, [[0, .76], [.04, .76], [.045, .84], [0, .84]], m('F', .8), 10) },
    lamp: (k, R) => { k.disc(0, .01, 0, .16, m('F', .3)); k.rod([0, 0, 0], [0, 1.5, 0], .015, m('F', .4), 5); k.lathe(0, 0, [[.07, 1.42], [.2, 1.6], [.09, 1.6]], m('X', .9, .6), 14); k.glow(0, 1.45, 0, 1.6, .3, 'X') },
    rack: (k, R) => { for (const x of [-.6, .6]) k.rod([x, 0, 0], [x, 1.55, 0], .015, m('F', .5), 5); k.rod([-.6, 1.55, 0], [.6, 1.55, 0], .015, m('F', .5), 5); for (let i = 0; i < 4; i++) { const x = -.42 + i * .28, c = 'XCKT'[(i + Math.floor(R() * 4)) % 4], M = m(c, .75); k.quad([x - .13, 1.48, 0], [x + .13, 1.48, 0], [x + .11, .82, 0], [x - .11, .82, 0], M); k.quad([x - .13, 1.48, 0], [x - .2, 1.36, 0], [x - .15, 1.3, 0], [x - .11, 1.4, 0], M); k.quad([x + .13, 1.48, 0], [x + .2, 1.36, 0], [x + .15, 1.3, 0], [x + .11, 1.4, 0], M) } },
    speaker: (k, R) => { const h = R() < .5 ? 1.1 : .7; k.box(0, 0, 0, .56, h, .48, m('F', .16)); for (const y of h > 1 ? [.3, .78] : [.34]) { k.disc(0, y, .245, .2, m('K', .25), 'z'); k.disc(0, y, .25, .07, m('X', .7, .3, 4), 'z') } },
    dj: k => { k.box(0, 0, 0, 1.9, .95, .7, m('F', .2)); k.quad([-.95, .2, .352], [.95, .2, .352], [.95, .9, .352], [-.95, .9, .352], m('C', .7, .5)); k.box(0, .95, 0, 1.9, .05, .72, m('K', .3)); for (const x of [-.58, .58]) { k.disc(x, 1.01, 0, .2, m('F', .5), 'y'); k.disc(x, 1.015, 0, .14, m('T', .3, .1, 2), 'y'); k.rod([x + .16, 1.03, -.17], [x + .1, 1.03, .1], .008, m('F', .8), 4) } k.box(0, 1, 0, .34, .05, .42, m('F', .35)); for (let i = 0; i < 6; i++) k.ball(-.12 + (i % 3) * .12, 1.06, -.1 + Math.floor(i / 3) * .18, .022, m('X', 1, 1, i), 6); k.lamp(.9, 1.2, -.25, .03, 'X', 1, 4) },
    rig: (k, R) => { const w = 2.6; for (const x of [-w / 2, w / 2]) { k.rod([x, 0, 0], [x, 3, 0], .03, m('F', .35), 6); k.disc(x, .01, 0, .3, m('F', .2)) } k.rod([-w / 2, 3, 0], [w / 2, 3, 0], .035, m('F', .35), 6); for (let i = 0; i < 4; i++) { const x = -.9 + i * .6, c = 'XCXT'[i]; k.box(x, 2.76, .02, .16, .22, .18, m('F', .2)); k.ball(x, 2.84, .13, .06, m(c, 1, 1, i * 3), 10); k.glow(x, 2.4, .5, 2.4, .32, c, i * 3) } },
    crates: (k, R) => { for (let i = 0; i < 3; i++) { const y = i * .32; k.box(0, y, 0, .36, .3, .36, m('T', .35 + .1 * i)); for (let j = 0; j < 4; j++) k.quad([-.15 + j * .1, y + .3, -.16], [-.12 + j * .1, y + .3, -.16], [-.12 + j * .1, y + .58, -.12], [-.15 + j * .1, y + .58, -.12], m('XCKT'[(i + j) % 4], .7)) } },
    sofa: (k, R) => { const M = m(R() < .5 ? 'C' : 'K', .45); k.box(0, .1, 0, 1.7, .32, .8, M); k.box(0, .42, -.3, 1.7, .5, .2, M); for (const x of [-.8, .8]) k.box(x, .42, 0, .14, .22, .8, M); k.at(.45, .42, 0, 0, () => T.cushion(k, R)) },
    plant: k => { k.lathe(0, 0, [[0, 0], [.16, 0], [.2, .34], [0, .34]], m('T', .4), 14); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .25 + (i % 3) * .08; k.rod([0, .34, 0], [S(a) * r, .8 + (i % 2) * .3, K(a) * r], .02, m('K', .7), 4) } }
  };
  /* what each station leaves about. Along the walls, in this order of likelihood */
  const KIT = {
    club: ['dj', 'rig', 'speaker', 'drinks', 'jacket', 'bag', 'stool', 'speaker', 'rack'], global: ['drinks', 'stool', 'cushion', 'speaker', 'table', 'plant', 'rig', 'bag'],
    clock: ['chair', 'lamp', 'cushion', 'cups', 'plant', 'bag', 'chair', 'sofa'], cellar: ['speaker', 'chair', 'crates', 'rig', 'jacket', 'lamp'],
    tube: ['cushion', 'bag', 'drinks', 'chair', 'lamp', 'plant'], fresh: ['suitcase', 'bag', 'chair', 'drinks', 'suitcase', 'plant', 'cups'], taste: ['sofa', 'crates', 'speaker', 'lamp', 'drinks', 'cushion', 'rack', 'dj']
  };

  /* ---- the posters: what we do, in our own drawing ---- */
  const ADS = [['STAY HERE', 'Press the pin.', 'The air of this place stays.'], ['GO ANYWHERE', 'Press V.', '42 places, by train or at once.'], ['FOR YOU', 'One button,', 'and the air is yours.'],
    ['NOT THE VIBE?', 'Say so.', 'This place listens.'], ['FOCUS', 'More of one sound,', 'here and nowhere else.'], ['YOUR DEEPOT', 'Every record you loved,', 'kept for you.'],
    ['ONE AIR', 'Everybody hears', 'the same record now.'], ['DIG DEEPER', 'Core · Orbit', 'Drift · Void'], ['FREE WEEK', 'No card.', 'No account.'], ['rrr', 'rrrad.io', 'radio is a place']];
  function poster(k, s, x, z, n) {
    const W = ADS[n % ADS.length], big = W[0] === 'rrr', y0 = 1.0, w = 1.3, h = 1.84, X = s * (x - w / 2 - .05), n0 = k.words.length;
    k.at(X, 0, z, 0, () => {                                                                              /* faces the way the camera comes in */
      k.box(0, 0, .05, .5, y0, .1, m('F', .18)); k.box(0, y0 - .05, .05, w + .1, h + .1, .08, m('F', .14));          /* the foot and the frame */
      k.quad([-w / 2, y0, 0], [w / 2, y0, 0], [w / 2, y0 + h, 0], [-w / 2, y0 + h, 0], m('K', .1, .25));              /* the dark panel */
      k.quad([-w / 2, y0, -.005], [w / 2, y0, -.005], [w / 2, y0 + .09, -.005], [-w / 2, y0 + .09, -.005], m('C', 1, 1)); /* the stripe of the station */
      for (const [r, q] of [[.26, 'X'], [.17, 'C'], [.08, 'F']]) k.disc(-w / 2 + .34, y0 + h - .36, -.008, r, m(q, .95, .8), 'z', r - .025, 28);   /* (o) */
      k.word('rrr', w / 2 - .26, y0 + h - .2, -.012, .13, 'F', .9);
      k.word(W[0], 0, y0 + (big ? .95 : .82), -.012, big ? .46 : W[0].length > 9 ? .17 : .22, 'F');
      k.word(W[1], 0, y0 + .5, -.012, .095, 'F', .85); k.word(W[2], 0, y0 + .34, -.012, .085, 'F', .7);
      k.glow(0, y0 + h / 2, -.4, 1.6, .12, 'X');
    });
    for (let i = n0; i < k.words.length; i++) { k.words[i][5] = z; k.words[i][6] = i === n0 ? .4 : w - .16 }
  }

  let props = function (k, key, seam, bx, o) {
    if (!bx || !k || typeof k.box !== 'function') return; const st = key.split('/')[0], kit = KIT[st]; if (!kit) return;
    let h = hash(key); const R = () => (h = h * 48271 % 2147483647) / 2147483647, fl = window.RRFolk && RRFolk.FLOOR && RRFolk.FLOOR[key];
    const wall = Math.min(7.5, bx.x - .45); if (wall < 1.6) return; const walk = Math.min(4.2, Math.max(1, bx.x - 1.3)), z0 = seam + 3, z1 = Math.min(bx.b - 1.2, seam + 30);
    /* where there is floor at the wall: on water and rails, only the floor rects */
    const ok = (x, z) => !fl || fl.some(f => x >= f[0] - .1 && x <= f[1] + .1 && z >= f[2] && z <= f[3]);
    /* the things: in the strip between the walk and the wall, or at the foot of the wall where the room is narrow */
    const xs = wall - walk > .9 ? (walk + wall) / 2 + .2 : wall - .35, n = Math.min(kit.length + 2, Math.floor((z1 - z0) / 2.6));
    for (let i = 0; i < n; i++) {
      const s = (i + h) % 2 ? 1 : -1, z = z0 + (i + .3 + .4 * R()) * (z1 - z0) / Math.max(1, n), x = s * (xs + (R() - .5) * .3); if (!ok(x, z)) continue;
      const kind = kit[i < kit.length ? i : Math.floor(R() * kit.length)]; if (kind === 'dj' && wall - walk < 1.2 && i) continue;
      k.at(x, 0, z, -s * PI / 2 + (R() - .5) * .5, () => { try { T[kind](k, R) } catch (e) { } });
    }
    /* the posters: one or two a room, three in the long passages */
    const L = z1 - z0, np = L > 22 ? 3 : L > 9 ? 2 : 1;
    for (let j = 0; j < np; j++) { const s = (j + h + 1) % 2 ? 1 : -1, z = z0 + (j + .5) * L / np + 1.3, x = Math.min(wall + .3, bx.x - .08); if (x - 1.4 < walk * .6 || !ok(s * (x - .7), z)) continue; poster(k, s, x, z, hash(key + j)) }
  }
  /* ---- the screen of the place, v30: when you are here, the YouTube player can sit in it, square to you and never smaller than YouTube asks.
     It hangs high across the room, a few steps in, so the camera rides under it and people walk under it; a projector throws its light
     onto it where there is a film to be shown. cruise.js reads RS.screens and puts the player there only while the screen faces you */
  const SCREENS = {};
  function screen(k, key, seam, bx, st, R) {
    if (bx.x < 2.4 || st === 'tube') return; const w = Math.min(3.2, bx.x * 1.1), h = w * 9 / 16, z = Math.min(bx.b - 1.5, seam + 8.5 + R() * 2), y = 2.05 + h / 2; if (z < seam + 5) return;
    k.box(0, y - h / 2 - .08, z + .06, w + .16, h + .16, .1, m('F', .1)); k.quad([-w / 2, y - h / 2, z], [w / 2, y - h / 2, z], [w / 2, y + h / 2, z], [-w / 2, y + h / 2, z], m('K', .05, .1));
    k.quad([-w / 2 - .08, y - h / 2 - .08, z - .004], [w / 2 + .08, y - h / 2 - .08, z - .004], [w / 2 + .08, y - h / 2 - .05, z - .004], [-w / 2 - .08, y - h / 2 - .05, z - .004], m('C', 1, 1));
    for (const x of [-w / 3, w / 3]) k.rod([x, y + h / 2 + .08, z + .06], [x, y + h / 2 + 3, z + .06], .012, m('F', .4), 4);
    const n0 = k.words.length; k.word('rrr', w / 2 - .14, y - h / 2 - .2, z - .01, .1, 'F', .8); k.words[n0][5] = z;
    if (st === 'clock' || st === 'cellar' || /film|cinema|planet|archive/.test(key)) { const pz = seam + 1.2, py = Math.min(y + h / 2 + .6, 3.6); k.box(0, py, pz, .34, .22, .44, m('F', .22)); k.ball(0, py + .11, pz + .23, .05, m('X', 1, 1), 10); k.glow(0, py + .11, pz + .3, 1, .4, 'X');
      const c = [[-w / 2, y - h / 2], [w / 2, y - h / 2], [w / 2, y + h / 2], [-w / 2, y + h / 2]], o = [0, py + .11, pz + .24]; for (let i = 0; i < 4; i++) { const q = c[i], r = c[(i + 1) % 4]; k.pane(o, [q[0], q[1], z - .02], [r[0], r[1], z - .02], o, .045, m('X', 1, 1)) } }
    SCREENS[key] = { c: [0, y, z], w, h };
  }
  const props0 = props; props = function (k, key, seam, bx, o) { props0(k, key, seam, bx, o); if (!bx || !k || typeof k.box !== 'function') return; const st = key.split('/')[0]; if (!KIT[st]) return; let h = hash(key + 'screen'); try { screen(k, key, seam, bx, st, () => (h = h * 48271 % 2147483647) / 2147483647) } catch (e) { } };
  /* after around.js, before the people */
  const before = RS.around; RS.around = function (k, key, z, box, o) { if (before) before.apply(this, arguments); try { props(k, key, z, box, o) } catch (e) { } };
  RS.props = { T, KIT, ADS }; RS.screens = SCREENS;
})();
