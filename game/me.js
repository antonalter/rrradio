/* me — the ride that is yours. It is remembered in this browser only: numbers for places and artists, never a name, an address or an account.
     RRMe.visit() → how many times you have been here;  RRMe.pick(lists) → the next record { p, … };  RRMe.learn(rec, share, kept) after it;
     RRMe.look(place, seconds) you stood there looking round;  RRMe.keep(rec), RRMe.kept(rec);  RRMe.best(places) → the place you like most */
(function (G) {
  'use strict';
  const KEY = 'rr-live-me', R = Math.random, cl = v => Math.max(-4, Math.min(4, v)); let m; try { m = JSON.parse(localStorage.getItem(KEY)) } catch (e) { } m = Object.assign({ n: 0, day: '', p: {}, a: {}, seen: [], keep: [] }, m);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(m)) } catch (e) { } }, add = (o, k, v) => { o[k] = Math.round(cl((o[k] || 0) + v) * 1000) / 1000 };
  const st = p => p.split('/')[0], feel = p => (m.p[p] || 0) + .4 * (m.p[st(p)] || 0);
  G.RRMe = {
    visit() { const d = new Date().toDateString(); if (m.day !== d) { m.day = d; m.n++; save() } return m.n },
    best: P => P.slice().sort((a, b) => feel(b) - feel(a))[0],
    /* mostly what you like, always a door to something else: one record in five comes from a place you hardly know */
    pick(lists, last) {
      const P = Object.keys(lists).filter(p => !last || p !== last.p), far = R() < .2, w = P.map(p => Math.exp(far ? -Math.abs(feel(p)) * 1.5 : feel(p) * .9)); let u = R() * w.reduce((a, b) => a + b, 0), i = 0; while (i < P.length - 1 && (u -= w[i]) > 0) i++;
      const p = P[i], L = lists[p].filter(t => !m.seen.includes(t.yt)), T = (L.length ? L : lists[p]).slice().sort((a, b) => (m.a[b.a] || 0) + R() * .8 - (m.a[a.a] || 0) - R() * .8)[0]; m.seen.push(T.yt); if (m.seen.length > 220) m.seen.splice(0, 60); save();
      return { id: T.yt, a: T.a, t: T.t, y: T.y, yt: T.yt, dur: T.d, bpm: T.bpm, e: T.e, dn: T.dn, p, from: 'me' };
    },
    learn(r, share) { if (!r.p) return; const v = share < .08 ? -.5 : share < .25 ? -.2 : share < .6 ? .1 : .45; add(m.p, r.p, v); add(m.p, st(r.p), v * .4); add(m.a, r.a, v * 1.4); save() },
    look(p, s) { add(m.p, p, Math.min(.3, s / 200)); save() },
    keep(r) { const i = m.keep.findIndex(k => k.yt === r.yt); if (i >= 0) m.keep.splice(i, 1); else { m.keep.push({ a: r.a, t: r.t, yt: r.yt }); if (r.p) add(m.p, r.p, .7); add(m.a, r.a, 1) } save(); return i < 0 },
    kept: r => m.keep.some(k => k.yt === r.yt), forget() { m = { n: 1, day: m.day, p: {}, a: {}, seen: [], keep: [] }; save() }
  };
})(window);
