/* A copy of ../app/rrstage.js for the cruise with one thing added: land(id, soft) puts you straight into a place, without the way to its door.
   rrradio app · the stage: where the camera is and what hangs on the wall. The drawing itself is shared with the extension
   (rrscene, rrplaces, rrmove, rrstops, rrcrowd …); the extension's own copy of this file is tools/city_ext/skin.js.
   Here the air is linear, so the covers of the coming records are a picture and nothing on them can be pressed.
     const G = RRStage({ canvas, stage, name, col, lv, line, words, theme })
     G.draw(now, q)   q: { k, micro, ride, inside, open, rows, cover, screen, prog, bass, spec, tone, layers, playing, since }
     G.busy(now)      something moves: draw every frame;   G.hit   the cover you can press, or null;   G.pan(dx)   look around in a place */
(function (root) {
  'use strict';
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = u => u * u * (3 - 2 * u);
  const D = { inn: 1.9, back: 1.1, ride: 2.8, stand: .45 }, START = 2, FARZ = 46, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  root.RRStage = function (o) {
    const cv = o.canvas, x = cv.getContext('2d'), S = root.RRScene, PITCH = S.PITCH, slots = new Map();
    const PL = new RRPlaces({ bg: '#000', fg: '#fff', col: o.col, keep: 2 }), SC = new S({ colour: true, places: PL, name: k => sign(k), col: o.col, num: k => o.line.indexOf(k) + 1, lv: o.lv, nextName: k => o.name(o.line[(o.line.indexOf(k) + 1) % 7]), ticker: o.words });
    let axm = 0, axl = null, W = 0, H = 0, DPR = 1, sharp = 1, cost = 16, eased = 0, here = null, micro = null, trip = null, org = 0, pos = 0, posV = 0, ci = 0, creep = 0, inside = 0, stood = 0, front = 0, pan = 0, look = 0, last = 0, folk = null, asked = 0, q = {};
    const sign = k => { const p = micro && micro.split('/')[0] === k && RRGrow.place(micro); return p ? p.name : o.name(k) };
    function size() { const r = o.stage.getBoundingClientRect(); DPR = Math.max(1, Math.min(o.lite ? 1.6 : 2, devicePixelRatio || 1) * sharp); W = r.width; H = r.height; cv.width = W * DPR; cv.height = H * DPR; x.setTransform(DPR, 0, 0, DPR, 0, 0) }

    /* ---------- the covers on the tunnel wall: number i hangs i - pos places ahead, ci is what plays ---------- */
    function hang(i, n, now, big) {
      let s = slots.get(i); if (!s) slots.set(i, s = { i, im: null, prev: null, mix: 1, hot: 0, t0: 0 }); const im = big || q.cover(n);
      if (im && s.im !== im) { s.prev = s.im; s.im = im; s.t0 = now } s.id = n.id; s.mix = s.prev ? clamp((now - s.t0) / 700) : 1; if (s.mix >= 1) s.prev = null;
    }
    function row(now) {
      const L = q.rows, cur = L[0]; if (!cur) return; const was = slots.get(ci);
      if (was && was.id !== cur.id) { const hit = [...slots.values()].find(s => s.id === cur.id && s.i > ci); ci = hit ? hit.i : ci + 1 }
      L.forEach((n, j) => hang(ci + j, n, now)); for (const i of slots.keys()) if (i >= ci + L.length || i < ci - 2) slots.delete(i);
    }
    const clear = () => { pos = posV = ci = creep = 0; slots.clear() };
    /* while YouTube's player stands in the scene it is the cover: the same record does not hang on the wall as well */
    const shown = () => [...slots.values()].filter(s => !(q.screen && s.i === ci && !root.RRWallFirst));   /* v36: the record playing now may hang on the wall too (Anton, 26.12: «как вариант») */

    /* ---------- the people: after the music has started; fewer of them on a phone ---------- */
    function people(now) {
      if (folk || typeof RRCrowd !== 'function' || !q.playing || navigator.connection && navigator.connection.saveData) return; if (!asked) { asked = now; return } if (now - asked < 1500) return;
      const small = o.lite || Math.min(innerWidth, innerHeight) < 600; try { folk = SC.crowd = new RRCrowd('people/', { pack: 'mime', fps: small ? 30 : 60, size: small ? 1024 : 2048, max: small ? 420 : 640, most: small ? 28 : 48 }) } catch (e) { folk = {} }
    }
    const ear = { b: [], bpm: 0, at: 0, next: 0, id: null };
    function beat(now) {
      const id = q.rows[0] && q.rows[0].id; if (ear.id !== id) { ear.id = id; ear.b.length = 0; ear.bpm = 0; ear.next = now + 7000 }
      ear.b.push([now, q.bass]); while (now - ear.b[0][0] > 9000) ear.b.shift(); if (q.real && now > ear.next) { ear.next = now + 3000; const r = RRCrowd.tempo(ear.b); if (r) { ear.bpm = r.bpm; ear.at = r.at / 1000 } } folk.track(ear.bpm || 100, ear.at);
    }

    /* ---------- out into the place, and on by boat, tram or plane to where the way ends ---------- */
    let MV = null, SP = null, sheet = null, page = null, was = null; const way = { z: START, v: 0, to: 0, a: 0, k: null, stop: null, pic: null, in: 0, w: 0, fade: 0 };
    function aim() { const p = micro && RRGrow.place(micro); way.k = here; way.stop = p ? { id: micro, name: p.name, z: 14 + clamp(RRGrow.out(micro)) * 30 } : null; way.to = p ? way.stop.z - 5 : 9; way.pic = RRStops.at(p ? micro : here); way.in = way.w = 0 }
    function travel(dt, on, t) {
      if (way.k !== here || (way.stop ? way.stop.id : null) !== micro) { if (way.k !== here) way.z = START, way.v = 0; aim() }
      way.a = clamp(way.a + (on ? 1 : -1.6) * dt / .7); if (!way.a) { way.z = START; way.v = 0; way.in = way.w = 0; return } way.fade = clamp(way.fade - dt / 1.1); if (!on) return;
      const far = way.to + (way.stop ? 0 : 2 * Math.sin(t * .05)); way.v = Math.min(7, way.v + ((far - way.z) * .55 - way.v * 1.5) * dt); way.z = clamp(way.z + way.v * dt, START, FARZ);
      if (!way.pic && root.RRSites && !(way.late = (way.late || 0) + 1 & 31)) way.pic = RRStops.at(micro || here);   /* the rooms may load after you set out */
      if (way.pic) { if (Math.abs(way.z - way.to) < 2.4) way.in = clamp(way.in + dt / 1.4); if (way.in) way.w += dt }
    }
    const paper = c => { if (c.width !== cv.width || c.height !== cv.height) { c.width = cv.width; c.height = cv.height } const g = c.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0); return g };
    const lay = (g, c, a) => { g.save(); g.globalAlpha = a; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(c, 0, 0, cv.width, cv.height); g.restore() };
    function ride(g, k, F) {
      if (!way.a || k !== here) return; MV = MV || new RRMove(PL); let c = g; const s = way.a < 1, t = performance.now() / 1000; if (s) { sheet = sheet || document.createElement('canvas'); c = paper(sheet); c.fillStyle = PL.o.bg; c.fillRect(0, 0, W, H) }
      if (way.in < 1) MV.draw(c, k, { cx: W / 2, cy: F.cy, h: F.h, W, H, z: way.z, t, spec: q.spec, bz: q.bass, rings: [14, 26, 38], letter: way.stop ? (way.stop.z + START) / 2 : 0, speed: Math.min(1, way.v / 2.4), look: -pan * .6,
        stops: way.stop ? [{ z: way.stop.z, x: 1.6, name: way.stop.name, on: Math.abs(way.z - way.to) < 3 }] : [], fig: (g2, X, Y, h, kind, t2, I) => SC.placeFig(g2, X, Y, h, kind, t2, I) });
      if (way.in) {
        SP = SP || new RRStops({ col: o.col }); SP.o.bg = PL.o.bg; SP.o.fg = PL.o.fg; SP.o.crowd = folk && folk.up ? folk : null; const u = sm(way.in), n = RRBand.LAND.length, tour = way.pic.tour ? Math.floor(way.w / 16) + sm(clamp((way.w % 16 - 13) / 3)) : 0; let p = c; if (u < 1) p = paper(page = page || document.createElement('canvas'));
        SP.visit(p, way.pic.id, way.w, { W, H, t, spec: q.spec, b: q.bass, calm, name: way.stop ? way.stop.name : '', look: way.pic.tour ? 0 : -look * .6, turn: ((way.pic.turn + tour - look * 1.6) % n + n) % n }); if (u < 1) lay(c, page, u);
      }
      if (way.fade && was) lay(c, was, sm(way.fade)); if (s) lay(g, sheet, way.a);
    }

    /* ---------- the ways between (rrturns.js): on foot between two places of one station, by train through the hall of tracks ---------- */
    const HOP = .45, walks = () => !!root.RRTurns && !calm; let pass = null, turn = 0;
    function shot() { was = was || document.createElement('canvas'); paper(was); const g = was.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(cv, 0, 0) }
    function enter(kind, foot, from) { shot(); turn++; pass = Object.assign(typeof kind === 'string' ? RRTurns.plan(kind, { side: turn % 2 ? 1 : -1 }) : kind, { age: 0, foot, from, to: here, name: sign(here), out: 0 }) }
    const over = () => pass && pass.age > HOP && !pass.out && pass.age < pass.dur - HOP;   /* the way fills the picture: nothing behind it need be drawn */
    function passing(dt) {
      if (!pass) return; const p = pass; p.age += dt; if (p.foot && (!q.inside || trip) && !p.out) p.out = p.age;   /* you changed your mind: the way fades at once */
      const a = Math.min(sm(clamp(p.age / HOP)), 1 - sm(clamp((p.age - (p.out || p.dur - HOP)) / HOP))); if (p.out ? p.age - p.out >= HOP : p.age >= p.dur) { pass = null; return }
      const g = a < 1 ? paper(page = page || document.createElement('canvas')) : x; if (p.age < HOP && was) lay(x, was, 1);
      SP = SP || new RRStops({ col: o.col }); SP.o.bg = PL.o.bg; SP.o.fg = PL.o.fg; SP.ac = o.col(p.to); SP.o.crowd = folk && folk.up ? folk : null;
      RRTurns.draw(g, p, clamp(p.age / p.dur), { W, H, t: performance.now() / 1000, spec: q.spec, b: q.bass, k: p.from, to: p.to, name: p.name, bg: PL.o.bg, fg: PL.o.fg, ac: o.col(p.to), one: o.col('club') === o.col('fresh'), stops: SP, covers: [1, 2, 3, 4].map(n => (slots.get(ci + n) || {}).im) });
      p.drawn = (p.drawn || 0) + 1; if (a < 1) lay(x, page, a);
    }

    /* ---------- a frame ---------- */
    const goal = now => q.inside && !trip && now - stood > D.stand * 1000 ? 1 : 0;
    function draw(now, query) {
      q = query; const r = o.stage.getBoundingClientRect(); if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) size(); if (!W || !H) return;
      const gap = now - last, dt = Math.min(.15, gap / 1000), t = now / 1000, port = W < H * 1.2; last = now;
      /* v32 (Anton, 26 Dec): in the Ride the camera is the Player's, looking straight down the tunnel at the record (q.axis: its vanishing point and
         focal length on the page); the platform comes into the picture from the right. Going to the City it turns to the side again, smoothly */
      if (q.axis) axl = q.axis; const at = q.axis ? 1 : 0; axm += (at - axm) * Math.min(1, dt * 2.4); if (Math.abs(axm - at) < .003) axm = at; const am = axl ? axm * axm * (3 - 2 * axm) : 0, gaze = (port ? .05 : .24) * (1 - am);
      SC.o.fg = PL.o.fg = q.fg; SC.o.bg = PL.o.bg = q.bg; people(now); if (folk && folk.up) beat(now);
      /* a new station: back into the train if you were outside, then the tunnel. Another small place of the same one: from here on */
      const to = q.ride || q.k; if (!here) { here = q.k; micro = q.micro }
      if (!trip && to === here && q.micro !== micro) {
        const d0 = micro || here; micro = q.micro;
        if (inside > .985) { if (walks()) { enter(RRTurns.between(d0, micro || here, turn), true, here); aim(); way.v = 0; way.z = Math.max(START, way.to - 1.2); if (way.pic) way.in = 1 } else { shot(); way.fade = 1; way.z = START; way.v = 0 } }
      }
      if (!trip && to !== here) { if (q.ride) trip = { to }; else { here = to; micro = q.micro; org += S.GAP; clear(); stood = now; pan = 0 } }
      if (!(trip && !trip.on)) row(now);
      if (calm) { pos = ci; posV = 0 } else for (let i = 0, n = dt > .05 ? 6 : 2; i < n; i++) { const h = dt / n; posV += ((ci - pos) * 15 - posV * 7.6) * h; pos += posV * h }
      creep += ((calm ? 0 : clamp(q.prog) * .5 + Math.sin(t * .23) * .05) - creep) * Math.min(1, dt * .8);
      const g1 = goal(now); inside = clamp(inside + (g1 > inside ? 1 / D.inn : g1 < inside && !way.a ? -1 / D.back : 0) * dt * (calm ? 100 : 1)); if (Math.abs(inside - g1) < .001) inside = g1;
      if (trip && !trip.on && inside <= 0 && front < .02) {
        const V = org + pos * PITCH + creep; trip = { from: here, on: true, hall: walks() && Math.abs(o.line.indexOf(here) - o.line.indexOf(to)) > 1, t0: now, V, org, old: { k: here, z: V + S.REST.z - creep * .2, pos, slots: shown() } }; here = to; micro = q.micro; org = V + S.GAP; clear(); row(now);
      }
      if (trip && trip.on) { if (trip.hall && now - trip.t0 > D.ride * 500) { trip.hall = false; enter('yard', false, trip.from) } if (pass && !pass.foot && pass.age < pass.dur - HOP) trip.t0 = now - D.ride * 500 }   /* the tunnel waits while the train is in the hall */
      front = clamp(front + (q.open ? 1 : -1) * dt / (calm ? .01 : .55));
      const f0 = port ? W * .78 : Math.min(W * .55, H * .92), f = am ? f0 + (axl.f - f0) * am : f0, snapz = am ? (Math.round((org + S.REST.z) / .6) * .6 - (org + S.REST.z)) * am - creep * am : 0, mine = { k: here, z: org + S.REST.z + pos * PITCH + creep * .8, pos, slots: shown() }; let cam, zs, rows, vel = Math.abs(posV) * PITCH * .4;
      if (trip && trip.on) {
        const u = clamp((now - trip.t0) / 1000 / (calm ? .4 : D.ride)), l = S.leave(u, trip.V, gaze); cam = l.cam; vel = l.vel; rows = [trip.old, mine];
        zs = [{ z: trip.org, k: trip.from, a: -Infinity, b: trip.V + l.end - trip.org }, { z: org, k: here, a: -S.ZONE, b: Infinity, label: true }]; if (u >= 1) { trip = null; stood = now; pan = 0 }
      } else { S.track({ v: org, b: 0 }); const gate = org + Math.round(pos) * PITCH; cam = S.step(S.rest(org + pos * PITCH + creep + snapz, gaze + (calm ? 0 : Math.sin(t * .6) * .01 * (1 - am))), gate, inside); zs = [{ z: org, k: here, a: -Infinity, b: Infinity, gate }]; rows = [way.a >= 1 && way.k === here ? Object.assign({}, mine, { slots: [] }) : mine] }
      const lim = PL.reach(W, S.full(W, H).h), home = RRPlaces.PLACES[here].look || 0; pan = clamp(pan, -lim - home, lim - home); if (!(pass && pass.foot && pass.age < pass.dur - HOP)) travel(dt, inside > .985 && g1 === 1, t);
      look += (clamp(pan + (calm ? 0 : Math.sin(t * .11) * .05), -lim - home, lim - home) - look) * Math.min(1, dt * 6);
      x.fillStyle = q.bg; x.fillRect(0, 0, W, H);
      const r0 = o.stage.getBoundingClientRect(), vpx = am ? W / 2 + (axl.vx - r0.left - W / 2) * am : W / 2, vpy = am ? H * .5 + (axl.vy - r0.top - H * .5) * am : H * .5;
      if (!over()) SC.draw(x, { vpx, vpy, f, cam, gaze, bz: q.bass, spec: q.spec, acc: o.col(here), zs, rows, vel, gain: 1, layers: q.layers ? { glow: .5, op: 1, dust: 1 } : {}, tone: q.tone, inside, look, prog: clamp(q.prog), ride, low: sm(clamp(way.a)), whole: way.a >= 1 && way.k === here, front: sm(front), size: Math.min(W * .74, (H - 28) * .94) });
      passing(dt); api.hit = trip || pass || q.screen ? null : (SC.hits || []).find(h => h.i === ci) || null; api.hits = trip || pass ? [] : (SC.hits || []).map(h => Object.assign({}, h, { j: h.i - ci }));   /* v36: every cover on the wall can be pressed (wall.js) */
      /* a slow phone: first a coarser picture, then fewer people, then the flat figures. Never a jerky one */
      if (gap < 900 && !api.hold) { cost += (Math.min(gap, 200) - cost) * .05; if (cost > (o.lite ? 48 : 40)) { cost = 20; if (sharp > .5 && DPR > 1) { sharp *= .75; size() } else if (folk && folk.up && eased < 2) { if (++eased === 1) { folk.every = 29; folk.o.most = 24; folk.size = Math.min(folk.size, 1024) } else { folk.every = 46; folk.o.most = 18; folk.size = 768 } }   /* people never leave: they are drawn more rarely */ } }
    }
    const api = { hold: false, draw, size, hit: null, SC, out() { pass = null; inside = 0; pan = 0; look = 0 },   /* v32: straight onto the platform (the Ride) */
      land(id, soft) { const k = id.split('/')[0]; if (soft && W) { shot(); way.fade = 1 } if (here !== k) { here = k; org += S.GAP; clear() } micro = id; trip = pass = null; inside = 1; stood = -1e9; pan = 0; aim(); way.a = 1; way.z = way.to; way.v = 0; way.w = 60; way.in = way.pic ? 1 : 0; return !!way.pic }, pan: d => { pan -= d / S.full(W, H).h }, get inside() { return inside > .985 && !trip },
      busy: now => (axm > 0 && axm < 1) || !!trip || !!pass || Math.abs(ci - pos) > .002 || Math.abs(posV) > .002 || (front > 0 && front < 1) || !!q.open !== front > 0 || inside !== goal(now),
      state: () => ({ here, micro, inside, trip: !!trip, way: pass && pass.drawn ? pass.kind : null, pic: !pass && way.in >= 1 ? way.pic.id : null, z: way.z, people: !!(folk && folk.up), sharp, eased, cost: Math.round(cost), slots: slots.size, pan }) };
    return api;
  };
})(window);
