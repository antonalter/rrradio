/* rrplaces — what is outside. Every station has an exit, and behind every exit there is one wide place.
   Seven places, one rule: a horizon at eye level, one monument, one slow movement, one light, people for scale.
   No pictures of music. The place is drawn the way an architect draws: flat planes, hairlines, true proportions, the colour
   of the station used once. The music moves only one thing in each: the thing the place is about.

     Arrivals Hall         the airfield at dawn     the approach lights run to the vanishing point      the first hour
     State Library         the hall without an end  the clock in the far arch is right                  the hour of day
     Global Groove Center  the hill of houses       its windows are the equaliser                       evening, all at home
     Dance Union Square    the empty monument       the facades are the equaliser, the crowd keeps time midnight
     Haunted Powerhouse    the works after closing  the cables are strings                              3 a.m.
     Lakefield             the lake                 the water carries the sound to the shore            moonlight
     Deepot                the quarry               terraces cut like the grooves of a record           no hour at all

   A place is a stack of layers. Each has a depth p (0 the sky … 1 at your feet): when you look around, near layers move more.
   Coordinates: one unit is the height of the picture; x runs -2.5 … 2.5, y from 0 (top) to 1 (bottom). Still layers are drawn
   once on their own canvas, the moving ones every frame.

     const P = new RRPlaces({ bg, fg, col: k => css });
     P.draw(ctx, k, { cx, cy, h, look, push, clip: [[x, y], …], W, H, spec, bz, t, light, fig }) */
