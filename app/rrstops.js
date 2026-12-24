/* rrstops — the places inside the places: where a micro-station is. The ride (rrmove.js) ends here; tools/city_ext/skin.js changes the picture.
   Rule: one idea in each picture and much empty room around it. The picture tells the music before you read the name:
     Global       a round square; around the fountain stand the musicians of the world, one group for each country.
                  Turn, and the group you face wakes up and plays; the others stay stone
     Powerhouse   a factory at night that still runs, for nobody. Noise is the fuse room: too much, too near, broken lines.
                  Drone is the cable tunnel: almost nothing, and it does not end. Dark ambient is the tower from inside
     Lakefield    the same lake from its different edges: a boathouse (folk), the horn in the fog (shoegaze), the weir
                  (no wave), the lido (psychedelia)
   Drawn with a real camera, so one step to the side is a step. Only the ink, the paper and the colour of the station.

     const st = new RRStops({ bg, fg, col: css, crowd });
     st.draw(ctx, 'global/square', { W, H, t, spec, b, turn, move })     turn: which way you look (in countries), move: how far you walked */
(function (G) {
  'use strict';
  const TAU = Math.PI * 2, S = Math.sin, K = Math.cos, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, soft = v => { v = clamp(v); return v * v * (3 - 2 * v) };
  const seeded = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }, NEAR = .2;
  function View(x, W, H, cam) { this.x = x; this.W = W; this.H = H; this.set(cam) }
  View.prototype = {
    set(c) { this.c = c; this.co = K(c.yaw || 0); this.si = S(c.yaw || 0); this.cp = K(c.pitch || 0); this.sp = S(c.pitch || 0); this.f = c.f; this.hx = this.W * (c.hx == null ? .5 : c.hx); this.hy = this.H * (c.hy == null ? .5 : c.hy) },
    v(p) { const c = this.c, X = p[0] - c.x, Y = p[1] - c.y, Z = p[2] - c.z, a = X * this.co - Z * this.si, b = X * this.si + Z * this.co; return [a, Y * this.cp - b * this.sp, Y * this.sp + b * this.cp] },
    s(v) { return [this.hx + this.f * v[0] / v[2], this.hy - this.f * v[1] / v[2], this.f / v[2]] },
    p(X, Y, Z) { const v = this.v([X, Y, Z]); return v[2] < NEAR ? null : [...this.s(v), v[2]] },
    clip(L, open) { const V = L.map(p => this.v(p)), o = [], n = V.length; for (let i = 0; i < (open ? n - 1 : n); i++) { const a = V[i], b = V[(i + 1) % n], A = a[2] >= NEAR, B = b[2] >= NEAR; if (A) o.push(a); if (A !== B) { const u = (NEAR - a[2]) / (b[2] - a[2]); o.push(a.map((q, j) => q + (b[j] - q) * u)) } } if (open && V[n - 1][2] >= NEAR) o.push(V[n - 1]); return o.map(v => this.s(v)) },
    poly(L, f, st, w) { const q = this.clip(L); if (q.length < 3) return; const x = this.x; x.beginPath(); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); if (f) { x.fillStyle = f; x.fill() } if (st) { x.strokeStyle = st; x.lineWidth = w || 1; x.stroke() } },
    line(L, st, w) { const q = this.clip(L, 1); if (q.length < 2) return; const x = this.x; x.beginPath(); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.strokeStyle = st; x.lineWidth = w || 1; x.stroke() },
    rod(a, b, r, f) { const p = this.p(...a), q = this.p(...b); if (!p || !q) return; const x = this.x, d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / d, ny = (q[0] - p[0]) / d, R = Math.max(.4, r * p[2]), Q = Math.max(.4, r * q[2]); x.beginPath(); x.moveTo(p[0] + nx * R, p[1] + ny * R); x.lineTo(q[0] + nx * Q, q[1] + ny * Q); x.lineTo(q[0] - nx * Q, q[1] - ny * Q); x.lineTo(p[0] - nx * R, p[1] - ny * R); x.closePath(); x.fillStyle = f; x.fill() },
    /* a box: only the sides you can see, each its own tone: front, side, top */
    box(X, Y, Z, w, h, d, tone, st) { const a = X - w / 2, b = X + w / 2, y = Y + h, m = Z - d / 2, n = Z + d / 2, c = this.c, F = []; if (c.x < a) F.push([[[a, Y, m], [a, Y, n], [a, y, n], [a, y, m]], 1]); if (c.x > b) F.push([[[b, Y, m], [b, Y, n], [b, y, n], [b, y, m]], 1]); if (c.y > y) F.push([[[a, y, m], [b, y, m], [b, y, n], [a, y, n]], 2]); if (c.y < Y) F.push([[[a, Y, m], [b, Y, m], [b, Y, n], [a, Y, n]], 1]); if (c.z < m) F.push([[[a, Y, m], [b, Y, m], [b, y, m], [a, y, m]], 0]); F.forEach(([q, i]) => this.poly(q, tone(i), st, .8)) },
    glow(X, Y, Z, r, C, a) { const q = this.p(X, Y, Z); if (!q) return; const x = this.x, R = r * q[2], g = x.createRadialGradient(q[0], q[1], 0, q[0], q[1], R); g.addColorStop(0, C(a)); g.addColorStop(.4, C(a * .34)); g.addColorStop(1, C(0)); x.fillStyle = g; x.fillRect(q[0] - R, q[1] - R, 2 * R, 2 * R) },
    dot(X, Y, Z, r, f) { const q = this.p(X, Y, Z); if (!q) return; const x = this.x; x.beginPath(); x.arc(q[0], q[1], Math.max(.5, r * q[2]), 0, TAU); x.fillStyle = f; x.fill() },
    sky(st, y0, y1) { const x = this.x, g = x.createLinearGradient(0, y0 == null ? 0 : y0, 0, y1 == null ? this.H : y1); st.forEach(([p, c]) => g.addColorStop(p, c)); x.fillStyle = g; x.fillRect(0, 0, this.W, this.H) }
  };
  const lev = (s, u) => s ? s[Math.min(31, Math.max(0, Math.floor(u * 32)))] || 0 : 0;

  function RRStops(o) { this.o = o }
  RRStops.prototype.draw = function (x, id, e) {
    /* the places built as rooms (rrsites.js), and the way up to every one of them */
    if (G.RRSites && G.RRSites.has(id) && (e.out != null || !PLACE[id])) { this.sites = this.sites || new G.RRSites(); x.save(); x.beginPath(); x.rect(0, 0, e.W, e.H); x.clip(); const ok = this.sites.draw(x, id, Object.assign({ t: 0, b: 0, move: 0 }, e), this); x.restore(); return ok }
    const D = PLACE[id]; if (!D) return; const I = this.inks(id); const q = Object.assign({ t: 0, b: 0, move: 0, turn: 0 }, e); x.save(); x.beginPath(); x.rect(0, 0, q.W, q.H); x.clip(); D(new View(x, q.W, q.H, { x: 0, y: 1.5, z: 0, f: q.H }), I, q, this); x.restore();
  };
  /* a visit, w seconds after you got there: up to the building, through the lit door, and then slowly on inside. e as in draw, and
     name (over the door), look (the head turned, in radians), calm (no approach). Places without a building begin inside */
  const WALK = 4.4, DOOR = .8; let page = null;
  RRStops.prototype.visit = function (x, id, w, e) {
    const R = G.RRSites, D = R && R.PLACE[id], T = D && D.out && !e.calm && !(this.sites && this.sites.no) ? WALK : 0, v = Math.max(0, w - T), q = Object.assign({}, e, { out: null, move: /works|cable/.test(id) ? v * .45 : .5 - .5 * K(v * .09) });
    this.outside = w < T; if (w >= T) return this.draw(x, id, q); if (this.draw(x, id, Object.assign({}, e, { out: clamp(w / T) })) === false || w < T - DOOR) return;
    page = page || document.createElement('canvas'); const c = x.canvas; if (page.width !== c.width || page.height !== c.height) { page.width = c.width; page.height = c.height } const p = page.getContext('2d'); p.setTransform(x.getTransform()); this.draw(p, id, q);
    const u = clamp((w - T + DOOR) / DOOR); x.save(); x.globalAlpha *= u * u * (3 - 2 * u); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(page, 0, 0); x.restore();
  };
  /* what a place is made of: T the main stuff, K the second, X the third. In a theme of one colour all three are that colour */
  const STUFF = {
    'global/square': ['#3a72a8', '#b0583c', '#d2b48a'], 'cellar/works': ['#a04e30', '#77736a', '#86a8a6'], 'cellar/fuse': ['#8d8f88', '#d9793c', '#d9793c'], 'cellar/cable': ['#77736a', '#d9793c', '#a04e30'], 'cellar/cooling': ['#a8937c', '#77736a', '#ffb76a'],
    'tube/boathouse': ['#4c8290', '#a4703f', '#ffd9a0'], 'tube/fog': ['#7f9ea4', '#a8503a', '#e0a868'], 'tube/weir': ['#8f897c', '#4c8290', '#4c8290'], 'tube/lido': ['#5b6a9a', '#c98468', '#2f93a0'] };
  RRStops.prototype.inks = function (id) {
    const col = this.o.col, at = id.split('/')[0], o = { bg: this.o.bg, fg: this.o.fg, col: typeof col === 'function' ? col : () => col }, I = G.RRPlaces.inks(o, at), one = o.col('club') === o.col('fresh') && !this.o.many, Q = STUFF[id];
    this.ac = o.col(at); if (one || !Q) { I.K = I.X = I.T; return I }
    const rgb = c => { const m = String(c).match(/\d+/g); return c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : m.slice(0, 3).map(Number) }, bg = rgb(I.B()), fg = rgb(I.F()), g = I.light ? .72 : 1;
    const of = w => (l, m = 0, a) => `rgba(${bg.map((v, i) => { const q = v + (fg[i] - v) * l * g, z = v + (w[i] - v) * Math.min(1, l * (I.light ? 1.1 : 1.35)); return Math.round(q + (z - q) * Math.min(1, m * 1.5)) })},${a == null ? 1 : clamp(a).toFixed(3)})`;
    [I.T, I.K, I.X] = Q.map(c => of(rgb(c))); return I;
  };
  /* a person of rrcast in a View: X, Z where they stand, face: 0 looks along +z */
  RRStops.prototype.man = function (V, I, e, key, o, X, Y, Z, tall, face) {
    const w = this.o.crowd; if (!w || !w.up) return; const v = V.v([X, Y, Z]); if (v[2] < .6) return; const s = V.s(v), h = tall * s[2]; if (h < 8 || s[0] < -h || s[0] > V.W + h) return; const a = (face || 0) - (V.c.yaw || 0), yaw = Math.atan2(S(a), -K(a)) + Math.atan2(v[0], v[2]);
    const m = V.x.getTransform(); w.show(V.x, key, Object.assign({ yaw, tilt: clamp(Math.atan2(V.c.y - Y - tall * .5, v[2]) + (V.c.pitch || 0), -.32, .32), ink: w.inks(this.o.bg, this.o.fg, this.ac) }, o), s[0], s[1], h, e.t * 1000, Math.hypot(m.a, m.b));
  };
  const shade = (V, I, X, Z, r, a) => { const p = V.p(X, 0, Z); if (!p) return; const x = V.x, R = r * p[2]; x.save(); x.translate(p[0], p[1]); x.scale(1, clamp(V.c.y / p[3], .06, .5)); const g = x.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, I.light ? `rgba(18,20,30,${a * .5})` : `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-R, -R, 2 * R, 2 * R); x.restore() };

  const PLACE = {
    /* ============================== Global: the round square ============================== */
    'global/square'(V, I, e, me) {
      const L = G.RRBand.LAND, N = L.length, W = V.W, H = V.H, x = V.x, port = H > W, R = 8.4, turn = e.turn, now = Math.round(turn), off = turn - now;
      const rr = a => R / Math.pow(Math.pow(Math.abs(K(a)), 3) + Math.pow(Math.abs(S(a)), 3), 1 / 3) * .94, at = (a, r) => { const q = a - turn / N * TAU, k = r / R * rr(a); return [S(q) * k, K(q) * k] };
      V.set({ x: 0, y: 1.62, z: -7.4, f: port ? W * 1.75 : Math.min(W * 1.02, H * 1.95), hy: port ? .46 : .47 }); const hor = V.hy;
      V.sky([[0, I.T(.02, .1)], [.55, I.T(.06, .5)], [1, I.T(.2, .8)]], 0, hor); x.fillStyle = I.K(.11, .6); x.fillRect(0, hor, W, H - hor);
      /* the globe of the station, far behind the roofs */
      { const r = H * .21, cx = W / 2 - off * W * .16, cy = hor - H * .16, a0 = turn * .45 + e.t * .02; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fillStyle = I.T(.13, .55); x.fill(); x.save(); x.clip(); x.strokeStyle = I.F(.2); x.lineWidth = 1; x.beginPath(); for (let i = 0; i < 9; i++) { const c = K(a0 + i / 9 * Math.PI) * r; x.moveTo(cx + Math.abs(c), cy); x.ellipse(cx, cy, Math.abs(c), r, 0, 0, TAU) } for (let i = -3; i <= 3; i++) { const y = S(i / 4 * Math.PI / 2) * r, w = Math.sqrt(r * r - y * y); x.moveTo(cx + w, cy + y); x.ellipse(cx, cy + y, w, w * .1, 0, 0, TAU) } x.stroke(); x.restore() }
      /* a low town around: one flat tone, a few windows */
      { const q = seeded(7); for (let i = 0; i < 64; i++) { const a = i / 64 * TAU + q() * .05, h = 1.8 + 2.9 * q(), w = 2 + 1.4 * q(), lit = q(), p = at(a, 22); if (p[1] < -2) continue; const P = V.p(p[0], 0, p[1]); if (!P) continue; const X = P[0], ww = w * P[2], hh = h * P[2]; x.fillStyle = I.T(.075 + .03 * lit, .5); x.fillRect(X - ww / 2, P[1] - hh, ww, hh); if (lit > .45) for (let j = 0; j < 4; j++) { const on = lev(e.spec, (i * 7 + j * 5) % 32 / 32); x.fillStyle = I.C(.12 + .5 * on); x.fillRect(X - ww * .3 + j % 2 * ww * .4, P[1] - hh * (.82 - (j >> 1) * .28), ww * .09, hh * .1) } } }
      /* the paving: rounded squares and the rays to each country */
      for (const r of [3.3, 5.2, 6.7, 10]) { let P = []; for (let i = 0; i <= 96; i++) { const q = at(i / 96 * TAU, r); P.push([q[0], 0, q[1]]) } V.line(P, I.F(r === 6.7 ? .3 : .13), 1) }
      for (let i = 0; i < N; i++) { const a = (i + .5) / N * TAU, p = at(a, 3.3), q = at(a, 6.7); V.line([[p[0], 0, p[1]], [q[0], 0, q[1]]], I.F(.12), 1) }
      { const p = at(now / N * TAU, 3.4), q = at(now / N * TAU, 7.2), u = 1 - Math.abs(off) * 1.6; V.line([[p[0], .01, p[1]], [q[0], .01, q[1]]], I.C(.8 * clamp(u)), 2) }
      /* the lamps: a string from post to post behind the groups */
      const post = i => at((i + .5) / N * TAU, 10); for (let i = 0; i < N; i++) { const a = post(i), b = post(i + 1); if (a[1] < -3 && b[1] < -3) continue; V.rod([a[0], 0, a[1]], [a[0], 3.7, a[1]], .025, I.T(.3, .3)); const P = []; for (let j = 0; j <= 12; j++) { const u = j / 12; P.push([mix(a[0], b[0], u), 3.7 - .62 * S(u * Math.PI), mix(a[1], b[1], u)]) } V.line(P, I.F(.3), 1); P.forEach((p, j) => { if (j % 2 || j === 0 || j === 12) return; const on = .5 + .5 * lev(e.spec, (i * 3 + j) % 20 / 20); V.dot(p[0], p[1] - .06, p[2], .05, I.T(1, .45, .55 + .45 * on)); V.glow(p[0], p[1] - .06, p[2], .55, I.C, .16 * on) }) }
      /* everything that stands up, far to near */
      const Q = []; L.forEach(([id, name, who], i) => { const p = at(i / N * TAU, R); if (p[1] > -3) Q.push([p[1], () => group(i, id, name, who, p)]) });
      const group = (i, id, name, who, p) => {
        let d = Math.abs(((i - turn) % N + N * 1.5) % N - N / 2); const live = soft(1.35 - d * 2.4), a = Math.atan2(p[0], p[1]), n = who.length, w = n * 1.25 + .5; shade(V, I, p[0], p[1], 2, .8);
        /* the plinth: a low drum of stone with the name on it */
        const P = V.p(p[0], .55, p[1]), B = V.p(p[0], 0, p[1]); if (!P || !B) return; const wd = w / 2 * P[2], ry = wd * .13, hh = B[1] - P[1]; x.beginPath(); x.ellipse(P[0], P[1] + hh, wd, ry, 0, 0, Math.PI); x.lineTo(P[0] - wd, P[1]); x.ellipse(P[0], P[1], wd, ry, 0, Math.PI, 0, true); x.closePath(); const g = x.createLinearGradient(P[0] - wd, 0, P[0] + wd, 0); g.addColorStop(0, I.X(.4, .6)); g.addColorStop(.4, I.X(.28, .6)); g.addColorStop(1, I.X(.1, .6)); x.fillStyle = g; x.fill(); x.beginPath(); x.ellipse(P[0], P[1], wd, ry, 0, 0, TAU); x.fillStyle = I.X(.5, .55); x.fill(); x.strokeStyle = I.C(.2 + .7 * live); x.lineWidth = 1 + live; x.stroke();
        x.font = `600 ${Math.max(6, .27 * P[2])}px Geologica, sans-serif`; x.textAlign = 'center'; x.fillStyle = live > .05 ? I.C(.45 + .55 * live) : I.F(.45); x.fillText(name.toUpperCase(), P[0], P[1] + ry + hh * .56); x.textAlign = 'left';
        if (live > .02) V.glow(p[0], 1.5, p[1], 2.6, I.C, .1 * live * (1 + e.b));
        who.forEach((m, j) => { const o = (j - (n - 1) / 2) * 1.2, X = p[0] + K(a) * o, Z = p[1] - S(a) * o; me.man(V, I, e, id + j, { ...G.RRBand.pose(m, e.t, live), stone: 1 - .92 * live }, X, .56, Z + (j ? .12 : 0), 2.0, Math.PI + a - o * .32) });
      };
      /* people: a round between the fountain and the stones, some stop to listen */
      [['yuki', 'stroll', 1, .3, 5.8], ['jonas', 'walk', -1, 2.2, 5.1], ['lin', 'cool', 1, 3.9, 6.1], ['kemal', 'proud', -1, 5.2, 5.6]].forEach(([w, how, dir, a0, r], i) => { const D = me.o.crowd && me.o.crowd.up && me.o.crowd.cast.D.clips[how]; if (!D) return; const v = D.speed * 1.7, a = a0 + dir * e.t * v / (r * 1.02), p = at(a, r), h = a - turn / N * TAU + dir * Math.PI / 2; if (p[1] > -4) Q.push([p[1], () => { shade(V, I, p[0], p[1], .5, .8); me.man(V, I, e, 'walk' + i, { who: w, clip: how, t: e.t }, p[0], 0, p[1], 1.75, h) }]) });
      { const a = now / N * TAU + .16, p = at(a, 5.5), b = at(a - .36, 5.7), w = clamp(1.4 - Math.abs(off) * 3); void w; [[p, 'mira', 'wait2', 5], [b, 'ade', 'talk2', 2]].forEach(([p, who, c, t0], i) => Q.push([p[1], () => { shade(V, I, p[0], p[1], .5, .8); x.save(); x.globalAlpha *= clamp(2.2 - Math.abs(off) * 5); me.man(V, I, e, 'look' + i, { who, clip: c, t: e.t + t0, pin: 1 }, p[0], 0, p[1], 1.72, (i ? .25 : -.2)); x.restore() }])) }
      /* the fountain: a shallow basin, thirty-two jets, the sound is their height */
      Q.push([0, () => { const oval = (r, y, f, st, w) => { const P = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * TAU; P.push([S(a) * r, y, K(a) * r]) } V.poly(P, f, st, w) }; shade(V, I, 0, 0, 3, .7); oval(1.95, .02, I.T(.1, .3)); const B = []; for (let i = 0; i <= 32; i++) { const a = Math.PI / 2 + i / 32 * Math.PI; B.push([S(a) * 1.9, 0, K(a) * 1.9]) } for (let i = 32; i >= 0; i--) { const a = Math.PI / 2 + i / 32 * Math.PI; B.push([S(a) * 1.9, .3, K(a) * 1.9]) } V.poly(B, I.X(.24, .6)); oval(1.9, .3, I.X(.5, .55)); oval(1.72, .3, I.T(.26, .9), I.F(.35)); for (let i = 1; i < 4; i++) oval(1.72 * ((i / 4 + e.t * .08) % 1), .3, null, I.F(.16));
        for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, v = .22 + .95 * lev(e.spec, (i < 16 ? i : 31 - i) / 16), X = S(a) * 1.3, Z = K(a) * 1.3, P = []; for (let j = 0; j <= 8; j++) { const u = j / 8; P.push([X * (1 - u * .32), .3 + v * 4 * u * (1 - u), Z * (1 - u * .32)]) } V.line(P, I.T(.95, .25, .5), 1.3); V.dot(X * .84, .3 + v, Z * .84, .012, I.T(1, .2, .9)) } }]);
      Q.sort((a, b) => b[0] - a[0]).forEach(q => q[1]());
    },

    /* ============================== Powerhouse: the works ============================== */
    'cellar/works'(V, I, e, me) {
      const W = V.W, H = V.H, x = V.x, port = H > W, mv = e.move, FAR = 46, BAY = 5.2, q0 = Math.floor(mv / BAY); V.set({ x: .3 + .12 * S(e.t * .13), y: 1.62, z: mv, f: port ? W * 1.15 : Math.min(W * .62, H * 1.3), hy: .5, yaw: .05 * S(e.t * .09) });
      const fog = z => Math.exp(-Math.max(0, z - mv) / 15); V.sky([[0, I.T(.02, .3)], [1, I.T(.03, .3)]]); V.glow(0, 2.2, mv + 44, 9, I.C, .5 + .12 * e.b);
      const wall = 5.4, top = 6.2; for (let i = 9; i >= 0; i--) { const z = (q0 + i) * BAY, n = z + BAY, f = fog(z + 1.5), r = seeded(q0 + i + 40), lampOn = r() > .42;
        V.poly([[-wall, 0, z], [wall, 0, z], [wall, 0, n], [-wall, 0, n]], I.K(.07 + .13 * f, .5)); V.poly([[wall, 0, z], [wall, top, z], [wall, top, n], [wall, 0, n]], I.T(.03 + .07 * f, .35)); V.poly([[-wall, 0, z], [-wall, top, z], [-wall, top, n], [-wall, 0, n]], I.T(.03 + .11 * f, .4));
        /* tall windows on the left, the light they let fall */
        V.poly([[-wall + .01, 1.7, z + 1.2], [-wall + .01, 5.2, z + 1.2], [-wall + .01, 5.2, z + 3.9], [-wall + .01, 1.7, z + 3.9]], I.X(.62, .75, .15 + .6 * f)); for (let j = 1; j < 4; j++) V.line([[-wall + .02, 1.7, z + 1.2 + j * .675], [-wall + .02, 5.2, z + 1.2 + j * .675]], I.B(.8), 1.5); for (let j = 1; j < 5; j++) V.line([[-wall + .02, 1.7 + j * .7, z + 1.2], [-wall + .02, 1.7 + j * .7, z + 3.9]], I.B(.8), 1.2);
        V.poly([[-4.6, .01, z + 1.5], [-.9, .01, z + 1.1], [-.9, .01, z + 3.7], [-4.6, .01, z + 4.1]], I.X(.6, .8, .2 * f));
        /* the frame of the hall */
        V.rod([-wall, 0, z], [-wall, top, z], .09, I.T(.1 + .16 * f, .3)); V.rod([wall, 0, z], [wall, top, z], .09, I.T(.08 + .14 * f, .3)); V.rod([-wall, top, z], [wall, top, z], .11, I.T(.08 + .14 * f, .3)); V.line([[-wall, 4.9, z], [-3.6, top, z]], I.F(.3 * f), 1.4); V.line([[wall, 4.9, z], [3.6, top, z]], I.F(.3 * f), 1.4);
        [4.4, 4.75].forEach((y, k) => V.rod([wall - .25, y, z], [wall - .25, y, n], .1 - k * .03, I.T(.1 + .24 * f, .3)));
        if (lampOn) { const l = [2.7, 4.4, z + 2.6]; V.line([[l[0], top, l[2]], l], I.F(.3 * f), 1); V.poly([[l[0] - .3, l[1], l[2]], [l[0] + .3, l[1], l[2]], [l[0] + .1, l[1] + .2, l[2]], [l[0] - .1, l[1] + .2, l[2]]], I.T(.3 * f + .05, .3)); const br = f * (.75 + .25 * S(e.t * .7 + i * 9)); V.poly([l, [l[0] - 1.5, 0, l[2]], [l[0] + 1.5, 0, l[2]]], I.C(.05 * br)); V.glow(l[0], l[1] - .05, l[2], .9, I.C, .6 * br) }
        /* two belts coming towards you with what the works make: blank records, by the thousand */
        for (const [X, dir, sp] of [[-1.9, -1, .55], [2.7, 1, .3]]) { const bw = .62, y = .86; V.poly([[X - bw, .72, z], [X - bw, y, z], [X - bw, y, n], [X - bw, .72, n]], I.T(.05 + .1 * f, .3)); V.poly([[X + bw, .72, z], [X + bw, y, z], [X + bw, y, n], [X + bw, .72, n]], I.T(.06 + .16 * f, .3)); V.poly([[X - bw, y, z], [X + bw, y, z], [X + bw, y, n], [X - bw, y, n]], I.T(.06 + .12 * f, .3), I.F(.35 * f), 1); [z + .3, z + 2.9].forEach(k => [-1, 1].forEach(s => V.rod([X + s * bw * .9, 0, k], [X + s * bw * .9, .74, k], .04, I.T(.07 + .16 * f, .3))));
          const st = 1.3, ph = ((e.t * sp * dir) % st + st) % st; for (let k = Math.floor(BAY / st) + 1; k >= -1; k--) { const zz = Math.ceil(z / st) * st + k * st + ph; if (zz < z || zz >= n || zz < mv + .5) continue; const F = fog(zz), P = []; for (let a = 0; a <= 28; a++) P.push([X + S(a / 28 * TAU) * .46, y + .03, zz + K(a / 28 * TAU) * .46]); V.poly(P, I.T(.1 + .1 * F, .2), I.T(.9, .2, F), 1.2); const M = P.map(p => [X + (p[0] - X) * .3, y + .035, zz + (p[2] - zz) * .3]); V.poly(M, I.C(.9 * F)); V.line(P.map(p => [X + (p[0] - X) * .7, y + .034, zz + (p[2] - zz) * .7]), I.F(.22 * F), 1) } }
        /* the press: it comes down whether anyone is there or not */
        if ((q0 + i) % 2 === 0) { const zz = z + 2.6, u = Math.pow(.5 + .5 * S(e.t * 1.15 + (q0 + i) * 1.3), 8), X = -1.9, y = 1.05 + (1 - u) * .85; V.box(X, 0, zz, .1, 0, 0, () => ''); [-1, 1].forEach(s => V.rod([X + s * .85, 0, zz], [X + s * .85, 3.2, zz], .07, I.T(.1 + .25 * f, .25))); V.box(X, 3.05, zz, 1.9, .45, .7, k => I.T([.26, .14, .4][k] * (.3 + f), .3), I.F(.3 * f)); V.rod([X, y + .25, zz], [X, 3.05, zz], .12, I.T(.5 * f + .06, .2)); V.box(X, y, zz, 1.2, .26, .7, k => I.T([.34, .18, .5][k] * (.3 + f), .3), I.C(.7 * f)) }
      }
      /* the rail above: hooks bring the finished ones back, each with its own light */
      V.line([[.55, 3.9, mv - 2], [.55, 3.9, mv + FAR]], I.F(.35), 2); const st = 2.6, ph = (e.t * .32) % st; for (let k = 13; k >= 0; k--) { const zz = Math.ceil(mv / st) * st + k * st - ph; if (zz < mv + 1.6) continue; const n = k + Math.ceil(mv / st), f = fog(zz), sw = .07 * S(e.t * 1.1 + n * 1.7), tw = e.t * .5 + n * 1.3, al = clamp((zz - mv - 1.6) * .8); if (al <= 0) continue; x.save(); x.globalAlpha *= al;
        V.line([[.55, 3.9, zz], [.55 + sw, 3.52, zz]], I.F(.8 * f), 1.6); const disc = (r, fill, st2, w) => { const P = []; for (let a = 0; a <= 32; a++) P.push([.55 + sw + S(a / 32 * TAU) * r * K(tw), 3.06 + K(a / 32 * TAU) * r, zz + S(a / 32 * TAU) * r * S(tw)]); V.poly(P, fill, st2, w) };
        disc(.46, I.K(.12 + .14 * f, .3), I.T(.95, .15, .25 + .75 * f), 1.3); disc(.3, null, I.F(.2 * f), 1); disc(.14, n % 3 ? I.X(.75 * f + .1, .8) : I.C(f)); x.restore() }
      /* one person, far away, with their back to you */
      { const z = mv + 19; shade(V, I, 1.05, z, .6, .7); me.man(V, I, e, 'one', { who: 'oskar', clip: 'sweep', t: e.t }, 1.15, 0, z, 1.78, .3) }
    },

    /* noise: the fuse room. Too much, too near */
    'cellar/fuse'(V, I, e, me) {
      const W = V.W, H = V.H, x = V.x, r = seeded(99), cut = Math.floor(e.t * 2.2), n = seeded(cut * 31 + 7), sh = .004 + .012 * e.b; V.sky([[0, I.T(.02, .1)], [1, I.T(.05, .3)]]); x.save(); x.translate(W / 2, H / 2); x.rotate(-.075); x.scale(1.18, 1.18); x.translate(-W / 2 + (n() - .5) * W * sh, -H / 2 + (n() - .5) * H * sh);
      /* cabinets: columns of switches with hardly a gap; a tenth of them slip sideways at every jolt */
      const cw = H * .058, N = Math.ceil(W * 1.25 / cw), rows = 26, rh = H * 1.25 / rows; for (let c = 0; c < N; c++) { const X = -W * .12 + c * cw, w = r(), slip = n() > .88 ? (n() - .5) * cw * 1.4 : 0, v = lev(e.spec, (c * 5 % 32) / 32); x.fillStyle = I.T(.07 + .09 * w, .25); x.fillRect(X, -H * .15, cw - 2, H * 1.3); for (let j = 0; j < rows; j++) { const q = r(), y = -H * .12 + j * rh + slip * (j % 5 ? 0 : 1), on = q < .1 + v * .55; if (q > .93) continue; if (w < .3) { x.fillStyle = on ? I.T(1, .1) : I.T(.3, .2); x.fillRect(X + cw * .2 + slip, y, cw * .16, rh * .74); x.fillRect(X + cw * .55 + slip, y, cw * .16, rh * .74) } else if (w < .7) { x.fillStyle = on ? (q < .06 ? I.K(1, 1) : I.C(1)) : I.T(.22, .3); x.fillRect(X + cw * .12 + slip, y, cw * (.2 + q * .66), rh * .3); x.fillStyle = I.T(.5, .1); x.fillRect(X + cw * .12, y + rh * .5, cw * .7, 1.2) } else { x.strokeStyle = on ? I.T(1, 0) : I.F(.4); x.lineWidth = on ? 2.4 : 1; x.beginPath(); x.moveTo(X + cw * .15, y); x.lineTo(X + cw * (.4 + q * .4) + slip, y + rh * .8); x.lineTo(X + cw * .8, y + rh * .1); x.stroke() } } }
      /* the arcs: broken lines across everything */
      for (let k = 0; k < 7; k++) { const v = lev(e.spec, k / 8), y0 = H * (.08 + .14 * k), a = [], q = seeded(cut * 7 + k * 131); let y = y0; x.beginPath(); for (let i = 0; i <= 60; i++) { const X = -W * .1 + i / 60 * W * 1.2; y = y0 + (q() - .5) * H * (.015 + .2 * v * (q() > .8 ? 1 : .25)); a.push([X, y]); x[i && q() > .06 ? 'lineTo' : 'moveTo'](X, y) } x.strokeStyle = k % 3 ? I.T(1, .05, .85) : k ? I.C(1) : I.K(1, 1); x.lineWidth = k % 3 ? 1.6 : 3.2; x.stroke() }
      /* whole pieces of the picture in the wrong place */
      const m = x.getTransform(); for (let k = 0; k < 5; k++) { const y = Math.floor(n() * H), h = Math.floor(H * (.02 + .07 * n())), dx = (n() - .5) * W * .22; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); const sc = m.a / 1.18 || 1, c = x.canvas; void sc; x.drawImage(c, 0, Math.min(c.height - 1, y), c.width, Math.min(h, c.height - y), dx, y, c.width, Math.min(h, c.height - y)); x.restore() } x.restore();
      { const vy = H * 1.02; V.set({ x: 0, y: 1.5, z: 0, f: H * 1.05, hy: .5 }); void vy; me.man(V, I, e, 'noise', { who: 'jonas', clip: 'wait', t: 3 + e.t * .5, pin: 1, stone: 1, ink: { hi: [.02, .02, .02], lo: [.02, .02, .02], ac: [.02, .02, .02] } }, .35, 0, 2.7, 1.8, 0) }
    },

    /* drone: the cable tunnel. Almost nothing, and it does not end */
    'cellar/cable'(V, I, e, me) {
      const W = V.W, H = V.H, x = V.x, mv = e.move; V.set({ x: 0, y: 1.6, z: mv, f: H > W ? W * 1.2 : Math.min(W * .6, H * 1.4), hy: .5 }); V.sky([[0, I.T(.018, .3)], [1, I.T(.018, .3)]]);
      const wave = z => .5 + .5 * S((z - e.t * 1.1) * .16), fog = z => Math.exp(-(z - mv) / 22); const R = 2.1, ring = (z, a) => { const P = []; for (let i = 0; i <= 40; i++) { const q = i / 40 * TAU; P.push([S(q) * R, 1.75 + K(q) * R, z]) } V.line(P, I.F(a), 1) };
      V.glow(0, 1.6, mv + 60, 9, I.C, .25 + .1 * S(e.t * .2)); for (let i = 22; i >= 0; i--) { const z = Math.ceil(mv / 3) * 3 + i * 3; if (z < mv + .5) continue; ring(z, fog(z) * (.06 + .2 * wave(z))) }
      V.poly([[-1.35, .15, mv], [1.35, .15, mv], [1.35, .15, mv + 70], [-1.35, .15, mv + 70]], I.T(.05, .3)); V.line([[-1.35, .15, mv], [-1.35, .15, mv + 70]], I.F(.14), 1); V.line([[1.35, .15, mv], [1.35, .15, mv + 70]], I.F(.14), 1);
      /* five cables on their hooks: one long tone each; a slow light goes through them away from you */
      [[-1.86, 2.35, .085], [-1.98, 1.95, .06], [-1.95, 1.5, .11], [1.92, 2.2, .1], [1.98, 1.65, .07]].forEach(([X, Y, r], k) => {
        const y = q => Y - .1 * Math.pow(S(q / 3 * Math.PI), 2), Z = []; for (let d = .55; d < 60; d *= 1.045) Z.push(mv + d); const P = Z.map(z => V.p(X, y(z), z)).map((p, i) => p && [...p, Z[i]]).filter(Boolean); if (P.length < 3) return;
        const nor = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d] });
        const band = (r0, r1, col) => { for (let i = P.length - 2; i >= 0; i--) { const j = Math.min(P.length - 1, i + 2), E = (n, u) => [P[n][0] + nor[n][0] * u * P[n][2], P[n][1] + nor[n][1] * u * P[n][2]], q = [E(i, r0), E(j, r0), E(j, r1), E(i, r1)]; x.beginPath(); q.forEach((p, m) => x[m ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fillStyle = col(P[i][4]); x.fill() } };
        band(-r, r, z => I.K(.05 + .34 * fog(z), .6)); const up = nor[2][1] < 0 ? 1 : -1; band(up * r * .2, up * r * .62, z => { const w = Math.pow(.5 + .5 * S((z - e.t * (1 + k * .13)) * (.12 + k * .012) + k * 2), 6), f = fog(z); return I.C ? I.K(.5 + .5 * w, .7) .replace(/[\d.]+\)$/, (f * (.1 + .9 * w * (.5 + lev(e.spec, k / 8)))).toFixed(3) + ')') : '' });
        for (let z = Math.ceil(mv / 3) * 3 + 27; z > mv + .6; z -= 3) { const f = fog(z); V.line([[X * 1.12, Y + .02, z], [X, Y - r, z], [X * .97, Y + r * .6, z]], I.F(.4 * f), 1.6) } });
      { const z = mv + 13; shade(V, I, .1, z, .7, .8); V.box(.2, .15, z, .5, .4, .4, k => I.T([.14, .08, .24][k], .3)); me.man(V, I, e, 'drone', { who: 'yuki', clip: 'sit2', t: e.t * .35, pin: 'seat' }, .2, .13, z - .1, 1.75, Math.PI) }
    },

    /* dark ambient: inside the cooling tower, looking up into the only light */
    'cellar/cooling'(V, I, e, me) {
      const W = V.W, H = V.H, x = V.x; V.set({ x: 0, y: 1.2, z: -15, f: H > W ? W * .72 : H * .56, pitch: H > W ? .44 : .62, hy: .5 }); V.sky([[0, I.T(.03, .3)], [1, I.T(.02, .3)]]); const rad = y => 17 * Math.sqrt(.4 + .6 * Math.pow(y / 46 - .72, 2) * 1.9), Y = 46;
      const T = []; for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU; T.push([S(a) * rad(Y), Y, K(a) * rad(Y)]) } const rows = 18; for (let j = 0; j < rows; j++) { const y0 = j / rows * Y, y1 = (j + 1) / rows * Y; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU, b = (i + 1) / 48 * TAU, m = (a + b) / 2, l = .03 + .42 * Math.pow(j / rows, 2.2) * (.55 + .45 * K(m - 2.3)) + .02 * lev(e.spec, j / rows); V.poly([[S(a) * rad(y0), y0, K(a) * rad(y0)], [S(b) * rad(y0), y0, K(b) * rad(y0)], [S(b) * rad(y1), y1, K(b) * rad(y1)], [S(a) * rad(y1), y1, K(a) * rad(y1)]], I.T(l, .5)) } }
      for (let i = 0; i < 48; i += 2) { const a = i / 48 * TAU, P = []; for (let j = 0; j <= 14; j++) { const y = j / 14 * Y; P.push([S(a) * rad(y), y, K(a) * rad(y)]) } V.line(P, I.F(.07), 1) } for (let j = 1; j < 9; j++) { const y = j / 9 * Y, P = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU; P.push([S(a) * rad(y), y, K(a) * rad(y)]) } V.line(P, I.F(.05 + .12 * Math.pow(.5 + .5 * S(e.t * .5 - j * .7), 4)), 1) }
      V.poly(T, I.X(.7, .55), I.F(.8), 1.5); { const P = V.p(3.5, Y + 40, 12); if (P) { x.save(); x.beginPath(); V.clip(T).forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.clip(); x.beginPath(); x.arc(P[0], P[1], H * .05, 0, TAU); x.fillStyle = I.T(1, .1); x.fill(); x.restore() } }
      /* the breath: slow veils going up */
      for (let i = 0; i < 7; i++) { const u = (i / 7 + e.t * .018) % 1, P = V.p(S(i * 2.1 + e.t * .05) * 4, u * Y, K(i * 1.7) * 4 + 3); if (!P) continue; const R = H * (.2 + .15 * u); const g = x.createRadialGradient(P[0], P[1], 0, P[0], P[1], R); g.addColorStop(0, I.T(.7, .4, .075 * S(u * Math.PI) * (1 + e.b))); g.addColorStop(1, I.T(.7, .4, 0)); x.save(); x.translate(P[0], P[1]); x.scale(1.7, .6); x.translate(-P[0], -P[1]); x.fillStyle = g; x.fillRect(P[0] - R, P[1] - R, 2 * R, 2 * R); x.restore() }
      { const P = V.p(0, 0, 4); V.poly([[-3.4, .01, 1], [3.4, .01, 1], [3.4, .01, 8], [-3.4, .01, 8]], I.T(.3, .5, .12)); void P } shade(V, I, .4, 2, 1, .8); me.man(V, I, e, 'up', { who: 'mira', clip: 'wait2', t: 5 + e.t * .4, pin: 1 }, .4, 0, 0, 1.75, .1);
    },

    /* ============================== Lakefield, from its edges ============================== */
    /* folk: the boathouse. A dark room, one lamp, the lake in the door */
    'tube/boathouse'(V, I, e, me) {
      const W = V.W, H = V.H, x = V.x; V.set({ x: .1 * S(e.t * .1), y: 1.5, z: (H > W ? -7.6 : -5.2) + e.move, f: H > W ? W * 1.02 : Math.min(W * .68, H * 1.3), hy: .52 }); const hor = V.hy; V.sky([[0, I.T(.1, .5)], [1, I.T(.46, .75)]], 0, hor); x.fillStyle = I.T(.2, .6); x.fillRect(0, hor, W, H);
      { const X = W * .56, y = hor - H * .14; const g = x.createRadialGradient(X, y, 0, X, y, H * .3); g.addColorStop(0, I.C(.4)); g.addColorStop(1, I.C(0)); x.fillStyle = g; x.fillRect(0, 0, W, H); x.beginPath(); x.arc(X, y, H * .045, 0, TAU); x.fillStyle = I.T(.97, .15); x.fill(); x.beginPath(); x.moveTo(0, hor); for (let i = 0; i <= 80; i++) x.lineTo(i / 80 * W, hor - H * (.035 + .02 * S(i * .16) + .012 * S(i * .41))); x.lineTo(W, hor); x.fillStyle = I.T(.24, .6); x.fill(); for (let i = 0; i < 26; i++) { const q = i / 26, yy = hor + Math.pow(q, 1.7) * H * .3, w = W * (.012 + .05 * q) * (.6 + .4 * S(i * 2.1 + e.t)); x.fillStyle = I.T(.95, .3, .7 - .5 * q); x.fillRect(X + S(i * 1.7 + e.t * .7) * 5 - w, yy, w * 2, 1.4) } x.strokeStyle = I.F(.14); x.beginPath(); for (let i = 0; i < 18; i++) { const yy = hor + 4 + i * i * H * .0011; for (let j = 0; j <= 60; j++) { const X2 = j / 60 * W, y2 = yy + S(j * .5 + e.t * .8 + i) * (.6 + i * .12); x[j ? 'lineTo' : 'moveTo'](X2, y2) } } x.stroke() }
      const w = 3.2, z0 = -7, z1 = 2.4, y = 2.7, r = 4.2, L = (a, b) => (k => I.T(mix(a, b, k), .4)); void L; V.poly([[-w, 0, z0], [-1.35, 0, z0], [-1.35, 0, z1], [-w, 0, z1]], I.K(.22, .7)); V.poly([[1.35, 0, z0], [w, 0, z0], [w, 0, z1], [1.35, 0, z1]], I.K(.2, .7)); [-1.35, 1.35].forEach(X => V.poly([[X, 0, z0], [X, 0, z1], [X, -.45, z1], [X, -.45, z0]], I.K(.08, .7)));
      [[-1, .1], [1, .06]].forEach(([s, l]) => { V.poly([[s * w, -.4, z0], [s * w, y, z0], [s * w, y, z1], [s * w, -.4, z1]], I.K(l * 1.5, .75)); V.poly([[s * w, y, z0], [0, r, z0], [0, r, z1], [s * w, y, z1]], I.K(l * .95, .75)); for (let i = 1; i < 9; i++) V.line([[s * w, i * .3, z0], [s * w, i * .3, z1]], I.B(.7), 1.3); for (let z = -4; z <= z1; z += 1.6) { V.rod([s * w * .985, 0, z], [s * w * .985, y, z], .06, I.K(l * 2.8, .75)); V.rod([s * w, y, z], [0, r, z], .06, I.K(l * 2.5, .75)) } });
      /* boats sleeping under the roof, one on the water */
      const hull = (X, Y, Z, s, up, f, st) => { const P = [], Q = []; for (let i = 0; i <= 20; i++) { const u = i / 20 * 2 - 1, b = .46 * Math.pow(1 - Math.pow(Math.abs(u), 2.3), u > 0 ? .95 : .7); P.push([X + b * s, Y, Z + u * 1.9 * s]); Q.unshift([X - b * s, Y, Z + u * 1.9 * s]) } const K2 = P.concat(Q); const M = []; for (let i = 0; i <= 20; i++) { const u = i / 20 * 2 - 1; M.push([X, Y - .32 * s * up * Math.sqrt(1 - u * u * .9), Z + u * 1.9 * s]) } V.poly(P.concat(M.slice().reverse()), f[0]); V.poly(Q.concat(M), f[0]); V.poly(K2, f[1], st, 1.4); if (f[2]) [-.62, -.1, .42].forEach(u => { const b = .46 * Math.pow(1 - Math.pow(Math.abs(u), 2.3), u > 0 ? .95 : .7) * s * .97, z = Z + u * 1.9 * s, d = .11 * s; V.poly([[X - b, Y + .01, z - d], [X + b, Y + .01, z - d], [X + b, Y + .01, z + d], [X - b, Y + .01, z + d]], f[2]) }); else V.line([[X, Y - .32 * s * up, Z - 1.7 * s], [X, Y - .33 * s * up, Z + 1.7 * s]], st, 1.6) };
      hull(-1.7, 2.75, -.2, .95, 1, [I.K(.42, .8), I.K(.16, .7)], I.K(.6, .8)); hull(1.5, 2.85, .4, .9, 1, [I.K(.34, .8), I.K(.13, .7)], I.K(.5, .8)); hull(.05, -.12 + .02 * S(e.t * .9), .5, .95, 1, [I.K(.4, .8), I.K(.2, .8), I.K(.62, .8)], I.K(.95, .6)); V.line([[.05, -.05, -1.3], [-1.35, .1, -2.2]], I.F(.5), 1.5);
      V.line([[2.3, 3.2, -.8], [2.3, 2.15, -.8]], I.F(.5), 1); V.dot(2.3, 2.1, -.8, .07, I.X(1, .5)); V.glow(2.3, 2.1, -.8, 2.6, a => I.X(.9, 1, a), .34 + .16 * e.b);
      shade(V, I, 2.25, -.9, .8, .8); me.man(V, I, e, 'folk', { ...G.RRBand.pose('violao', e.t, 1) }, 2.2, 0, -.9, 1.75, Math.PI + .55); shade(V, I, -2.35, -.4, .7, .8); V.box(-2.35, 0, -.25, .5, .42, .4, k => I.T([.2, .12, .3][k], .35)); me.man(V, I, e, 'folk2', { who: 'yuki', clip: 'sit2', t: e.t, pin: 'seat' }, -2.35, 0, -.4, 1.72, Math.PI - .9);
    },
    /* shoegaze: the horn on its tower, and white on white */
    'tube/fog'(V, I, e, me) {
      const W = V.W, H = V.H, x = V.x, hor = H * .6, l = I.light ? 1 : 0; V.sky([[0, I.T(.2, .5)], [.6, I.T(.42, .6)], [1, I.T(.3, .6)]]); const cx = W * (H > W ? .5 : .62), u = H * .0105; const veil = (y, h, a, k) => { for (let i = 0; i < 5; i++) { const X = ((i * .31 + k * .17 + e.t * (.006 + k * .003)) % 1.4 - .2) * W, R = H * h; x.save(); x.translate(X, y); x.scale(2.8, .55); const g = x.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, I.T(.7, .45, a)); g.addColorStop(1, I.T(.7, .45, 0)); x.fillStyle = g; x.fillRect(-R, -R, 2 * R, 2 * R); x.restore() } }; void l;
      x.beginPath(); x.moveTo(0, hor); for (let i = 0; i <= 60; i++) x.lineTo(i / 60 * W, hor - H * (.05 + .03 * S(i * .12 + 1) + .012 * S(i * .5))); x.lineTo(W, hor); x.fillStyle = I.T(.46, .6); x.fill(); veil(hor - H * .02, .34, .5, 0);
      /* the sound comes out as rings, wide and slow; you see them because the fog has a body */
      const hx = cx - u * 9, hy = H * .3; for (let i = 0; i < 9; i++) { const q = (i / 9 + e.t * .045) % 1, r = H * (.05 + q * 1.15); x.beginPath(); x.arc(hx, hy, r, Math.PI * .68, Math.PI * 1.32); x.strokeStyle = I.T(1, .15, .5 * (1 - q) * (.35 + e.b)); x.lineWidth = 1.5 + 16 * q; x.stroke() }
      x.fillStyle = I.K(.4, .75); x.beginPath(); x.moveTo(cx - u * 3.2, H * .82); x.lineTo(cx - u * 2, H * .36); x.lineTo(cx + u * 2, H * .36); x.lineTo(cx + u * 3.2, H * .82); x.fill(); x.fillStyle = I.T(.86, .1); x.fillRect(cx - u * 3.4, H * .345, u * 6.8, u * 1.6); x.fillRect(cx - u * 2.2, H * .24, u * 4.4, H * .11); x.beginPath(); x.moveTo(cx - u * 2.8, H * .24); x.lineTo(cx, H * .19); x.lineTo(cx + u * 2.8, H * .24); x.fillStyle = I.K(.55, .8); x.fill();
      x.beginPath(); x.moveTo(cx - u * 2, hy - u * .7); x.bezierCurveTo(cx - u * 5, hy - u * 1, cx - u * 7, hy - u * 1.6, hx, hy - u * 3.6); x.lineTo(hx, hy + u * 3.6); x.bezierCurveTo(cx - u * 7, hy + u * 1.6, cx - u * 5, hy + u * 1, cx - u * 2, hy + u * .7); x.fillStyle = I.T(.24, .5); x.fill(); x.beginPath(); x.ellipse(hx, hy, u * 1.1, u * 3.6, 0, 0, TAU); x.fillStyle = I.C(1); x.fill();
      veil(H * .62, .4, .55, 1); x.fillStyle = I.T(.36, .55); x.fillRect(0, H * .8, W, H * .2); for (let i = 0; i < 12; i++) { x.fillStyle = I.T(.8, .4, .22 - i * .012); x.fillRect(0, H * (.8 + i * i * .0015) + S(e.t * .5 + i) * 1.5, W, 1.2 + i * .1) } veil(H * .8, .42, .5, 2);
      V.set({ x: 0, y: 1.6, z: 0, f: H * 1.1, hy: .56 }); const X = H > W ? -.35 : -1.9; me.man(V, I, e, 'fogman', { who: 'ade', clip: 'wait', t: 2 + e.t * .5, pin: 1, stone: .7 }, X, 0, 5.2, 1.78, .55); veil(H * .96, .5, .62, 3);
    },
    /* no wave: the weir. Concrete, right angles, water that only falls */
    'tube/weir'(V, I, e, me) {
      const W = V.W, H = V.H, x = V.x; V.set({ x: (H > W ? -1.9 : -1.2) + e.move * .3, y: 2.1, z: -9.5, f: H > W ? W * 1.15 : Math.min(W * .74, H * 1.4), hy: .5, yaw: .16 }); V.sky([[0, I.T(.03, .2)], [1, I.T(.12, .5)]], 0, V.hy); x.fillStyle = I.T(.04, .3); x.fillRect(0, V.hy, W, H); const top = 5.4, tone = k => I.T([.3, .11, .56][k], .22);
      V.poly([[-30, 0, 6], [30, 0, 6], [30, top + .7, 6], [-30, top + .7, 6]], I.T(.1, .35)); const q = seeded(5);
      for (let i = -3; i < 6; i++) { const X = i * 3.1; /* a gate of falling lines: each stands or falls at once, no in-between */ const v = lev(e.spec, ((i + 3) * 3 % 16) / 16), open = Math.floor(e.t * .5 + i * 1.7) % 4 !== 0; V.poly([[X + .45, 0, 4.9], [X + 2.65, 0, 4.9], [X + 2.65, top, 4.9], [X + .45, top, 4.9]], I.T(.03, .3)); if (open) for (let j = 0; j < 46; j++) { const xx = X + .48 + j * .0475, a = q(), s = ((e.t * (1.7 + a) + a * 9) % 1); const y0 = top * (1 - s), len = .5 + 2.4 * a; V.line([[xx, top, 4.85], [xx, 0, 4.85]], I.K(.8, .7, .14 + .3 * v), 1); V.line([[xx, Math.min(top, y0 + len), 4.84], [xx, Math.max(0, y0), 4.84]], I.T(1, .12, .75), 1.7) } else { q(); V.box(X + 1.55, 0, 4.8, 2.2, top * .92, .1, k => I.C([.9, .4, 1][k])) } V.box(X, 0, 4.2, .8, top + .9, 2.6, tone) }
      V.box(6, top + .9, 4.2, 44, .5, 3, tone); V.poly([[-30, .02, 2.9], [30, .02, 2.9], [30, .02, -12], [-30, .02, -12]], I.K(.2, .8)); for (let i = 0; i < 70; i++) { const X = -14 + q() * 34, z = 2.6 - Math.pow(q(), 1.8) * 9, w = .3 + q() * 1.6, on = (Math.floor(e.t * 1.6 + i * .37) % 3); if (on) V.line([[X, .03, z], [X + w, .03, z]], I.T(1, .2, .35), 1.4) }
      V.box(-2.1, 0, -4.6, 3.6, .55, 2.2, tone); me.man(V, I, e, 'weir', { who: 'jonas', clip: 'cool', t: .25, pin: 1, stone: .2 }, -2.3, .55, -4.7, 1.8, Math.PI - .4); me.man(V, I, e, 'weir2', { ...G.RRBand.pose('sax', e.t * 1.6, 1) }, -1.25, .55, -4.5, 1.78, Math.PI + .3);
    },
    /* psychedelia: the lido at night. The pool does not agree with the building above it */
    'tube/lido'(V, I, e, me) {
      const W = V.W, H = V.H, x = V.x; V.set({ x: 0, y: 2.3, z: -9 + e.move, f: H > W ? W * 1.05 : Math.min(W * .66, H * 1.24), hy: .4 }); const hor = V.hy; V.sky([[0, I.T(.03, .3)], [1, I.T(.22, .7)]], 0, hor); { const X = W * .5, y = hor - H * .2; x.beginPath(); x.arc(X, y, H * .085, 0, TAU); x.fillStyle = I.T(.95, .25); x.fill(); for (let i = 1; i < 7; i++) { x.beginPath(); x.arc(X, y, H * (.085 + i * .035 + .012 * lev(e.spec, i / 8)), 0, TAU); x.strokeStyle = I.C(.5 - i * .07); x.lineWidth = 1.4; x.stroke() } } x.fillStyle = I.T(.1, .5); x.fillRect(0, hor, W, H);
      V.poly([[-9, 0, -12], [9, 0, -12], [9, 0, 13], [-9, 0, 13]], I.K(.42, .7)); for (let i = -9; i <= 9; i += 1) V.line([[i, 0, -10], [i, 0, 13]], I.B(.25), 1); for (let z = -9; z < 13; z += 1) V.line([[-9, 0, z], [9, 0, z]], I.B(.25), 1);
      /* cabins on both sides, all the same */
      for (let i = 9; i >= 0; i--) { const z = -5 + i * 1.9; [-1, 1].forEach(s => { V.box(s * 7.4, 0, z, 1.6, 2.5, 1.84, k => I.T([.36, .2 + .06 * (i % 2), .55][k], .45)); const X = s * 6.59; V.poly([[X, .05, z - .42], [X, .05, z + .42], [X, 2.05, z + .42], [X, 2.05, z - .42]], (i * 3 + (s > 0 ? 1 : 0)) % 4 === 0 ? I.C(.85) : I.T(.1, .45)) }) }
      /* the water: every lane line bends with its own band */
      const A = 3.7, z0 = -6.6, z1 = 10.5; V.poly([[-A - .12, 0, z0 - .12], [A + .12, 0, z0 - .12], [A + .12, 0, z1 + .12], [-A - .12, 0, z1 + .12]], I.T(.66, .3)); x.save(); { const c = V.clip([[-A, 0, z0], [A, 0, z0], [A, 0, z1], [-A, 0, z1]]); x.beginPath(); c.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fillStyle = I.X(.36, .9); x.fill(); x.clip() }
      const bend = (X, z, k) => S(z * 1.1 + e.t * .7 + k) * (.1 + .5 * lev(e.spec, k / 10)) + S(z * .43 - e.t * .5) * .18; for (let k = 0; k <= 10; k++) { const X = -A + k * A / 5; for (const o of [0, .13, .26]) { const P = []; for (let i = 0; i <= 60; i++) { const z = z0 + i / 60 * (z1 - z0); P.push([X + o + bend(X, z, k), 0, z]) } V.line(P, o ? I.X(1, .5, .4 - o * .6) : I.T(.97, .4, .9), o ? 1.2 : 2.6) } }
      for (let i = 0; i < 9; i++) { const r = ((i / 9 + e.t * .05) % 1) * 5.5, P = []; for (let a = 0; a <= 60; a++) { const q = a / 60 * TAU; P.push([S(q) * r * (1 + .06 * S(q * 5 + e.t)), 0, 4 + K(q) * r]) } V.line(P, I.F(.35 * (1 - r / 5.5)), 1.6) } x.restore();
      /* the tower: three boards, one person who has not decided */
      { const Z = 11.6, st = I.T(.72, .15); [-.55, .55].forEach(X => V.rod([X, 0, Z], [X, 5.2, Z], .07, st)); [1.7, 3.4, 5.1].forEach(y => V.box(0, y, Z - .5, 1.4, .1, 2.2, k => I.T([.6, .3, .8][k], .25))); for (let y = .3; y < 5; y += .3) V.line([[-.55, y, Z + .1], [.55, y, Z + .1]], I.F(.5), 1); me.man(V, I, e, 'diver', { who: 'lin', clip: 'wait', t: 4 + e.t * .5, pin: 1 }, 0, 5.2, Z - 1.1, 1.7, Math.PI) }
      shade(V, I, -4.7, -1.9, .7, .6); me.man(V, I, e, 'lido1', { who: 'noor', clip: 'lambada', t: e.t * .8, pin: 1 }, -4.75, 0, -1.9, 1.7, Math.PI - .7); shade(V, I, 4.7, .3, .7, .6); me.man(V, I, e, 'lido2', { who: 'ade', clip: 'salsa2', t: e.t * .8, pin: 1 }, 4.75, 0, .3, 1.8, Math.PI + .9);
    }
  };
  /* the picture of a micro-station, or null: a country is a group on the round square, the other halls of the factory share the works */
  RRStops.at = function (stop) {
    if (PLACE[stop] || G.RRSites && G.RRSites.has(stop) && G.RRSites.able()) return { id: stop, turn: 0 }; const [k, n] = String(stop).split('/');
    if (k === 'global') { if (!n) return { id: 'global/square', turn: 0, tour: 1 }; const i = G.RRBand ? G.RRBand.LAND.findIndex(l => l[0] === n) : -1; return i < 0 ? null : { id: 'global/square', turn: i } }
    return k === 'cellar' && /^(rust|dynamo|turbine|furnace)$/.test(n) ? { id: 'cellar/works', turn: 0 } : null;
  };
  RRStops.shade = shade; RRStops.View = View; RRStops.PLACE = PLACE; RRStops.LIST = Object.keys(PLACE); G.RRStops = RRStops;
})(typeof window !== 'undefined' ? window : this);
