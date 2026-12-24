/* rrmime — our people. Half statue, half person: the clear pale figures the first platform was drawn with, now with a body you
   can walk round and the motion of people who really walked and danced. The head is one smooth stone with a ridge where a nose
   would be: no eyes, nothing rubbed out. Coat, skirt, hat, headphones: one big shape each. Heads and hands are made of what a
   city is made of: plaster, sand, clay, copper, walnut, basalt.
   Everything is turned here from a few profiles; nothing is downloaded but the motion. Needs rrcast.js, rrband.js.
     C.mime(look, p)  →  the parts of one person, for the pose of rrcast.   look: { body, skin, wear, top, low, hair, hat, … } */
(function (G) {
  'use strict';
  const C = G.RRCast.prototype, S = Math.sin, K = Math.cos, TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, soft = v => { v = clamp(v); return v * v * (3 - 2 * v) };
  const add = (a, b, u = 1) => a.map((v, i) => v + b[i] * u), sub = (a, b) => a.map((v, i) => v - b[i]), len = a => Math.hypot(...a) || 1, nrm = a => { const l = len(a); return a.map(v => v / l) }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const J = ['hips', 'spine', 'spine1', 'chest', 'neck', 'head', 'clavL', 'armL', 'foreL', 'handL', 'thighL', 'shinL', 'footL', 'toeL', 'clavR', 'armR', 'foreR', 'handR', 'thighR', 'shinR', 'footR', 'toeR'], ix = n => J.indexOf(n);

  /* a surface: rows of points, closed round; every point knows which bones carry it. Normals follow from the surface itself */
  function Body() { this.P = {} }
  Body.prototype = {
    of(m) { this.m = m; return this },
    /* f(u, a) → [point, bones]; u 0…1 along rows, a round. shut: cap the ends to a point in their middle */
    skin(rows, seg, f, o) {
      o = o || {}; const q = this.P[this.m] || (this.P[this.m] = { v: [], n: [], j: [], i: [] }), s0 = q.v.length, w = seg + 1, V = [], B = []; for (let r = 0; r <= rows; r++) for (let i = 0; i <= seg; i++) { const [p, b] = f(r / rows, (o.a0 || 0) + (o.arc || TAU) * i / seg); V.push(p); B.push(b) }
      const N = V.map(() => [0, 0, 0]), T = []; const tri = (a, b, c) => { const n = crs(sub(V[b], V[a]), sub(V[c], V[a])); [a, b, c].forEach(k => N[k] = add(N[k], n)); T.push(a, b, c) };
      for (let r = 0; r < rows; r++) for (let i = 0; i < seg; i++) { const a = r * w + i, b = a + w; tri(a, b, a + 1); tri(a + 1, b, b + 1) } if (!o.arc) for (let r = 0; r <= rows; r++) { const a = r * w, b = a + seg, n = add(N[a], N[b]); N[a] = n; N[b] = n }
      const g = o.flip ? -1 : 1; V.forEach((v, i) => { q.v.push(v); q.n.push(nrm(N[i]).map(z => z * g)); q.j.push(B[i]) }); for (let k = 0; k < T.length; k += 3) q.i.push(T[k] + s0, T[k + (g > 0 ? 1 : 2)] + s0, T[k + (g > 0 ? 2 : 1)] + s0);
      if (o.both) { const e = q.v.length; V.forEach((v, i) => { q.v.push(v); q.n.push(nrm(N[i]).map(z => -z * g)); q.j.push(B[i]) }); for (let k = 0; k < T.length; k += 3) q.i.push(T[k] + e, T[k + (g > 0 ? 2 : 1)] + e, T[k + (g > 0 ? 1 : 2)] + e) } return this;
    },
    /* a limb from A to B: prof [[where, how wide] …], sides flattened by z; round ends */
    limb(A, B, prof, j, o) {
      o = o || {}; const d = sub(B, A), L = len(d), n = nrm(d), e1 = nrm(crs(Math.abs(n[2]) > .8 ? [0, 1, 0] : [0, 0, 1], n)), e2 = crs(n, e1), r0 = prof[0][1], r1 = prof[prof.length - 1][1], X = [];
      for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI / 2; X.push([-(K(a)) * r0 / L + prof[0][0], S(a) * r0]) } const M = o.rows || 8; for (let i = 0; i <= M; i++) { const u = mix(prof[0][0], prof[prof.length - 1][0], i / M); let k = 1; while (k < prof.length - 1 && prof[k][0] < u) k++; const a = prof[k - 1], b = prof[k], t = clamp((u - a[0]) / (b[0] - a[0])); X.push([u, mix(a[1], b[1], o.hard ? t : soft(t) * .5 + t * .5)]) } if (!o.open) for (let i = 1; i <= 5; i++) { const a = i / 5 * Math.PI / 2; X.push([prof[prof.length - 1][0] + S(a) * r1 / L, K(a) * r1]) }
      return this.skin(X.length - 1, o.seg || 12, (u, a) => { const [t, r] = X[Math.round(u * (X.length - 1))]; return [add(add(add(A, d, t), e1, K(a) * r * (o.sx || 1)), e2, S(a) * r * (o.sz || 1)), typeof j === 'function' ? j(t) : [[j, 1]]] }, { flip: 1 });
    },
    egg(c, rx, ry, rz, j, f) { return this.skin(14, 20, (u, a) => { const b = u * Math.PI, y = K(b), r = S(b); let p = [S(a) * r * rx, y * ry, K(a) * r * rz]; if (f) p = f(p, y, a, r); return [add(c, p), [[j, 1]]] }) }
  };

  C.mime = function (id, L, p, k) {
    const key = 'mime/' + id, had = (this.bands || (this.bands = {}))[key]; if (had) return had; const gl = this.gl, R = p.rest, at = n => R[ix(n)], B = new Body(), F = L.fig || {}, fat = F.fat || 1, W = F.wear || '';
    const hip = at('hips'), nk = at('neck'), hd = at('head'), ch = at('chest'), sh = at('armL'), H = { 'top': 'top', 'low': 'low' };
    /* ---- legs ---- */
    for (const s of ['L', 'R']) {
      const t = at('thigh' + s), q = at('shin' + s), f = at('foot' + s), T = ix('thigh' + s), Q = ix('shin' + s), bell = F.bell || 0, under = W && W !== 'short' ? (F.hem > .45 ? .62 : .8) : 1, bare = W === 'short' || W === 'skirt' && F.hem < .6; void H;
      B.of(bare ? 'low' : 'low').limb([t[0] * .92, t[1] + .01, t[2]], q, [[0, .066 * fat * under], [.45, .056 * fat * under], [1, .041 * under + bell * .4]], T, { seg: 14 });
      B.of(W === 'short' ? 'skin' : 'low').limb(q, [f[0], f[1] + .012, f[2]], [[0, .041 * under + bell * .4], [.35, .042 * mix(1, under, .6) + bell * .6], [1, .025 + bell]], Q, { seg: 14 });
      /* the shoe: one clear shape */
      const fx = f[0] + (s === 'L' ? .008 : -.008); B.of('shoe').skin(10, 14, (u, a) => { const z = mix(-.045, .13, u), r = Math.pow(S(Math.PI * clamp(u * .94 + .03)), .55), hh = mix(.062, .03, soft(u * 1.15)) * r; return [[fx + S(a) * .034 * r * (1 + .15 * S(u * Math.PI)), Math.max(.0, .004 + hh * (.5 + .5 * K(a))), z], [[u > .72 ? ix('toe' + s) : ix('foot' + s), 1]]] }, { flip: 1 });
    }
    /* ---- the trunk: one turned piece that bends ---- */
    const Y = [hip[1] - .07, hip[1] - .02, hip[1] + .03, hip[1] + .11, hip[1] + .19, ch[1] + .03, sh[1] - .015, sh[1] + .022, nk[1] - .012, nk[1] + .012], sw = Math.abs(sh[0]) * (F.sh || 1), wx = [.05, .1 * fat, .106 * fat, .082 * fat * (F.waist || 1), .092 * fat, sw * .92 * mix(1, fat, .5), sw * .98, sw * .72, .04, .027], wz = [.05, .078 * fat, .08 * fat, .062 * fat, .066 * fat, .078 * mix(1, fat, .6), .062, .046, .034, .027], n = Y.length - 1;
    const zc = y => { const u = clamp((y - hip[1]) / (nk[1] - hip[1])); return mix(hip[2] + .004, mix(ch[2] + .02, nk[2] - .004, soft((u - .6) / .4)), u) };
    const curve = (A, u) => { const x = u * n, i = Math.min(n - 1, Math.floor(x)), t = x - i, a = A[Math.max(0, i - 1)], b = A[i], c = A[i + 1], d = A[Math.min(n, i + 2)]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t) };
    const spine = y => { const a = hip[1] + .01, L2 = [[0, a], [1, at('spine')[1] + .04], [2, at('spine1')[1] + .02], [3, ch[1] + .03], [4, nk[1] + .02]]; for (let i = 0; i < 4; i++) if (y < L2[i + 1][1]) { const t = soft((y - L2[i][1]) / (L2[i + 1][1] - L2[i][1])); return y <= L2[i][1] ? [[L2[i][0], 1]] : [[i, 1 - t], [i + 1, t]] } return [[4, 1]] };
    const sup = (a, e) => { const c = K(a), s = S(a); return [Math.sign(s) * Math.pow(Math.abs(s), e), Math.sign(c) * Math.pow(Math.abs(c), e)] };
    const trunk = (m, u0, u1, g) => B.of(m).skin(24, 26, (u, a) => { const v = mix(u0, u1, u), y = curve(Y, v), [x, z] = sup(a, .84); return [[x * (curve(wx, v) + g), y, zc(y) + z * (curve(wz, v) + g) * (z > 0 ? 1.04 : .96)], spine(y)] }, { flip: 1 });
    if (!W || W === 'short') trunk('low', 0, .34, .001); trunk('top', F.crop ? .42 : .24, 1, .004); if (F.crop) trunk('skin', .3, .5, .0015);
    /* ---- arms ---- */
    for (const s of ['L', 'R']) {
      const a = at('arm' + s), f = at('fore' + s), h = at('hand' + s), A = ix('arm' + s), E = ix('fore' + s), M = ix('hand' + s), bare = F.sleeve === 0, d = nrm(sub(h, f)), wd = F.sleeve === 2 ? 1.28 : 1;
      B.of('top').limb([a[0] * .985, a[1] - .004, a[2]], add(a, sub(f, a), bare ? .5 : 1), [[0, .035 * wd * mix(1, fat, .4)], [.3, .034 * wd * mix(1, fat, .3)], [1, bare ? .034 : .029 * wd]], A); if (bare) B.of('skin').limb(add(a, sub(f, a), .4), f, [[0, .029], [1, .025]], A);
      B.of(bare ? 'skin' : 'top').limb(f, h, [[0, bare ? .025 : .03 * wd], [1, bare ? .018 : .024 * wd]], E);
      const e1 = nrm(crs([0, 1, 0], d)), e2 = crs(d, e1); B.of('skin').limb(add(h, d, -.012), add(h, d, .062), [[0, .017], [.4, .024], [1, .014]], M, { sx: .62, sz: 1.12 }).limb(add(h, d, .012), add(add(h, d, .044), e2, .026), [[0, .01], [1, .007]], M, { seg: 8, rows: 3 });
    }
    /* ---- neck and head: an egg, and the ridge that makes two sides of it ---- */
    const y0 = hd[1] + .058, big = F.head || 1; B.of('skin').limb([0, nk[1] - .01, nk[2]], [0, hd[1] + .02, hd[2]], [[0, .029], [1, .027]], t => t < .4 ? [[4, 1]] : [[4, .4], [5, .6]]);
    const HX = .058 * big, HY = .083 * big, HZ = .068 * big, zc2 = hd[2] + .012, top = [0, y0, zc2]; B.of('skin').skin(22, 30, (u, a) => { const b = u * Math.PI, y = K(b), r = S(b) * (1 - .16 * Math.max(0, -y)), x = S(a) * r, z = K(a) * r, front = clamp(z * 1.4), ridge = Math.exp(-Math.pow(x / .16, 2)) * front * Math.exp(-Math.pow((y + .1) / .34, 2)) * .2, brow = front * Math.exp(-Math.pow((y - .2) / .1, 2)) * .05 * (1 - Math.exp(-Math.pow(x / .5, 2)) * .2), eye = front * Math.exp(-Math.pow((y - .02) / .17, 2)) * Math.exp(-Math.pow((Math.abs(x) - .42) / .2, 2)) * .1; return [[x * HX * (1 - .05 * front * Math.max(0, -y)), y0 + y * HY, zc2 + (z + ridge + brow - eye) * HZ], [[5, 1]]] }, { flip: 1 });
    const cap = (m, g, lo, back, o) => B.of(m).skin(14, 28, (u, a) => { const front = clamp(K(a) * .5 + .5), end = mix(back, lo, soft(front * 1.25)), b = u * end * Math.PI, w = 1 + g; return [[S(a) * S(b) * HX * w * (o && o.w || 1), y0 + K(b) * HY * w + (o && o.y || 0), zc2 + K(a) * S(b) * HZ * w * (o && o.w || 1) - .002], [[5, 1]]] }, { flip: 1, both: 1 });
    /* ---- hair ---- */
    const hair = F.hair; if (hair === 'crop') cap('hair', .07, .3, .56); else if (hair === 'bun') { cap('hair', .08, .29, .55); B.of('hair').egg([0, y0 + HY * 1.12, zc2 - .02], .03, .026, .03, 5) } else if (hair === 'bob') cap('hair', .16, .29, .8, { w: 1.04 }); else if (hair === 'puff') { cap('hair', .1, .29, .6); B.of('hair').egg([0, y0 + .03, zc2 - .02], HX * 1.55, HY * 1.1, HZ * 1.25, 5) }
    else if (hair === 'long') { cap('hair', .1, .29, .7); B.of('hair').skin(12, 16, (u, a) => { const y = mix(y0 + .02, nk[1] - .1, u), w = mix(1.05, .8, u), t = soft((u - .35) / .5); return [[S(a) * HX * w, y, zc2 - .038 - .012 * u + K(a) * mix(.036, .02, u)], t > .5 ? [[5, 1 - t * .7], [3, t * .7]] : [[5, 1 - t * .7], [3, t * .7]]] }, { flip: 1 }) } else if (hair === 'tail') { cap('hair', .07, .29, .55); B.of('hair').limb([0, y0 + .02, zc2 - .07], [0, y0 - .12, zc2 - .1], [[0, .018], [.4, .022], [1, .004]], 5) }
    /* ---- on the head ---- */
    const brim = (m, y, rx, rz, z) => B.of(m).skin(4, 30, (u, a) => { const r = [.55, 1, 1, .55, .55][Math.round(u * 4)], h = [.004, .003, -.003, -.004, .004][Math.round(u * 4)]; return [[S(a) * r * rx, y + h - .012 * Math.pow(K(a), 2) * (r > .9 ? 1 : 0) * (r > .9 ? 1 : 0), z + K(a) * r * rz], [[5, 1]]] }, { flip: 1 });
    const hat = F.hat; if (hat === 'brim') { const m = F.loud === 'hat' ? 'loud' : 'dark'; brim(m, y0 + .032, .115, .125, zc2); B.of(m).skin(10, 26, (u, a) => { const y = u * .088, r = u > .9 ? mix(1, 0, (u - .9) / .1) : 1 - .12 * u; return [[S(a) * r * HX * 1.13, y0 + .03 + Math.min(y, .08) - (Math.abs(S(a)) < .5 ? .008 * soft(u * 1.6 - .6) : 0), zc2 + K(a) * r * HZ * 1.13], [[5, 1]]] }, { flip: 1 }) }
    if (hat === 'beanie') { cap(F.loud === 'hat' ? 'loud' : 'dark', .13, .37, .5, { y: .004 }) } if (hat === 'peak') { const m = F.loud === 'hat' ? 'loud' : 'dark'; cap(m, .11, .35, .46); B.of(m).skin(6, 16, (u, a) => { const q = (a / TAU - .5) * 1.7, z = mix(.6, 1.75, u); return [[S(q) * HX * 1.12 * (1 - .12 * u), y0 + .035 - .018 * u, zc2 + K(q) * HZ * z], [[5, 1]]] }, { both: 1 }) }
    if (hat === 'phones') { const m = 'loud'; B.of(m).skin(18, 8, (u, a) => { const b = mix(-.52, .52, u) * Math.PI, r = 1.24, w = .007; return [[S(b) * (HX * r + K(a) * w), y0 + .004 + K(b) * (HY * 1.13 + K(a) * w), zc2 - .004 + S(a) * .012], [[5, 1]]] }, { flip: 1 }); [-1, 1].forEach(s => B.of(m).limb([s * HX * .86, y0 - .008, zc2 - .004], [s * HX * 1.34, y0 - .008, zc2 - .004], [[0, .03], [1, .026]], 5, { seg: 16, sx: 1.05, sz: 1.25 })) }
    if (hat === 'hood') { cap('coat', .3, .34, .72, { w: 1.02, y: .004 }); B.of('coat').skin(6, 24, (u, a) => { const y = mix(y0 - .03, nk[1] - .02, u), w = mix(.074, .11, u); return [[S(a) * w, y, mix(zc2 - .008, nk[2], u) + K(a) * mix(.058, .07, u) * (K(a) > 0 ? mix(.55, 1, u) : 1)], u < .5 ? [[5, 1 - u], [3, u]] : [[4, .5], [3, .5]]] }, { flip: 1, both: 1 }) }
    /* ---- the one big shape: coat, dress, skirt, apron. It hangs from the hips and gives way to the legs ---- */
    const find = y => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const c = (a + b) / 2; curve(Y, c) < y ? a = c : b = c } return (a + b) / 2 };
    const bell2 = (m, yt, yb, w0, w1, g, o) => { o = o || {}; B.of(m).skin(16, 32, (u, a) => { const y = mix(yt, yb, u), on = y > Y[2], v = on ? find(y) : 0, bx = on ? curve(wx, v) + g : 0, bz = on ? curve(wz, v) + g : 0, h = soft(clamp((hip[1] + .06 - y) / (hip[1] + .06 - yb))), x0 = Math.max(bx, mix(wx[2] + g, w1, h) * (y < Y[4] ? 1 : 0)), z0 = Math.max(bz, mix(wz[2] + g, w1 * .92, h) * (y < Y[4] ? 1 : 0)), fold = 1 + (o.fold || .02) * h * K(a * 7); void w0; const [ex, ez] = sup(a, mix(.84, 1, h));
      const x = ex * x0 * fold, z = ez * z0 * fold * (ez > 0 ? 1.04 : .98), side = clamp(.5 + x / (x0 || 1) * .9), leg = h * (o.leg == null ? .8 : o.leg), low = y < at('shinL')[1] + .04 ? .45 : 0, W2 = y > hip[1] + .02 ? spine(y) : [[0, 1 - leg], [ix('thighL'), leg * side * (1 - low)], [ix('thighR'), leg * (1 - side) * (1 - low)], ...(low ? [[ix(side > .5 ? 'shinL' : 'shinR'), leg * low * .8], [0, 0]] : [])]; const T = W2.reduce((q, b) => q + b[1], 0); return [[x, y, mix(zc(Math.max(y, hip[1])), hip[2], h) + z], W2.map(b => [b[0], b[1] / T]).slice(0, 4)] }, { flip: 1, both: 1, a0: o.open ? .14 : 0, arc: o.open ? TAU - .28 : 0 }) };
    const hem = F.hem == null ? .5 : F.hem, yb = mix(hip[1], .06, hem); if (W === 'coat') bell2('coat', sh[1] + .012, yb, 0, F.flare || .165, .012, { open: 1 }); if (W === 'dress') bell2(F.loud === 'dress' ? 'loud' : 'coat', sh[1] - .03, yb, 0, F.flare || .19, .009, { fold: .03 }); if (W === 'skirt') bell2(F.loud === 'skirt' ? 'loud' : 'coat', hip[1] + .09, yb, 0, F.flare || .19, .008, { fold: .04 });
    if (W === 'coat') B.of('coat').skin(4, 24, (u, a) => [[S(a) * mix(.05, .036, u), mix(nk[1] - .018, nk[1] + .03, u), nk[2] - .004 + K(a) * mix(.044, .036, u)], [[4, 1]]], { flip: 1, both: 1 });
    if (F.scarf) B.of('loud').skin(8, 22, (u, a) => { const q = u * TAU; return [[S(a) * (.042 + .017 * K(q)), nk[1] + .012 + .02 * S(q) + .006 * K(a), nk[2] + .002 + K(a) * (.04 + .017 * K(q))], [[4, 1]]] }, { flip: 1 }).limb([.026, nk[1] + .0, nk[2] + .05], [.034, ch[1] - .05, ch[2] + .125], [[0, .016], [1, .02]], 3, { sz: .35 });
    if (F.bag) { B.of('loud').limb([-.13, hip[1] - .02, -.01], [-.13, hip[1] + .1, -.01], [[0, .05], [1, .046]], 0, { hard: 1, sx: .5, sz: 1.1 }); B.of('dark').limb([-.128, hip[1] + .1, .0], [.07, sh[1] + .018, .012], [[0, .007], [1, .007]], t => [[0, 1 - t], [3, t]], { seg: 6 }) }
    /* ---- to the card ---- */
    const cl = (v, m) => Math.max(-m, Math.min(m, Math.round(v))); const out = Object.entries(B.P).map(([m, q]) => {
      const b = new ArrayBuffer(q.v.length * 24), D = new DataView(b); q.v.forEach((v, i) => { const o = i * 24, w = q.j[i].filter(z => z[1] > 0).slice(0, 4); v.forEach((x, a) => D.setInt16(o + a * 2, cl(x * 20000, 32767), true)); q.n[i].forEach((x, a) => D.setInt8(o + 8 + a, cl(x * 127, 127))); let left = 255; w.forEach(([j, u], z) => { const g = z === w.length - 1 ? left : Math.round(u * 255); left -= g; D.setUint8(o + 16 + z, j); D.setUint8(o + 20 + z, Math.max(0, g)) }) });
      const vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, b, gl.STATIC_DRAW); const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(q.i), gl.STATIC_DRAW);
      return { k: 'mime', m, vb, ib, n_i: q.i.length, tt: this.flat1('mime') };
    });
    void k; return this.bands[key] = out;
  };
  /* how light each stuff is; the look may say otherwise. loud: the colour of the station */
  G.RRMime = { TONE: { top: .95, low: .42, coat: .8, dark: .16, hair: .1, shoe: .12, loud: 1 } };
})(typeof window !== 'undefined' ? window : this);
