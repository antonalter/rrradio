/* mini.js, v37 · 27.12.2026 (Anton: «минимизированный вид ютуб окошка… максимально мало потребляло батарею»).
   1. Battery: every animation of the page goes through requestAnimationFrame. It runs at full speed while the listener is busy with the
      page, at about 30 frames a second after 15 s with no touch, and at about 2 a second in the small window. A hidden page draws nothing
      (browsers stop it themselves). Nothing is polled for this.
   2. The small window: one press (the button by Settings, or Z) leaves only YouTube's own player, at least 200×200 as YouTube wants,
      with the name of the record and Play, Next and Open under it; the city, the tunnel and the effects stop being drawn. YouTube's player
      stays the real one, seen and whole: the music does not go on with the player hidden. On a phone, a browser stops the sound when the
      page is put away; the small window is for keeping it open on the screen (or the browser's own picture in picture, where it offers it). */
(function () {
  'use strict';
  const raf = window.requestAnimationFrame.bind(window), caf = window.cancelAnimationFrame.bind(window), M = new Map();
  let mode = 0, n = 1e7, act = performance.now();
  const GAP = [0, 18, 480];
  window.requestAnimationFrame = cb => { if (!mode) return raf(cb); const id = ++n; M.set(id, setTimeout(() => M.set(id, -raf(t => { M.delete(id); cb(t) })), GAP[mode])); return id };
  window.cancelAnimationFrame = id => { if (M.has(id)) { const v = M.get(id); if (v < 0) caf(-v); else clearTimeout(v); M.delete(id) } else caf(id) };
  let mini = false; const B = () => document.body;
  const set = () => { mode = mini ? 2 : performance.now() - act > 15000 ? 1 : 0 };
  for (const e of ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart']) addEventListener(e, () => { act = performance.now(); if (mode === 1) set() }, { passive: true, capture: true });
  setInterval(set, 5000);
  const st = document.createElement('style'); st.textContent = `
#rrmini{width:40px;height:40px;border-radius:50%;display:grid;place-items:center}#rrmini svg{width:22px;height:22px;fill:currentColor}
body.rrmini>*:not(#player):not(.rrplay):not(#minibar):not(script):not(style){visibility:hidden!important;pointer-events:none!important}
body.rrmini #stage canvas,body.rrmini #lvmap,body.rrmini #air,body.rrmini #cut{display:none!important}
body.rrmini #player,body.rrmini .rrplay{position:fixed!important;left:auto!important;top:auto!important;right:calc(12px + env(safe-area-inset-right))!important;bottom:calc(64px + env(safe-area-inset-bottom))!important;transform:none!important;width:min(300px,calc(100vw - 24px))!important;height:200px!important;visibility:visible!important;opacity:1!important;display:block!important}
#minibar{position:fixed;right:calc(12px + env(safe-area-inset-right));bottom:calc(12px + env(safe-area-inset-bottom));width:min(300px,calc(100vw - 24px));height:44px;display:none;align-items:center;gap:6px;z-index:71;font-size:13px;color:var(--ink,#eee)}
body.rrmini #minibar{display:flex}#minibar span{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#minibar button{height:36px;min-width:36px;padding:0 10px;border-radius:18px;background:#ffffff1a;color:inherit;font:inherit}
body.rrmini{background:#050506}`; document.head.append(st);
  const bar = document.createElement('div'); bar.id = 'minibar'; bar.innerHTML = '<span></span><button data-k="play" aria-label="Play or pause">▶︎❙❙</button><button data-k="next" aria-label="Next">⏭︎</button><button data-k="open">Open</button>';
  const name = () => { const t = document.getElementById('title'), b = document.getElementById('by'); bar.firstChild.textContent = [t && t.textContent, b && b.textContent].filter(Boolean).join(', ') };
  bar.addEventListener('click', e => { const k = e.target.dataset && e.target.dataset.k; if (k === 'open') toggle(false); else if (k === 'play') { const p = document.getElementById('play'); if (p) p.click() } else if (k === 'next') { const x = document.querySelector('footer button[aria-label="Next"]'); if (x) x.click() } setTimeout(name, 600) });
  function toggle(on) { mini = on == null ? !mini : on; B().classList.toggle('rrmini', mini); const b = document.getElementById('rrmini'); if (b) b.setAttribute('aria-pressed', mini); name(); set() }
  addEventListener('keydown', e => { if (e.code === 'KeyZ' && !e.metaKey && !e.ctrlKey && !e.altKey && !/input|textarea/i.test(e.target.tagName)) toggle() });
  addEventListener('DOMContentLoaded', () => {
    document.body.append(bar); setInterval(() => { if (mini) name() }, 4000);
    const g = document.getElementById('gear'); if (!g || /-extension:$/.test(location.protocol)) return;
    const b = document.createElement('button'); b.id = 'rrmini'; b.title = 'Small window: only the YouTube player, saves the battery (Z)'; b.setAttribute('aria-label', 'Small window'); b.setAttribute('aria-pressed', 'false');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3zm2 2v10h14V7zm6 4h6v4h-6z"/></svg>'; b.onclick = () => toggle(); g.after(b) });
  /* keys (Anton, 27 Dec, 02:02): a click on YouTube's screen puts the keyboard inside its frame, and then the page hears no key. The page
     takes the keyboard back a moment after, so the arrows, N, H and Space keep working; YouTube's own buttons still take the click */
  addEventListener('blur', () => setTimeout(() => { const a = document.activeElement; if (a && a.tagName === 'IFRAME' && /youtube/.test(a.src || '')) { a.blur(); const c = document.getElementById('scn'); try { window.focus(); if (c) c.focus({ preventScroll: true }) } catch (e) { } } }, 250));
  window.RRMini = { toggle, get on() { return mini } };
})();
