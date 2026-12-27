/* rrturns — the ways between: where you turn a corner, take the escalator, cross another passage, and where the train comes
   out into a hall of tracks and bends into the next tunnel. DRAFT.
   Every way is a path in the floor plan with a cross-section swept along it, seen by a real camera, so the view turns because
   you turn. On foot between two places of one station, by train between two stations.
     deeper on the map → an escalator down; nearer the centre → an escalator up; equally far → a corner, or a crossing

     const w = RRTurns.plan('down', { side: 1 })              { kind, len, dur (seconds) }
     const w = RRTurns.between('club/jacks', 'club/acid', n)   the way the map shows between two places
     RRTurns.draw(ctx, w, u, { W, H, t, spec, b, k, to, name, bg, fg, ac, one, stops })   u: 0 … 1;  k, to: stations
   stops: an RRStops, which draws the people; without it the ways are empty. Needs rrscene.js (MAT) and rrstops.js (View). */
(function (G) {
  'use strict';
  const S = Math.sin, K = Math.cos, TAU = Math.PI * 2, STEP = .5, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t, soft = v => { v = clamp(v); return v * v * (3 - 2 * v) };
  const rgb = c => { c = String(c); if (c[0] === '#') return [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return c.match(/[\d.]+/g).slice(0, 3).map(Number) }, blend = (a, b, l) => a.map((v, i) => v + (b[i] - v) * l), css = (c, a) => a == null ? `rgb(${c.map(Math.round)})` : `rgba(${c.map(Math.round)},${clamp(a).toFixed(3)})`;

  /* the path: pieces of [length, turn in radians, climb in metres]; every half metre one node with a place, a heading and a climb */
  function path(parts) {
    const N = [{ x: 0, y: 0, z: 0, a: 0, g: 0 }];
    parts.forEach(([len, turn = 0, rise = 0]) => { const n = Math.round(len / STEP), a0 = N[N.length - 1].a, y0 = N[N.length - 1].y; for (let i = 1; i <= n; i++) { const p = N[N.length - 1], a = a0 + turn * (i - .5) / n; N.push({ x: p.x + S(a) * STEP, y: y0 + rise * i / n, z: p.z + K(a) * STEP, a: a0 + turn * i / n, g: rise / len }) } });
    return N;
  }
  const at = (N, s) => { const q = clamp(s / STEP, 0, N.length - 1.001), i = Math.floor(q), f = q - i, a = N[i], b = N[i + 1]; return { x: mix(a.x, b.x, f), y: mix(a.y, b.y, f), z: mix(a.z, b.z, f), a: mix(a.a, b.a, f), g: mix(a.g, b.g, f) } };
  /* X to the right of the path, Y over its floor, in the world */
  const to = (n, X, Y) => [n.x + K(n.a) * X, n.y + Y, n.z - S(n.a) * X];

  /* a passage: half its width, the height where the vault begins, how high the vault is */
  const HALL = { w: 1.55, h: 1.95, v: .75 }, WELL = { w: 1.95, h: 2.0, v: 1.25 }, TUBE = { w: 1.9, h: 1.7, v: 1.9 }, YARD = { w: 8.6, h: 5.2, v: 2.6 };
  const VAULT = 10, ring = q => { const L = [[-q.w, 0], [-q.w, q.h]]; for (let i = 1; i < VAULT; i++) { const a = Math.PI * (1 - i / VAULT); L.push([K(a) * q.w, q.h + S(a) * q.v]) } L.push([q.w, q.h], [q.w, 0]); return L };
  const KIND = {
    corner: o => ({ parts: [[7], [3.5, o.side * Math.PI / 2], [6], [3.5, -o.side * Math.PI / 2], [16]], go: 19, dur: 5.4, sec: () => HALL, bends: [[7, 10.5, o.side], [16.5, 20, -o.side]] }),
    cross: o => ({ parts: [[13], [9], [3.5, o.side * Math.PI / 2], [14]], go: 21, dur: 5.6, sec: () => HALL, gap: [9, 12], bends: [[22, 25.5, o.side]], side: o.side }),
    down: o => ({ parts: [[4], [15, 0, -8.4], [3.5], [3.5, o.side * Math.PI / 2], [14]], go: 23.5, dur: 6.2, sec: s => s < 21.5 ? WELL : HALL, stairs: [4, 19], bends: [[22.5, 26, o.side]] }),
    up: o => ({ parts: [[4], [15, 0, 8.4], [3.5], [3.5, o.side * Math.PI / 2], [14]], go: 23.5, dur: 6.2, sec: s => s < 21.5 ? WELL : HALL, stairs: [4, 19], bends: [[22.5, 26, o.side]] }),
    yard: o => ({ parts: [[9], [24], [15, o.side * .95], [16]], go: 43, dur: 5.6, sec: s => s >= 9 && s < 33 ? YARD : TUBE, rail: 1, mouths: [9, 33], bends: [], side: o.side })
  };
  const RRTurns = {
    KIND,
    plan(kind, o) { o = Object.assign({ side: 1 }, o); const D = KIND[kind](o); return Object.assign({ kind, len: D.go }, D, { N: path(D.parts) }) },
    /* which way leads from one place to the next: by how far out both lie, 0 the centre … 1 the rim */
    pick(from, to, n) { const d = to - from; return d > .12 ? 'down' : d < -.12 ? 'up' : n % 2 ? 'cross' : 'corner' },
    /* the way on foot from door to door as the map has it (rrcity.js path): the same corners in the same order, at most three of them,
       the stretches between them shortened alike; an escalator first when the other place lies deeper or nearer the centre */
    between(a, b, n) {
      const C = G.RRCity, R = G.RRGrow, far = id => id && R && R.place(id) ? clamp(R.out(id)) : 0, d = far(b) - far(a), rise = d > .12 ? -8.4 : d < -.12 ? 8.4 : 0, side = n % 2 ? 1 : -1; let foot = [];
      try { foot = C && C.path && a && b ? C.path(a, b).filter(p => p.by === 'foot') : [] } catch (e) { foot = [] }
      let m = 0; const all = []; for (const p of foot) { p.turns.forEach(t => all.push([m + t.at, t.side, t.deg])); m += p.m } if (!all.length) return this.plan(this.pick(far(a), far(b), n), { side });
      const T = all.map((t, i) => [t, i]).sort((p, q) => q[0][2] - p[0][2] || p[1] - q[1]).slice(0, rise ? 2 : 3).sort((p, q) => p[1] - q[1]).map(p => p[0]), room = rise ? 7 : 15, half = v => Math.round(v / STEP) * STEP, parts = rise ? [[4], [15, 0, rise], [2.5]] : [], bends = []; let s = rise ? 21.5 : 0, last = 0;
      T.forEach(([at, sd, deg]) => { const L = half(Math.max(3, (at - last) / m * room)); parts.push([L], [3.5, sd * clamp(deg, 30, 90) / 57.3]); bends.push([s + L, s + L + 3.5, sd]); s += L + 3.5; last = at }); parts.push([16]);
      return { kind: rise ? rise > 0 ? 'up' : 'down' : 'corner', side: T[0][1], len: s - 1, go: s - 1, dur: 2 + (s - 1) * .175, parts, bends, N: path(parts), m, corners: T.length, stairs: rise ? [4, 19] : undefined, sec: rise ? q => q < 21 ? WELL : HALL : () => HALL };
    },
    draw(x, w, u, e) {
      const { W, H } = e, N = w.N, one = e.one, bg = rgb(e.bg), fg = rgb(e.fg), ac = rgb(e.ac), M = G.RRScene.MAT, light = bg[0] + bg[1] + bg[2] > 380, port = H > W, t = e.t || 0, lev = i => e.spec ? e.spec[clamp(Math.round(i), 0, 31)] || 0 : 0;
      const m0 = M[e.k] || M.club, m1 = M[e.to || e.k] || m0, pig = {}; ['floor', 'wall', 'pil', 'tun', 'lamp', 'x'].forEach(q => pig[q] = one ? [fg, fg] : [rgb(m0[q]), rgb(m1[q])]);
      const lamp = light ? blend(bg, ac, .5) : blend(rgb(m1.lamp), fg, one ? .7 : 0), eased = u * u * (3 - 2 * u) * .5 + u * .5, s0 = clamp(eased) * w.len, n0 = at(N, s0), rail = w.rail, L = N.length - 1;
      /* the eye: it looks a little ahead, so it turns into a corner before the feet do */
      const nA = at(N, s0 + (rail ? 4 : 1.5)), nB = at(N, s0 + 3), st = w.stairs, onB = st ? soft((s0 - st[0] + 1.2) / 1.6) * (1 - soft((s0 - st[1]) / 1.4)) : 0, ex = -.86 * onB, bob = rail || st && onB > .5 ? 0 : S(s0 * 4.2) * .014, g = w.gap, glance = g ? w.side * .62 * soft((s0 - g[0] + 4.2) / 2.6) * (1 - soft((s0 - g[0] + .6) / 2.4)) : 0;
      const hall = rail ? soft((s0 - w.mouths[0] + 1) / 5) * (1 - soft((s0 - w.mouths[1] + 8) / 7)) : 0, eye = to(n0, ex, (rail ? 1.75 : 1.56) + bob), slope = Math.atan((nB.y - n0.y) / 3) * .72;
      const V = new G.RRStops.View(x, W, H, { x: eye[0], y: eye[1], z: eye[2], yaw: nA.a * (rail ? .6 : .8) + n0.a * (rail ? .4 : .2) + glance + (rail ? hall * .16 * w.side * S(u * 5) : 0), pitch: slope + hall * .13, f: port ? W * .98 : Math.min(H * .86, W * .56) });
      x.save(); x.beginPath(); x.rect(0, 0, W, H); x.clip(); x.fillStyle = css(bg); x.fillRect(0, 0, W, H); x.lineJoin = 'round';
      /* light: a lamp every four and a half metres; behind it the dark. The lamps answer the music, each its own part of it */
      const GAPL = rail ? 7 : 4.5, reach = rail ? 40 : 26, shine = s => { const i = Math.round(s / GAPL), d = (s - i * GAPL) / GAPL; return (.36 + .64 * Math.exp(-d * d * 9)) * (.72 + .5 * lev(2 + (i * 5) % 17)) }, fog = d => Math.exp(-Math.max(0, d) / (rail ? 17 : 11));
      const C = (q, s, l, d) => { const p = clamp((s / w.len - .25) / .6), c = pig[q] ? blend(pig[q][0], pig[q][1], p) : q === 'ac' ? ac : lamp; return css(blend(bg, c, clamp(1.4 * l * shine(s) * fog(d == null ? s - s0 : d)))) }, A = (l, s) => css(ac, clamp(l) * fog(s - s0));
      const quad = (a, b, p, q, f) => V.poly([to(a, p[0], p[1]), to(a, q[0], q[1]), to(b, q[0], q[1]), to(b, p[0], p[1])], f, f, .7), man = (key, o, n, X, Y, tall, face) => { const L = G.RRFolk && G.RRFolk.look(o.who); if (L) o = Object.assign({}, o, { who: L.body, look: L }); if (e.stops) e.stops.man(V, null, e, 'way' + key, o, ...to(n, X, Y), tall, n.a + face) };
      /* near the eye the light runs smoothly from one node to the next; far away one tone for half a metre is enough */
      const band = (n, b, p, q, part, l, s, dist) => { const d = dist == null ? s - s0 : dist; if (d < 9) { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], L2 = V.clip([to(n, m[0], m[1]), to(b, m[0], m[1])], 1); if (L2.length === 2 && Math.hypot(L2[1][0] - L2[0][0], L2[1][1] - L2[0][1]) > 6) { const g2 = x.createLinearGradient(L2[0][0], L2[0][1], L2[1][0], L2[1][1]); g2.addColorStop(0, C(part, s, l, d)); g2.addColorStop(1, C(part, s + STEP, l, d + STEP)); quad(n, b, p, q, g2); return } } quad(n, b, p, q, C(part, s + STEP / 2, l, d + STEP / 2)) };
      const walls = (n, b, s, q, skipL, skipR, dist, low) => {   /* one half metre of the passage: vault, walls, floor */
        const R = ring(q), k = low || 1; for (let i = 1; i < R.length - 2; i++) band(n, b, R[i], R[i + 1], 'tun', (.27 + .16 * S(Math.PI * (i + .5) / VAULT)) * k, s, dist);
        [[0, skipL, -1], [R.length - 2, skipR, 1]].forEach(([i, skip, d]) => { if (skip) return; const X = d * q.w, tall = q.h, dado = rail ? .5 : .95; band(n, b, [X, dado], [X, tall], 'wall', (d < 0 ? .56 : .46) * k, s, dist); band(n, b, [X, 0], [X, dado], 'pil', (d < 0 ? .3 : .24) * k, s, dist); });
        band(n, b, [-q.w, 0], [q.w, 0], 'floor', .46 * k, s, dist);
      };
      const i0 = Math.max(0, Math.floor((s0 - 1.2) / STEP)), i1 = Math.min(L - 1, Math.floor((s0 + reach) / STEP)), D = { w, V, C, A, N, at, to, man, quad, walls, t, s0, lev, lamp, ac, bg, fg, css, blend, fog, shine, light, e, x, i0, i1, port };
      { const p = V.p(...to(at(N, Math.min(L * STEP - .1, s0 + reach)), 0, 1.6)); void p }
      for (let i = i1; i >= i0; i--) {
        const s = i * STEP, n = N[i], b = N[i + 1], q = w.sec(s + .01), open = g && s >= g[0] - .01 && s < g[1] - .01;
        if (g && Math.abs(s + STEP - g[1]) < .01) SIDE(D, g);
        if (rail && Math.abs(s - w.mouths[1]) < .01) FAR(D, s);
        if (rail && q === YARD) { YARDS(D, n, b, s, q); continue }
        walls(n, b, s, q, open, open);
        { const q0 = i ? w.sec(s - STEP + .01) : q; if (q0 !== q && !rail) FRAME(D, n, s, q0, q) }
        if (e.covers && !rail) HANG(D, s, i);
        if (i % 2 === 0 && s - s0 < 14) { const R = ring(q); V.line(R.slice(open ? 1 : 0, open ? -1 : undefined).map(p => to(n, p[0], p[1])), css(bg, .3 * fog(s - s0)), .8); if (!st || s < st[0] || s >= st[1]) V.line([to(n, -q.w, .003), to(n, q.w, .003)], css(bg, .42 * fog(s - s0)), .8) }
        /* the line of the map runs along the wall at the height of a hand, and shows the way round the corner */
        if (!open) for (const d of [-1, 1]) { const X = d * (q.w - .01), y = rail ? 1.15 : .95, on = d === (w.side || w.bends[0][2]); quad(n, b, [X, y], [X, y + (rail ? .05 : .07)], A((on ? .95 : .3) * (.55 + .45 * shine(s)), s)) }
        if (rail) TRACK(D, n, b, s, 0);
        if (Math.abs(s / GAPL - Math.round(s / GAPL)) * GAPL < STEP * .49 && s > s0 + .4) LAMP(D, n, b, s, q);
        if (st && s >= st[0] && s < st[1]) MOVING(D, n, b, s, q); else if (st && (Math.abs(s - st[1]) < .01 || Math.abs(s - st[0] + STEP) < .01)) { quad(n, b, [-1.45, .005], [-.27, .005], C('pil', s, .7)); quad(n, b, [.27, .005], [1.45, .005], C('pil', s, .7)) }
        (w.bends || []).forEach(([a, z, d]) => { const mid = Math.round((a + z) / 2 / STEP) * STEP; if (Math.abs(s - mid + 1.5) < .01) MIRROR(D, N[i + 3], s, q, -d) });
        if (e.name && !rail && Math.abs(s - (st ? st[1] + 1.5 : g ? g[0] - 1.5 : 4.5)) < .01) SIGN(D, n, s, q, w.bends[0][2]);
        PEOPLE(D, s, i);
      }
      x.restore();
    }
  };

  /* where a wide passage ends in a narrow one: the wall between them */
  function FRAME(D, n, s, a, b) { const { V, to, C, x } = D, P = L => { const q = V.clip(L.map(p => to(n, p[0], p[1]))); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath() }, big = a.w > b.w ? a : b, small = big === a ? b : a; if (big !== a) return; x.beginPath(); P(ring(big)); P(ring(small)); x.fillStyle = C('pil', s, .42); x.fill('evenodd') }
  /* the records that come next hang on the wall you pass, each behind its own light */
  function HANG(D, s, i) {
    const { w, N, V, to, x, css, lamp, fog, s0, quad, e, C } = D, d = -(w.side || w.bends[0][2]), st = w.stairs, from = st ? st[0] + 3 : 2.5, every = st ? 4 : 5, j = (s - from) / every; if (j < 0 || Math.abs(j - Math.round(j)) > .01) return; const im = e.covers[Math.round(j)]; if (!im || !(im.width || im.naturalWidth)) return;
    const q = w.sec(s), X = d * (q.w - .03), h = 1.0, y0 = st ? 1.12 : 1.06, A = N[i + 2], B = N[i]; if (!A || Math.abs(A.a - B.a) > .02) return; const iw = im.width || im.naturalWidth, ih = im.height || im.naturalHeight, a = Math.min(1, fog(s - s0) * 1.5);
    const pt = (u, v) => { const m = d < 0 ? 1 - u : u, z = { x: mix(A.x, B.x, m), y: mix(A.y, B.y, m), z: mix(A.z, B.z, m), a: A.a }; return V.p(...to(z, X, y0 + h * (1 - v))) };
    const e0 = pt(0, .5), e1 = pt(1, .5), n = e0 && e1 ? clamp(Math.round(Math.abs(e1[0] - e0[0]) / 5), 4, 40) : 24;
    for (let c = 0; c < n; c++) { const p = pt(c / n, 0), r = pt((c + 1) / n, 0), b = pt(c / n, 1), k = pt((c + 1) / n, 1); if (!p || !r || !b || !k) continue; x.save(); x.beginPath(); x.moveTo(p[0] - .8, p[1]); x.lineTo(r[0] + .8, r[1]); x.lineTo(k[0] + .8, k[1]); x.lineTo(b[0] - .8, b[1]); x.closePath(); x.clip(); x.globalAlpha = a; const sw = iw / n; x.transform((r[0] - p[0]) / sw, (r[1] - p[1]) / sw, (b[0] - p[0]) / ih, (b[1] - p[1]) / ih, p[0], p[1]); x.drawImage(im, c * sw, 0, sw, ih, -.5, 0, sw + 1, ih * 1.04); x.restore() }
    const c4 = [pt(0, 0), pt(1, 0), pt(1, 1), pt(0, 1)]; if (c4.every(Boolean)) { x.beginPath(); c4.forEach((p, m) => x[m ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.strokeStyle = C('pil', s, .9); x.lineWidth = Math.max(1, .03 * c4[0][2]); x.stroke() } void quad; void css; void lamp;
  }
  function LAMP(D, n, b, s, q) { const { quad, V, css, lamp, lev, fog, s0, to, x } = D, top = q.h + q.v - .03, a = fog(s - s0) * (.75 + .5 * lev(2 + (Math.round(s) * 3) % 17)); quad(n, b, [-.5, top - .05], [.5, top - .05], css(lamp, Math.min(1, a))); const p = V.p(...to(n, 0, top - .1)); if (p && p[3] > .5) { const r = Math.min(D.e.H * .5, 1.5 * p[2]), G2 = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], r); G2.addColorStop(0, css(lamp, .26 * a)); G2.addColorStop(1, css(lamp, 0)); x.fillStyle = G2; x.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r) } }

  /* the escalators: we stand on the left one; on the right one they come towards us. Real steps, a tread and a front each */
  function MOVING(D, n, b, s, q) {
    const { V, C, A, N, at, to, t, s0, w, quad, css, bg, shine, fog } = D, st = w.stairs, up = w.kind === 'up', T = .42;
    [[-.86, 1], [.86, -1]].forEach(([X, d]) => {
      const go = ((t * .75 * d) % T + T) % T, L = []; for (let j = Math.ceil((s - go) / T); j * T + go < s + STEP; j++) L.push(j * T + go);
      L.sort((a, b) => b - a).forEach(z => { const a = at(N, z), c = at(N, Math.min(st[1], z + T)), y = up ? a.y : c.y, A0 = Object.assign({}, a, { y }), C0 = Object.assign({}, c, { y }), h = Math.abs(c.y - a.y);
        if (up) V.poly([to(C0, X - .5, 0), to(C0, X + .5, 0), to(C0, X + .5, h), to(C0, X - .5, h)], C('pil', z, .3)); V.poly([to(A0, X - .5, 0), to(A0, X + .5, 0), to(C0, X + .5, 0), to(C0, X - .5, 0)], C('pil', z, up ? .75 : .62)); const e0 = up ? A0 : C0; if (!up) V.line([to(C0, X - .5, 0), to(C0, X + .5, 0)], C('x', z, 1), Math.max(.8, 14 * fog(z - s0) / Math.max(1, z - s0 + 1))); else V.line([to(e0, X - .5, 0), to(e0, X + .5, 0)], C('x', z, 1), 1.4) });
    });
    for (const X of [-1.42, 0, 1.42]) { const wd = X ? .08 : .2; quad(n, b, [X - wd, .72], [X + wd, .72], C('pil', s, .34)); quad(n, b, [X - (X > 0 ? wd : -wd), 0], [X - (X > 0 ? wd : -wd), .72], C('tun', s, .3)); if (!X) quad(n, b, [-wd, 0], [-wd, .72], C('tun', s, .36)); quad(n, b, [X - .06, .8], [X + .06, .8], C('x', s, .7)); void A; void css; void bg; void shine }
  }

  /* a round mirror in the corner: you see that the way goes on */
  function MIRROR(D, n, s, q, d) { const { V, x, to, css, lamp, ac, bg, fog, s0 } = D, p = V.p(...to(n, d * (q.w - .06), 1.85)); if (!p || p[3] < .5) return; const r = .34 * p[2], a = fog(s - s0), g = x.createRadialGradient(p[0] - r * .3, p[1] - r * .35, 0, p[0], p[1], r); g.addColorStop(0, css(lamp, .85 * a)); g.addColorStop(.45, css(lamp, .3 * a)); g.addColorStop(1, css(bg)); x.fillStyle = css(bg); x.beginPath(); x.ellipse(p[0], p[1], r * .8, r, 0, 0, TAU); x.fill(); x.fillStyle = g; x.fill(); x.strokeStyle = css(ac, a); x.lineWidth = Math.max(1, .05 * p[2]); x.stroke() }

  /* over the way hangs one sign: where it leads, and an arrow */
  function SIGN(D, n, s, q, d) {
    const { V, x, to, css, fg, bg, ac, e, fog, s0 } = D, y = q.h + .12, a = V.p(...to(n, -.95, y)), b = V.p(...to(n, .95, y)); if (!a || !b || a[3] < .8) return; const wd = b[0] - a[0], h = .32 * (a[2] + b[2]) / 2, f = Math.min(1, fog(s - s0) * 1.8);
    x.save(); x.globalAlpha = f; x.transform(1, (b[1] - a[1]) / wd, 0, 1, 0, 0); const Y = a[1] - a[0] * (b[1] - a[1]) / wd; x.fillStyle = css(D.blend(bg, fg, .06)); x.fillRect(a[0], Y - h, wd, h); x.fillStyle = css(ac); x.fillRect(a[0], Y - h, wd, h * .07);
    const px = h * .46; x.font = `600 ${px}px Geologica, sans-serif`; let tw = x.measureText(e.name).width; const k = Math.min(1, wd * .72 / tw); x.font = `600 ${px * k}px Geologica, sans-serif`; tw *= k; x.fillStyle = css(fg); x.textBaseline = 'middle'; x.textAlign = d > 0 ? 'left' : 'right'; x.fillText(e.name, d > 0 ? a[0] + h * .35 : b[0] - h * .35, Y - h * .46);
    const X = d > 0 ? b[0] - h * .55 : a[0] + h * .55, r = h * .2; x.strokeStyle = css(ac); x.lineWidth = Math.max(1, h * .07); x.beginPath(); x.moveTo(X - d * r, Y - h * .46); x.lineTo(X + d * r, Y - h * .46); x.moveTo(X + d * r * .2, Y - h * .46 - r * .8); x.lineTo(X + d * r, Y - h * .46); x.lineTo(X + d * r * .2, Y - h * .46 + r * .8); x.stroke(); x.restore();
  }

  /* the passage that crosses ours: it runs off to both sides, with its own light and its own people */
  function SIDE(D, g) {
    const { V, N, at, to, C, walls, w, t, man } = D, mid = at(N, (g[0] + g[1]) / 2), hw = (g[1] - g[0]) / 2, q = { w: hw, h: 1.95, v: .75 };
    [w.side, -w.side].forEach((d, j) => { const o = to(mid, d * HALL.w, 0), a = mid.a + d * Math.PI / 2, P = i => ({ x: o[0] + S(a) * i * STEP, y: o[1], z: o[2] + K(a) * i * STEP, a }), e = p => Math.hypot(p.x - V.c.x, p.z - V.c.z);
      for (let i = 27; i >= 0; i--) { const n = P(i), b = P(i + 1), s = 4 + i * STEP; walls(n, b, s, q, 0, 0, e(n) * .75, 1.1); for (const X of [-hw + .01, hw - .01]) D.quad(n, b, [X, .95], [X, 1.02], D.css(D.ac, .5 * D.fog(e(n) * .75)));
        if (i % 9 === 4) { D.quad(n, b, [-.5, 2.6], [.5, 2.6], D.css(D.lamp, D.fog(e(n) * .6))) }
        [['mira', 'walk', 1, 1.6, .5], ['otto', 'cool', -1, 7.5, -.55], ['fay', 'hurry', 1, 11, .1]].forEach(([who, how, dir, z0, X], m) => { if ((m + j) % 2 && m < 2) return; const c = D.e.stops && D.e.stops.o.crowd && D.e.stops.o.crowd.up && D.e.stops.o.crowd.cast.D.clips[how]; if (!c) return; const len = 13, z = ((z0 + dir * t * c.speed * 1.7) % len + len) % len; if (Math.floor(z / STEP) === i) man('s' + j + who, { who, clip: how, t }, P(z / STEP), X, 0, 1.7, dir > 0 ? 0 : Math.PI) }) } });
    void C; void at;
  }

  /* who is on the way: they come towards us on the other side, and somebody stands on the escalator below */
  function PEOPLE(D, s) {
    const { w, t, N, at, man, e, L } = D, cr = e.stops && e.stops.o.crowd; void L; if (!cr || !cr.up || w.rail) return; const c = cr.cast.D.clips, st = w.stairs, here = z => z >= s && z < s + STEP;
    const walk = (who, how, z0, X) => { const z = z0 - t * 0 - (w.age || 0) * c[how].speed * 1.7; if (here(z) && (!st || z > st[1] + .5)) man(who, { who, clip: how, t }, at(N, z), X, 0, 1.72, Math.PI) };
    if (st) { [['dotty', 3.2], ['rex', 5.4], ['halo', 7.1], ['kwame', 9.2], ['blade', 11.4], ['nana', 13.6]].forEach(([who, z0], i) => { const z = st[1] - ((st[1] - st[0] - z0 + (w.age || 0) * .75) % (st[1] - st[0])); if (here(z)) man(who, { who, clip: i % 2 ? 'wait' : 'phone', t: t + i, pin: 1 }, at(N, z), .86, .1, 1.7, Math.PI) }); const z = st[0] + 11.5 + (w.age || 0) * .75; if (z < st[1]) { if (here(z)) man('zee', { who: 'zee', clip: 'wait', t, pin: 1 }, at(N, z), -.95, .1, 1.72, 0) } else { const y = st[1] + (z - st[1]) / .75 * c.walk.speed * 1.7; if (here(y)) man('zee', { who: 'zee', clip: 'walk', t }, at(N, y), -.95, 0, 1.72, 0) } }
/* the game: a passage is never empty. Its people are the 58 of rrfolk.js, each with a walk of their own; two of eleven go our way, slower than we do */
    const F = G.RRFolk && G.RRFolk.FOLK || {}, ids = Object.keys(F), q0 = String(w.name || '').length * 7 + String(w.to || '').length + (w.dur * 10 | 0); if (!ids.length) return;
    for (let i = 0; i < 11; i++) { const who = ids[(q0 + i * 17) % ids.length], f = F[who], how = (f.go || []).find(g => c[g] && c[g].speed) || 'walk', us = i % 5 === 3, z0 = (st ? 19 : 8) + i * 3.1 + (i * 7 % 5) * .3; if (us) { const z = z0 - 5 + (w.age || 0) * c[how].speed * .9; if (here(z) && (!st || z > st[1] + .5)) man('g' + i, { who, clip: how, t: t + i }, at(N, z), -.75, 0, 1.72 * (f.tall || 1), 0) } else { const z = z0 - (w.age || 0) * c[how].speed * 1.7; if (here(z) && (!st || z > st[1] + .5)) man('g' + i, { who, clip: how, t: t + i }, at(N, z), .42 + (i * 5 % 4) * .15, 0, 1.72 * (f.tall || 1), Math.PI) } }
  }

  /* rails, and the sleepers under them */
  function TRACK(D, n, b, s) { const { quad, C, i0 } = D; void i0; quad(n, b, [-1.15, .01], [1.15, .01], C('floor', s, .2)); if (Math.round(s / STEP) % 2) quad(n, b, [-1.05, .03], [1.05, .03], C('floor', s, .55)); for (const X of [-.72, .72]) quad(n, b, [X - .045, .1], [X + .045, .1], C('pil', s, 1.25)) }

  /* the hall where the tracks meet: tall, almost dark; one bridge over it with a train of light; beyond it the mouths of the tunnels */
  function YARDS(D, n, b, s, q) {
    const { quad, V, C, A, to, w, t, css, lamp, lev, fog, s0, ac } = D, R = ring(q), i = Math.round(s / STEP);
    for (let j = 1; j < R.length - 2; j++) quad(n, b, R[j], R[j + 1], C('tun', s, .1 + .07 * S(Math.PI * j / VAULT))); quad(n, b, [-q.w, 0], [-q.w, q.h], C('wall', s, .26)); quad(n, b, [q.w, 0], [q.w, q.h], C('wall', s, .2)); quad(n, b, [-q.w, 0], [q.w, 0], C('floor', s, .17));
    if (i % 8 === 2) { const P = [R[0], R[1], ...R.slice(2, -2), R[R.length - 2], R[R.length - 1]]; for (let j = 0; j < P.length - 1; j++) quad(n, b, P[j].map((v, m) => m ? v : v * .985), P[j + 1].map((v, m) => m ? v : v * .985), C('pil', s, .34)); }
    [-5.6, 0, 5.6].forEach((X, j) => { quad(n, b, [X - 1.15, .01], [X + 1.15, .01], C('floor', s, .26)); if (i % 2) quad(n, b, [X - 1.05, .03], [X + 1.05, .03], C('floor', s, .5)); for (const d of [-.72, .72]) quad(n, b, [X + d - .045, .1], [X + d + .045, .1], C('pil', s, j === 1 ? 1.3 : .9)) });
    for (const d of [-1, 1]) quad(n, b, [d * (q.w - .02), 1.15], [d * (q.w - .02), 1.24], A(d === w.side ? .9 : .35, s));
    if (i % 8 === 6) for (const X of [-2.8, 2.8]) { V.line([to(n, X, 0), to(n, X, 3.1)], C('pil', s, .6), Math.max(1, 5 * fog(s - s0))); V.glow(...to(n, X, 3.15), .9, a => css(lamp, a * fog(s - s0) * 1.2), .8 + lev(4 + i % 9)); V.dot(...to(n, X, 3.15), .07, css(lamp, fog(s - s0) * 2)) }
    if (Math.abs(s - 25) < .01) {   /* the bridge, and the other line's train on it */
      const y = 3.5, far = D.at(D.N, s + 1.6), P = (X, Y, z) => to(z ? far : n, X, Y); [-6, 6].forEach(X => { V.poly([P(X - .3, 0), P(X + .3, 0), P(X + .3, y), P(X - .3, y)], C('pil', s, .5)) }); V.poly([P(-q.w, y), P(q.w, y), P(q.w, y, 1), P(-q.w, y, 1)], C('pil', s, .2));
      const at0 = (t * 7.5) % 30 - 22, col = css(lamp, Math.min(1, fog(s - s0) * 1.9)); for (let c = 0; c < 3; c++) { const X0 = at0 + c * 5.5; const l = Math.max(-q.w, X0), r = Math.min(q.w, X0 + 5.2); if (r <= l) continue; V.poly([P(l, y + .35), P(r, y + .35), P(r, y + 2.1), P(l, y + 2.1)], C('x', s, .75)); V.poly([P(l, y + .5), P(r, y + .5), P(r, y + .6), P(l, y + .6)], css(ac, fog(s - s0) * 1.6)); for (let v = 0; v < 5; v++) { const a = Math.max(l, X0 + .35 + v), z = Math.min(r, X0 + 1.0 + v); if (z > a) V.poly([P(a, y + 1.0), P(z, y + 1.0), P(z, y + 1.75), P(a, y + 1.75)], col) } }
      V.poly([P(-q.w, y - .5), P(q.w, y - .5), P(q.w, y + .35), P(-q.w, y + .35)], C('pil', s, .62)); V.line([P(-q.w, y + .35), P(q.w, y + .35)], C('x', s, 1.1), 1.5);
    }
  }
  /* the end wall: three mouths. Ours is a hole in it, the tunnel behind it is already drawn */
  function FAR(D, s) {
    const { V, N, to, C, x, A } = D, n = N[Math.round(s / STEP)], P = L => { const q = V.clip(L.map(p => to(n, p[0], p[1]))); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); return q.length > 2 }, mouth = X => ring(TUBE).map(p => [p[0] + X, p[1]]);
    x.beginPath(); P(ring(YARD)); P(mouth(0)); x.fillStyle = C('wall', s, .36); x.fill('evenodd');
    [-5.6, 5.6].forEach((X, i) => { x.beginPath(); P(mouth(X)); x.fillStyle = C('tun', s, .03); x.fill(); V.line(mouth(X).map(p => to(n, p[0], p[1])), C('pil', s, .7), 1.5); V.dot(...to(n, X + 1.4, 2.0), .09, A(i ? .9 : .4, s)) });
    V.line(mouth(0).map(p => to(n, p[0], p[1])), A(1, s), 2.5);
  }
  G.RRTurns = RRTurns;
})(typeof window !== 'undefined' ? window : this);