(function (G) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mixn = (a, b, t) => a + (b - a) * t;
  const seeded = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 };
  const HALF = 2.5;
  function RRPlaces(o) { this.o = o; this.made = {}; this.snaps = {} }
  RRPlaces.HALF = HALF;
  const parse = c => { const m = String(c).match(/^rgb\((\d+),(\d+),(\d+)\)/); if (m) return m.slice(1).map(Number); return (G.RRScene ? G.RRScene.rgb(c) : [239, 235, 226]) };
  const css = (p, a) => a == null || a >= 1 ? `rgb(${p.map(Math.round).join(',')})` : `rgba(${p.map(Math.round).join(',')},${clamp(a).toFixed(3)})`;

  /* the ink of a place: T(l, c, a) is a tone l between the paper (0) and the ink (1), with c of the station's material in it: its walls,
     not its lamp; C is the lamp (rrscene.js, MAT) */
  function inks(o, k) {
    const bg = parse(o.bg), fg = parse(o.fg), c = parse(o.col(k)), mt = G.RRScene && G.RRScene.MAT && G.RRScene.MAT[k], one = o.col('club') === o.col('fresh'), w = mt && mt.pic && !one ? parse(mt.pic) : mt && !one ? parse(mt.x).map((v, i) => (v + parse(mt.wall)[i] * 2) / 3) : c, light = bg[0] + bg[1] + bg[2] > 380, g = light ? .72 : 1;
    const T = (l, m = 0, a) => css(bg.map((v, i) => { const q = v + (fg[i] - v) * l * g, z = v + (w[i] - v) * Math.min(1, l * (light ? 1.1 : 1.25)); return q + (z - q) * m }), a);
    return { T, light, C: a => css(c, a), F: a => css(fg, a), B: a => css(bg, a), key: [o.bg, o.fg, o.col(k)].join() };
  }

  /* ---------- a small drawing kit on a canvas whose units are picture heights ---------- */
  const pen = g => {
    const P = {
      g,
      poly(pts, f, st, lw) { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath(); if (f) { g.fillStyle = f; g.fill() } if (st) { g.strokeStyle = st; g.lineWidth = lw || .0016; g.stroke() } },
      rect(x, y, w, h, f, st, lw) { if (f) { g.fillStyle = f; g.fillRect(x, y, w, h) } if (st) { g.strokeStyle = st; g.lineWidth = lw || .0016; g.strokeRect(x, y, w, h) } },
      lines(L, st, lw) { g.beginPath(); L.forEach(l => { g.moveTo(l[0], l[1]); g.lineTo(l[2], l[3]) }); g.strokeStyle = st; g.lineWidth = lw || .0016; g.stroke() },
      curve(pts, st, lw) { g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0], p[1])); g.strokeStyle = st; g.lineWidth = lw || .0016; g.stroke() },
      disc(x, y, r, f, st, lw) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); if (f) { g.fillStyle = f; g.fill() } if (st) { g.strokeStyle = st; g.lineWidth = lw || .0016; g.stroke() } },
      oval(x, y, rx, ry, f, st, lw, a0, a1) { g.beginPath(); g.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, a0 || 0, a1 == null ? TAU : a1); if (f) { g.fillStyle = f; g.fill() } if (st) { g.strokeStyle = st; g.lineWidth = lw || .0016; g.stroke() } },
      down(y0, y1, stops) { const q = g.createLinearGradient(0, y0, 0, y1); stops.forEach(([p, c]) => q.addColorStop(p, c)); return q },
      across(x0, x1, stops) { const q = g.createLinearGradient(x0, 0, x1, 0); stops.forEach(([p, c]) => q.addColorStop(p, c)); return q },
      glow(x, y, r, col, a) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, col(a)); q.addColorStop(.4, col(a * .34)); q.addColorStop(1, col(0)); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2) },
      arch(x, y, w, h) { g.moveTo(x, y); g.lineTo(x, y - h + w / 2); g.arc(x + w / 2, y - h + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y) }
    };
    return P;
  };
  const wide = (P, y0, y1, f) => { P.g.fillStyle = f; P.g.fillRect(-9, y0, 18, y1 - y0) };
  const lev = (s, u) => s ? s[Math.min(31, Math.max(0, Math.floor(u * 32)))] || 0 : 0;

  /* each place: hz the horizon, look the best first view, L the layers from far to near.
     { p, box: [x0, y0, x1, y1], still(P, I) } is drawn once; { p, live(P, I, e) } every frame, e = { t, s (spectrum), b (bass), fig } */
  const PLACES = {

    /* ================= the airfield at dawn ================= */
    fresh: { hz: .66, look: .18, L: [
      { p: 0, live(P, I, e) { wide(P, -2, .67, P.down(0, .66, [[0, I.T(.03, .5)], [.55, I.T(.11, .8)], [.86, I.T(.36, .95)], [1, I.T(.62, .8)]])); wide(P, .66, 3, I.T(.05, .4)) } },
      { p: .04, live(P, I, e) {      /* the sun, not up yet, and the rings the sound makes around it */
        const x = .62, y = .635; P.glow(x, y, .85, I.C, .34 + .2 * e.b); P.disc(x, y, .165, I.T(.92, .3));
        for (let i = 0; i < 9; i++) { const v = lev(e.s, i / 14); P.disc(x, y, .2 + i * .052 + v * .022, null, I.F(.34 - i * .032 + v * .3), .0016) } } },
      { p: .1, box: [-2.7, .55, 2.7, .7], still(P, I) {   /* a flat country with a long low line of hangars */
        const r = seeded(11); let pts = [[-2.7, .7]]; for (let x = -2.7; x <= 2.7; x += .09) pts.push([x, .648 - .012 * r() - .014 * Math.max(0, Math.sin(x * 1.3 + 1))]); pts.push([2.7, .7]); P.poly(pts, I.T(.2, .75));
        for (let i = 0; i < 7; i++) { const x = -.9 + i * .115; P.g.beginPath(); P.g.moveTo(x, .662); P.g.quadraticCurveTo(x + .055, .612, x + .11, .662); P.g.fillStyle = I.T(.13, .5); P.g.fill(); P.g.strokeStyle = I.F(.4); P.g.lineWidth = .001; P.g.stroke() } } },
      { p: .16, box: [-2.9, .655, 2.9, 1.06], still(P, I) {   /* the apron and the runway, straight into the sun */
        P.rect(-2.9, .66, 5.8, .4, P.down(.66, 1.05, [[0, I.T(.26, .6)], [.2, I.T(.13, .5)], [1, I.T(.05, .3)]]));
        const vx = .62, vy = .655, L = []; for (let i = -16; i <= 16; i++) L.push([vx, vy, vx + i * .62, 1.06]); P.lines(L, I.F(.09), .001);
        P.poly([[vx - .004, vy], [vx + .004, vy], [vx + .66, 1.06], [vx - .66, 1.06]], I.T(.035, .2)); P.lines([[vx - .004, vy, vx - .66, 1.06], [vx + .004, vy, vx + .66, 1.06]], I.F(.75), .002);
        for (let i = 0; i < 9; i++) { const a = 1 / (1 + i * .75), b = a * .8, y0 = vy + .4 * b, y1 = vy + .4 * a, w = .03; P.poly([[vx - w * b, y0], [vx + w * b, y0], [vx + w * a, y1], [vx - w * a, y1]], I.F(.8)) }
        const H = []; for (let i = 0; i < 12; i++) { const y = vy + .4 / (1 + i * .7); H.push([-2.9, y, 2.9, y]) } P.lines(H, I.F(.08), .001) } },
      { p: .16, live(P, I, e) {      /* the approach lights: a wave from you to the sun, on the beat of nothing but patience */
        const vx = .62, vy = .655; for (let i = 0; i < 26; i++) { const d = 1 + i * .55, y = vy + .4 / d, w = .72 / d, on = Math.pow(.5 + .5 * Math.sin(i * .55 - e.t * 2.2), 6), r = .0065 / Math.pow(d, .62) * (1 + on * .8 + e.b * .4);
          [-1, 1].forEach(s => { P.disc(vx + s * w, y, r, I.T(1, .25, .45 + .55 * on)); if (on > .3) P.disc(vx + s * w, y, r * 3.6, I.C(.2 * on)) }) } } },
      { p: .2, live(P, I, e) {       /* one aeroplane comes in, always the same unhurried one */
        const u = (e.t / 46 + .3) % 1, x = -2.6 + u * 4.6, y = .2 + .37 * Math.pow(u, 1.25), s = .17 - .06 * u, g = P.g; g.save(); g.translate(x, y); g.rotate(-.035 + .05 * u); g.scale(s, s); g.fillStyle = I.T(.9, .1);
        g.beginPath(); g.moveTo(1, .02); g.quadraticCurveTo(.93, -.055, .74, -.06); g.lineTo(-.55, -.06); g.lineTo(-.74, -.27); g.lineTo(-.84, -.27); g.lineTo(-.76, -.04); g.quadraticCurveTo(-.9, -.02, -.94, .0); g.quadraticCurveTo(-.5, .062, .3, .062); g.lineTo(.8, .06); g.quadraticCurveTo(.98, .055, 1, .02); g.fill();
        g.fillStyle = I.T(.5, .5); g.beginPath(); g.moveTo(.22, .02); g.lineTo(-.24, .2); g.lineTo(-.34, .2); g.lineTo(-.1, .02); g.fill(); g.restore();
        const bl = Math.sin(e.t * 5) > .8 ? 1 : .25; P.disc(x + s * .9, y + s * .06, .004, I.T(1, .2)); P.disc(x - s * .25, y + s * .2, .003 + .003 * bl, I.C(bl)) } },
      { p: .4, box: [1.0, .22, 2.9, .86], still(P, I) {   /* tails of the parked fleet, and the tower */
        P.poly([[2.02, .72], [2.035, .34], [2.075, .34], [2.09, .72]], P.across(2.02, 2.09, [[0, I.T(.5, .5)], [1, I.T(.12, .4)]])); P.poly([[1.965, .345], [2.145, .345], [2.12, .318], [1.99, .318]], I.T(.16, .4), I.F(.6)); P.poly([[1.975, .315], [2.135, .315], [2.165, .27], [1.945, .27]], I.T(.72, .85)); P.rect(1.94, .258, .23, .012, I.T(.2, .4)); P.lines([[2.055, .258, 2.055, .225], [1.975, .315, 1.945, .27], [2.015, .315, 2.0, .27], [2.055, .315, 2.055, .27], [2.095, .315, 2.11, .27]], I.F(.7));
        for (let i = 6; i >= 0; i--) { const s = 1 - i * .105, x = 1.28 + i * .19 - i * i * .006, y = .775 - i * .013; P.poly([[x, y], [x + .19 * s, y], [x + .215 * s, y - .235 * s], [x + .135 * s, y - .235 * s]], P.across(x, x + .2 * s, [[0, I.T(.2 + .06 * (6 - i) * .4, .5)], [1, I.T(.5, i === 2 ? 1 : .2)]]), I.F(.45), .001); P.g.beginPath(); P.g.ellipse(x + .02 * s, y + .015, .23 * s, .03 * s, 0, 0, TAU); P.g.fillStyle = I.T(.26, .3); P.g.fill() } } },
      { p: .7, box: [-3.4, .08, .1, 1.06], still(P, I) {   /* the hall itself: one thin shell of concrete, held up by almost nothing */
        const g = P.g, top = x => .13 + .2 * Math.pow((x + 3.4) / 3.35, 2.1), LX = -3.4, RX = -.05;
        g.beginPath(); g.moveTo(LX, .94); g.lineTo(LX, top(LX) + .06); for (let x = LX; x <= RX - .5; x += .05) g.lineTo(x, top(x) + .055); g.lineTo(-.95, .8); g.lineTo(LX, .98); g.fillStyle = P.across(-3, -.7, [[0, I.T(.24, .7)], [1, I.T(.07, .6)]]); g.fill();
        const M = []; for (let i = 0; i < 26; i++) { const x = LX + i * .098; if (x > -.85) break; M.push([x, top(x) + .05, x + .02, .985 - (x + 3.4) * .076]) } P.lines(M, I.F(.26), .0014); P.lines([[LX, .5, -.9, .55], [LX, .74, -.92, .68]], I.F(.2), .0012);
        g.beginPath(); g.moveTo(LX, top(LX)); for (let x = LX; x <= RX; x += .05) g.lineTo(x, top(x)); g.lineTo(RX, top(RX) + .004); for (let x = RX; x >= LX; x -= .05) g.lineTo(x, top(x) + .012 + .05 * Math.sin(Math.PI * clamp((x - LX) / (RX - LX)))); g.closePath(); g.fillStyle = P.across(LX, RX, [[0, I.T(.3, .3)], [.7, I.T(.62, .3)], [1, I.T(.95, .15)]]); g.fill();
        [-2.55, -1.75, -1.02].forEach((x, i) => { const y1 = .99 - i * .045, y0 = top(x) + .05; P.poly([[x - .012, y1], [x + .012, y1], [x + .1, y0 + .01], [x + .06, y0]], I.T(.5, .3)); P.poly([[x - .012, y1], [x + .012, y1], [x - .06, y0], [x - .1, y0]], I.T(.32, .3)) });
        P.poly([[LX, 1.06], [LX, .985], [-.86, .8], [-.4, .83], [-1.4, 1.06]], P.across(LX, -.4, [[0, I.T(.12, .5)], [1, I.T(.3, .5)]])) } },
      { p: .72, live(P, I, e) { [['traveller', -1.15, .87, .15], ['pilot', -1.92, .955, .2], ['kid', -1.0, .862, .14]].forEach(([k, x, y, h], i) => e.fig(P.g, x, y, h, k, e.t + i * 3)) } }
    ] },

    /* ================= the hall without an end ================= */
    clock: { hz: .6, look: 0, L: [
      { p: 0, live(P, I) { wide(P, -2, .6, I.T(.1, .5)); wide(P, .6, 3, I.T(.06, .4)) } },
      { p: .05, live(P, I, e) {      /* the end of the hall: a door of daylight, and the clock that is always right */
        const g = P.g, d = new Date(), h = d.getHours() + d.getMinutes() / 60, day = clamp(1 - Math.abs(h - 13) / 8), x = 0, y = .6, r = .098;
        P.glow(x, .5, .6, I.C, .3 + .3 * day); g.beginPath(); P.arch(-.15, .622, .3, .29); g.fillStyle = P.down(.33, .62, [[0, I.T(.5 + .3 * day, .55)], [1, I.T(.85, .3)]]); g.fill();
        P.disc(x, .478, r, I.T(.06, .3), I.F(.9), .002); const hand = (q, l, w, c) => { const a = q * TAU - Math.PI / 2; P.lines([[x, .478, x + Math.cos(a) * r * l, .478 + Math.sin(a) * r * l]], c, w) };
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.lines([[x + Math.cos(a) * r * .86, .478 + Math.sin(a) * r * .86, x + Math.cos(a) * r * .94, .478 + Math.sin(a) * r * .94]], I.F(.7), .0016) }
        hand((d.getHours() % 12 + d.getMinutes() / 60) / 12, .5, .0056, I.F(.95)); hand((d.getMinutes() + d.getSeconds() / 60) / 60, .76, .0036, I.F(.95)); hand((d.getSeconds() + d.getMilliseconds() / 1000) / 60, .84, .0016, I.C(1)) } },
      { p: .14, box: [-3.1, -.12, 3.1, 1.08], still(P, I) {   /* one vault, twelve times, each a little nearer */
        const g = P.g, vy = .6, N = 12, S = i => .118 * Math.pow(1.262, i), at = (i, X, Y) => [X * S(i), vy + Y * S(i)];
        for (let i = 0; i < N; i++) {
          const a = S(i), b = S(i + 1), q = i / N, RX = 1.62, RY = -2.55, FL = .52;
          const ring = (s, rev) => { for (let j = 0; j <= 40; j++) { const u = (rev ? 40 - j : j) / 40 * Math.PI, X = -Math.cos(u) * RX * s, Y = vy + RY * s * .34 - Math.sin(u) * 1.28 * s; g[j || rev ? 'lineTo' : 'moveTo'](X, Y) } };
          /* the vault: coffers, darker as they come overhead */
          g.beginPath(); ring(b, false); ring(a, true); g.closePath(); g.fillStyle = I.T(.44 - q * .36, .5 - .15 * (i % 2)); g.fill();
          const L = []; for (let j = 0; j <= 14; j++) { const u = j / 14 * Math.PI; L.push([-Math.cos(u) * RX * a, vy + RY * a * .34 - Math.sin(u) * 1.28 * a, -Math.cos(u) * RX * b, vy + RY * b * .34 - Math.sin(u) * 1.28 * b]) } P.lines(L, I.F(.16), .001 + q * .001);
          g.beginPath(); ring(b, false); g.strokeStyle = I.F(.34); g.lineWidth = .001 + q * .0022; g.stroke();
          /* the slot of light along the crown */
          P.poly([[-.1 * a, vy + RY * a * .34 - 1.275 * a], [.1 * a, vy + RY * a * .34 - 1.275 * a], [.1 * b, vy + RY * b * .34 - 1.275 * b], [-.1 * b, vy + RY * b * .34 - 1.275 * b]], I.T(.95 - q * .25, .35));
          /* the walls: five terraces of books on both sides */
          [-1, 1].forEach(sd => { for (let t = 0; t < 5; t++) {
            const X = RX - t * .0, y1 = RY * .34 + t * ((FL - RY * .34) / 5), y2 = y1 + (FL - RY * .34) / 5 * .93, A = at(i, sd * X, y1), B = at(i + 1, sd * X, y1), C2 = at(i + 1, sd * X, y2), D = at(i, sd * X, y2);
            P.poly([A, B, C2, D], I.T(.3 - q * .2 + (sd > 0 ? .05 : 0), .4 + .1 * (t % 2)));
            const r = seeded(100 + i * 31 + t * 7 + (sd > 0 ? 3 : 0)), M = [], n = 13; let hot = null; for (let j = 1; j < n; j++) { const u = j / n, s2 = 1 / mixn(1 / a, 1 / b, u), hh = (y2 - y1) * (.12 + .3 * r()); M.push([sd * X * s2, vy + (y1 + hh) * s2, sd * X * s2, vy + y2 * s2]); if (r() > .955) hot = [j, hh] } P.lines(M, I.F(.24 + .1 * q), .001 + q * .0016);
            if (hot) { const u = hot[0] / n, s1 = 1 / mixn(1 / a, 1 / b, u), s3 = 1 / mixn(1 / a, 1 / b, u + 1 / n); P.poly([[sd * X * s1, vy + (y1 + hot[1]) * s1], [sd * X * s3, vy + (y1 + hot[1]) * s3], [sd * X * s3, vy + y2 * s3], [sd * X * s1, vy + y2 * s1]], I.C(.9)) }
            P.lines([[...D, ...C2]], I.F(.55), .0012 + q * .002) } });
          /* the floor and its seams */
          P.poly([at(i, -RX, FL), at(i, RX, FL), at(i + 1, RX, FL), at(i + 1, -RX, FL)], I.T(.34 - q * .24, .45)); P.lines([[...at(i + 1, -RX, FL), ...at(i + 1, RX, FL)]], I.F(.16), .001);
          P.poly([at(i, -.1, FL), at(i, .1, FL), at(i + 1, .1, FL), at(i + 1, -.1, FL)], I.T(.62 - q * .3, .55)) } } },
      { p: .2, live(P, I, e) {       /* reading tables run to the clock; each lamp is one voice of the music, turned down low */
        const vy = .6, g = P.g; for (let i = 9; i >= 0; i--) { const s = .2 * Math.pow(1.3, 9 - i) * .62; [-1, 1].forEach((sd, n) => { const x = sd * .62 * s, y = vy + .4 * s, w = .3 * s, v = lev(e.s, (i * 2 + n) / 40);
          P.rect(x - w, y, w * 2, .022 * s, I.T(.5, .35)); P.lines([[x - w * .9, y, x - w * .9, y + .12 * s], [x + w * .9, y, x + w * .9, y + .12 * s]], I.F(.5), .008 * s);
          P.lines([[x, y, x, y - .1 * s]], I.F(.6), .007 * s); P.poly([[x - .075 * s, y - .09 * s], [x + .075 * s, y - .09 * s], [x + .045 * s, y - .13 * s], [x - .045 * s, y - .13 * s]], I.C(.95)); P.glow(x, y - .06 * s, .34 * s, I.C, .22 + .4 * v) }) } } },
      { p: .3, live(P, I, e) {       /* the light falls where it falls at this hour */
        const d = new Date(), h = d.getHours() + d.getMinutes() / 60, a = clamp((h - 13) / 7, -1, 1), g = P.g, q = P.down(-.1, 1, [[0, I.F(I.light ? .02 : .13)], [1, I.F(0)]]); for (let i = 0; i < 4; i++) { const x = -.2 + i * .13; P.poly([[x, -.15], [x + .07, -.15], [x + .22 + a * 1.1, 1.02], [x - .02 + a * 1.1, 1.02]], q) } } },
      { p: .62, live(P, I, e) { [['librarian', -1.36, 1.0, .3], ['reader', 1.05, .985, .28]].forEach(([k, x, y, h], i) => e.fig(P.g, x, y, h, k, e.t + i * 3)) } }
    ] },

    /* ================= the hill of houses ================= */
    global: { hz: .64, look: .3, L: [
      { p: 0, live(P, I) { wide(P, -2, .65, P.down(-.1, .66, [[0, I.T(.05, .3)], [.5, I.T(.13, .7)], [1, I.T(.44, .9)]])); wide(P, .64, 3, P.down(.64, 1, [[0, I.T(.34, .8)], [1, I.T(.08, .5)]])) } },
      { p: .05, live(P, I, e) {      /* the world itself comes up behind the hill, a drawing of a globe, turning */
        const x = .34, y = .42, r = .315, g = P.g; P.glow(x, y, .8, I.C, .28 + .15 * e.b); P.disc(x, y, r, I.T(.9, .35)); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); const ln = I.B(.5);
        for (let i = 0; i < 12; i++) { const a = (i / 12 + e.t * .006) % 1 * Math.PI; P.oval(x, y, Math.abs(Math.cos(a)) * r, r, null, ln, .0018) } for (let i = -4; i <= 4; i++) { const yy = i / 5 * r, w = Math.sqrt(r * r - yy * yy); P.oval(x, y + yy, w, w * .1, null, ln, .0014, 0, Math.PI) } g.restore() } },
      { p: .12, live(P, I, e) { const L = []; for (let i = 0; i < 26; i++) { const y = .652 + i * i * .0006, w = .3 + .02 * Math.sin(i * 1.7 + e.t); L.push([.34 - w * (.3 + .7 * Math.abs(Math.sin(i * 2.1))), y, .34 + w * (.3 + .7 * Math.abs(Math.sin(i * 1.3 + 2))), y]) } P.lines(L, I.T(.9, .4, .45), .0024) } },
      ...[0, 1, 2, 3].map(row => ({ p: .2 + row * .11, box: [-3.1, .1, 3.1, 1.06], houses: 1, still(P, I) {   /* no style of any one country: a cube, a door, a roof you can stand on */
        const r = seeded(77 + row * 13), q = row / 3, wins = this.wins = [], top = x => { const l = Math.exp(-Math.pow((x + 1.55) / .95, 2)), m = Math.exp(-Math.pow((x - 1.95) / .75, 2)); return .7 - .47 * l * (1 - row * .16) - .36 * m * (1 - row * .16) + row * .075 };
        const all = []; for (let n = 0; n < 72 - row * 9; n++) { const x = -3 + 6 * r(), w = (.075 + .1 * r()) * (.75 + q * .85), y = top(x) + (r() * .16); if (x > -.12 - q * .1 && x < .86 + q * .1 && row < 3) continue; all.push([x, y, w, r(), r(), r()]) } all.sort((a, b) => a[1] - b[1]);
        for (const [x, y, w, a, b, c] of all) {
          const h = 1.06 - y, l = .13 + .3 * a * (1 - q * .55), side = w * .22; P.rect(x, y, w, h, P.down(y, y + .3, [[0, I.T(l + .16, .4 + .3 * b)], [1, I.T(l * .5, .6)]])); P.poly([[x + w, y], [x + w + side, y - .012], [x + w + side, 1.06], [x + w, 1.06]], I.T(l * .42, .6)); P.poly([[x, y], [x + side, y - .012], [x + w + side, y - .012], [x + w, y]], I.T(l + .34, .3)); P.lines([[x, y, x + w, y], [x, y, x, y + .2]], I.F(.3), .001);
          const nw = w > .13 ? 3 : 2, ww = w / (nw * 2 + 1); for (let j = 0; j < 3; j++) for (let i = 0; i < nw; i++) { const X = x + ww * (1 + i * 2), Y = y + .03 + j * .058 * (.8 + q * .5); if (c > .24) { P.rect(X, Y, ww, ww * 1.45, I.T(.03, .4)); wins.push([X, Y, ww, ww * 1.45, Math.floor((X + 3) / 6 * 32), j, r()]) } }
          if (b > .72) { const X = x + w * .5; P.lines([[X, y - .012, X, y - .075], [X - .014, y - .07, X + .014, y - .07], [X - .01, y - .06, X + .01, y - .06]], I.F(.6), .0013) } else if (b < .14) { P.g.beginPath(); P.g.arc(x + w * .55, y - .006, w * .3, Math.PI, 0); P.g.fillStyle = I.T(l + .25, .35); P.g.fill() } else if (b > .6) { const X = x + w * .3; P.g.beginPath(); P.g.arc(X, y - .03, .018, .4, .4 + Math.PI); P.g.strokeStyle = I.F(.65); P.g.lineWidth = .0014; P.g.stroke(); P.lines([[X, y - .03, X + .01, y - .008]], I.F(.6), .0013) } } },
        live(P, I, e) { const g = P.g; for (let pass = 0; pass < 2; pass++) { g.beginPath(); for (const w of this.wins || []) { const v = lev(e.s, Math.abs(((w[4] / 32) * 2) % 2 - 1)), on = w[6] > .8 || v > .18 + .24 * (2 - w[5]) * .8 + .2 * w[6]; if (on && (w[6] * 10 | 0) % 3 === 0 === !!pass) g.rect(w[0], w[1], w[2], w[3]) } g.fillStyle = pass ? I.T(1, .1, .92) : I.C(.92); g.fill() } } })),
      { p: .66, live(P, I, e) {      /* lamps on strings from roof to roof: they hang still, the light walks along them */
        [[-2.0, .43, .55, .7, .2], [-.5, .74, 1.7, .52, .2], [.2, .72, 2.4, .6, .16]].forEach(([x0, y0, x1, y1, sag], n) => { const pt = u => [mixn(x0, x1, u), mixn(y0, y1, u) + Math.sin(u * Math.PI) * sag], pts = []; for (let i = 0; i <= 30; i++) pts.push(pt(i / 30)); P.curve(pts, I.F(.4), .0013); for (let i = 1; i < 22; i++) { const [x, y] = pt(i / 22), v = lev(e.s, i / 26), w = Math.pow(.5 + .5 * Math.sin(i * .5 - e.t * 1.1 + n), 4); P.disc(x, y + .008, .0052 + .003 * v, I.T(1, .4, .65 + .35 * w)); P.disc(x, y + .008, .018 + .01 * v, I.C(.1 + .2 * w)) } }) } },
      { p: .85, box: [-3.4, .86, 3.4, 1.08], still(P, I) { P.rect(-3.4, .945, 6.8, .14, P.down(.94, 1.06, [[0, I.T(.26, .5)], [1, I.T(.07, .4)]])); P.lines([[-3.4, .945, 3.4, .945]], I.F(.7), .002); const L = []; for (let x = -3.4; x < 3.4; x += .22) L.push([x, 1.08, x * .93, .945]); P.lines(L, I.F(.12), .0012) } },
      { p: .86, live(P, I, e) { [['drummer', -.42, 1.0, .235], ['dancer', -.1, .99, .235], ['vendor', 1.12, .995, .24], ['listener', 1.36, .985, .23], ['dancer', -1.95, .99, .22]].forEach(([k, x, y, h], i) => e.fig(P.g, x, y, h, k, e.t + i * 3)) } }
    ] },

    /* ================= the empty monument ================= */
    club: { hz: .62, look: 0, L: [
      { p: 0, live(P, I) { wide(P, -2, .63, P.down(-.1, .63, [[0, I.T(.02, .3)], [.6, I.T(.09, .8)], [1, I.T(.3, .95)]])); wide(P, .62, 3, I.T(.07, .5)) } },
      { p: .06, box: [-.8, .2, .8, .66], still(P, I) {   /* far away, seven more squares like this one */
        [[-.36, .16, .22], [-.2, .1, .31], [.1, .13, .27], [.26, .2, .17], [-.52, .14, .13]].forEach(([x, w, h], i) => { P.rect(x, .625 - h, w, h, P.down(.3, .63, [[0, I.T(.16 + i * .02, .7)], [1, I.T(.3, .9)]])); P.lines([[x, .625 - h, x + w, .625 - h], [x, .625 - h, x, .625]], I.F(.3), .001) }) } },
      { p: .16, box: [-3.4, -.12, 3.4, 1.08], still(P, I) {   /* two facades and the paving, all to one point */
        const g = P.g, vy = .62, X0 = .3, per = (sd, u) => { const z = 1 / mixn(1, .12, u); return z }; const S = z => 1 / z; void per; void S;
        const N = 15, at = i => .3 * Math.pow(1.19, i), wins = this.wins = []; P.poly([[-3.4, 1.08], [3.4, 1.08], [3.4, .62], [-3.4, .62]], P.down(.62, 1.08, [[0, I.T(.36, .8)], [.25, I.T(.17, .6)], [1, I.T(.08, .4)]]));
        const L = []; for (let i = -18; i <= 18; i++) L.push([0, vy, i * .42, 1.08]); for (let i = 0; i < 16; i++) { const y = vy + .46 / (1 + i * .42); L.push([-3.4, y, 3.4, y]) } P.lines(L, I.F(.12), .0011);
        [-1, 1].forEach(sd => { for (let i = 0; i < N; i++) {
          const a = at(i), b = at(i + 1), q = i / N, GR = .125, TP = -.62, lit = sd > 0 ? .1 : 0, p = (u, Y) => { const s = 1 / mixn(1 / a, 1 / b, u); return [sd * s, vy + Y * s] };
          P.poly([p(0, TP), p(1, TP), p(1, GR), p(0, GR)], I.T(.4 - q * .26 + lit, .45));
          /* the arch: night behind it */
          g.beginPath(); for (let j = 0; j <= 18; j++) { const u = j / 18, w = .16 + .68 * u, Y = -.02 - .1 * Math.sin(u * Math.PI); g[j ? 'lineTo' : 'moveTo'](...p(w, Y)) } g.lineTo(...p(.84, GR)); g.lineTo(...p(.16, GR)); g.closePath(); g.fillStyle = I.T(.025, .4); g.fill(); g.strokeStyle = I.F(.5); g.lineWidth = .001 + q * .0016; g.stroke();
          for (let f = 0; f < 5; f++) { const y0 = -.2 - f * .083, y1 = y0 - .05; [[.17, .41], [.59, .83]].forEach(([u0, u1]) => { const W = [p(u0, y1), p(u1, y1), p(u1, y0), p(u0, y0)]; P.poly(W, I.T(.05, .4)); wins.push([W, i, f, sd]) }) }
          P.lines([[...p(0, -.155), ...p(1, -.155)], [...p(0, TP), ...p(1, TP)]], I.F(.6), .001 + q * .002); P.lines([[...p(0, TP), ...p(0, GR)]], I.F(.15), .001) } }) },
        live(P, I, e) {              /* every bay of the two facades is one band, every floor a step of loudness */
          const g = P.g; for (const top of [0, 1]) { g.beginPath(); for (const [W, i, f] of this.wins || []) { const v = lev(e.s, .02 + i / 17) * 5.6; if ((f + .35 < v || (f === 0 && (i * 7) % 5 === 0)) && (f + 1.35 >= v ? 1 : 0) === top) { W.forEach((p, n) => g[n ? 'lineTo' : 'moveTo'](p[0], p[1])); g.closePath() } } g.fillStyle = top ? I.T(1, .15, .95) : I.C(.85); g.fill() } } },
      { p: .3, live(P, I, e) {       /* the column, and on it not a hero but a mirror ball; its light walks over the stones */
        const g = P.g, x = 0, y = .235, r = .098;
        for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + e.t * .1, d = .3 + .5 * (.5 + .5 * Math.sin(i * 2.4)), X = Math.cos(a) * d * 2.1, Y = .8 + Math.sin(a) * d * .22; P.oval(X, Y, .05 + .03 * d, .012 + .01 * d, I.C(.1 + .4 * e.b)) }
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + e.t * .1, X = Math.cos(a) * 1.5, Y = .8 + Math.sin(a) * .16; P.poly([[x, y], [X - .045, Y], [X + .045, Y]], I.C(.025 + .1 * e.b)) }
        P.poly([[-.021, .8], [.021, .8], [.015, y + r], [-.015, y + r]], P.across(-.02, .02, [[0, I.T(.85, .2)], [1, I.T(.2, .5)]])); [[.17, .8, .03], [.125, .775, .025], [.08, .755, .02]].forEach(([w, yy, h]) => P.rect(-w, yy, w * 2, h, P.across(-w, w, [[0, I.T(.62, .3)], [1, I.T(.2, .5)]]), I.F(.35), .001));
        P.glow(x, y, .4, I.C, .3 + .5 * e.b); P.disc(x, y, r, I.T(.14, .5)); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip();
        for (let j = 0; j < 9; j++) { const v0 = (j / 9 - .5) * Math.PI, v1 = ((j + 1) / 9 - .5) * Math.PI, y0 = Math.sin(v0) * r, y1 = Math.sin(v1) * r, rr = Math.cos((v0 + v1) / 2) * r; for (let i = 0; i < 18; i++) { const a0 = ((i / 18 + e.t * .012) % 1) * TAU; if (Math.cos(a0) < 0) continue; const X0 = Math.sin(a0) * rr, X1 = Math.sin(a0 + TAU / 18 * .84) * rr, sp = Math.pow(.5 + .5 * Math.sin(i * 12.9 + j * 7.3 + e.t * .7), 5); g.fillStyle = I.T(.3 + .7 * sp, .75 - .7 * sp, 1); g.fillRect(x + X0, y + y0, X1 - X0, (y1 - y0) * .84) } } g.restore(); P.disc(x, y, r, null, I.F(.6), .0016) } },
      { p: .34, live(P, I, e) {      /* the crowd: very small, very many, all on the same beat */
        const g = P.g, kick = Math.pow(Math.max(0, Math.sin(e.t * 6.4)), 3) * (.3 + e.b), r = seeded(5), L = this.L || (this.L = Array.from({ length: 130 }, () => { const a = r() * TAU, d = .2 + .8 * Math.sqrt(r()); return [Math.cos(a) * d * 1.02, .845 + Math.sin(a) * d * .075, r(), r()] }).sort((a, b) => a[1] - b[1]));
        for (const [x, y, a, c] of L) { const h = .058 * (.62 + (y - .77) * 5), up = kick * .012 * (a > .3 ? 1 : .3), hot = c > .9; g.fillStyle = hot ? I.C(1) : I.T(.4 + .5 * a, .25); g.beginPath(); g.ellipse(x, y - h * .42 - up, h * .13, h * .36, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(x, y - h * .88 - up, h * .1, 0, TAU); g.fill(); if (a > .72) P.lines([[x - h * .1, y - h * .65 - up, x - h * .2, y - h * (1.02 + .1 * kick) - up], [x + h * .1, y - h * .65 - up, x + h * .2, y - h * (1.02 + .1 * kick) - up]], g.fillStyle, h * .07); g.fillStyle = I.B(.3); g.fillRect(x - h * .1, y - .001, h * .9, .0022) } } },
      { p: .8, live(P, I, e) { [['listener', -1.32, .985, .27], ['raver', 1.02, 1.0, .29], ['jumper', 1.32, .99, .27]].forEach(([k, x, y, h], i) => e.fig(P.g, x, y, h, k, e.t + i * 3)) } }
    ] },

    /* ================= the works after closing ================= */
    cellar: { hz: .72, look: -.1, L: [
      { p: 0, live(P, I) { wide(P, -2, .73, P.down(-.1, .73, [[0, I.T(.03, .2)], [.55, I.T(.11, .5)], [1, I.T(.34, .75)]])); wide(P, .72, 3, I.T(.05, .3)) } },
      { p: .1, live(P, I, e) {       /* what is left of the heat: slow contours, like a map of weather */
        [[-1.28, .3, .15, 0], [-.62, .355, .12, 3], [-.12, .41, .09, 5]].forEach(([x, y, r, n]) => { for (let i = 0; i < 13; i++) { const u = (i / 13 + e.t * .012) % 1, X = x + .06 + u * u * 1.1 + .03 * Math.sin(e.t * .16 + i + n), Y = y - .02 - u * .34, a = Math.sin(u * Math.PI) * (.5 + .4 * e.b), R = r * (.8 + u * 1.5); P.oval(X, Y, R, R * .36, I.T(.3, .4, .1 * Math.sin(u * Math.PI)), I.F(.32 * a), .0013) } }) } },
      { p: .14, box: [-3, .26, 3, .78], still(P, I) {   /* chimneys far off, in a row, nobody remembers of what */
        for (let i = 0; i < 9; i++) { const x = .75 + i * .17, h = .27 - i * .012; P.poly([[x, .73], [x + .024, .73], [x + .019, .73 - h], [x + .005, .73 - h]], P.across(x, x + .024, [[0, I.T(.44, .5)], [1, I.T(.18, .5)]])) } P.poly([[-3, .74], [-3, .705], [-2, .69], [-1, .705], [.4, .695], [1.6, .7], [3, .69], [3, .74]], I.T(.2, .6)) } },
      { p: .24, box: [-1.9, .26, .4, .86], still(P, I) {   /* three towers, after the photographs of the Bechers: no weather, no opinion */
        const g = P.g; [[-.12, .4, .135, .755], [-.62, .345, .18, .775], [-1.28, .285, .235, .805]].forEach(([cx, top, R, base], n) => { const w = v => R * Math.sqrt(.36 + .82 * Math.pow(v - .7, 2) * 1.75), Y = v => base + (top - base) * v;
          g.beginPath(); for (let i = 0; i <= 40; i++) { const v = i / 40; g[i ? 'lineTo' : 'moveTo'](cx - w(v), Y(v)) } for (let i = 40; i >= 0; i--) { const v = i / 40; g.lineTo(cx + w(v), Y(v)) } g.closePath(); g.fillStyle = P.across(cx - R, cx + R, [[0, I.T(.2, .5)], [.24, I.T(.56, .35)], [.62, I.T(.24, .5)], [1, I.T(.08, .5)]]); g.fill();
          for (let m = 1; m < 22; m++) { const f = -Math.cos(m / 22 * Math.PI), pts = []; for (let i = 0; i <= 30; i++) { const v = i / 30; pts.push([cx + f * w(v), Y(v)]) } P.curve(pts, I.F(.13), .001) } for (let i = 1; i < 9; i++) { const v = i / 9; P.oval(cx, Y(v), w(v), w(v) * .07, null, I.F(.13), .001, 0, Math.PI) }
          P.oval(cx, top, w(1), w(1) * .1, I.T(.05, .4), I.F(.7), .0016); const L = []; for (let i = 0; i < 18; i++) { const a = -Math.cos(i / 17 * Math.PI), b = -Math.cos((i + .5) / 17.5 * Math.PI); L.push([cx + a * w(0), base, cx + b * w(.02), base - .03]) } P.rect(cx - w(0), base - .03, w(0) * 2, .03, I.T(.04, .4)); P.lines(L, I.F(.55), .0016) }) } },
      { p: .36, box: [.42, .28, 3.1, .92], still(P, I) {   /* the engine hall: brick, and nine tall windows with someone still inside */
        P.poly([[.5, .83], [.5, .44], [.78, .36], [3.1, .3], [3.1, .9]], P.across(.5, 3, [[0, I.T(.3, .45)], [1, I.T(.1, .5)]])); P.poly([[.5, .44], [.78, .36], [3.1, .3], [3.1, .285], [.77, .347], [.48, .435]], I.T(.6, .3)); const wins = this.wins = [];
        for (let i = 0; i < 9; i++) { const x = .84 + i * .25, w = .13, y1 = .79 + i * .0075, h = .3 + i * .012; P.g.beginPath(); P.arch(x, y1, w, h); P.g.fillStyle = I.T(.04, .4); P.g.fill(); wins.push([x, y1, w, h]) } const L = []; for (let i = 0; i < 12; i++) L.push([.5, .46 + i * .031, 3.1, .32 + i * .049]); P.lines(L, I.F(.055), .001) },
        live(P, I, e) { (this.wins || []).forEach(([x, y, w, h], i) => { const g = P.g, v = lev(e.s, i / 12), a = i === 3 ? .95 : clamp(.12 + v * 1.1); g.beginPath(); P.arch(x, y, w, h); g.fillStyle = I.C(a); g.fill(); g.save(); g.clip(); const L = []; for (let j = 1; j < 4; j++) L.push([x + w * j / 4, y, x + w * j / 4, y - h]); for (let j = 1; j < 8; j++) L.push([x, y - h * j / 8, x + w, y - h * j / 8]); P.lines(L, I.T(.05, .4), .004); g.restore() }); } },
      { p: .4, box: [-3.4, .74, 3.4, 1.08], still(P, I) {   /* wet ground, and the rails that used to bring the coal */
        P.poly([[-3.4, 1.08], [-3.4, .79], [-1.6, .8], [.4, .8], [.6, .825], [3.4, .895], [3.4, 1.08]], P.down(.78, 1.08, [[0, I.T(.26, .5)], [.35, I.T(.12, .4)], [1, I.T(.05, .3)]])); const L = []; for (let i = 0; i < 24; i++) { const s = Math.pow(1.17, i) * .01, y = .8 + s * 1.0; if (y > 1.1) break; L.push([-.1 - s * 1.7 - .02, y, -.1 + s * .3 + .02, y]) } P.lines(L, I.F(.3), .003); P.lines([[-.1, .8, -.62, 1.1], [-.098, .8, -.04, 1.1]], I.F(.8), .0034) } },
      { p: .62, live(P, I, e) {      /* the pylons hold six strings. This is the instrument */
        const T = [[-2.55, 1.02, .98], [-.98, .92, .62], [.18, .862, .42], [1.02, .83, .3], [2.1, .87, .44], [3.3, 1.0, .9]], arm = (n, a, s) => { const [x, b, h] = T[n]; return [x + s * h * (.17 - a * .035), b - h * (.93 - a * .15)] };
        const steel = I.T(.62, .15, .9); T.forEach(([x, b, h]) => { const w = h * .085, L = [[x - w, b, x - w * .22, b - h * .62], [x + w, b, x + w * .22, b - h * .62], [x - w * .22, b - h * .62, x, b - h], [x + w * .22, b - h * .62, x, b - h]]; for (let i = 0; i < 6; i++) { const u = i / 6, v = (i + 1) / 6, wu = mixn(w, w * .22, u), wv = mixn(w, w * .22, v), yu = b - h * .62 * u, yv = b - h * .62 * v; L.push([x - wu, yu, x + wv, yv], [x + wu, yu, x - wv, yv]) } for (let a = 0; a < 3; a++) { const y = b - h * (.93 - a * .15), r = h * (.17 - a * .035); L.push([x - r, y, x + r, y], [x - r, y, x, y - h * .035], [x + r, y, x, y - h * .035]) } P.lines(L, steel, .0012 + h * .0022) });
        for (let n = 0; n < T.length - 1; n++) for (let a = 0; a < 3; a++) for (const s of [-1, 1]) { const A = arm(n, a, s), B = arm(n + 1, a, s), i = a * 2 + (s > 0 ? 1 : 0), v = lev(e.s, i / 7), d = Math.abs(B[0] - A[0]), pts = []; for (let j = 0; j <= 48; j++) { const u = j / 48; pts.push([mixn(A[0], B[0], u), mixn(A[1], B[1], u) + Math.sin(u * Math.PI) * d * .07 + Math.sin(u * Math.PI * (2 + i)) * Math.sin(e.t * (9 + i * 2.3)) * v * .02 * Math.sin(u * Math.PI)]) } P.curve(pts, v > .3 ? I.C(.55 + v * .4) : I.F(.5), .0014 + v * .0016) } } },
      { p: .8, live(P, I, e) { [['stoker', -.34, .985, .25], ['smoker', .72, .97, .23]].forEach(([k, x, y, h], i) => e.fig(P.g, x, y, h, k, e.t + i * 3)) } }
    ] },

    /* ================= the lake ================= */
    tube: { hz: .56, look: .12, L: [
      { p: 0, live(P, I) { wide(P, -2, .57, P.down(-.1, .57, [[0, I.T(.04, .3)], [.6, I.T(.15, .6)], [1, I.T(.46, .75)]])); wide(P, .56, 3, P.down(.56, 1.05, [[0, I.T(.42, .75)], [.3, I.T(.16, .6)], [1, I.T(.03, .4)]])) } },
      { p: .04, live(P, I, e) { P.glow(.3, .27, .7, I.C, .3 + .15 * e.b); P.disc(.3, .27, .118, I.T(.97, .22)) } },
      ...[[.07, .455, .055, .34, 3.1, 0], [.12, .5, .05, .24, 4.3, 2], [.18, .535, .035, .14, 6.1, 5]].map(([p, y, amp, l, fr, ph]) => ({ p, box: [-3, .3, 3, .565], still(P, I) {   /* three shores, each a tone nearer */
        const pts = [[-3, .562]], f = x => y - amp * (Math.sin(x * fr * .5 + ph) + .5 * Math.sin(x * fr * 1.13 + ph * 2) + .22 * Math.sin(x * fr * 2.7 + ph)) - .07 * Math.exp(-Math.pow((x + 1.25) / .8, 2)) * (l * 3); for (let x = -3; x <= 3; x += .025) pts.push([x, Math.min(.56, f(x))]); pts.push([3, .562]); P.poly(pts, P.down(y - .1, .56, [[0, I.T(l, .55)], [1, I.T(l + .1, .7)]])); P.curve(pts.slice(1, -1), I.F(.3), .0012) } })),
      { p: .2, live(P, I, e) {       /* the water: a line for every band, the low ones near you */
        const g = P.g; for (let i = 0; i < 34; i++) { const q = i / 34, y = .566 + Math.pow(q, 1.75) * .5, v = lev(e.s, .8 - q * .8), amp = (.0009 + q * .0065) * (.5 + 1.9 * v); g.beginPath(); for (let j = 0; j <= 110; j++) { const x = -2.9 + j / 110 * 5.8, yy = y + Math.sin(x * (26 - q * 18) + e.t * (1.1 - q * .4) + i * 1.9) * amp + Math.sin(x * 5 - e.t * .6 + i) * amp * .7; g[j ? 'lineTo' : 'moveTo'](x, yy) } g.strokeStyle = I.F(.1 + .16 * q + .3 * v); g.lineWidth = .0011 + q * .0014; g.stroke() }
        for (let i = 0; i < 30; i++) { const q = i / 30, y = .57 + Math.pow(q, 1.4) * .36, w = (.03 + .1 * q) * (.55 + .45 * Math.sin(i * 2.3 + e.t * 1.2)), dx = Math.sin(i * 1.7 + e.t * .8) * .012 * (1 + q * 2); P.rect(.3 + dx - w, y, w * 2, .0022 + q * .0034, I.T(.95, .35, .75 - q * .45)) } } },
      { p: .26, live(P, I, e) {      /* a boat with nobody hurrying in it */
        const x = -.62 + .22 * Math.sin(e.t * .02), y = .668 + .003 * Math.sin(e.t * .9), g = P.g; g.beginPath(); g.moveTo(x - .1, y - .013); g.quadraticCurveTo(x, y + .032, x + .1, y - .017); g.quadraticCurveTo(x, y - .001, x - .1, y - .013); g.fillStyle = I.T(.06, .3); g.fill(); g.strokeStyle = I.F(.7); g.lineWidth = .0014; g.stroke(); P.oval(x + .01, y - .032, .009, .02, I.T(.85, .15)); P.disc(x + .013, y - .06, .0085, I.T(.85, .15)); P.lines([[x + .015, y - .032, x - .075, y + .03]], I.F(.8), .002); P.disc(x + .085, y - .034, .005, I.C(1)); P.glow(x + .085, y - .034, .05, I.C, .5) } },
      { p: .5, box: [-3.3, .1, -.9, .86], still(P, I) {   /* the point with its pines, cut out of paper */
        const r = seeded(9); P.poly([[-3.3, .86], [-3.3, .64], [-2.3, .655], [-1.6, .7], [-1.02, .742], [-1.5, .79], [-2.4, .82]], P.across(-3.2, -1, [[0, I.T(.07, .4)], [1, I.T(.18, .5)]])); for (let i = 0; i < 21; i++) { const x = -3.2 + i * .092 + .03 * r(), h = (.23 + .26 * r()) * (1 - i * .022), y = .672 + i * .0032, w = h * .15; P.poly([[x, y - h], [x + w, y], [x - w, y]], P.across(x - w, x + w, [[0, I.T(.1 + .05 * r(), .5)], [.5, I.T(.13, .5)], [.52, I.T(.3, .55)], [1, I.T(.16, .5)]])); P.lines([[x, y, x, y + .018]], I.F(.3), .003) }
        P.rect(-1.56, .62, .2, .095, I.T(.24, .5)); P.poly([[-1.59, .622], [-1.46, .56], [-1.33, .622]], I.T(.5, .4)); P.rect(-1.49, .65, .04, .042, I.C(.95)) } },
      { p: .62, box: [.5, .5, 3.4, 1.08], still(P, I) {   /* the pier: planks, posts, three lamps, the end of the line */
        const A = [.62, .665], pt = (u, s) => { const z = 1 / mixn(8.5, 1, u); return [A[0] + (z - 1 / 8.5) * (1.55 + s * .62), A[1] + (z - 1 / 8.5) * .5] }; const L = [], E = [pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1)]; [.55, .75, .86, .93, .975].forEach(u => [0, 1].forEach(s => { const p = pt(u, s), z = 1 / mixn(8.5, 1, u); P.rect(p[0] - .012 * z * 1.5, p[1], .024 * z * 1.5, .2 * z, I.T(.12, .4)) }));
        P.poly(E, P.across(.6, 2.4, [[0, I.T(.62, .4)], [1, I.T(.2, .4)]]), I.F(.7), .002); for (let i = 1; i < 60; i++) { const u = 1 - Math.pow(1 - i / 60, 1.9); L.push([...pt(u, 0), ...pt(u, 1)]) } P.lines(L, I.B(.55), .0014) },
        live(P, I, e) { const pt = (u, s) => { const z = 1 / mixn(8.5, 1, u); return [.62 + (z - 1 / 8.5) * (1.55 + s * .62), .665 + (z - 1 / 8.5) * .5, z] }; [.1, .62, .83, .925].forEach((u, i) => { const [x, y, z] = pt(u, 0), h = .42 * z, v = lev(e.s, .1 + i * .1); P.lines([[x, y, x, y - h], [x, y - h, x - .06 * z, y - h]], I.F(.85), .008 * z); P.disc(x - .06 * z, y - h + .016 * z, .02 * z, I.T(1, .3)); P.glow(x - .06 * z, y - h + .016 * z, .3 * z, I.C, .4 + .5 * v) }); const p = pt(.79, .45); e.fig(P.g, p[0], p[1], .235, 'fisher', e.t) } },
      { p: 1, live(P, I, e) {        /* reeds: the only thing you could touch */
        const g = P.g, r = seeded(21); g.lineCap = 'round'; for (let i = 0; i < 64; i++) { const x = -3.1 + r() * (i < 44 ? 1.9 : .8) + (i < 44 ? 0 : 3.05), h = .13 + .24 * r(), sw = (Math.sin(e.t * .7 + x * 2.2) * .5 + Math.sin(e.t * 1.3 + i)) * .013 + e.b * .008, y = 1.06; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + .004, y - h * .6, x + sw + .02 * (r() - .5), y - h); g.strokeStyle = I.T(.1 + .24 * r(), .5); g.lineWidth = .0046; g.stroke(); if (r() > .66) { g.beginPath(); g.moveTo(x + sw * .9, y - h * .86); g.lineTo(x + sw, y - h * 1.02); g.strokeStyle = I.T(.5, .7); g.lineWidth = .0125; g.stroke() } } g.lineCap = 'butt' } }
    ] },

    /* ================= the quarry ================= */
    taste: { hz: .34, look: 0, L: [
      { p: 0, live(P, I) { wide(P, -2, .36, P.down(-.1, .36, [[0, I.T(.02, .2)], [.5, I.T(.08, .6)], [1, I.T(.34, .95)]])); wide(P, .34, 3, I.T(.08, .5)) } },
      { p: .08, box: [-3, .2, 3, .39], still(P, I) {   /* the edge of the world above, a few masts and spoil heaps */
        const r = seeded(4), pts = [[-3, .39]]; for (let x = -3; x <= 3; x += .05) pts.push([x, .335 - .035 * Math.max(0, Math.sin(x * 2.1 + 1)) - .02 * Math.max(0, Math.sin(x * 5.3)) - .004 * r()]); pts.push([3, .39]); P.poly(pts, I.T(.17, .7)); P.lines([[-1.92, .33, -1.92, .215], [1.45, .33, 1.45, .235], [1.45, .245, 1.56, .235], [-1.92, .23, -1.99, .24]], I.F(.6), .0015) } },
      { p: .2, box: [-3.3, .32, 3.3, 1.1], still(P, I) {   /* the hole: a record two kilometres wide, cut into the ground groove by groove */
        const g = P.g, N = 13; P.rect(-3.3, .345, 6.6, .75, P.down(.34, .6, [[0, I.T(.3, .8)], [1, I.T(.12, .6)]]));
        const L = []; for (let i = -26; i <= 26; i++) L.push([i * .035, .345, i * .42, 1.1]); P.lines(L, I.F(.05), .001);
        for (let i = 0; i < N; i++) { const q = i / N, rx = 2.42 * Math.pow(1 - q, .92) + .1, ry = rx * .165, cy = .53 + .345 * Math.pow(q, .86), dep = .036 * (1 - q * .35);
          /* the terrace you could walk on, then the wall that falls from it: records on their spines */
          P.oval(0, cy, rx, ry, P.across(-rx, rx, [[0, I.T(.58 - q * .2, .6)], [.5, I.T(.34 - q * .16, .7)], [1, I.T(.2 - q * .08, .6)]]), I.F(.6 - q * .25), .0014);
          const ix = rx * .955, iy = ry * .93; g.save(); g.beginPath(); g.ellipse(0, cy, ix, iy, 0, 0, TAU); g.clip(); P.rect(-ix, cy - iy, ix * 2, iy * 2, P.across(-ix, ix, [[0, I.T(.08, .6)], [.45, I.T(.2 - q * .06, .75)], [1, I.T(.36 - q * .1, .65)]]));
          const M = [], r = seeded(50 + i), hot = []; for (let a = 0; a <= 170; a++) { const u = Math.PI + a / 170 * Math.PI, X = Math.cos(u) * ix, Y = cy + Math.sin(u) * iy; (r() > .968 ? hot : M).push([X, Y, X * .985, Y + dep * (.7 + .3 * r())]) } P.lines(M, I.F(.26 - q * .1), .0011); P.lines(hot, I.C(1), .0034); g.restore() }
        P.oval(0, .876, .17, .03, I.T(.03, .5), I.F(.8), .0016) } },
      { p: .22, live(P, I, e) {      /* light runs in the grooves at thirty-three turns, much slower than the record */
        const N = 13; for (let i = 0; i < N; i++) { const q = i / N, rx = 2.42 * Math.pow(1 - q, .92) + .1, ry = rx * .165, cy = .53 + .345 * Math.pow(q, .86), v = lev(e.s, .95 - q * .9), a = e.t * (.11 + .012 * i) + i * 1.3; P.oval(0, cy, rx * .98, ry * .97, null, I.T(1, .55, .2 + .8 * v), .0018 + .0045 * v, a, a + .35 + 1.5 * v); if (i % 3 === 1) { const b = -e.t * .02 * (1 + i * .1) + i * 2.1, X = Math.cos(b) * rx * .975, Y = cy + Math.sin(b) * ry * .97; P.oval(X, Y - .011, .0042, .011, I.T(.95, .1)); P.disc(X, Y - .0255, .0042, I.T(.95, .1)); P.glow(X + .009, Y - .014, .035, I.C, .7) } } } },
      { p: .24, live(P, I, e) {      /* the spindle: one stone, older than the hole around it */
        P.glow(0, .52, .62, I.C, .16 + .3 * e.b); P.poly([[-.043, .878], [.012, .888], [.012, .165], [-.026, .18]], P.down(.16, .89, [[0, I.T(.95, .2)], [1, I.T(.34, .75)]])); P.poly([[.012, .888], [.046, .876], [.03, .18], [.012, .165]], P.down(.16, .89, [[0, I.T(.34, .5)], [1, I.T(.1, .7)]])); P.lines([[.012, .165, .012, .888]], I.F(.5), .001) } },
      { p: .5, live(P, I, e) {       /* the arm: a crane from the rim, its lamp stands where the track has got to */
        const u = clamp(e.prog == null ? .5 + .5 * Math.sin(e.t * .02) : e.prog), bx = 2.02, by = .36, tx = mixn(1.42, .3, u), ty = mixn(.5, .66, u), px = 1.78, py = .13, L = [], st = I.T(.85, .15); P.poly([[bx - .05, .62], [bx + .06, .62], [bx + .018, by - .2], [bx - .012, by - .2]], I.T(.2, .4), I.F(.6), .0014); void px; void py;
        const A = [bx, by - .17], n = 26, dx = (tx - A[0]) / n, dy = (ty - .13 - A[1]) / n, w = .022; for (let i = 0; i < n; i++) { const x = A[0] + dx * i, y = A[1] + dy * i; L.push([x, y - w * (1 - i / n * .6), x + dx, y + dy], [x, y, x + dx, y + dy - w * (1 - i / n * .6)], [x, y - w * (1 - i / n * .6), x + dx, y + dy - w * (1 - (i + 1) / n * .6)], [x, y, x + dx, y + dy]) } P.lines(L, st, .0014); P.lines([[bx, by - .2, bx, by - .3], [bx, by - .3, A[0] + dx * 15, A[1] + dy * 15], [bx, by - .3, 2.5, by - .14], [bx, by - .16, 2.5, by - .13]], st, .0014); P.rect(2.44, by - .14, .1, .06, I.T(.4, .4)); P.lines([[tx, ty - .13, tx, ty - .02]], st, .0014); P.poly([[tx - .017, ty - .02], [tx + .017, ty - .02], [tx + .006, ty + .008], [tx - .006, ty + .008]], I.C(1)); P.glow(tx, ty + .012, .13, I.C, .6 + .4 * e.b) } },
      { p: .9, box: [-3.6, .84, 3.6, 1.1], still(P, I) { P.poly([[-3.6, 1.1], [-3.6, .9], [-2.2, .915], [-1.2, .965], [-.4, 1.03], [.3, 1.04], [1.1, .985], [2.1, .92], [3.6, .89], [3.6, 1.1]], P.down(.88, 1.1, [[0, I.T(.3, .5)], [1, I.T(.06, .4)]]), I.F(.55), .002) } },
      { p: .9, live(P, I, e) { [['digger', -1.42, .985, .27], ['keeper', 1.35, .99, .275]].forEach(([k, x, y, h], i) => e.fig(P.g, x, y, h, k, e.t + i * 3)) } }
    ] }
  };
  RRPlaces.pen = pen; RRPlaces.inks = inks; RRPlaces.PLACES = PLACES; RRPlaces.has = k => !!PLACES[k];

  /* the still layers of a place at u pixels to one unit; two places are kept, the rest is let go */
  RRPlaces.prototype.make = function (k, u, slow) {
    const I = inks(this.o, k), key = I.key, have = this.made[k]; if (have) have.at = ++this.n || (this.n = 1);
    if (have && have.key === key && have.u >= u * .72 && !have.todo.length) return have;
    let M = have; if (!M || M.key !== key || M.u < u * .72) { M = this.made[k] = { key, u, I, at: this.n = (this.n || 0) + 1, C: [], todo: PLACES[k].L.map((l, i) => i).filter(i => PLACES[k].L[i].still) }; const L = Object.keys(this.made).sort((a, b) => this.made[a].at - this.made[b].at); while (L.length > (this.o.keep || 3)) delete this.made[L.shift()] }
    let n = slow ? 1 : 99; while (M.todo.length && n--) {
      const i = M.todo.shift(), l = PLACES[k].L[i], [x0, y0, x1, y1] = l.box, c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) * M.u); c.height = Math.ceil((y1 - y0) * M.u);
      const g = c.getContext('2d'); g.scale(M.u, M.u); g.translate(-x0, -y0); g.lineJoin = 'round'; l.still(pen(g), M.I); M.C[i] = c;
    }
    return M;
  };
  RRPlaces.prototype.warm = function (k, u) { const M = this.make(k, u, true); return !M.todo.length };

  /* draw the place. cx, cy: where its middle is on the screen; h: its height in pixels; look: how far you have turned
     (in picture heights); push: 0 seen through the window from afar … 1 you are there (near layers come forward) */
  RRPlaces.prototype.draw = function (x, k, o) {
    const D = PLACES[k]; if (!D) return; const h = o.h, dpr = x.getTransform().a || 1, M = this.make(k, Math.min(o.max || 1000, h * dpr)), I = M.I, push = o.push == null ? 1 : o.push;
    const e = { t: o.t || 0, s: o.spec, b: o.bz || 0, prog: o.prog, fig: (g, X, Y, hh, kind, t) => { if (!o.fig || h * hh < 9) return; o.fig(g, X, Y, hh, kind, t, I) } };
    x.save(); if (o.clip) { x.beginPath(); o.clip.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.clip() } x.globalAlpha = o.a == null ? 1 : o.a; x.globalCompositeOperation = 'source-over';
    D.L.forEach((l, i) => {
      if (o.far && l.p > o.far) return;
      const z = h * (1 - (1 - push) * .3 * l.p), par = 1 + l.p * .42; x.save(); x.translate(o.cx - (o.look || 0) * par * z, o.cy + (D.hz - .5) * h); x.scale(z, z); x.translate(0, -D.hz);
      if (M.C[i]) { const b = l.box; x.drawImage(M.C[i], b[0], b[1], M.C[i].width / M.u, M.C[i].height / M.u) } if (l.live && !(o.still && l.p > .9)) l.live.call(l, pen(x), I, e); x.restore();
    });
    x.restore();
  };
  /* a small picture of the place for windows far away: redrawn a few times a second */
  RRPlaces.prototype.snap = function (k, o) {
    const s = this.snaps[k] || (this.snaps[k] = { t: -9 }), now = o.t; if (!s.c) { s.c = document.createElement('canvas'); s.c.width = 1200; s.c.height = 300 }
    const key = inks(this.o, k).key; if (s.key === key && now - s.t < (o.every || .16) && now >= s.t) return s.c; s.key = key; s.t = now; const g = s.c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0);
    this.draw(g, k, Object.assign({}, o, { cx: 600, cy: 150, h: 300, look: PLACES[k].look, push: 0, clip: null, a: 1 })); return s.c;
  };
  /* how far you can turn before the picture ends */
  RRPlaces.prototype.reach = (W, h) => Math.max(0, (HALF - W / 2 / h - .05) / 1.0);
  G.RRPlaces = RRPlaces;
})(typeof window !== 'undefined' ? window : this);
