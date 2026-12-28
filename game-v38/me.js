/* me — the ride that is yours. It is remembered in this browser only: numbers for places and artists, never a name, an address or an account.
     RRMe.visit() → how many times you have been here;  RRMe.learn(rec, share) after a record;  RRMe.look(place, seconds) you stood there looking round
     RRMe.pick(lists, { last, near, focus, stay, depth }) → the next record { p, … }: focus = stay around this record, stay = only this place and its station
     depth = how far from your own sound, the four of the extension: 0 Core (the nearest: your artists, your places), 1 Orbit (as it always chose:
     mostly what you like, now and then a door), 2 Drift (places and sounds you hardly go to), 3 Void (the farthest). RRMe.far(p, t, o) → that distance
     the words of the extension: keep (Love), vibe (Not the vibe: another direction for 45 minutes, the taste stays), know (I know this: not a
     dislike, the artist rests for three weeks), never (Never this artist).  RRMe.kept(rec);  RRMe.best(places) → the place you like most */
(function (G) {
  'use strict';
  const KEY = 'rr-live-me', R = Math.random, DAY = 864e5, cl = v => Math.max(-4, Math.min(4, v)), NEW = () => ({ n: 0, day: '', p: {}, a: {}, seen: [], keep: [], never: [], bad: [], rest: {}, vibe: [], pt: {}, br: { tags: [], arts: [], strict: .6 }, log: [] }); let m; try { m = JSON.parse(localStorage.getItem(KEY)) } catch (e) { } m = Object.assign(NEW(), m); if (!m.pt) m.pt = {}; if (!m.br) m.br = { tags: [], arts: [], strict: .6 }; if (!m.log) m.log = [];
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(m)) } catch (e) { } }, add = (o, k, v) => { o[k] = Math.round(cl((o[k] || 0) + v) * 1000) / 1000 };
  const st = p => p.split('/')[0], feel = p => (m.p[p] || 0) + .4 * (m.p[st(p)] || 0);
  /* v27: every place has a taste of its own, and its station a share of it. pt[place or station] = { a: artist → score, no: artists not here } */
  const pt = k => m.pt[k] || (m.pt[k] = { a: {}, no: [] }), here = (p, a) => { const P = m.pt[p], S = m.pt[st(p)]; return (P && P.a[a] || 0) + .35 * (S && S.a[a] || 0) }, gone = (p, a) => !!(m.pt[p] && m.pt[p].no.includes(a)), note = (k, r) => { m.log.push({ k, a: r.a, t: r.t, yt: r.yt, p: r.p || '', at: Date.now() }); if (m.log.length > 300) m.log.splice(0, 60) };
  /* how much a "not the vibe" weighs on a record of place p: all of it in its own place, a third on its station, a little elsewhere */
  const vw = (v, p) => !v.p ? 1 : v.p === p ? 1 : st(v.p) === st(p) ? .35 : .08;
  /* the branch of your own: tags of places and artists; strict 0 … 1, how much of the ride keeps to it */
  const TAGS = () => G.RRPlaceTags || {}, onBranch = (p, t) => { const B = m.br; if (!B.tags.length && !B.arts.length) return 0; const tg = TAGS()[p] || TAGS()[st(p)] || []; return (B.tags.some(x => tg.includes(x)) ? 1 : 0) + (B.arts.includes(t.a) ? 1.5 : 0) };
  /* how alike two records sound, 0 to 1: tempo (half and double time count as the same), energy, how danceable. Unknown = the middle */
  const like = (a, b) => { let t = .35; if (a.bpm && b.bpm) { const l = Math.abs(Math.log2(a.bpm / b.bpm)) % 1; t = Math.min(l, 1 - l) / .16 } const d = k => a[k] == null || b[k] == null ? .8 : (a[k] - b[k]) / .3; return Math.exp(-.5 * (t * t + d('e') ** 2 + d('dn') ** 2)) };
  const moods = () => { const t = Date.now(); if (m.vibe.some(v => v.to < t)) m.vibe = m.vibe.filter(v => v.to > t); return m.vibe };
  /* the radius: 0 = your own middle, about 1 = the other end of the city. The place counts most, then the sound, then whether you know the artist.
     The middle is the record of Focus, else the records you loved, else the one that played when the ride began (o.mid) */
  const mid = o => o.mid || o.last;
  const heart = (lists, o) => { if (o.focus) return [o.focus]; const y = new Set(m.keep.slice(-12).map(k => k.yt)), H = y.size ? Object.values(lists).flat().filter(t => y.has(t.yt)) : []; return H.length ? H : mid(o) ? [mid(o)] : [] };
  const ruler = (lists, o) => { const P = Object.keys(lists), H = heart(lists, o), top = Math.max(.4, ...P.map(feel)), low = Math.min(0, ...P.map(feel)), at = o.focus && o.focus.p || o.stay || (Math.max(...P.map(feel)) > .1 || !mid(o) ? P.slice().sort((a, b) => feel(b) - feel(a))[0] : mid(o).p) || P[0];
    const way = Object.fromEntries(P.map(p => [p, .6 * (top - feel(p)) / (top - low) + .4 * (p === at ? 0 : st(p) === st(at) ? .4 : 1)]));
    return (p, t) => .5 * way[p] + .35 * (H.length ? 1 - H.reduce((a, h) => Math.max(a, like(h, t)), 0) : .5) + .15 * (H.some(h => h.a === t.a) ? 0 : .5 - .5 * cl(m.a[t.a] || 0) / 4) };
  const BAND = [[0, .08], null, [.45, .8], [.88, 1]];
  G.RRMe = {
    /* the first run's three answers (intro.js): a small lean towards some stations, nothing more; the radio learns the rest */
    seed(o) { for (const k in o) add(m.p, k, o[k]); save() },
    far: (lists, o = {}) => ruler(lists, o),
    visit() { const d = new Date().toDateString(); if (m.day !== d) { m.day = d; m.n++; save() } return m.n },
    best: P => P.slice().sort((a, b) => feel(b) - feel(a))[0], like, feel, mood: () => moods().length > 0,
    pick(lists, o = {}) {
      lists = Object.fromEntries(Object.entries(lists).filter(([, v]) => Array.isArray(v)));
      const V = moods(), now = Date.now(), near = o.near || [], all = []; const only = o.stay && Array.isArray(lists[o.stay]) && lists[o.stay].length > 2; for (const p in lists) { if (o.stay && (only ? p !== o.stay : st(p) !== st(o.stay))) continue; for (const t of lists[p]) if (!m.never.includes(t.a) && !gone(p, t.a) && !m.bad.includes(t.yt) && !(m.rest[t.a] > now) && !(o.last && o.last.yt === t.yt)) all.push([p, t]) }
      const free = all.filter(([, t]) => !m.seen.includes(t.yt) && !near.includes(t.a)); let L = free.length ? free : all.length ? all : Object.keys(lists).flatMap(p => lists[p].map(t => [p, t])); let best;
      if (!o.stay && !o.focus && (m.br.tags.length || m.br.arts.length) && R() < m.br.strict) { const B = L.filter(([p, t]) => onBranch(p, t) > 0); if (B.length) L = B }
      if (BAND[o.depth]) {
        /* one ring of the radius: everything that may play, from near to far, and of it only this ring. Another place each time where there is a choice */
        const f = ruler(lists, o), S = L.map(([p, t]) => [f(p, t), p, t]).sort((a, b) => a[0] - b[0]), [lo, hi] = BAND[o.depth], n = S.length, w = Math.max(8, Math.ceil((hi - lo) * n)), i = Math.max(0, Math.min(n - w, Math.floor(lo * n))), ring = S.slice(i, i + w);
        best = ring.map(([, p, t]) => [.4 * cl(m.a[t.a] || 0) / 4 + (o.last && o.last.p === p ? 0 : .35) + R() - 2 * V.reduce((a, v) => a + vw(v, p) * like(v, t), 0) + here(p, t.a) + .5 * onBranch(p, t), p, t]).sort((a, b) => b[0] - a[0])[0] }
      else if (o.focus || o.stay) { const F = o.focus, S = o.stay || F.p; best = L.map(([p, t]) => [(F ? 1.6 * like(F, t) + (t.a === F.a ? .15 : 0) : .5 * cl(m.a[t.a] || 0) / 4) + (p === S ? F ? 1.1 : 1.2 : S && st(p) === st(S) ? .3 : 0) - V.reduce((a, v) => a + vw(v, p) * like(v, t), 0) * (F ? 0 : 1) + here(p, t.a) + R() * (F ? .15 : .5), p, t]).sort((a, b) => b[0] - a[0])[0] }
      else {
        /* mostly what you like, always a door to something else: one record in five comes from a place you hardly know */
        const P = [...new Set(L.map(x => x[0]))].filter((p, i, A) => A.length < 2 || !o.last || p !== o.last.p), far = R() < .2, w = P.map(p => Math.exp((far ? -Math.abs(feel(p)) * 1.5 : feel(p) * .9) - (V.some(v => v.p === p) ? 3 : V.some(v => st(v.p || '') === st(p)) ? 1.2 : 0))); let u = R() * w.reduce((a, b) => a + b, 0), i = 0; while (i < P.length - 1 && (u -= w[i]) > 0) i++;
        best = L.filter(x => x[0] === P[i]).map(([p, t]) => [(m.a[t.a] || 0) + here(p, t.a) + .5 * onBranch(p, t) + R() * .8 - 2 * V.reduce((a, v) => a + vw(v, p) * like(v, t), 0), p, t]).sort((a, b) => b[0] - a[0])[0];
      }
      const [, p, T] = best; m.seen.push(T.yt); if (m.seen.length > 420) m.seen.splice(0, 120); save();
      return { id: T.yt, a: T.a, t: T.t, y: T.y, yt: T.yt, dur: T.d, bpm: T.bpm, e: T.e, dn: T.dn, p, from: 'me' };
    },
    learn(r, share) { if (!r.p) return; const v = share < .08 ? -.5 : share < .25 ? -.2 : share < .6 ? .1 : .45; add(m.p, r.p, v); add(m.p, st(r.p), v * .4); add(m.a, r.a, v * 1.4); save() },
    look(p, s) { add(m.p, p, Math.min(.3, s / 200)); save() },
    keep(r) { const i = m.keep.findIndex(k => k.yt === r.yt); if (i >= 0) m.keep.splice(i, 1); else { m.keep.push({ a: r.a, t: r.t, yt: r.yt, p: r.p || '', at: Date.now() }); if (r.p) { add(m.p, r.p, .7); add(pt(r.p).a, r.a, 1); add(pt(st(r.p)).a, r.a, .4) } add(m.a, r.a, 1); note('love', r) } save(); return i < 0 },
    vibe(r) { moods(); m.vibe.push({ p: r.p, bpm: r.bpm, e: r.e, dn: r.dn, to: Date.now() + 27e5 }); m.vibe = m.vibe.slice(-6); if (r.p) { add(pt(r.p).a, r.a, -.6); add(pt(st(r.p)).a, r.a, -.2) } note('vibe', r); save() },
    know(r) { m.rest[r.a] = Date.now() + 21 * DAY; for (const k in m.rest) if (m.rest[k] < Date.now()) delete m.rest[k]; save() },
    never(r) { if (r.p) { const P = pt(r.p); if (!P.no.includes(r.a)) P.no.push(r.a); delete P.a[r.a]; add(pt(st(r.p)).a, r.a, -1.2); m.keep = m.keep.filter(k => !(k.a === r.a && k.p === r.p)) } else if (!m.never.includes(r.a)) m.never.push(r.a); add(m.a, r.a, -.8); note('gone', r); save() },
    /* Focus is a place's too: what you focus on counts for that place, a little for its station */
    focus(r) { if (r && r.p) { add(pt(r.p).a, r.a, .5); add(pt(st(r.p)).a, r.a, .15); note('focus', r); save() } },
    unban(p, a) { const P = m.pt[p]; if (P) { P.no = P.no.filter(x => x !== a); save() } }, bans: () => Object.entries(m.pt).flatMap(([p, P]) => (P.no || []).map(a => [p, a])),
    /* Deepot: the log of what you did, newest first, and records like the ones you loved that you have not heard here */
    log: () => m.log.slice().reverse(), loved: () => m.keep.slice().reverse(),
    recs(lists, n = 8) { const K = m.keep.slice(-16); if (!K.length) return []; const all = Object.entries(lists).filter(([, v]) => Array.isArray(v)).flatMap(([p, v]) => v.map(t => [p, t])), H = all.filter(([, t]) => K.some(k => k.yt === t.yt)).map(([p, t]) => Object.assign({ p }, t)), seen = new Set(m.keep.map(k => k.yt));
      return all.filter(([p, t]) => !seen.has(t.yt) && !m.never.includes(t.a) && !gone(p, t.a)).map(([p, t]) => [H.reduce((a, h) => Math.max(a, like(h, t) + (h.a === t.a ? .3 : 0) + (h.p === p ? .15 : 0)), 0) + here(p, t.a) * .2 + .3 * onBranch(p, t) + R() * .05, p, t]).sort((a, b) => b[0] - a[0]).filter(([, , t], i, A) => A.findIndex(x => x[2].yt === t.yt) === i).slice(0, n).map(([, p, t]) => ({ id: t.yt, a: t.a, t: t.t, y: t.y, yt: t.yt, dur: t.d, bpm: t.bpm, e: t.e, dn: t.dn, p, from: 'me' })) },
    branch(b) { if (b) { m.br = Object.assign(m.br, b); save() } return m.br },
    flag(r) { if (r.yt && !m.bad.includes(r.yt)) m.bad.push(r.yt); m.keep = m.keep.filter(k => k.yt !== r.yt); save() },
    kept: r => m.keep.some(k => k.yt === r.yt), forget() { m = Object.assign(NEW(), { n: 1, day: m.day }); save() }
  };
})(window);
