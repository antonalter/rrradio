/* hand.js — v30 stage 3. Small things of the hand on every level: a swipe up on the bottom of the page opens About this record
   (the same as the small i in the controls); a swipe down closes it again. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s); let o = null;
  addEventListener('pointerdown', e => { const f = e.target.closest && e.target.closest('footer'); if (!f || e.target.closest('button,input,[role=slider],#strip,#deep,nav')) { o = null; return } o = { x: e.clientX, y: e.clientY, t: performance.now() } }, true);
  addEventListener('pointerup', e => { if (!o) return; const dx = e.clientX - o.x, dy = e.clientY - o.y, quick = performance.now() - o.t < 700; o = null; if (!quick || Math.abs(dx) > 70) return;
    const b = $('#about'), open = b && b.getAttribute('aria-expanded') === 'true'; if (b && dy < -48 && !open) b.click(); else if (b && dy > 48 && open) b.click() }, true);
})();
