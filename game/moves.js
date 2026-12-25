/* moves.js — how they move, v19 · 25.12.2026. Walks and dances of people who really did them (CMU motion library: people/ of the app
   and moves.json here), and on top of them what a crowd does at a concert, by kind of music: heads, arms, jumps, in time with the record.
   To add a movement: a line in tools/people/moves.json, or a line in LIVE below; then name it with a person (rrfolk.js) or a place (HERE). */
(function (G) {
  'use strict';
  const S = Math.sin, K = Math.cos, TAU = Math.PI * 2, F = G.RRFolk, B = G.RRBand, C = G.RRCast.prototype, Q = G.RRCrowd.prototype;
  /* ---- the second box of movements ---- */
  const load = C.load; C.load = async function () { const ok = await load.call(this); fetch('../game/moves.json?v=19').then(r => r.json()).then(async M => { const b = await (await fetch('../game/moves.bin?v=19')).arrayBuffer(), J = this.D.joints.length; for (const k in M) { const c = M[k]; c.R = new Int16Array(b, c.ro, c.n * 3); c.Q = new Int16Array(b, c.qo, c.n * 3 * J); this.D.clips[k] = c; if (!('speed' in c) && !B.DO[k]) B.DO[k] = /wait|look|shift|direct|yawn|drink|laugh|bow/.test(k) ? { clip: k, pin: 1 } : { clip: k, sync: 1, pin: 1 } } }).catch(() => { }); return ok };
  const kick = b => Math.pow(.5 + .5 * K(b * TAU), 3), step = b => { const u = b % 1; return Math.floor(b) + Math.min(1, u * 5) };
  /* ---- a concert, seen from the stage. Hands: places before the chest, x to their left, y up, z ahead ---- */
  const LIVE = {
    headbang: { clip: 'cool', still: .06, head: .3, beat: .62, hands: (t, b) => ({ L: [.17, -.2 + .05 * kick(b), .16], R: [-.17, -.2 + .05 * kick(b), .16] }) },
    pogo: { clip: 'jump', sync: 1, hands: (t, b) => ({ R: [-.13, .34 + .1 * kick(b), .1], L: [.2, -.12, .12] }) },
    skank: { clip: 'dance2', sync: 1, beat: .1, hands: (t, b) => { const q = S(b * Math.PI); return { L: [.1, -.06 + .14 * q, .2 + .08 * q], R: [-.1, -.06 - .14 * q, .2 - .08 * q] } } },
    twostep: { clip: 'dance', sync: 1, beat: .12, hands: (t, b) => { const q = S(b * Math.PI); return { L: [.12 + .05 * q, -.08 + .06 * kick(b), .2], R: [-.12 + .05 * q, -.08 + .06 * kick(b + .5), .2] } } },
    swayslow: { clip: 'swaywait', beat: .1, hands: (t, b) => ({ R: [-.13 + .1 * S(b * Math.PI / 2), .4, .08] }) },
    wavehands: { clip: 'dance2', sync: 1, hands: (t, b) => { const q = S(b * Math.PI); return { L: [.15 + .13 * q, .41 - .05 * q * q, .05], R: [-.15 + .13 * q, .41 - .05 * q * q, .05] } } },
    krump: { clip: 'box', sync: 1, beat: .25, hands: (t, b) => { const u = Math.floor(b) % 4, q = kick(b); return u < 2 ? { L: [.24 - .1 * q, .1 + .2 * q, .12], R: [-.24 + .1 * q, -.1 - .1 * q, .16] } : { L: [.3 - .2 * q, -.12, .1 + .12 * q], R: [-.2, .3 * q, .16] } } },
    robotdance: { clip: 'robot', still: 1, hands: (t, b) => { const s = step(b / 2), A = [[.2, -.05, .2], [.24, .25, .05], [.06, -.12, .24], [.28, .02, .04]], a = A[Math.floor(s) % 4], c = A[(Math.floor(s) + 1) % 4], u = s % 1, m = a.map((v, i) => v + (c[i] - v) * u), n = A[(Math.floor(s) + 2) % 4]; return { L: m, R: [-n[0], n[1], n[2]] } } },
    chairdance: { clip: 'sit2', seat: 1, beat: .2, hands: (t, b) => { const q = S(b * Math.PI); return { L: [.17 + .1 * q, .3 + .06 * kick(b), .08], R: [-.17 + .1 * q, .3 + .06 * kick(b + .5), .08] } } },
    chairnod: { clip: 'sit2', seat: 1, beat: .16, hands: (t, b) => ({ L: [.12, .345, .15, 1], R: [-.12, .345 + .02 * kick(b), .15, 1] }) },
    /* on the way: the rims of the chair, a white stick that reads the floor, crutches, an umbrella */
    roll: { clip: 'sit2', seat: 1, go: .62, hands: t => { const a = t * 3.2, z = -.02 + .13 * K(a), y = .4 - .02 * K(a) + .05 * Math.max(0, -S(a)); return { L: [.2, y, z, 1], R: [-.2, y, z, 1] } } },
    whitecane: { clip: 'stroll', walk: 1, hands: t => ({ R: [-.05, .6, .2, 1], vR: [.42 * S(t * 4.6), -.92, .78] }) },
    crutches: { clip: 'limp', walk: 1, v: .62, hands: t => { const q = .3 * S(t * 4.4); return { L: [.19, .47, .05 + .06 * q, 1], vL: [.06, -1, q], R: [-.19, .47, .05 + .06 * q, 1], vR: [-.06, -1, q] } } }, crutchwait: { clip: 'wait2', beat: .12, hands: () => ({ L: [.19, .47, .06, 1], vL: [.08, -1, .1], R: [-.19, .47, .06, 1], vR: [-.08, -1, .1] }) },
    umbrella: { clip: 'stroll', walk: 1, hands: t => ({ R: [-.08, -.1, .17], vR: [.05 * S(t * 2), 1, .05] }) }, umbrellawait: { clip: 'wait2', hands: t => ({ R: [-.08, -.1, .17], vR: [.05 * S(t), 1, .05] }) }
  };
  for (const k in LIVE) { const d = LIVE[k]; if (d.still) d.slow = .0001; if (!d.walk) d.pin = 1; B.DO[k] = d } if (B.DO.nod) B.DO.nod.pin = 1;
  /* what somebody never puts down */
  const hold = (f, o, t) => { const H = o.hands = Object.assign({}, o.hands); if (f.cane && f.cane !== 'white') { const q = o.go ? .28 * S(o.t * 5) : 0; H.R = [-.17, .46, .06 + .2 * q, 1]; H.vR = [-.04, -1, q] } if (f.cane === 'white' && !H.vR) { H.R = [-.08, -.18, .16]; H.vR = [.1, -1, .35] } if (f.stick) { H.R = [-.24, .52, .1, 1]; H.vR = [-.03, -1, 0] } if (f.brolly && !H.vR) { H.R = [-.08, -.1, .17]; H.vR = [.03 * S(t), 1, .05] } if (f.balloon) { H.L = [.13, -.12, .14]; H.vL = [.12 * S(t * .9), 1, .1 * S(t * .7)] } if (f.crutch && !H.vL) Object.assign(H, LIVE.crutchwait.hands(t)) };
  const act = Q.act; Q.act = function (who, a, ct, t, got, loud) {
    const L = F.look(who), D = this.cast.D.clips, f = L && L.fig || {}, play = a && a.startsWith('play:'); if (!play) { if (f.chair && !/^(roll|chair)/.test(a)) a = D[a] && D[a].speed ? 'roll' : 'chairnod'; const d = B.DO[a]; if (d ? !D[d.clip] : !D[a]) a = /walk|roll|cane|crutch/.test(a) || F.WALKS[a] ? 'walk' : D.dance2 && /dance|jump|step|hands|skank|pogo|krump/.test(a) ? 'dance2' : 'wait'; else if (d && d.walk && !D[d.clip]) a = 'walk' }
    const o = act.call(this, who, a, ct, t, got, loud), d = B.DO[a]; if (!play) { if (d && d.walk) o.pin = 0; o.go = D[a] && D[a].speed || d && d.walk; if (f.cane || f.stick || f.brolly || f.balloon || f.crutch) hold(f, o, t) } return o;
  };
  F.WALKS = {}; for (const k in F.FOLK) F.FOLK[k].go.forEach(g => F.WALKS[g] = 1);

  /* ---- who lives where: the regulars of a station, and what one does there. No two people of a room are the same ---- */
  const LIFE = {
    fresh: { who: 'luna dame hurry sir rain grandpa blade vic nana jet kid ines tiny iris volt baba fjord coco hugo ghost mama teen'.split(' '), do: ['lookround', 'yawn', 'direct', 'wave', 'shift', 'laugh', 'swayslow', 'drink'], go: 3 },
    club: { who: 'rollo zee sol lin clown twig bass teo coco halo ziggy punkin bo duke jet mei teen needle dotty volt one'.split(' '), do: ['twostep', 'footwork', 'wavehands', 'krump', 'jump', 'breaks', 'nod'], go: 1 },
    global: { who: 'mama amma ravi dotty tango pip vic baba duke aya coco kwame nana mason sunny dame bass fay moss twig'.split(' '), do: ['salsa', 'lambada', 'indian', 'wavehands', 'swing', 'skank', 'joy'], go: 2 },
    clock: { who: 'needle iris swan minna mono sir ghost halo ivy one grandpa luna moss gil otto boy opal'.split(' '), do: ['swayslow', 'modern', 'conduct', 'yoga', 'whirl', 'genie', 'lookround'], go: 2 },
    cellar: { who: 'zorn rex blade volt mason punkin bo ghost rollo fjord duke gil zee teen kwame needle jet mei'.split(' '), do: ['robotdance', 'headbang', 'pogo', 'box', 'nod', 'krump'], go: 2 },
    tube: { who: 'fjord rain hugo ivy moss iris swan otto pip minna gil luna baba kid boy dame ines grandpa'.split(' '), do: ['swayslow', 'modern3', 'headbang', 'skank', 'whirl', 'wave', 'genie'], go: 2 },
    taste: { who: 'sir luna rex halo bass sol amma zorn clown'.split(' '), do: ['nod', 'wavehands', 'twostep'], go: 1 }
  };
  /* where there is floor, for the places where most of it is water or rails: [x from, x to, z from, z to] */
  const FLOOR = { 'tube/pier': [[.4, 1.3, 3, 24]], 'tube/lido': [[4.6, 7, 0, 22], [-7, -4.6, 0, 22]], 'tube/boathouse': [[2.8, 4.6, 1, 22], [-4.6, -2.8, 1, 22]], 'tube/weir': [[-7, 7, 1, 7]], 'tube/fog': [[-2, 3.4, 2, 15]], 'cellar/turbine': [[4.6, 8.5, 1, 24], [-8.5, -4.6, 1, 24]], 'cellar/cooling': [[-.8, .8, 2, 26]], 'cellar/cable': [[1.2, 2.2, 1, 30], [-2.2, -1.2, 1, 30]], 'fresh/walkway': [[-.7, .7, 2, 26]] };
  F.FLOOR = FLOOR; const hash = s => { let n = 7; for (const c of s) n = (n * 31 + c.charCodeAt(0)) % 99991; return n };
  F.cast = function (id, men, box, seam) {
    const L = LIFE[id.split('/')[0]] || LIFE.taste; let h = hash(id); const R = () => (h = (h * 16807) % 2147483647, (h % 9973) / 9973), pick = A => A[Math.floor(R() * A.length)], pool = L.who.filter(k => F.FOLK[k]), at = Math.floor(R() * pool.length), rest = Object.keys(F.FOLK).filter(k => !pool.includes(k)).sort((a, b) => hash(a + id) - hash(b + id)), line = pool.slice(at).concat(pool.slice(0, at), rest), used = new Set(), next = ok => { const k = line.find(k => !used.has(k) && (!ok || ok(F.FOLK[k]))); used.add(k); return k || line[Math.floor(R() * line.length)] };
    const free = f => !f.fig.chair && !f.fig.crutch && !f.fig.cane && !f.fig.noarm && !f.fig.brolly && !f.fig.stick && !f.fig.balloon && f.tall > .8, out = [];
    for (const m of men) { const n = Object.assign({}, m[7]), d = B.DO[m[1]], seat = n.pin === 'seat' || d && d.seat || /^sit/.test(m[1]), a = m.slice(); if (n.kind || seat || d && (d.with || d.hands)) a[0] = next(free); else { a[0] = next(); const f = F.FOLK[a[0]]; if (/dance|salsa|lamb|twist|charl|break|russian/.test(m[1])) a[1] = R() < .6 ? pick(f.do) : pick(L.do); else if (F.WALKS[m[1]] || /^(walk|stroll|cool|proud|hurry|shy)$/.test(m[1])) a[1] = pick(f.go); else a[1] = R() < .5 ? f.idle : pick(L.do); if (f.fig.chair) a[1] = /roll/.test(a[1]) ? a[1] : pick(['chairdance', 'chairnod']) } if (n.v > 2) n.v = 1; a[7] = n; a[4] = a[4] || 0; a[5] = a[5] || 0; out.push(a) }
    /* the ones who cross the way of the camera: some walk through the picture, some dance in the middle of it */
    const X = Math.min(4.2, Math.max(1, box.x - 1.3)), Z0 = seam + 3.6, Z1 = Math.max(Z0 + 4, Math.min(box.b - 1.4, Z0 + (box.x > 9 ? 21 : 15))), Fl = FLOOR[id] || [[-X, X, Z0, Z1]]; const small = Math.min(innerWidth, innerHeight) < 500, few = small ? 17 : 25, go = L.go + (small ? 3 : 4);
    /* a crowd, not a row of statues: small knots of two and three turned to each other, some alone, and a steady coming and going between them */
    let knot = null; const far = (x, z, d) => !out.some(m => !(m[7] && m[7].path) && Math.hypot(m[2] - x, m[3] - z) < d);
    for (let i = 0; i < few; i++) { const [xa, xb, za, zb] = Fl[i % Fl.length], w = xb - xa;
      if (i < go) { const who = next(), f = F.FOLK[who]; if (!f) break; const long = i % 3 || w < 4, x0 = long ? xa + w * (.08 + .84 * R()) : xa, x1 = long ? x0 + (R() - .5) * w * .3 : xb, z0 = long ? za : za + (zb - za) * R(), z1 = long ? zb : z0 + (R() - .5) * 3; out.push([who, pick(f.go), x0, z0, 0, 0, 1.75, { path: [x0, z0, Math.max(xa, Math.min(xb, x1)), Math.min(zb, z1), R()] }]); continue }
      let x, z, face = Math.PI + (R() - .5) * 2.4, ok = false; if (knot && knot.n > 0 && Fl.length === 1 && w > 4) { const a = knot.a + (knot.n === 2 ? 2.1 : 4.2); x = knot.x + Math.sin(a) * .72; z = knot.z + Math.cos(a) * .72; face = Math.atan2(knot.x - x, knot.z - z); knot.n--; ok = x > xa && x < xb && z < zb && far(x, z, .7) }
      for (let q = 0; !ok && q < 9; q++) { x = xa + w * (w < 3 ? R() : i % 2 ? .02 + .36 * R() : .62 + .36 * R()); z = za - .8 + (zb - za + .8) * Math.pow((i - go + R()) / (few - go), 1.15); ok = far(x, z, w < 3 ? 1 : 1.15); if (ok && R() < .45) knot = { x: x + (R() - .5) * .5, z: z + .72, a: Math.PI, n: 2 }, face = 0 } if (!ok) continue;
      const who = next(), f = F.FOLK[who]; if (!f) break; out.push([who, f.fig.chair ? 'chairdance' : f.fig.crutch ? 'crutchwait' : R() < .55 ? pick(f.do) : pick(L.do), x, z, face, 0, 1.75, {}]) }
    return out;
  };
  /* where a walker is now: there, a turn on the spot, and back */
  F.where = function (who, clip, p, t, D) { const d = B.DO[clip], c = D[clip] || d && D[d.clip], f = F.look(who), v = Math.max(.25, (clip === 'roll' ? .62 : c && c.speed || .5) * (d && d.v || 1) * 1.02 * 1.75 * (f ? f.tall : 1)), L = Math.hypot(p[2] - p[0], p[3] - p[1]) || 1, T = L / v, W = 1.1, a = Math.atan2(p[2] - p[0], p[3] - p[1]); let u = (t + p[4] * 2 * (T + W)) % (2 * (T + W)); const back = u > T + W; if (back) u -= T + W; const s = Math.min(1, u / T), q = back ? 1 - s : s, e = u > T ? (u - T) / W : 0, k = e * e * (3 - 2 * e); return [p[0] + (p[2] - p[0]) * q, p[1] + (p[3] - p[1]) * q, a + (back ? Math.PI : 0) + k * Math.PI + (clip === 'moonwalk' ? 0 : 0)] };
})(typeof window !== 'undefined' ? window : this);
