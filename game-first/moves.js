/* moves.js — how they move, v19 · 25.12.2026. Walks and dances of people who really did them (CMU motion library: people/ of the app
   and moves.json here), and on top of them what a crowd does at a concert, by kind of music: heads, arms, jumps, in time with the record.
   To add a movement: a line in tools/people/moves.json, or a line in LIVE below; then name it with a person (rrfolk.js) or a place (HERE). */
(function (G) {
  'use strict';
  const S = Math.sin, K = Math.cos, TAU = Math.PI * 2, F = G.RRFolk, B = G.RRBand, C = G.RRCast.prototype, Q = G.RRCrowd.prototype;
  /* ---- the second box of movements ---- */
  const load = C.load; C.load = async function () { const ok = await load.call(this); fetch('../game-first/moves.json?v=19').then(r => r.json()).then(async M => { const b = await (await fetch('../game-first/moves.bin?v=19')).arrayBuffer(), J = this.D.joints.length; for (const k in M) { const c = M[k]; c.R = new Int16Array(b, c.ro, c.n * 3); c.Q = new Int16Array(b, c.qo, c.n * 3 * J); this.D.clips[k] = c; if (!('speed' in c) && !B.DO[k]) B.DO[k] = /wait|look|shift|direct|yawn|drink|laugh|bow/.test(k) ? { clip: k, pin: 1 } : { clip: k, sync: 1, pin: 1 } } }).catch(() => { }); return ok };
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
  const act = Q.act; Q.act = function (who, a, ct, t, got, loud, own) {
    const L = F.look(who), D = this.cast.D.clips, f = L && L.fig || {}, play = a && a.startsWith('play:'); if (!play) { if (f.chair && !/^(roll|chair)/.test(a)) a = D[a] && D[a].speed ? 'roll' : 'chairnod'; const d = B.DO[a]; if (d ? !D[d.clip] : !D[a]) a = /walk|roll|cane|crutch/.test(a) || F.WALKS[a] ? 'walk' : D.dance2 && /dance|jump|step|hands|skank|pogo|krump/.test(a) ? 'dance2' : 'wait'; else if (d && d.walk && !D[d.clip]) a = 'walk' }
    const o = act.call(this, who, a, ct, t, got, loud, own), d = B.DO[a]; if (!play) { if (d && d.walk) o.pin = 0; o.go = D[a] && D[a].speed || d && d.walk; if (f.cane || f.stick || f.brolly || f.balloon || f.crutch) hold(f, o, own ? own.t : t) }
    /* everybody hears it: the head goes with the record, a little, more in a loud place */
    if (own && !(d && (d.beat || d.head > .25)) && !play) { const P = G.RRPulse, e = P ? P.on * (.35 + .65 * P.e) : .4; o.nod = [(o.nod ? o.nod[0] : 0) + (o.go ? .035 : .07) * e * K(own.b * TAU)] } return o;
  };
  F.WALKS = {}; for (const k in F.FOLK) F.FOLK[k].go.forEach(g => F.WALKS[g] = 1);

  /* ---- what one does only here, v25: small things of the hands on top of a real way of standing ---- */
  const N = (x, k = 1) => Math.pow(Math.max(0, S(x)), k), HERE = {
    watch: { clip: 'shift', head: .34, hands: t => ({ L: [.03, -.03 + .02 * N(t), .21], R: [-.02 - .05 * N(t * .7, 4), -.05, .2] }) }, boards: { clip: 'talk', head: -.36 }, hail: { clip: 'shift', head: -.08, hands: t => ({ R: [-.2 + .09 * S(t * 5.5), .36, .1] }) },
    selfie: { clip: 'catwait', head: -.12, hands: t => ({ R: [-.24, .1 + .015 * S(t * 1.3), .36] }) }, suitcase: { clip: 'shift', with: 'case', head: .05, hands: () => ({ R: [-.27, .53, -.055, 1] }) },
    shelf: { clip: 'talk', head: -.14, hands: t => ({ R: [-.12 + .13 * S(t * .55), .12 + .03 * S(t * .37), .27] }) }, hush: { clip: 'swaywait', head: .06, hands: () => ({ R: [-.02, .15, .15] }) }, leaf: { clip: 'strongwait', head: .36, with: 'book', hands: t => ({ L: [.09, -.13, .215], R: [-.09 + .07 * N(t * .6, 8), -.13 + .03 * N(t * .6, 8), .215] }) }, muse: { clip: 'strongwait', head: -.1, hands: t => ({ R: [-.03, .09 + .01 * S(t), .15], L: [-.06, -.15, .16] }) },
    valve: { clip: 'strongwait', head: .16, hands: t => { const a = t * 1.5; return { L: [.13 * K(a), .02 + .13 * S(a), .27], R: [-.13 * K(a), .02 - .13 * S(a), .27] } } }, hammer: { clip: 'strongwait', head: .2, beat: .06, hands: (t, b) => { const u = b / 2 % 1, q = u < .6 ? u / .6 : 1 - Math.pow((u - .6) / .4, .5), e = q * q * (3 - 2 * q); return { L: [.09, -.2, .2], R: [-.12, -.16 + .48 * e, .27 - .12 * e] } } }, lever: { clip: 'strongwait', head: .05, hands: t => { const q = .5 + .5 * S(t * 1.1); return { L: [.06, -.18 + .3 * q, .27], R: [-.06, -.2 + .3 * q, .27] } } }, stomp: { clip: 'headdown', head: .2 },
    cast: { clip: 'strongwait', head: -.02, hands: t => { const u = t / 7 % 1, q = u < .12 ? u / .12 : u < .17 ? 1 - (u - .12) / .05 : 0, e = q * q * (3 - 2 * q); return { R: [-.1, -.08 + .36 * e, .24 - .22 * e], L: [.0, -.13 + .26 * e, .2 - .1 * e] } } }, rubarms: { clip: 'swaywait', head: .16, hands: t => ({ L: [-.12, -.03 + .035 * S(t * 3), .15], R: [.12, -.06 - .035 * S(t * 3), .17] }) }, gazeout: { clip: 'strongwait', head: -.06, hands: t => ({ R: [-.06, .235 + .004 * S(t), .13] }) }, drift: { clip: 'swaywait', beat: .07, hands: (t, b) => ({ L: [.27, .02 + .07 * S(b * Math.PI / 2), .14], R: [-.27, .02 - .07 * S(b * Math.PI / 2), .14] }) },
    clapalong: { clip: 'swaywait', beat: .1, hands: (t, b) => { const q = .018 + .1 * (1 - kick(b)); return { L: [q, .04, .23], R: [-q, .04, .23] } } }, shaker: { clip: 'dance2', sync: 1, beat: .08, hands: (t, b) => ({ R: [-.2, .24 + .05 * K(b * TAU * 2), .13], L: [.14, -.16, .15] }) }, hipsway: { clip: 'dance2', sync: 1, beat: .06, hands: (t, b) => ({ L: [.16, -.27, .02], R: [-.16, -.27, .02] }) }, callout: { clip: 'talk2', head: -.12, hands: t => ({ L: [.07, .15, .16], R: [-.07, .15, .16] }) },
    fistpump: { clip: 'dance', sync: 1, beat: .16, hands: (t, b) => ({ R: [-.13, .3 + .13 * kick(b), .1], L: [.2, -.14, .12] }) }, eyesclosed: { clip: 'swaywait', head: .18, beat: .14, hands: (t, b) => ({ L: [.12, -.1 + .05 * kick(b), .19], R: [-.12, -.1 + .05 * kick(b + .5), .19] }) }, handsup: { clip: 'dance', sync: 1, beat: .1, hands: (t, b) => ({ L: [.17 + .05 * S(b * Math.PI), .36 + .05 * kick(b), .06], R: [-.17 + .05 * S(b * Math.PI), .36 + .05 * kick(b), .06] }) }, cans: { clip: 'shift', head: .12, beat: .13, hands: () => ({ R: [-.095, .225, .035] }) }, flick: { clip: 'talk', head: .42, hands: t => ({ L: [.08, -.21, .22], R: [-.06 + .06 * S(t * 2.4), -.19 + .03 * N(t * 4.8), .24] }) }
  }; HERE.stomp = { clip: 'march', still: 0, head: .16, beat: .2, hands: (t, b) => ({ L: [.16, -.18 + .05 * kick(b), .16], R: [-.16, -.18 + .05 * kick(b), .16] }) };
  for (const k in HERE) { HERE[k].pin = 1; B.DO[k] = HERE[k] }
  /* only: things of this place; calm: how often one simply stands and listens between two of them */
  const LOCAL = { fresh: ['watch', 'boards', 'hail', 'selfie', 'suitcase'], clock: ['shelf', 'hush', 'leaf', 'muse', 'leaf'], cellar: ['valve', 'hammer', 'lever', 'stomp'], tube: ['cast', 'rubarms', 'gazeout', 'drift'], global: ['clapalong', 'shaker', 'hipsway', 'callout'], club: ['fistpump', 'eyesclosed', 'handsup'], taste: ['cans', 'flick', 'eyesclosed'] }, CALM = { clock: 1, tube: 1, fresh: 1 };

  /* ---- who lives where: the regulars of a station, and what one does there. No two people of a room are the same ---- */
  const LIFE = {
    fresh: { who: 'luna dame hurry sir rain grandpa blade vic nana jet kid ines tiny iris volt baba fjord coco hugo ghost mama teen'.split(' '), do: ['yawn', 'direct', 'wave', 'shift', 'laugh', 'swayslow', 'drink'], go: 3 },
    club: { who: 'rollo zee sol lin clown twig bass teo coco halo ziggy punkin bo duke jet mei teen needle dotty volt one'.split(' '), do: ['twostep', 'footwork', 'wavehands', 'krump', 'jump', 'breaks', 'nod'], go: 1 },
    global: { who: 'mama amma ravi dotty tango pip vic baba duke aya coco kwame nana mason sunny dame bass fay moss twig'.split(' '), do: ['salsa', 'lambada', 'indian', 'wavehands', 'swing', 'skank', 'joy'], go: 2 },
    clock: { who: 'needle iris swan minna mono sir ghost halo ivy one grandpa luna moss gil otto boy opal'.split(' '), do: ['swayslow', 'modern', 'conduct', 'yoga', 'whirl', 'genie'], go: 2 },
    cellar: { who: 'zorn rex blade volt mason punkin bo ghost rollo fjord duke gil zee teen kwame needle jet mei'.split(' '), do: ['robotdance', 'headbang', 'pogo', 'box', 'nod', 'krump'], go: 2 },
    tube: { who: 'fjord rain hugo ivy moss iris swan otto pip minna gil luna baba kid boy dame ines grandpa'.split(' '), do: ['swayslow', 'modern3', 'headbang', 'skank', 'whirl', 'wave', 'genie'], go: 2 },
    taste: { who: 'sir luna rex halo bass sol amma zorn clown'.split(' '), do: ['nod', 'wavehands', 'twostep'], go: 1 }
  };
  /* where there is floor, for the places where most of it is water or rails: [x from, x to, z from, z to] */
  const FLOOR = { 'tube/pier': [[.4, 1.3, 3, 24]], 'tube/lido': [[4.6, 7, 0, 22], [-7, -4.6, 0, 22]], 'tube/boathouse': [[2.8, 4.6, 1, 22], [-4.6, -2.8, 1, 22]], 'tube/weir': [[-7, 7, 1, 7]], 'tube/fog': [[-2, 3.4, 2, 15]], 'cellar/turbine': [[4.6, 8.5, 1, 24], [-8.5, -4.6, 1, 24]], 'cellar/cooling': [[-.8, .8, 2, 26]], 'cellar/cable': [[1.2, 2.2, 1, 30], [-2.2, -1.2, 1, 30]], 'fresh/walkway': [[-.7, .7, 2, 26]] };
  F.FLOOR = FLOOR; const hash = s => { let n = 7; for (const c of s) n = (n * 31 + c.charCodeAt(0)) % 99991; return n };
  /* what one does here, one after another: stands, does a thing of the place, dances. A quiet station stands more, a loud one dances more */
  /* ---- v29: one base of movement for every body. Lying, being scared, being somewhere else, and odd things; each is a real way of standing
     with the hands and the head on top, so every body and every cut of clothes can do all of it ---- */
  const sm = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v) }, jolt = t => { const u = ((t + 2.3) / 6.5 % 1 + 1) % 1; return u < .05 ? sm(u / .05) : u < .3 ? 1 : u < .55 ? 1 - sm((u - .3) / .25) : 0 };
  const ODDS = {
    lie: { clip: 'wait', lie: 1 }, liehead: { clip: 'wait', lie: 1, head: .45 },
    startle: { clip: 'lookround', headf: t => -.3 * jolt(t), hands: t => { const e = jolt(t); return { L: [.2 - .13 * e, -.22 + .43 * e, .1 + .05 * e], R: [-.2 + .13 * e, -.22 + .43 * e, .1 + .05 * e] } } },
    absent: { clip: 'strongwait', head: .46 }, absent2: { clip: 'swaywait', head: .3, hands: t => ({ L: [-.1, .03 + .01 * S(t * .8), .16], R: [.1, -.01, .17] }) }, absentphone: { clip: 'phone', head: .36 },
    stare: { clip: 'shift', head: -.5 }, point: { clip: 'strongwait', head: -.2, hands: t => ({ R: [-.17, .31 + .01 * S(t * .5), .37] }) },
    headhold: { clip: 'swaywait', head: .22, hands: t => ({ L: [.085, .33, .015 + .01 * S(t * 2.1)], R: [-.085, .33, .015] }) }, hugself: { clip: 'swaywait', head: .2, hands: t => ({ L: [-.11, .04, .15], R: [.11, .0 + .012 * S(t * 3), .16] }) },
    count: { clip: 'strongwait', head: .32, hands: t => ({ L: [.05, -.06, .22], R: [-.02 + .025 * S(t * 6), -.035, .22] }) },
    freeze: { clip: 'dance2', slow: 1e-4 }, slowmo: { clip: 'dance', slow: .22 }
  };
  for (const k in ODDS) { ODDS[k].pin = 1; B.DO[k] = ODDS[k] }
  /* how a station feels, v29: how many are there, and what sort of people: who dances, who does the thing of the place, who just stands,
     who is somewhere else, who does something odd, who lies on the floor, who jumps at every sound. Drawn anew at every visit, so it looks like
     chance; it is the station that decides how much of each there is */
  const MOOD = {
    fresh: { n: 22, w: { local: 4, dancer: 1, stander: 2, odd: 1.5, absent: 1, jumpy: 1 }, odd: ['point', 'stare', 'count', 'freeze', 'slowmo', 'absentphone'] },
    tube: { n: 16, w: { local: 3, dancer: 1, stander: 1, odd: 1.2, absent: 2.4, lier: 1.6, jumpy: .6 }, odd: ['stare', 'freeze', 'slowmo', 'headhold', 'point'] },
    global: { n: 26, w: { dancer: 6, local: 2.5, stander: 1, odd: .6 }, odd: ['slowmo', 'freeze', 'point'] },
    club: { n: 28, w: { dancer: 7, local: 1.6, odd: .6, absent: .5, lier: .4 }, odd: ['freeze', 'slowmo', 'headhold'] },
    clock: { n: 14, w: { local: 3.5, absent: 3, odd: 1.6, stander: 1.5, dancer: .4, lier: .3 }, odd: ['count', 'stare', 'freeze', 'hugself', 'point'] },
    cellar: { n: 12, w: { jumpy: 2.6, absent: 2, odd: 2, local: 2, lier: 1, dancer: .5 }, odd: ['headhold', 'stare', 'freeze', 'point', 'count', 'hugself'] },
    taste: { n: 20, w: { dancer: 4.5, local: 2.5, absent: 1, odd: 1, lier: 1 }, odd: ['slowmo', 'freeze', 'stare', 'absentphone'] }
  };
  F.MOOD = MOOD;
  const temper = (at, R, aid) => { const w = (MOOD[at] || MOOD.taste).w, ks = Object.keys(w).filter(k => !aid || /^(local|stander|absent)$/.test(k)); let x = R() * ks.reduce((a, k) => a + w[k], 0); for (const k of ks) if ((x -= w[k]) < 0) return k; return ks[0] || 'local' };
  /* what one does here, one after another: stands, does a thing of the place, dances, or what their sort does */
  const acts = (at, who, first, R) => {
    const f = F.FOLK[who], L = LOCAL[at] || LOCAL.taste, pick = A => A[Math.floor(R() * A.length)], g = f.fig; if (g.chair) return ['chairnod', 'chairdance', 'chairnod', 'chairdance']; const calm = /^(wait2?|lookround)$/.test(f.idle) ? 'talk' : f.idle, idle = [calm, 'swaywait', 'talk', 'shift', 'strongwait', 'talk2'], aid = g.crutch || g.cane || g.noarm || g.brolly || g.stick || g.balloon, own = () => aid ? pick(f.do) : pick(L), dance = () => R() < .6 ? pick(f.do) : pick(LIFE[at].do), O0 = (MOOD[at] || MOOD.taste).odd;
    const k = temper(at, R, aid); let A;
    if (k === 'dancer') A = [first, dance(), dance(), pick(idle), dance()];
    else if (k === 'stander') A = [first, pick(idle), pick(idle), own()];
    else if (k === 'absent') A = aid ? ['absent', pick(idle), 'absentphone'] : ['absent', pick(['absentphone', 'absent2', 'stare']), pick(idle), 'absent2'];
    else if (k === 'odd') A = [pick(O0), pick(idle), pick(O0), own()];
    else if (k === 'lier') A = ['lie', 'liehead', 'lie'];
    else if (k === 'jumpy') A = [pick(idle), 'startle', 'lookround', 'startle', pick(idle)];
    else A = CALM[at] ? [first, own(), pick(idle), R() < .5 ? own() : dance(), pick(idle)] : [first, dance(), own(), R() < .5 ? pick(idle) : own(), dance()];
    const O = A.filter((a, i) => a !== A[(i + A.length - 1) % A.length]); return O.length > 1 ? O : [first, calm === first ? 'swaywait' : calm];
  };
  let visit = 0;
  F.cast = function (id, men, box, seam) {
    const L = LIFE[id.split('/')[0]] || LIFE.taste; let h = hash(id + '#' + Math.floor(Date.now() / 12e5) + '.' + visit++); const R = () => (h = (h * 16807) % 2147483647, (h % 9973) / 9973), pick = A => A[Math.floor(R() * A.length)], pool = L.who.filter(k => F.FOLK[k]), at = Math.floor(R() * pool.length), rest = Object.keys(F.FOLK).filter(k => !pool.includes(k)).sort((a, b) => hash(a + id) - hash(b + id)), line = pool.slice(at).concat(pool.slice(0, at), rest), used = new Set(), next = ok => { const k = line.find(k => !used.has(k) && (!ok || ok(F.FOLK[k]))); used.add(k); return k || line[Math.floor(R() * line.length)] };
    const free = f => !f.fig.chair && !f.fig.crutch && !f.fig.cane && !f.fig.noarm && !f.fig.brolly && !f.fig.stick && !f.fig.balloon && f.tall > .8, out = [];
    for (const m of men) { const n = Object.assign({}, m[7]), d = B.DO[m[1]], seat = n.pin === 'seat' || d && d.seat || /^sit/.test(m[1]), a = m.slice(); if (n.kind || seat || d && (d.with || d.hands)) a[0] = next(free); else { a[0] = next(); const f = F.FOLK[a[0]]; if (/dance|salsa|lamb|twist|charl|break|russian/.test(m[1])) a[1] = R() < .6 ? pick(f.do) : pick(L.do); else if (F.WALKS[m[1]] || /^(walk|stroll|cool|proud|hurry|shy)$/.test(m[1])) a[1] = pick(f.go); else a[1] = R() < .5 ? /^wait2?$/.test(f.idle) ? 'talk' : f.idle : pick(L.do); if (f.fig.chair) a[1] = /roll/.test(a[1]) ? a[1] : pick(['chairdance', 'chairnod']) } if (n.v > 2) n.v = 1; a[7] = n; a[4] = a[4] || 0; a[5] = a[5] || 0; out.push(a) }
    /* the ones who cross the way of the camera: some walk through the picture, some dance in the middle of it */
    const X = Math.min(4.2, Math.max(1, box.x - 1.3)), Z0 = seam + 3.6, Z1 = Math.max(Z0 + 4, Math.min(box.b - 1.4, Z0 + (box.x > 9 ? 21 : 15))), Fl = FLOOR[id] || [[-X, X, Z0, Z1]]; const small = Math.min(innerWidth, innerHeight) < 500, few = Math.round(((MOOD[id.split('/')[0]] || {}).n || 25) * (small ? .7 : 1)), go = L.go + (small ? 3 : 4);
    /* a crowd, not a row of statues: small knots of two and three turned to each other, some alone, and a steady coming and going between them */
    let knot = null; const far = (x, z, d) => !out.some(m => !(m[7] && m[7].path) && Math.hypot(m[2] - x, m[3] - z) < d);
    for (let i = 0; i < few; i++) { const [xa, xb, za, zb] = Fl[i % Fl.length], w = xb - xa;
      if (i < go) { const who = next(), f = F.FOLK[who]; if (!f) break; const long = i % 3 || w < 4, x0 = long ? xa + w * (.08 + .84 * R()) : xa, x1 = long ? x0 + (R() - .5) * w * .3 : xb, z0 = long ? za : za + (zb - za) * R(), z1 = long ? zb : z0 + (R() - .5) * 3; out.push([who, pick(f.go), x0, z0, 0, 0, 1.75, { path: [x0, z0, Math.max(xa, Math.min(xb, x1)), Math.min(zb, z1), R(), Math.min(w * .22, .4 + .5 * R()), 1] }]); continue }
      let x, z, face = Math.PI + (R() - .5) * 2.4, ok = false; if (knot && knot.n > 0 && Fl.length === 1 && w > 4) { const a = knot.a + (knot.n === 2 ? 2.1 : 4.2); x = knot.x + Math.sin(a) * .72; z = knot.z + Math.cos(a) * .72; face = Math.atan2(knot.x - x, knot.z - z); knot.n--; ok = x > xa && x < xb && z < zb && far(x, z, .7) }
      for (let q = 0; !ok && q < 9; q++) { x = xa + w * (w < 3 ? R() : i % 2 ? .02 + .36 * R() : .62 + .36 * R()); z = za - .8 + (zb - za + .8) * Math.pow((i - go + R()) / (few - go), 1.15); ok = far(x, z, w < 3 ? 1 : 1.15); if (ok && R() < .45) knot = { x: x + (R() - .5) * .5, z: z + .72, a: Math.PI, n: 2 }, face = 0 } if (!ok) continue;
      const who = next(), f = F.FOLK[who]; if (!f) break; out.push([who, f.fig.chair ? 'chairdance' : f.fig.crutch ? 'crutchwait' : R() < .55 ? pick(f.do) : pick(L.do), x, z, face, 0, 1.75, {}]) }
    /* the same types and yet other people: everybody comes in their own cut and colour of today (rrfolk.js) */
    const st = id.split('/')[0], seen = LIFE[st] ? st : 'taste'; for (const m of out) { const n = m[7], d = B.DO[m[1]]; if (n.path) { const p = n.path, x = (p[0] + p[2]) / 2, F0 = Fl.find(q => x >= q[0] && x <= q[1]) || Fl[0]; if (Math.abs(p[3] - p[1]) > Math.abs(p[2] - p[0])) p[6] = (x < (F0[0] + F0[1]) / 2 ? 1 : -1) * Math.sign(p[3] - p[1] || 1) } else if (!n.kind && n.pin !== 'seat' && !(d && (d.seat || d.with)) && !/^sit/.test(m[1]) && F.FOLK[m[0]]) n.acts = acts(seen, m[0], m[1], R); if (F.variant && F.FOLK[m[0]]) m[0] = F.variant(m[0], Math.floor(R() * 12)) }
    return out;
  };
  /* where a walker is now: a long round, there on one side and back on the other, at one pace; t is the clock of the walk itself, so the feet stay with the
     floor. Nobody stops dead and turns on the spot, nobody is ever put back */
  F.where = function (who, clip, p, t, D) {
    const d = B.DO[clip], c = D[clip] || d && D[d.clip] || D.walk, f = F.look(who), v = (clip === 'roll' ? .62 : c && c.speed || .5) * (d && d.v || 1) * 1.02 * 1.75 * (f ? f.tall : 1), dx = p[2] - p[0], dz = p[3] - p[1], L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, r = Math.min(p[5] || .5, L * .3), side = p[6] || 1, M = Math.max(.01, L - 2 * r), T = 2 * M + TAU * r, back = clip === 'moonwalk' ? Math.PI : 0; let s = ((t * v + p[4] * T) % T + T) % T, a, o, q;
    if (s < M) { a = r + s; o = 0; q = 0 } else if (s < M + Math.PI * r) { const w = (s - M) / r; a = r + M + S(w) * r; o = r - K(w) * r; q = w } else if (s < 2 * M + Math.PI * r) { a = r + M - (s - M - Math.PI * r); o = 2 * r; q = Math.PI } else { const w = (s - 2 * M - Math.PI * r) / r; a = r - S(w) * r; o = r + K(w) * r; q = Math.PI + w }
    return [p[0] + ux * a + uz * o * side, p[1] + uz * a - ux * o * side, Math.atan2(ux, uz) + q * side + back];
  };
})(typeof window !== 'undefined' ? window : this);
