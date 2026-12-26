/* travel — v28 · 26.12.2026. Three things around the picture, so that the picture itself can be clean:
   1. Where to go: one layer over the city (button Go, key V). Every station with what is on there now, every place of it.
      A place: "Jump" is the short way, the picture goes there at once; "By train" is the long way, through the platform and the tunnel,
      while the record goes on. Either way you stay there. The map of the city is one press further.
   2. Quiet: when nobody touches anything for a few seconds the buttons go to the background, and any move brings them back.
   3. The mirage: when you have stood in one place for a long while and nothing is touched, the city shows itself, one station after another,
      with what plays there now. Any move or key and it is gone, at once. It never lies on the YouTube player.
   Needs cruise.js (window.CRUISE), air.js (RRAir), rrgrow.js (RRGrow). */
(() => {
  'use strict';
  const $ = s => document.querySelector(s), el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e };
  const ORDER = ['fresh', 'tube', 'global', 'club', 'clock', 'cellar', 'taste'], QUIET = 6000, MIRAGE = (+(location.hash.match(/mirage=(\d+)/) || [])[1] * 1e3) || 4 * 60e3, name = id => (typeof RRGrow !== 'undefined' && RRGrow.place(id) || {}).name || id;
  const C = () => window.CRUISE, A = () => window.RRAir, col = k => getComputedStyle(document.documentElement).getPropertyValue('--' + k).trim() || '#999';
  const started = () => !!$('#door.gone');

  /* ---------- 1. where to go ---------- */
  const lay = el('section', 'travel'); lay.id = 'travel'; lay.hidden = true; lay.setAttribute('aria-label', 'Where to go'); document.body.append(lay);
  let how = 'jump'; try { how = localStorage.getItem('rr-live-way') || 'jump' } catch (e) { }
  function draw() {
    const c = C(), a = A(); if (!c || !a) return; lay.textContent = ''; const top = el('div', 'ttop'); top.append(el('h2', '', 'Where to go'));
    const w = el('div', 'how'); for (const [k, t] of [['jump', 'Jump there'], ['train', 'By train']]) { const b = el('button', how === k ? 'on' : '', t); b.setAttribute('aria-pressed', how === k); b.onclick = () => { how = k; try { localStorage.setItem('rr-live-way', k) } catch (e) { } draw() }; w.append(b) }
    const m = el('button', 'map', 'City map'); m.onclick = () => { shut(); window.RRAtlas && RRAtlas.open() }; const x = el('button', 'x', '×'); x.setAttribute('aria-label', 'Close'); x.onclick = shut; top.append(w, m, x); lay.append(top);
    lay.append(el('p', 'tnote', how === 'jump' ? 'The short way: the picture goes there at once, and you stay.' : 'The long way: down to the platform, through the tunnel, and in. The record goes on. You stay where you arrive.'));
    const g = el('div', 'tgrid'); for (const k of ORDER) { let P; try { P = a.places(k) } catch (e) { P = null } if (!P || !P.length) continue; const s = el('div', 'tst'); s.style.setProperty('--c', col(k)); const n = a.now(k); const h = el('button', 'thead' + (c.ch === k ? ' here' : '')); h.append(el('b', '', c.names[k] || k), el('small', '', n ? `${n.a} · ${n.t}` : '')); h.onclick = () => go(a.place(k)); s.append(h);
      for (const p of P) { const r = a.at ? a.at(p) : null, b = el('button', 'tpl' + (c.micro === p ? ' here' : '')); b.append(el('span', '', name(p)), el('small', '', r ? r.a : '')); b.onclick = () => go(p); s.append(b) } g.append(s) }
    lay.append(g);
  }
  function go(id) { shut(); const c = C(); if (c) c.go(id, how === 'train') }
  function open() { if (!started()) return; const pc = document.querySelector('#place:not([hidden]) .x'); if (pc) pc.click(); draw(); document.body.classList.add('going'); lay.hidden = false; requestAnimationFrame(() => lay.classList.add('on')); const b = $('#places'); if (b) b.setAttribute('aria-expanded', 'true') }
  function shut() { document.body.classList.remove('going'); lay.classList.remove('on'); lay.hidden = true; const b = $('#places'); if (b) b.setAttribute('aria-expanded', 'false') }
  window.RRTravel = { open, shut, get on() { return !lay.hidden } };
  /* the Map button now opens this layer; the map itself is inside it (and on C) */
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('#places')) { e.stopPropagation(); e.preventDefault(); lay.hidden ? open() : shut() } }, true);
  addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.code === 'KeyV' && !e.repeat && started()) { e.preventDefault(); lay.hidden ? open() : shut() } else if (e.code === 'Escape' && !lay.hidden) shut() }, true);
  setInterval(() => { if (!lay.hidden && Date.now() - last > 4000) { const y = lay.scrollTop; draw(); lay.scrollTop = y } }, 15000);

  /* ---------- 2. quiet and 3. the mirage ---------- */
  let last = Date.now(), mir = null, slides = 0, shown = 0; const B = document.body;
  const quietOk = () => !document.getElementById('hello') && started() && $('#info') && $('#info').hidden && lay.hidden && !(window.RRAtlas && RRAtlas.on) && !($('#place') && !$('#place').hidden);
  function wake() { last = Date.now(); if (B.classList.contains('quiet')) B.classList.remove('quiet'); if (mir) gone() }
  for (const ev of ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, wake, { passive: true, capture: true });
  const veil = el('div', 'mirage'); veil.id = 'mirage'; veil.hidden = true; veil.setAttribute('aria-hidden', 'true'); const pic = el('div', 'mpic'), cap = el('p', 'mcap'); veil.append(pic, cap); document.body.append(veil);
  function slide() { const a = A(), c = C(); if (!a || !c) return;
    /* v35 (Anton, 26.12): the cover of the record playing now, over the whole screen, is the picture of stillness: every other slide is it,
       and after six slides it stays. A dark veil at the foot keeps the words over it readable */
    shown++; const r = c.rec; if (r && r.yt && (shown % 2 === 1 || shown > 6)) { if (shown > 7 && veil.classList.contains('mine') && veil.dataset.yt === r.yt) return; veil.classList.add('mine'); veil.dataset.yt = r.yt; pic.style.backgroundImage = `url("https://i.ytimg.com/vi/${r.yt}/hq720.jpg"), url("https://i.ytimg.com/vi/${r.yt}/hqdefault.jpg")`; pic.style.setProperty('--c', col(c.ch)); cap.textContent = ''; cap.append(el('small', '', 'Now playing'), el('b', '', r.t || ''), el('span', '', [r.a, c.names[c.ch]].filter(Boolean).join(' · '))); veil.classList.remove('turn'); void veil.offsetWidth; veil.classList.add('turn'); return } veil.classList.remove('mine'); const K = ORDER.filter(k => k !== c.ch && (() => { try { return a.places(k).length } catch (e) { return 0 } })()); if (!K.length) return; const k = K[slides++ % K.length], p = a.place(k), n = a.now(k);
    pic.style.backgroundImage = n && n.yt ? `url("https://i.ytimg.com/vi/${n.yt}/hq720.jpg")` : 'none'; pic.style.setProperty('--c', col(k)); cap.textContent = ''; cap.append(el('small', '', 'Now there'), el('b', '', `${name(p)}, ${c.names[k] || k}`), el('span', '', n ? `${n.a} · ${n.t}` : '')); veil.classList.remove('turn'); void veil.offsetWidth; veil.classList.add('turn') }
  function show() { shown = 0; veil.hidden = false; slides = Math.floor(Math.random() * 7); slide(); requestAnimationFrame(() => veil.classList.add('on')); mir = setInterval(slide, 9000) }
  function gone() { clearInterval(mir); mir = null; veil.classList.remove('on'); setTimeout(() => { if (!mir) veil.hidden = true }, 350) }
  setInterval(() => { const idle = Date.now() - last; if (idle > QUIET && quietOk()) B.classList.add('quiet'); if (!mir && idle > MIRAGE && quietOk() && !calm()) show() }, 1000);
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
})();

