/* rrradio air schedule: the curated library on the air without the Mac.
   The Mac writes air/core.json (radio/air_export.py in rrradio-src): every station, every part of the day, one list of
   records in a fixed order, each with its YouTube video. Here the lists are laid end to end from one fixed moment, so
   everyone who opens the page at the same second hears the same second of the same record. No server is asked.
     RRSched.now(core, station, t)    -> { id, a, t, yt, dur, started, part } or null
     RRSched.next(core, station, n, t) -> the n-th record after the one on now
   The same file runs in the browser (window.RRSched) and in the Telegram Worker (import). Keep the two copies equal. */
(function (make) { const S = make(); if (typeof module === 'object' && module && module.exports) module.exports = S; globalThis.RRSched = S })(function () {
  'use strict';
  const HOLD = 900;   /* a record that began in the part before may finish within the first 15 minutes of the next one */
  const hour = (tz, t) => { try { return +new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(new Date(t * 1e3)) % 24 } catch (e) { return new Date(t * 1e3).getUTCHours() } };
  function partAt(core, t) {
    const h = hour(core.tz || 'UTC', t), P = core.parts || {};
    for (const k in P) { const [a, b] = P[k]; if (a < b ? a <= h && h < b : h >= a || h < b) return k }
    return Object.keys(P)[0] || 'all';
  }
  /* when the current part began: walk back hour by hour (parts start on the hour) */
  function partStart(core, t) { const p = partAt(core, t); let s = Math.floor(t / 3600) * 3600; for (let i = 0; i < 24 && partAt(core, s - 1) === p; i++) s -= 3600; return s }
  const list = (core, k, p) => { const st = core.stations && core.stations[k]; if (!st) return null; const L = st[p] || st.all; return L && L.length ? L : null };
  const total = (core, L) => L.reduce((s, i) => s + (core.tracks[i][3] || 0), 0);
  function at(core, L, t, n) {
    const all = L._all || (L._all = total(core, L)); if (!all) return null;
    const e = t - (core.epoch || 0); let u = ((e % all) + all) % all, i = 0;
    while (u >= core.tracks[L[i]][3]) u -= core.tracks[L[i++]][3];
    let s = t - u; for (let j = 0; j < (n || 0); j++) { s += core.tracks[L[i]][3]; i = (i + 1) % L.length }
    const q = core.tracks[L[i]]; return { id: 'yt' + q[2], a: q[0], t: q[1], yt: q[2], dur: q[3], started: s };
  }
  function now(core, k, t) {
    if (!core || !core.tracks) return null; t = t == null ? Date.now() / 1e3 : t;
    const p = partAt(core, t), L = list(core, k, p); if (!L) return null;
    const b = partStart(core, t);
    if (t - b < HOLD) { const pp = partAt(core, b - 1), LP = pp !== p && list(core, k, pp); if (LP) { const r = at(core, LP, b - 1); if (r && r.started + r.dur > t) return Object.assign(r, { part: pp }) } }
    return Object.assign(at(core, L, t), { part: p });
  }
  function next(core, k, n, t) {
    t = t == null ? Date.now() / 1e3 : t; const c = now(core, k, t); if (!c) return null;
    const L = list(core, k, partAt(core, c.started)); let r = at(core, L, c.started + .5, n);
    return r && Object.assign(r, { part: c.part });
  }
  return { now, next, partAt };
});
