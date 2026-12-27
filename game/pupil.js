/* pupil.js, v37 · 27.12.2026 (Anton: «позволь тоннелю увидеть тебя. пустота тоннеля — зрачок нашего музыкального агрегата… когда он видит,
   что ты наткнулся на музыкальную сенсацию, он немного расширяется… бесконечные глубины поиска внутри Депо, смотрящая в тебя глубина Войд»).
   The hole in the middle of the record is the tunnel's pupil. It widens a little, slowly, when something hits you: a heart, Focus,
   "I know this", or a record you let run past two minutes; and it settles back. In Void it stays a little wider: the depth looks back.
   Nothing is seen or recorded: it reacts only to the buttons you press in this page. body --pupil goes 0…1. */
(function () {
  'use strict';
  const B = document.body, calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let v = 0, goal = 0, until = 0, rec = '', since = 0, long = false;
  const open = (k, ms) => { goal = Math.max(goal, k); until = performance.now() + ms };
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#keep,#focus,#know'); if (b) open(b.id === 'keep' ? 1 : .7, 9000) }, true);
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || /input|textarea/i.test(e.target.tagName)) return; if (e.code === 'KeyL') open(1, 9000); else if (e.code === 'KeyF') open(.7, 9000) }, true);
  const st = document.createElement('style'); st.textContent = 'body.lv1 #sleeve::after{width:calc(7% * (1 + .9 * var(--pupil,0)))!important;height:calc(7% * (1 + .9 * var(--pupil,0)))!important;box-shadow:0 0 0 1px #ffffff30,0 0 calc(18px * var(--pupil,0)) calc(4px * var(--pupil,0)) #000c!important}'; document.head.append(st);
  setInterval(() => { const C = window.CRUISE, P = window.RRPlay, r = C && C.rec, id = r ? r.id || r.yt || r.t : '';
    if (id !== rec) { rec = id; since = performance.now(); long = false }
    if (!long && C && C.on && performance.now() - since > 120e3) { long = true; open(.55, 7000) }
    const deep = C && C.deep === 3 ? .25 : 0, now = performance.now(); if (now > until) goal = 0; const g = Math.max(goal, deep);
    v += (g - v) * (calm ? 1 : .06); B.style.setProperty('--pupil', v.toFixed(3)) }, 100);
  window.RRPupil = { get v() { return v }, open };
})();
