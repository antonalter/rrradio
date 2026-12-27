/* atlas.js — the whole city on one map, v20 · 25.12.2026. The map itself is the app's (rrmetro.js, rrcity.js, rrgrow.js), nothing there is changed.
   Fingers: drag, two fingers, tap and you ride. Mouse: drag, wheel, click. Keys: arrows, + and −, 0, 1 to 7, Tab and Enter, C or Esc closes.
   The 36 places of the free ride are open, the other 113 say what they are and lead to the ticket. It never lies on the YouTube screen:
   beside it where there is width, under it on a phone. */
(function () {
  'use strict';
  const $ = q => document.querySelector(q), P = RRMetro.prototype, el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e };
  let m = null, box = null, lists = {}; const HUB = RRGrow.HUB, home = id => id.split('/')[0], own = () => { try { return !!JSON.parse(localStorage.getItem('rr-feed-okey') || '""') } catch (e) { return false } };
  P.shut = function (id) { return id.includes('/') ? !lists[id] : id === HUB && !Object.keys(lists).some(k => k.startsWith(HUB + '/')) };   /* Deepot: its six open places are open on the free ride too */
  const card = P.panel; P.panel = function (keep) { card.call(this, keep); const id = this.sel, c = this.card, L = lists[id], q = [...c.querySelectorAll('p')]; for (const p of q) if (/^The small stations open/.test(p.textContent)) p.textContent = 'Bright places are open on the free ride. The others open with a City Pass.'; c.querySelectorAll('[data-a=offer]').forEach(b => b.textContent = 'Open with a City Pass');
    if (L) { const a = el('p', 'q', 'Playing here: ' + [...new Set(L.map(t => t.a))].slice(0, 6).join(', ') + '.'), t = c.querySelector('.go, .chips'); t.parentNode.insertBefore(a, t) } };
  const grown = () => { const day = (Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5, g = RRGrow.grow([], day); let been = {}; try { been = JSON.parse(localStorage.getItem('rr-live-ticket')).at || {} } catch (e) { }
    for (const id in lists) { const p = RRGrow.place(id), k = home(id); if (p && g.stops[k] && !g.stops[k].some(s => s.id === id)) g.stops[k].push({ id, parent: k, name: p.name, idea: p.idea, tags: p.tags || [], heat: .2 + Math.min(2, (been[id] || 0) / 4), kept: 0, artists: [], opened: null }) } return g };
  /* where there is room for it: the largest free part beside or under the screen */
  const fit = () => { if (!box) return; const W = innerWidth, H = innerHeight, b = $('#player').getBoundingClientRect(), r = !b.width || $('#player').hidden ? [0, 0, W, H] : [[0, 0, b.left - 14, H], [b.right + 14, 0, W, H], [0, b.bottom + 14, W, H], [0, 0, W, b.top - 14]].sort((x, y) => { const v = q => Math.min(q[2] - q[0], 900) * Math.min(q[3] - q[1], 900) * (Math.min(q[2] - q[0], q[3] - q[1]) < 260 ? .3 : 1); return v(y) - v(x) })[0]; const k = r.map(v => Math.round(v)).join(); if (k === box.dataset.r) return; box.dataset.r = k; Object.assign(box.style, { left: r[0] + 'px', top: r[1] + 'px', width: r[2] - r[0] + 'px', height: r[3] - r[1] + 'px' }) };
  let tick = 0;
  function close() { if (!m) return; m.destroy(); m = null; box.remove(); box = null; clearInterval(tick); $('#places').setAttribute('aria-expanded', 'false'); document.documentElement.classList.remove('atlas') }
  function open(id) {
    if (m) return close(); const C = window.CRUISE; C.shut(); lists = C.lists; const at = C.micro, been = RRTicket.m.been.length; box = el('section', 'atlas'); box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Map of the city');
    const h = el('header'), t = el('div'), ls = el('button', '', 'List'), x = el('button', 'x', '×'), mh = el('div', 'mh'); t.append(el('b', '', 'The city'), el('small', '', `${Object.keys(lists).filter(k => k.includes('/')).length} of 149 places open, ${been} of 7 stamped`)); x.setAttribute('aria-label', 'Close the map'); x.onclick = close; ls.onclick = () => { close(); C.sheet(true) }; h.append(t, ls, x); box.append(h, mh); document.body.append(box); document.documentElement.classList.add('atlas'); fit(); tick = setInterval(fit, 200);
    m = new RRMetro(mh, { at, full: false, hubKey: true, onArrive: id => { close(); C.visit(id.includes('/') ? id : C.place(id), true) }, onLeave: close, onOffer: () => { close(); C.ticket() } }); m.set({ map: grown(), at, now: C.now }); if (id) m.focus(id); $('#places').setAttribute('aria-expanded', 'true')
  }
  /* the keys, before the page gets them */
  const zoom = k => { const c = m.cam; m.held = true; m.fly = null; m.cam = Object.assign({}, c, { s: Math.max(.16, Math.min(4, c.s * k)) }); m.place() }, pan = (x, y) => { const c = m.cam, d = 70 / c.s, a = Math.cos(c.a), s = Math.sin(c.a); m.held = true; m.fly = null; m.cam = Object.assign({}, c, { x: c.x + (x * a + y * s) * d, y: c.y + (-x * s + y * a) * d }); m.keep(); m.place() };
  const KEY = { ArrowLeft: () => pan(-1, 0), ArrowRight: () => pan(1, 0), ArrowUp: () => pan(0, -1), ArrowDown: () => pan(0, 1), Equal: () => zoom(1.25), NumpadAdd: () => zoom(1.25), Minus: () => zoom(.8), NumpadSubtract: () => zoom(.8), Digit0: () => m.focus(null), Escape: () => m.sel ? m.focus(null) : close(), KeyC: close };
  addEventListener('keydown', e => {
    if (!m || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code, d = /^Digit([1-7])$/.exec(c); if (c === 'Tab') return;
    if (d) { e.preventDefault(); e.stopImmediatePropagation(); return m.focus([...document.querySelectorAll('#line button')].map(b => b.dataset.k)[d[1] - 1]) }
    if (c === 'Enter' && !(e.target.closest && e.target.closest('.atlas button, .atlas .nd')) && m.sel) { e.preventDefault(); e.stopImmediatePropagation(); return m.shut(m.sel) ? m.offer(m.sel) : m.sel === m.at ? close() : m.go(m.sel) }
    if (KEY[c]) { e.preventDefault(); e.stopImmediatePropagation(); KEY[c]() }
  }, true);
  window.RRAtlas = { open, close, get on() { return !!m }, get m() { return m } };
})();
