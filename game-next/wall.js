/* wall.js, v36 · 26.12.2026 (Anton: the covers on the tunnel wall do nothing). The covers of the coming records on the wall of the
   tunnel are the queue again: a tap on one plays it now (the same as pressing it in the strip below), a swipe along them on a phone moves
   through the queue (left: next, right: back). A drag that starts elsewhere still turns the camera. The record playing now may hang on
   the wall too, in the same perspective (RRWallFirst); it is off when the YouTube screen stands in the scene, so it is never twice. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), cv = $('#scn'); if (!cv) return;
  window.RRWallFirst = !/nofirst/.test(location.hash);
  const G = () => window.CRUISE && window.CRUISE.G;
  const at = e => { const g = G(), r = cv.getBoundingClientRect(); if (!g || !g.hits || !g.hits.length) return null; const kx = cv.width / r.width, ky = cv.height / r.height, x = (e.clientX - r.left) * kx, y = (e.clientY - r.top) * ky, pad = 6 * kx;
    return g.hits.find(h => x >= h.x - pad && x <= h.x + h.w + pad && y >= h.y - pad && y <= h.y + h.h + pad) || null };
  const press = j => { if (j <= 0) return; const b = [...document.querySelectorAll('#strip button')][j - 1]; if (b) b.click() };
  let down = null;
  cv.addEventListener('pointerdown', e => { const h = at(e); down = h ? { h, x: e.clientX, y: e.clientY, t: performance.now() } : null }, true);
  cv.addEventListener('pointerup', e => { if (!down) return; const d = down; down = null; const dx = e.clientX - d.x, dy = e.clientY - d.y, far = Math.hypot(dx, dy);
    if (far < 10 && performance.now() - d.t < 500) { e.stopPropagation(); press(d.h.j); return }
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) { e.stopPropagation(); (dx < 0 ? $('#next') : $('#prev')).click() } }, true);
  cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') cv.style.cursor = at(e) && at(e).j > 0 ? 'pointer' : '' });
})();
