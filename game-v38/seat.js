/* seat.js, v38 · 28.12.2026. On a phone the cards share the picture with YouTube's screen. Nothing of ours may lie over the screen, and what lies
   under it cannot be read or pressed. So a card takes the free side: beside the screen where there is room for it, else below it, else it waits
   until the screen is small again. Computers keep their places; only the first steps and the place card no longer come at the same time */
(function () {
  'use strict';
  const $ = q => document.querySelector(q), css = document.createElement('style'); css.textContent = `
body:has(#hello>*) #place{display:none!important}#rrvisb{bottom:calc(var(--foot,220px) + 12px)}
html.atlas #rrvisb{display:none!important}body.quiet:not(.rrvis) #rrvisb{opacity:0;pointer-events:none;transition:opacity 1.6s}#rrvisb{transition:opacity .35s}
#lvsheet .links{display:flex;flex-wrap:wrap;gap:4px 14px}
.unseated{opacity:0!important;pointer-events:none!important}
@media(min-width:700px) and (max-width:1400px){#tools{gap:4px!important}#tools button{width:38px!important;height:38px!important;min-width:0!important;min-height:0!important;padding:0!important}}
@media(max-width:559px){body:has(#hello>*) #rrvisb,body:has(#place.on) #rrvisb{display:none!important}#rrvisb{bottom:auto}
#tools{gap:4px!important}#tools button{width:36px!important;height:36px!important;min-width:0!important;min-height:0!important;padding:0!important}
body.lv3 header p{position:fixed;left:72px;top:calc(56px + env(safe-area-inset-top));max-width:none;width:calc(100vw - 88px);display:flex;align-items:center;gap:8px}body.lv3 header p #where{flex:0 1 auto;min-width:0}body.lv3 header p #mood{flex:1 1 0;min-width:0}body.lv3 header p #stay{flex:none;margin:0;min-height:32px}}`;
  document.head.append(css); let was = '';
  const free = () => { const W = innerWidth, H = innerHeight, f = $('footer'), foot = f && !f.hidden ? f.getBoundingClientRect().top : H, lv = $('#lv'), l = lv && lv.getBoundingClientRect(), top = Math.max(100, l && l.height ? l.bottom + 6 : 0), p = $('#player'), b = p && !p.hidden && getComputedStyle(p).visibility !== 'hidden' && p.getBoundingClientRect();
    if (!b || !b.width) return [12, top, W - 24, foot - top - 8]; const left = b.left - 22; if (left >= 236) return [12, top, left, foot - top - 8]; const ad = $('#ad'), a = ad && !ad.hidden && ad.getBoundingClientRect(), y = Math.max(b.bottom, a && a.height ? a.bottom : 0, top) + 10; return [12, y, W - 24, foot - y - 8] };
  setInterval(() => {
    const narrow = innerWidth < 560, L = [$('#hello'), $('#place')].filter(e => e && !e.hidden && (e.id === 'hello' || document.body.classList.contains('lv3'))); if (!narrow) { if (was) { for (const e of [$('#hello'), $('#place')]) if (e) { e.classList.remove('unseated'); for (const k of ['left', 'top', 'width', 'max-height', 'transform', 'overflow']) e.style.removeProperty(k) } was = '' } return }
    if (!L.length) return; let [x, y, w, h] = free().map(v => Math.round(v / 6) * 6); for (const e of L) { e.classList.toggle('unseated', h < 120); if (h < 120) continue; const S = { left: x + 'px', top: y + 'px', width: w + 'px', 'max-height': h + 'px', overflow: 'auto' }; if (e.id === 'hello') S.transform = 'none'; const key = JSON.stringify(S); if (e.dataset.seat === key) continue; e.dataset.seat = key; for (const k in S) e.style.setProperty(k, S[k]) } was = 'x';
  }, 250);
})();
