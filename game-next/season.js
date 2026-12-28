/* rrradio game · season of the station voice, "Platform Zero" (28.12.2026, second try). Test copy only.
   Every 25 minutes, and on the first ride to a station, a notice of the line: three rings (the logo), a plain announcement that means
   a second thing, and under it, backwards, a whisper of the other side. The old voices and the ride's effects (doors, steps, passing words)
   are not used here; a single low ring of the station is the only sound of the ride. Files: season/<station>-<0..2|arrive>.mp3,
   rrr.mp3 (For you), ring-<station>.mp3; made from numbers and a built-in speech engine by season/make.py. #season=off plays the old voices. */
(() => {
  const ID = window.RRIdent; if (!ID || /season=off/.test(location.hash)) return;
  const BASE = '../game-next/season/', V = '?v=2', ST = ['fresh', 'tube', 'global', 'club', 'clock', 'cellar', 'taste'];
  const old = { hush: ID.hush, unlock: ID.unlock }, been = new Set(); let el = null, ring = null, run = 0;
  const level = () => ID.level, vol = () => Math.max(0, Math.min(1, (ID.volume == null ? 1 : ID.volume) * (level() || 0)));
  const st = ch => ST.includes(ch) ? ch : null;
  function audio() { if (!el) { el = new Audio(); el.preload = 'auto'; ring = new Audio(); ring.preload = 'auto' } return el }
  function sound(file, me) {                       /* resolves with the seconds played, 0 if cut or failed */
    const a = audio(); a.pause(); a.src = BASE + file + '.mp3' + V; a.currentTime = 0; a.volume = vol();
    return new Promise(ok => { let done = false; const end = v => { if (done) return; done = true; clearTimeout(cap); a.onended = a.onerror = null; ok(me === run ? v : 0) };
      const cap = setTimeout(() => { a.pause(); end(0) }, 16000); a.onended = () => end(a.duration || 1); a.onerror = () => end(0); a.play().catch(() => end(0)) });
  }
  ID.unlock = function () { try { old.unlock.apply(ID, arguments) } catch (e) { } const a = audio(); if (!a.dataset.ok) { a.dataset.ok = 1; a.src = BASE + 'ring-fresh.mp3' + V; a.volume = 0; a.play().then(() => a.pause()).catch(() => { }) } };
  ID.hush = function () { run++; if (el) el.pause(); try { return old.hush.apply(ID, arguments) } catch (e) { } };
  ID.been = ch => been.has(ch);
  ID.play = async (ch, slot) => { if (!level()) return 0; const me = ++run, s = st(ch), n = ((slot * 7 + (s ? s.length : 0)) % 3 + 3) % 3; return sound(s ? s + '-' + n : 'rrr', me) };
  ID.arrive = async ch => { if (!level() || been.has(ch)) return 0; been.add(ch); const me = ++run, s = st(ch); return sound(s ? s + '-arrive' : 'rrr', me) };
  ID.warm = () => { };
  /* the ride: only the ring of the station, when the doors open */
  ID.move = k => { if (!level() || !ID.moves || k !== 'arrive') return; const L = window.RRLook, s = st(L && (L.camOf || L.place || '').split('/')[0]); if (!s) return; audio(); ring.src = BASE + 'ring-' + s + '.mp3' + V; ring.volume = vol() * .8; ring.play().catch(() => { }) };
  for (const k of ['step', 'pass', 'who']) ID[k] = () => Promise.resolve(false);
  if (ID.crowd) ID.crowd(null, 0); ID.crowd = () => { }; if (ID.ride) { ID.ride(null); ID.ride = () => { } }
  window.RRSeason = { name: 'Platform Zero', play: (s, n) => sound(s === 'rrr' ? 'rrr' : s + '-' + n, ++run) };
})();
