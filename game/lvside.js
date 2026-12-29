/* lvside.js · 28.12.2026 (v39 test copy). On a wide screen the YouTube window (which must stay on top and uncovered) lay over the
   Player / Ride / City / Lab switch, so the switch could not be pressed. When the two boxes meet, the switch moves to the left edge
   under the station's name; when they part, it goes back to the middle. The player is never moved or covered. */
(function () {
  'use strict';
  const st = document.createElement('style');
  st.textContent = 'body.lvside #lv{left:calc(16px + env(safe-area-inset-left));top:calc(92px + env(safe-area-inset-top));transform:none}';
  document.head.appendChild(st);
  const meet = (a, b) => a.width && b.width && a.left < b.right + 8 && b.left < a.right + 8 && a.top < b.bottom + 8 && b.top < a.bottom + 8;
  setInterval(() => {
    const lv = document.getElementById('lv'), pl = document.getElementById('player'); if (!lv || !pl) return;
    const B = document.body, r = lv.getBoundingClientRect(), top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0;
    const m = { width: r.width, left: innerWidth / 2 - r.width / 2, right: innerWidth / 2 + r.width / 2, top: 58 + top, bottom: 58 + top + r.height };   /* where the switch stands in the middle */
    const p = pl.getBoundingClientRect(), hit = !pl.hidden && getComputedStyle(pl).display !== 'none' && meet(m, p);
    B.classList.toggle('lvside', hit);
  }, 400);
})();