(function () { const st = document.createElement('style'); st.textContent = `#mirage::after{content:"";position:absolute;left:0;right:0;bottom:0;height:58%;background:linear-gradient(#0000,#000000a6 45%,#000000e0);pointer-events:none}
#mirage.mine .mpic{filter:none;opacity:1}#mirage.mine.turn .mpic{animation:mine 2.4s ease-out both}@keyframes mine{from{opacity:0;transform:scale(1.03)}}
#mirage .mcap{max-width:min(860px,calc(100vw - 48px));gap:6px;bottom:calc(36px + env(safe-area-inset-bottom))}
#mirage .mcap small{font:400 12px/1.2 'Martian Mono',ui-monospace,Menlo,monospace;letter-spacing:.14em;text-transform:uppercase;opacity:.95;color:color-mix(in srgb,var(--ring,#eab54e) 70%,#fff)}
#mirage .mcap b{font:680 clamp(30px,5.6vw,76px)/.98 'Roboto Flex',Geologica,sans-serif;font-stretch:140%;letter-spacing:-.035em;text-wrap:balance}
#mirage .mcap span{font:300 clamp(15px,1.6vw,19px)/1.3 Geologica,system-ui,sans-serif;opacity:.95}
/* the interface melts: it goes soft and sinks before it is gone, and comes back sharp at once */
body.quiet footer,body.quiet header,body.quiet #tools,body.quiet #line,body.quiet #lv{filter:blur(6px)}footer,header,#tools,#line,#lv{transition:opacity .45s,transform .45s,filter .3s}
body.quiet footer,body.quiet header,body.quiet #tools,body.quiet #line,body.quiet #lv{transition:opacity 1.8s ease,transform 1.8s ease,filter 1.4s ease}
@media(prefers-reduced-motion:reduce){body.quiet footer,body.quiet header,body.quiet #tools,body.quiet #line,body.quiet #lv{filter:none;transform:none}}
@media(prefers-reduced-motion:reduce){#mirage.mine.turn .mpic{animation:none}}`; document.head.append(st) })();
