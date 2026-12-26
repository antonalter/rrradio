/* air — one air for everybody. What is on is never chosen here: it follows from the clock and from the radio server, so two people who
   open the page at the same moment hear the same second of the same record and stand in the same place.
     the core   what the radio server plays from its own library (/api/stations: the record, since when, what comes next)
     the crate  where the server is silent, or YouTube does not have the record: tracks.json, laid end to end from a fixed moment
     RRAir.start(crate); RRAir.now(station) → { id, a, t, y, yt, dur, started, bpm, e, dn, from }; RRAir.next(station, n);
     RRAir.main() → the station of the common air;  RRAir.place(station) → where the picture is;  RRAir.missing(rec): YouTube has no such record */
(function (G) {
  'use strict';
  const API = 'https://rrradio-radio.rrradio.workers.dev', LINE = ['clock', 'cellar', 'tube', 'global', 'club', 'fresh', 'taste'], TURN = 1200, SLIDE = 120, clock = () => Date.now() / 1e3;
  const FEEL = { club: [124, .8, .8], global: [108, .6, .7], clock: [80, .3, .3], tube: [112, .6, .45], cellar: [100, .65, .4], fresh: [104, .5, .5], taste: [98, .6, .55] }, crate = {}, shelf = {}, gone = new Set(), known = new Map(); let live = null, at = 0, soon = 0, CORE = null;
  const nm = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  /* the crate of a station: its six places take turns, so neighbours on the air never come from one shelf */
  function lay(lists) {
    for (const k of LINE) { const P = Object.keys(lists).filter(p => p.startsWith(k + '/')), L = []; const most = Math.max(0, ...P.map(p => lists[p].length)); for (let i = 0; i < most; i++) for (const p of P) { const q = lists[p][i]; if (q) L.push({ id: q.yt, a: q.a, t: q.t, y: q.y, yt: q.yt, dur: q.d, bpm: q.bpm, e: q.e, dn: q.dn, p, from: 'crate' }) } crate[k] = { L, P, all: L.reduce((a, q) => a + q.dur, 0) }; for (const q of L) known.set(nm(q.a) + '|' + nm(q.t), q);
      /* v28: every place has its own air too, the same for all who stand there, laid end to end from the same fixed moment */
      for (const p of P) { const S = lists[p].filter(q => q && q.d).map(q => ({ id: q.yt, a: q.a, t: q.t, y: q.y, yt: q.yt, dur: q.d, bpm: q.bpm, e: q.e, dn: q.dn, p, from: 'crate' })); if (S.length) shelf[p] = { L: S, all: S.reduce((a, q) => a + q.dur, 0) } } }
  }
  function from(k, t) { const c = crate[k] || shelf[k]; let u = t % c.all, i = 0; while (u >= c.L[i].dur) u -= c.L[i++].dur; return [i, t - u] }
  const dig = (k, n = 0) => { const c = crate[k] || shelf[k], [i, s] = from(k, clock()), q = c.L[(i + n) % c.L.length]; return Object.assign({}, q, { started: s }) };
  const core = n => { const q = known.get(nm(n.artist) + '|' + nm(n.title)) || {}; return { id: n.id, a: n.artist, t: n.title, y: n.year, yt: n.yt || q.yt, dur: n.dur || 0, started: n.started, bpm: n.bpm || q.bpm, e: q.e, dn: q.dn, src: n.src, gap: n.gap, p: n.place || q.p, from: 'core' } };
  const station = k => live && clock() - at < 90 ? live.find(s => s.id === k) : null;
  /* 26.12.2026: the curated library without the Mac. air/core.json is written on the Mac (rrradio-src radio/air_export.py) and laid by the clock
     in air/sched.js; it plays where the radio server is silent, before the crate */
  const sched = (k, n = 0) => { if (!CORE || !G.RRSched) return null; const r = n ? G.RRSched.next(CORE, k, n) : G.RRSched.now(CORE, k); if (!r || gone.has(r.id)) return null; const q = known.get(nm(r.a) + '|' + nm(r.t)) || {}; return { id: r.id, a: r.a, t: r.t, y: q.y, yt: r.yt, dur: r.dur, started: r.started, bpm: q.bpm, e: q.e, dn: q.dn, src: 'yt', p: q.p, from: 'core', sch: 1 } };
  async function poll() { try { const r = await fetch(API + '/api/stations', { cache: 'no-store', signal: AbortSignal.timeout ? AbortSignal.timeout(6000) : undefined }).then(r => r.json()); if (r && r.stations) { live = r.stations; at = clock(); const g = live.map(s => s.now && s.now.gap).filter(Boolean).map(g => g.at + g.sec - at).filter(v => v > -8 && v < 30); if (g.length) { clearTimeout(soon); soon = setTimeout(poll, Math.max(1000, Math.min(...g) * 1e3 + 400)) } } } catch (e) { } }
  const A = {
    LINE, API, SLIDE, async start(lists) { /* v28: the longer shelves of more.json go on the air too, so a place does not come round to its first record after eight */ let all = lists; const cf = fetch('../air/core.json', { cache: 'no-cache', signal: AbortSignal.timeout ? AbortSignal.timeout(4000) : undefined }).then(r => r.ok ? r.json() : null).catch(() => null); try { const m = await fetch('../game-air/more.json?v=28', { signal: AbortSignal.timeout ? AbortSignal.timeout(2000) : undefined }).then(r => r.json()); all = Object.fromEntries(Object.keys(lists).map(p => { const seen = new Set(lists[p].map(q => q.yt)); return [p, lists[p].concat((m[p] || []).filter(q => q && q.yt && !seen.has(q.yt)))] })) } catch (e) { } lay(all); CORE = await cf; setInterval(poll, 8000); return poll() },
    now(k) { const s = station(k), n = s && s.now; if (n && !n.none && n.title && !gone.has(n.id) && (!n.dur || (n.gap ? n.gap.at + n.gap.sec + 12 > clock() : n.started + n.dur > clock() - 20))) return core(n); return sched(k) || dig(k) },
    next(k, n) { const s = station(k), c = A.now(k); if (c.sch) return sched(k, n) || dig(k, n); return s && s.next && s.next[n - 1] && c.from === 'core' ? core(s.next[n - 1]) : dig(k, n) },
    feel: (k, n) => ({ bpm: n.bpm || FEEL[k][0], e: n.e == null ? FEEL[k][1] : n.e, dn: n.dn == null ? FEEL[k][2] : n.dn }),
    missing(n) { gone.add(n.id) },
    /* the air of one place: the station's own record when the radio server says it comes from this place, else the place's own shelf */
    at(p) { const k = p.split('/')[0]; if (!shelf[p]) return A.now(k); const n = A.now(k); return n.from === 'core' && n.p === p ? n : dig(p) },
    nextAt(p, n) { return shelf[p] ? dig(p, n) : A.next(p.split('/')[0], n) },
    /* the common air goes along the line, twenty minutes a station, and leaves only when the record is over */
    main() { const t = clock(), j = Math.floor(t / TURN), here = LINE[j % LINE.length], was = LINE[(j + LINE.length - 1) % LINE.length], n = A.now(was); return n.started < j * TURN && n.started + n.dur > t && t - j * TURN < 900 ? was : here },
    places: k => crate[k].P, place: k => { const P = crate[k].P; return P[Math.floor(clock() / SLIDE) % P.length] }
  };
  G.RRAir = A;
})(window);
