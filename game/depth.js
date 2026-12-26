/* depth.js (v32, Anton 26.12, 23:31): the four depths (Core, Orbit, Drift, Void) fold into one button that shows the depth you are on;
   a press slides the four out above it, a press on one picks it and folds them back. Saves room on small screens. Loaded after cruise.js */
(function () {
  'use strict';
  const D = document.querySelector('#deep'); if (!D) return;
  const st = document.createElement('style'); st.textContent = `
#deep.fold{position:relative;flex:none;min-width:0}
#modes>#deep.fold{display:flex;padding:0;background:none;margin-right:2px}#modes>#deep.fold>button.cur{min-height:38px;padding:0 10px;border-radius:19px;background:#ffffff10}#modes>#deep.fold.open>button:not(.cur){left:0;min-width:120px}
#deep.fold>button{display:none}
#deep.fold>button.cur{display:flex;flex:none}
#deep.fold>button.cur::after{content:"";width:0;height:0;margin-left:7px;border:4px solid transparent;border-bottom:5px solid currentColor;border-top:0;opacity:.7;transition:transform .2s}
#deep.fold.open>button.cur::after{transform:rotate(180deg)}
#deep.fold.open>button:not(.cur){display:flex;position:absolute;left:0;min-width:100%;bottom:calc(100% + 6px + var(--i) * 46px);height:40px;background:#0b0b0df2;box-shadow:0 0 0 1px #ffffff26,0 10px 28px #000a;animation:deepup .22s cubic-bezier(.2,.8,.2,1) both;animation-delay:calc(var(--i) * 30ms)}
#deep.fold.open>button:not(.cur):hover{background:#222226}
@keyframes deepup{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
body.quiet #deep.fold.open{opacity:1!important;pointer-events:auto!important}`;
  document.head.append(st);
  D.classList.add('fold'); let open = false, last = 0;
  /* on a phone the folded button stands in the row of Live, For you and Go, so the depths take no row of their own */
  const home = { p: D.parentNode, n: D.nextSibling }, mq = matchMedia('(max-width:699px)');
  const put = () => { const m = document.querySelector('#modes'); if (mq.matches && m) { if (D.parentNode !== m) m.prepend(D) } else if (D.parentNode !== home.p) home.p.insertBefore(D, home.n && home.n.parentNode === home.p ? home.n : null) };
  put(); mq.addEventListener ? mq.addEventListener('change', put) : mq.addListener(put);
  try { last = Math.max(0, Math.min(3, +localStorage.getItem('rr-depth-shown') || 0)) } catch (e) { }
  const B = () => [...D.querySelectorAll('button[data-d]')];
  function draw() {
    const bs = B(); if (!bs.length) return; const on = bs.find(b => b.getAttribute('aria-pressed') === 'true'), cur = on || bs[last] || bs[0];
    if (on) last = +on.dataset.d; let i = 0; for (const b of bs) { b.classList.toggle('cur', b === cur); if (b !== cur) b.style.setProperty('--i', i++) }
    D.classList.toggle('open', open); D.setAttribute('aria-expanded', open); cur.setAttribute('aria-haspopup', 'true'); cur.setAttribute('aria-expanded', open)
  }
  const set = o => { open = o; draw() };
  /* the first press opens; it is taken before the game hears it, so it picks nothing */
  addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#deep button[data-d]');
    if (!b) { if (open && !(e.target.closest && e.target.closest('#deep'))) set(false); return }
    if (!open) { e.preventDefault(); e.stopImmediatePropagation(); set(true); return }
    last = +b.dataset.d; try { localStorage.setItem('rr-depth-shown', String(last)) } catch (x) { } setTimeout(() => set(false), 0)
  }, true);
  addEventListener('keydown', e => { if (open && e.key === 'Escape') { e.stopImmediatePropagation(); set(false) } }, true);
  new MutationObserver(draw).observe(D, { subtree: true, attributes: true, attributeFilter: ['aria-pressed'], childList: true });
  new MutationObserver(() => { if (open && document.body.classList.contains('quiet') && !D.matches(':hover')) set(false) }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
  draw();
})();
