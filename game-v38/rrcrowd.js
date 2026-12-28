/* A copy of ../app/rrcrowd.js for the game: cell() hands a body to the picture of the room (rrsites.js) instead of laying it on top of it,
   and drawn counts the sheets, so that the room knows when there is a new one. */
/* rrcrowd — who lives on the platforms and in the places, and where they are going. DRAFT, not loaded by any build yet.
   Needs rrcast.js. One rule for everybody: a person has a round (door, bench, spot, escalator …) and does it for ever; where
   they are follows from the clock alone, so nobody has to be remembered and everybody is where you expect them.
     - they come in through the door of the place or down the escalator and leave the same way: nobody is ever just gone
     - steps are as long as the way they cover, feet do not slide; they get going and slow down like a body does
     - forward on the wall side, back on the track side, so they pass each other and the columns
   scene.crowd = new RRCrowd('people/') is all a page needs; until the bodies are loaded the old figures stay. */
(function (G) {
  'use strict';
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, soft = v => { v = clamp(v); return v * v * (3 - 2 * v) };
  const TALL = 1.62, PITCH = 19.2, FLOOR = .7, BACK = 4.4;
  /* the things of a platform, [X, z]; turn: where you face there (0 along the platform, forwards; -90 to the track; 90 to the wall) */
  const SPOT = {
    door: { at: [4.95, 0], door: 1 }, bench: { at: [3.98, 3.1], seat: 1, turn: -90 }, bench2: { at: [3.98, -2.75], seat: 1, turn: -90 }, bench3: { at: [3.98, 3.62], seat: 1, turn: -90 }, bench4: { at: [3.98, -3.4], seat: 1, turn: -90 },
    lift: { at: [3.7, 4.75], ride: 1 }, stairs: { at: [2.42, 7.0], ride: 2 }, window: { at: [3.75, 5.6], turn: 90 }, view: { at: [3.55, -5.3], turn: 90 }, edge: { at: [1.75, 1.2], turn: -90 }, edge2: { at: [1.75, -1.9], turn: -90 }, board: { at: [2.4, 1.7], turn: 0 }, shelf: { at: [3.75, -7.6], turn: 90 }, shelf2: { at: [3.75, 7.6], turn: 90 }
  };
  /* Everybody is here for something: they come in, do the thing this station is for, and leave by a way that exists.
     [who, how they walk, seconds ahead, [spot or [X, z, turn], what they do (rrband DO, or play:…), seconds, what they carry from here on] …]
     or [who, [X, z, turn], what they do]: those who stay */
  const D3 = ['door', '', 3], LIFE = {
    /* the airport: boards, suitcases, somebody holding a sign, somebody who missed it */
    fresh: [
      ['otto', 'walk', 0, ['lift', '', 0, 'case'], ['board', 'board', 7, 'case'], ['door', '', 5]], ['nana', 'proud', 22, ['door', '', 4, 'case'], ['bench2', 'read', 15, 'case'], ['lift', '', 0]], ['vic', 'hurry', 12, ['lift', '', 0, 'case'], ['door', '', 7]],
      ['hugo', [2.75, -.95, 65], 'sign'], ['ines', [3.98, 3.55, -90], 'sleep'], ['lin', 'stroll', 30, ['stairs', '', 0], ['view', 'gaze', 12], ['door', '', 4]], ['fay', 'walk', 5, [[2.25, -3.6, 215], 'phone', 11, 'case'], ['door', '', 5, 'case'], ['stairs', '', 0]]],
    /* the square: a band, people around it, a tent somebody lives and sells in */
    global: [
      ['kwame', [3.35, -2.5, 250], 'play:congas'], ['teo', [3.25, -1.15, 262], 'play:tres'], ['amma', [2.2, -2.7, 60], 'salsa'], ['aya', [1.95, -1.0, 100], 'lambada'], ['bo', 'walk', 9, ['stairs', '', 0], [[2.35, .55, 170], 'clap', 17], ['door', '', 4]],
      ['', [3.45, 4.9, 235], 'tent'], ['ravi', [2.85, 3.9, 215], 'cup'], ['nana', 'stroll', 24, ['door', '', 4], [[2.35, 3.0, 40], 'talk', 13], ['stairs', '', 0]], ['sol', 'cool', 31, ['door', '', 4], [[2.5, -4.4, 20], 'nod', 14]]],
    /* the club: they came to dance; one never does */
    club: [
      ['mira', [2.15, -3.1, 60], 'dance'], ['sol', [2.55, -1.75, 95], 'twist'], ['zee', [1.85, -.9, 110], 'step'], ['hugo', [2.2, .7, 80], 'charleston'], ['otto', [3.95, -2.2, -90], 'nod'], ['teo', 'cool', 4, ['door', '', 4], [[3.15, -.75, 200], 'dance', 18], ['bench', 'cup', 9], ['stairs', '', 0]], ['aya', 'walk', 20, ['stairs', '', 0], [[2.6, -3.9, 40], 'step', 21], ['door', '', 4]], ['vic', 'hurry', 34, ['stairs', '', 0], ['door', '', 8]]],
    /* the library: nobody hurries, nobody speaks, one sleeps */
    clock: [
      ['mei', [3.98, -2.75, -90], 'read'], ['gil', [3.98, 3.5, -90], 'sleep'], ['ravi', 'stroll', 6, ['shelf', 'browse', 15, 'crate'], ['shelf2', 'browse', 9], ['door', '', 5]], ['fay', 'shy', 18, ['door', '', 5], [[2.55, -4.2, 40], 'browse', 14], ['bench', 'read', 17]], ['otto', 'proud', 40, ['stairs', '', 0], ['view', 'gaze', 12], ['door', '', 6]]],
    /* the works: a shift that does not end */
    cellar: [
      ['bo', 'stroll', 0, [[2.35, -2.7, 200], 'sweep', 14, ''], [[2.2, .9, 200], 'sweep', 12], ['door', '', 5]], ['kwame', [3.98, -3.2, -90], 'sad'], ['zee', [4.05, -4.9, 90], 'nod'], ['gil', 'proud', 16, ['stairs', '', 0], [[2.7, -.9, 215], 'call', 13], ['door', '', 9]], ['hugo', 'walk', 30, ['door', '', 6, 'crate'], ['stairs', '', 0, 'crate']]],
    /* the lake: they are a little sad here, and they like it */
    tube: [
      ['ines', [3.98, -2.9, -90], 'sad'], ['', [3.3, 5.3, 230], 'tent'], ['amma', [2.75, 4.2, 215], 'cup'], ['hugo', 'stroll', 5, ['view', 'gaze', 17], ['door', '', 6]], ['fay', 'shy', 22, ['stairs', '', 0], ['edge2', 'gaze', 16], ['door', '', 5]], ['otto', 'proud', 36, ['door', '', 8], ['bench', 'read', 18]]],
    /* the diggers: on their knees in other people's records */
    taste: [
      ['ravi', [3.4, -4.6, 90], 'dig'], ['mei', [3.45, -2.9, 90], 'dig'], ['teo', 'cool', 7, ['door', '', 4, 'crate'], [[2.5, -3.7, 200], 'talk', 8, 'crate'], ['stairs', '', 0]], ['sol', [2.2, -1.2, 215], 'nod'], ['gil', 'stroll', 25, ['stairs', '', 0], ['bench', 'sit', 14], ['door', '', 5]]]
  };
  /* the figures the places were drawn with, and who stands there now */
  const ROLE = { traveller: ['nana', 'phone'], pilot: ['otto', 'board'], kid: ['lin', 'gaze'], librarian: ['mei', 'browse'], reader: ['ravi', 'browse'], drummer: ['kwame', 'play:congas'], dancer: ['amma', 'salsa'], vendor: ['bo', 'clap'], listener: ['sol', 'nod'], raver: ['mira', 'step'], jumper: ['zee', 'charleston'], stoker: ['bo', 'sweep'], smoker: ['gil', 'call'], fisher: ['hugo', 'gaze'], bather: ['ines', 'gaze'], digger: ['ravi', 'dig'], keeper: ['teo', 'nod'], sitter: ['ines', 'sit'] };
  const RAD = Math.PI / 180, spot = s => typeof s === 'string' ? SPOT[s] : { at: s, turn: s[2] };

  /* the way from one spot to the next: round the columns, forward by the wall, back by the track */
  function way(a, b) {
    const A = a.at, B = b.at, d = B[1] - A[1], pts = [[A[0], A[1]]]; const out = (s, o) => { if (s.door) pts.push([3.9, s.at[1]]); else if (s.seat) pts.push([3.4, s.at[1] + (o ? .25 : -.25) * Math.sign(d || 1)]); else if (s.ride) pts.push([3.7, s.at[1] - .45]) };
    out(a, 1); if (Math.abs(d) > 1.6) { const X = d > 0 ? 3.38 : 2.28, k = Math.sign(d) * Math.min(.9, Math.abs(d) * .3); pts.push([X, A[1] + k], [X, B[1] - k]) } const n = pts.length; out(b, 0); if (pts.length > n + 1) pts.splice(n + 1); pts.push([B[0], B[1]]);
    /* corners become curves */
    const L = [], cr = (p, q, r, s, t) => .5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t), P = i => pts[clamp(i, 0, pts.length - 1)]; let l = 0; for (let i = 0; i < pts.length - 1; i++) for (let j = i ? 1 : 0; j <= 8; j++) { const q = [0, 1].map(c => cr(P(i - 1)[c], P(i)[c], P(i + 1)[c], P(i + 2)[c], j / 8)), z = L[L.length - 1]; if (z) l += Math.hypot(q[0] - z[0], q[1] - z[1]); L.push([q[0], q[1], l]) } L.len = l; return L;
  }
  const along = (L, d) => { d = clamp(d, 0, L.len); let i = 1; while (i < L.length - 1 && L[i][2] < d) i++; const a = L[i - 1], b = L[i], u = (d - a[2]) / Math.max(1e-6, b[2] - a[2]); return [mix(a[0], b[0], u), mix(a[1], b[1], u)] };
  const turnTo = (a, b, u) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * u };
  const RIDE = [0, 5.2, 3.6], GET = .55, UNIT = TALL / 1.1 * 1.12;                /* seconds on the escalator, on the stairs; time to get going; a step of the long legs */

  function plan(p, sp) {
    if (p._) return p._; const D = p.day, R = []; let T = 0; const v = sp * UNIT;
    D.forEach((s, i) => { const S = spot(s[0]), N = spot(D[(i + 1) % D.length][0]), L = way(S, N), stay = S.ride ? 2 * RIDE[S.ride] + 3 : s[2], go = L.len / v + GET; R.push({ S, N, act: s[1], t0: T, stay, go, L, got: s[3] }); T += stay + go }); R.T = T; R.v = v; return p._ = R;
  }
  /* who wears the colour of the station; the others are in ink */
  const LOUD = { fresh: ['lin'], global: ['aya'], club: ['mira', 'zee'], clock: ['mei'], cellar: ['zee'], tube: ['ines'], taste: ['teo'] };
  /* fewer people on the platforms (Anton, 26.12): the library, the lake and the works are for being alone, the rest are less full */
  const FEW = { clock: 2, tube: 2, cellar: 2, taste: 3, fresh: 4, global: 6, club: 6 }; for (const k in FEW) if (LIFE[k]) LIFE[k] = LIFE[k].slice(0, FEW[k]);
  const folk = {}; for (const k in LIFE) folk[k] = LIFE[k].map(q => Array.isArray(q[1]) ? { who: q[0], still: q[1], act: q[2] } : { who: q[0], how: q[1], off: q[2], day: q.slice(3) });
  /* where is p at time t: X, y, z, the way they face (0 = +z), what they do and since when, how much of them you see */
  function where(p, t, C) {
    if (p.still) return { X: p.still[0], z: p.still[1], y: 0, face: p.still[2] * RAD, act: p.act, ct: t + 7, a: 1 };
    const W = C[p.how], R = plan(p, W.speed); t = ((t + (p.off || 0)) % R.T + R.T) % R.T; let i = R.length - 1; while (i && t < R[i].t0) i--; const r = R[i], pv = R[(i + R.length - 1) % R.length], u = t - r.t0, step = d => d / (W.speed * UNIT);
    const head = (L, d) => { const a = along(L, Math.max(0, Math.min(L.len - .05, d) - .22)), b = along(L, Math.min(L.len, Math.max(.05, d) + .22)); return Math.atan2(b[0] - a[0], b[1] - a[1]) };
    if (u < r.stay) {
      const S = r.S, o = { X: S.at[0], z: S.at[1], y: 0, a: 1, got: pv.got }, came = head(pv.L, pv.L.len), face = S.door ? 90 * RAD : (S.turn == null ? 0 : S.turn) * RAD;
      if (S.door) return { ...o, face: came, how: p.how, ct: step(pv.L.len), a: 0 };
      if (S.ride) { const E = RIDE[S.ride], up = u < E, q = up ? u / E : clamp(1 - (u - E - 3) / E), f = up ? turnTo(came, 0, soft(u / .8)) : Math.PI, got = up ? pv.got : r.got; if (S.ride === 1) return { ...o, got, z: S.at[1] + 4.05 * q, y: 2.25 * q, face: f, act: 'wait', from: p.how, u: clamp(up ? u / .5 : 1), t0: step(pv.L.len), ct: t, a: 1 - soft((q - .72) / .2) }; return { ...o, got, z: S.at[1] + 2.5 * q, y: -1.95 * clamp((q - .12) / .88), face: f, how: up ? p.how : 'stairs', ct: up ? step(pv.L.len + 2.5 * q) : (u - E - 3) * 1.05, a: q > .985 ? 0 : 1, down: 1 } }
      const k = clamp(u / .7); return { ...o, face: turnTo(came, face, soft(u / 1.3)), act: r.act, ct: u, from: p.how, u: k, t0: step(pv.L.len), seat: S.seat };
    }
    const g = u - r.stay, E = r.go, v = R.v, ramp = q => q < GET ? q * q / (2 * GET) : q > E - GET ? (E - GET) - (E - q) * (E - q) / (2 * GET) : q - GET / 2, d = ramp(g) * v * (r.L.len / ((E - GET) * v)), q = along(r.L, d), S = r.S, back = S.ride ? Math.PI : (S.turn == null ? 0 : S.turn) * RAD, h = head(r.L, d), lead = S.door ? 1 : soft(g / 1.1);
    const o = { X: q[0], z: q[1], y: 0, face: turnTo(back, h, lead), how: p.how, ct: step(d), a: 1, got: r.got }; if (!S.door && !S.ride && g < .6 && r.act) { o.from = r.act; o.u = g / .6; o.t0 = r.stay }
    if (q[0] > BACK) { o.a = 1 - soft((q[0] - BACK - .1) / .4); o.in = 1 } return o;
  }

  function RRCrowd(url, o) { o = this.o = o || {}; this.cast = new RRCast(url, o.pack); this.size = o.size || 1536; this.every = 1000 / (o.fps || 30) - 4; this.want = new Map(); this.have = new Map(); this.up = false; this.cast.cv.addEventListener('webglcontextlost', () => { this.up = false });   /* the browser took the card away: the flat figures come back */
    this.cast.ready.then(v => { this.up = !!v; if (!v) this.cast.ok = false }, () => { }) }
  const C = RRCrowd.prototype; RRCrowd.LIFE = folk; RRCrowd.ROLE = ROLE; RRCrowd.where = where;
  /* all bodies asked for since the last time, largest first, drawn on the sheet at once */
  C.flush = function (now) { if (!this.up || this.last != null && now - this.last < this.every && now >= this.last && !this.fresh) return; this.last = now; this.fresh = false; this.cast.cut = 0; const L = [...this.want].sort((a, b) => b[1].px - a[1].px).slice(0, (this.o.most || 40) + 8); this.want.clear(); this.have.clear(); if (!L.length) return; const S = this.size, cap = this.o.max || 640, z = (q, k) => Math.max(24, Math.floor(Math.min(q.px, cap * Math.max(.5, k)) * k)), fits = k => { let x = 0, y = 0, h = 0; for (const [, q] of L) { const p = z(q, k); if (x + p > S) { y += h; x = h = 0 } if (y + p > S) return false; x += p; h = Math.max(h, p) } return true };
    /* everybody has a place on the sheet: it is measured first, and the measure changes seldom, or they would shimmer */
    let k = this.k || 1; while (k > .16 && !fits(k)) k *= .92; if (k < 1 && fits(Math.min(1, k * 1.18))) k = Math.min(1, k * 1.087); this.k = k; this.cast.sheet(S, S); for (const [key, q] of L) { const c = this.cast.pose({ ...q, px: z(q, k) }); if (c) this.have.set(key, c) } this.drawn = (this.drawn || 0) + 1 };
  C.cell = function (key, q, h, now, dpr) { if (now !== this.now) { this.flush(now); this.now = now } q.px = Math.min(this.o.max || 640, Math.max(32, Math.round(h * 1.6 * (dpr || 1) / 16) * 16)); if (!this.have.has(key)) this.fresh = true; this.want.set(key, q); return this.have.get(key) };
  /* one body on the picture: feet at X, Y; h the height of a grown person there */
  C.show = function (g, key, q, X, Y, h, now, dpr) { if (now !== this.now) { this.flush(now); this.now = now } q.px = Math.min(this.o.max || 640, Math.max(32, Math.round(h * 1.6 * (dpr || 1) / 16) * 16)); if (!this.have.has(key)) this.fresh = true; this.want.set(key, q); const c = this.have.get(key); if (c) this.cast.put(g, c, X, Y, h) };
  /* their inks come from the paper, the ink and the station colour alone, so any set of colours works: on dark paper they
     are light, never quite as light as the letters; on light paper they are dark, with the paper's light on them */
  const ink = (bg, fg, ac) => { const R = G.RRScene.rgb, B = R(bg), F = R(fg), lum = c => .3 * c[0] + .59 * c[1] + .11 * c[2], lit = lum(B) > lum(F), m = u => B.map((v, i) => (v + (F[i] - v) * u) / 255); return { lit, hi: m(lit ? .42 : .78), lo: m(lit ? 1 : .05), ac: R(ac).map(v => v / 255) } };
  /* the track: bpm, and when a beat fell (seconds on the same clock). Unknown: an easy hundred */
  C.track = function (bpm, at) { this.bpm = bpm >= 40 && bpm <= 220 ? bpm : 100; this.at = at || 0 };
  /* the clocks of a station, v25. Nobody dances to a number of the page's clock: every movement has a clock of its own that only runs forward, faster
     and slower with the record, and is drawn gently onto its beat. The step of the movement that is nearest to a slow-motion pace wins: half time for a
     quick record, whole time for a slow one. So the tempo may change under them and nobody jumps. EASE: how awake a station moves */
  const EASE = { clock: .46, tube: .5, fresh: .58, taste: .6, global: .72, cellar: .72, club: .84 }; RRCrowd.EASE = EASE;
  C.pace = function (k) { const P = G.RRPulse, e = P && P.goal ? P.e : .4; return (EASE[k] || .6) * (.84 + .4 * e) };
  C.turn = function (now) { const d = this.t2 == null ? 0 : clamp((now - this.t2) / 1000, 0, .12); if (now !== this.t2) { this.t2 = now; this.dt = d; const P = G.RRPulse; this.bps = (P && P.goal ? P.goal[0] : this.bpm || 100) / 60; if (!(this.bp > 0)) this.bp = this.bps; this.bp += (this.bps - this.bp) * (1 - Math.exp(-d / 1.2)); this.bb = (this.bb || 0) + d * this.bp; this.nr = (this.nr || 0) + 1 } };
  C.clock = function (k, clip, kind) {
    const T = this.clocks || (this.clocks = new Map()), key = k + '/' + kind + clip; let q = T.get(key); if (!q) T.set(key, q = { ph: 0, r: 0, nr: -1 }); if (q.nr === this.nr) return q.ph; const gone = this.nr - q.nr > 3; q.nr = this.nr; const c = this.cast.D.clips[clip]; if (!c) return q.ph; if (!c.ok) this.cast.round(c);
    const want = this.pace(k), one = kind === 'w' ? c.n / c.fps / 2 : kind === 'd' ? c.b2 || c.beat || .6 : 0; let r = want; if (one) { const m = [.25, .5, 1, 2].sort((x, y) => Math.abs(Math.log(this.bp * one * x / want)) - Math.abs(Math.log(this.bp * one * y / want)))[0]; r = clamp(this.bp * one * m, want * .7, want * 1.42); if (kind === 'd' && !gone && r === this.bp * one * m) { let x = (this.bb * m - q.ph / one) % 1; if (x > .5) x -= 1; if (x < -.5) x += 1; r += clamp(x * one * .35, -.08, .08) } }
    q.r = gone ? r : q.r + (r - q.r) * (1 - Math.exp(-this.dt / .9)); return q.ph += this.dt * q.r;
  };
  C.beats = function (t) { return (t - (this.at || 0)) * (this.bpm || 100) / 60 };
  /* the tempo in a stretch of bass levels [[ms, 0…1], …]: how well the rises repeat at every pace from 66 to 176; null when nothing stands out */
  RRCrowd.tempo = function (L) {
    if (L.length < 80) return null; const t0 = L[0][0], n = Math.floor((L[L.length - 1][0] - t0) / 20), x = new Float32Array(n); if (n < 300) return null; let j = 0, m = 0, last = 0;
    for (let i = 0; i < n; i++) { const t = t0 + i * 20; while (j < L.length - 2 && L[j + 1][0] < t) j++; const a = L[j], b = L[j + 1], v = a[1] + (b[1] - a[1]) * clamp((t - a[0]) / ((b[0] - a[0]) || 1)); x[i] = Math.max(0, v - last); last = v; m += x[i] / n }
    let e = 0; for (let i = 0; i < n; i++) { x[i] -= m; e += x[i] * x[i] } if (e < 1e-4 * n / 100) return null;
    const ac = q => { const a = Math.floor(q), f = q - a; let s = 0; for (let i = 0; i + a + 1 < n; i++) s += x[i] * (x[i + a] * (1 - f) + x[i + a + 1] * f); return s / e * n / (n - a) }; let best = null;
    for (let b = 66; b <= 176; b++) { const q = 3000 / b, s = (ac(q) + .5 * ac(2 * q)) * Math.exp(-Math.pow(Math.log2(b / 112), 2) * .35); if (!best || s > best.s) best = { s, bpm: b } }
    if (best.s < .25) return null; const q = 3000 / best.bpm; let p = 0, ps = -1; for (let o = 0; o < q; o++) { let s = 0; for (let i = o; i < n; i += q) s += x[Math.round(i)] || 0; if (s > ps) { ps = s; p = o } } return { bpm: best.bpm, at: t0 + p * 20, sure: best.s };
  };
  /* what somebody does, in the words of rrcast: a dance keeps its own shape and takes the time of the track */
  C.act = function (who, act, ct, t, got, loud, own) {
    const B = G.RRBand, L = G.RRFolk.look(who, loud), C = this.cast.D.clips, b = own ? own.b : this.beats(t); let o, q; if (act && act.startsWith('play:')) { const id = act.slice(5); o = B.pose(id, ct, 1); q = {} } else { q = B.DO[act] || { clip: act }; const c = C[q.clip]; o = { clip: q.clip, t: ct * (q.slow || 1), with: q.with, just: q.just }; if (q.sync && own) o.t = own.t; else if (q.sync) { const r = (this.bpm || 100) / 60 * c.beat, m = [.25, .5, 1, 2].sort((x, y) => Math.abs(Math.log(r * x)) - Math.abs(Math.log(r * y)))[0]; o.t = b * c.beat * m } if (q.hands) o.hands = q.hands(ct, b); if (q.pin || q.hands) o.pin = q.seat ? 'seat' : 1; if (q.head || q.beat) o.nod = [(q.head || 0) + (q.beat || 0) * Math.cos(b * 6.2832)]; if (q.headf) o.nod = [q.headf(ct, b)]; if (q.lie) o.lie = q.lie }
    if (got && C[act] && C[act].speed) { const g = B.DO[got]; o.with = g.with; o.hands = g.hands(ct); if (g.head) o.nod = [g.head] }
    return Object.assign(o, { who: L ? L.body : 'jonas', look: L });
  };
  C.inks = ink;
  /* the letter, drawn as one hollow line: a stem, a bowl, a leg. [x, y] in a box one high */
  const R_ = (() => { const o = [[0, 0], [0, 1], [.38, 1]]; for (let i = 0; i <= 12; i++) { const a = Math.PI / 2 - i / 12 * Math.PI; o.push([.38 + Math.cos(a) * .3, .7 + Math.sin(a) * .3]) } o.push([.72, 0], [.46, 0], [.27, .4], [.23, .4], [.23, 0]); const h = [[.23, .8], [.38, .8]]; for (let i = 1; i < 12; i++) { const a = Math.PI / 2 - i / 12 * Math.PI; h.push([.38 + Math.cos(a) * .1, .7 + Math.sin(a) * .1]) } h.push([.38, .6], [.23, .6]); return [o, h] })();
  RRCrowd.R = R_;
  /* on the floor: the stairs down, at every station; and, on one stretch of three, the letter, very quiet, part of it worn off */
  C.floor = function (S, x, zs, k, o, vis, n) {
    const A = v => G.RRScene.rgba(o.fg, v * vis), Ac = v => G.RRScene.rgba(S.o.col(k), v * vis), Z = z => zs + z, F = FLOOR, X0 = 1.95, X1 = 2.9, z0 = 7.35, z1 = 9.4, L = (p, st, w) => S.line(x, p, st, w); if (Z(z0) < S.C.z + .3) return void (0);
    const q = [[X0, F, Z(z0)], [X1, F, Z(z0)], [X1, F, Z(z1)], [X0, F, Z(z1)]].map(p => S.s(S.v(...p))); x.beginPath(); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fillStyle = G.RRScene.rgba(S.o.bg, .92 * vis); x.fill(); x.save(); x.clip(); for (let i = 0; i < 9; i++) { const u = i / 9, z = Z(z0 + (z1 - z0) * u), y = F + 1.7 * u; L([[X0, y, z], [X1, y, z]], A(.55 - .05 * i), 1) } x.restore(); L([[X0, F, Z(z0)], [X1, F, Z(z0)]], Ac(.95), 1.6); L([[X1, F, Z(z0)], [X1, F, Z(z1)], [X0, F, Z(z1)], [X0, F, Z(z0)]], A(.45), 1);
    [X0, X1].forEach(X => { L([[X, F, Z(z0)], [X, F - .55, Z(z0)], [X, F - .55, Z(z1)], [X, F, Z(z1)]], A(.6), 1.1); L([[X, F, Z((z0 + z1) / 2)], [X, F - .55, Z((z0 + z1) / 2)]], A(.35), .8) }); L([[X0, F - .55, Z(z1)], [X1, F - .55, Z(z1)]], A(.6), 1.1);
    if (((n % 3) + 3) % 3 === (this.o.letter == null ? 1 : this.o.letter)) { const at = ([a, b]) => [1.7 + a * 1.75, F, Z(-7.6 + b * 2.2)]; R_.forEach(P => { x.save(); x.setLineDash([26, 5, 60, 9]); L([...P, P[0]].map(at), Ac(.5), 1.6); x.restore() }) }
  };
  /* the people of a stretch of platform; S is the scene (its camera, its colours) */
  C.platform = function (S, x, zs, k, o, vis, n) {
    const L = folk[k]; if (!L) return true; this.floor(S, x, zs, k, o, vis, n); const now = S.now, t = now / 1000 + (n || 0) * 37.3, I = ink(S.o.bg, o.fg, S.o.col(k)), lit = I.lit, D = this.cast.D.clips, dpr = x.getTransform().a || 1;
    const list = L.map((p, i) => { const q = where(p, t, D); if (q.a < .02) return null; const v = S.v(q.X, FLOOR - q.y, zs + q.z); return v[2] > 1.1 ? { q, v, p, i } : null }).filter(Boolean).sort((a, b) => b.v[2] - a.v[2]);
    for (const { q, v, p, i } of list) {
      const s = S.s(v), h = TALL * s[2]; if (h < 10 || s[0] < -h || s[0] > S.C.W + h) continue; const fx = Math.sin(q.face), fz = Math.cos(q.face), co = S.C.co, si = S.C.si, yaw = Math.atan2(fx * co - fz * si, -(fx * si + fz * co)) + Math.atan2(v[0], v[2]);
      x.save(); x.globalAlpha = vis * q.a; if (q.in) { const c = [[-1.02, .7], [-1.02, -1.4], [1.02, -1.4], [1.02, .7]].map(([z, y]) => S.s(S.v(BACK, y, zs + z))); x.beginPath(); x.moveTo(-9, -9); x.lineTo(c[1][0], -9); c.forEach(a => x.lineTo(a[0], a[1])); x.lineTo(c[3][0], 9e3); x.lineTo(-9, 9e3); x.closePath(); x.clip() }
      if (q.down && q.y < 0) { const e = S.s(S.v(2.42, FLOOR, zs + 7.35)); x.beginPath(); x.rect(-9, -9, S.C.W + 18, e[1] + 9); x.clip() }
      if (!q.y) { const w = h * .2, g = x.createRadialGradient(0, 0, 0, 0, 0, w); g.addColorStop(0, lit ? 'rgba(18,26,56,.3)' : 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.translate(s[0], s[1]); x.scale(1, .22); x.fillStyle = g; x.fillRect(-w, -w, 2 * w, 2 * w); x.restore() }
      const P = this.act(p.who, q.act || q.how, q.ct, t, q.got, LOUD[k].includes(p.who)); if (q.from && q.u < 1) { const f = this.act(p.who, q.from, q.t0, t); P.from = f.clip; P.t0 = f.t; P.u = q.u }
      this.show(x, k + n + '/' + i, Object.assign(P, { yaw, tilt: Math.atan2(v[1] - .85, Math.max(.6, v[2])), ink: I }), s[0], s[1], h, now, dpr); x.restore();
    } return true;
  };
  /* one of the figures inside a place: h is the height the old figure had */
  C.role = function (S, g, X, Y, h, kind, t, I) { const r = ROLE[kind]; if (!r) return false; const m = g.getTransform(), dpr = Math.hypot(m.a, m.b), key = kind + Math.round(X * 50), J = ink(S.o.bg, S.o.fg, I.C(1)); this.show(g, key, Object.assign(this.act(r[0], r[1], t, t), { yaw: X > 0 ? -.5 : .5, tilt: .05, ink: J }), X, Y, h, S.now, dpr); return true };
  G.RRCrowd = RRCrowd;
})(typeof window !== 'undefined' ? window : this);
