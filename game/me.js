/* me — the ride that is yours. It is remembered in this browser only: numbers for places and artists, never a name, an address or an account.
     RRMe.visit() → how many times you have been here;  RRMe.learn(rec, share) after a record;  RRMe.look(place, seconds) you stood there looking round
     RRMe.pick(lists, { last, near, focus, stay }) → the next record { p, … }: focus = stay around this record, stay = only this place and its station
     the words of the extension: keep (Love), vibe (Not the vibe: another direction for 45 minutes, the taste stays), know (I know this: not a
     dislike, the artist rests for three weeks), never (Never this artist).  RRMe.kept(rec);  RRMe.best(places) → the place you like most */
(function (G) {
  'use strict';
  const KEY = 'rr-live-me', R = Math.random, DAY = 864e5, cl = v => Math.max(-4, Math.min(4, v)), NEW = () => ({ n: 0, day: '', p: {}, a: {}, seen: [], keep: [], never: [], bad: [], rest: {}, vibe: [] }); let m; try { m = JSON.parse(localStorage.getItem(KEY)) } catch (e) { } m = Object.assign(NEW(), m);
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(m)) } catch (e) { } }, add = (o, k, v) => { o[k] = Math.round(cl((o[k] || 0) + v) * 1000) / 1000 };
  const st = p => p.split('/')[0], feel = p => (m.p[p] || 0) + .4 * (m.p[st(p)] || 0);
  /* how alike two records sound, 0 to 1: tempo (half and double time count as the same), energy, how danceable. Unknown = the middle */
  const like = (a, b) => { let t = .35; if (a.bpm && b.bpm) { const l = Math.abs(Math.log2(a.bpm / b.bpm)) % 1; t = Math.min(l, 1 - l) / .16 } const d = k => a[k] == null || b[k] == null ? .8 : (a[k] - b[k]) / .3; return Math.exp(-.5 * (t * t + d('e') ** 2 + d('dn') ** 2)) };
  const moods = () => { const t = Date.now(); if (m.vibe.some(v => v.to < t)) m.vibe = m.vibe.filter(v => v.to > t); return m.vibe };
  G.RRMe = {
    visit() { const d = new Date().toDateString(); if (m.day !== d) { m.day = d; m.n++; save() } return m.n },
    best: P => P.slice().sort((a, b) => feel(b) - feel(a))[0], like, mood: () => moods().length > 0,
    pick(lists, o = {}) {
      lists = Object.fromEntries(Object.entries(lists).filter(([, v]) => Array.isArray(v)));
      const V = moods(), now = Date.now(), near = o.near || [], all = []; for (const p in lists) { if (o.stay && st(p) !== st(o.stay)) continue; for (const t of lists[p]) if (!m.never.includes(t.a) && !m.bad.includes(t.yt) && !(m.rest[t.a] > now) && !(o.last && o.last.yt === t.yt)) all.push([p, t]) }
      const free = all.filter(([, t]) => !m.seen.includes(t.yt) && !near.includes(t.a)), L = free.length ? free : all.length ? all : Object.keys(lists).flatMap(p => lists[p].map(t => [p, t])); let best;
      if (o.focus || o.stay) { const F = o.focus, S = o.stay || F.p; best = L.map(([p, t]) => [(F ? 1.6 * like(F, t) + (t.a === F.a ? .15 : 0) : .5 * cl(m.a[t.a] || 0) / 4) + (p === S ? F ? .5 : 1.2 : S && st(p) === st(S) ? .25 : 0) - V.reduce((a, v) => a + like(v, t), 0) * (F ? 0 : 1) + R() * (F ? .15 : .5), p, t]).sort((a, b) => b[0] - a[0])[0] }
      else {
        /* mostly what you like, always a door to something else: one record in five comes from a place you hardly know */
        const P = [...new Set(L.map(x => x[0]))].filter((p, i, A) => A.length < 2 || !o.last || p !== o.last.p), far = R() < .2, w = P.map(p => Math.exp((far ? -Math.abs(feel(p)) * 1.5 : feel(p) * .9) - (V.some(v => v.p === p) ? 3 : V.some(v => st(v.p || '') === st(p)) ? 1.2 : 0))); let u = R() * w.reduce((a, b) => a + b, 0), i = 0; while (i < P.length - 1 && (u -= w[i]) > 0) i++;
        best = L.filter(x => x[0] === P[i]).map(([p, t]) => [(m.a[t.a] || 0) + R() * .8 - 2 * V.reduce((a, v) => a + like(v, t), 0), p, t]).sort((a, b) => b[0] - a[0])[0];
      }
      const [, p, T] = best; m.seen.push(T.yt); if (m.seen.length > 420) m.seen.splice(0, 120); save();
      return { id: T.yt, a: T.a, t: T.t, y: T.y, yt: T.yt, dur: T.d, bpm: T.bpm, e: T.e, dn: T.dn, p, from: 'me' };
    },
    learn(r, share) { if (!r.p) return; const v = share < .08 ? -.5 : share < .25 ? -.2 : share < .6 ? .1 : .45; add(m.p, r.p, v); add(m.p, st(r.p), v * .4); add(m.a, r.a, v * 1.4); save() },
    look(p, s) { add(m.p, p, Math.min(.3, s / 200)); save() },
    keep(r) { const i = m.keep.findIndex(k => k.yt === r.yt); if (i >= 0) m.keep.splice(i, 1); else { m.keep.push({ a: r.a, t: r.t, yt: r.yt }); if (r.p) add(m.p, r.p, .7); add(m.a, r.a, 1) } save(); return i < 0 },
    vibe(r) { moods(); m.vibe.push({ p: r.p, bpm: r.bpm, e: r.e, dn: r.dn, to: Date.now() + 27e5 }); m.vibe = m.vibe.slice(-4); save() },
    know(r) { m.rest[r.a] = Date.now() + 21 * DAY; for (const k in m.rest) if (m.rest[k] < Date.now()) delete m.rest[k]; save() },
    never(r) { if (!m.never.includes(r.a)) m.never.push(r.a); delete m.a[r.a]; m.keep = m.keep.filter(k => k.a !== r.a); save() },
    flag(r) { if (r.yt && !m.bad.includes(r.yt)) m.bad.push(r.yt); m.keep = m.keep.filter(k => k.yt !== r.yt); save() },
    kept: r => m.keep.some(k => k.yt === r.yt), forget() { m = Object.assign(NEW(), { n: 1, day: m.day }); save() }
  };
})(window);
