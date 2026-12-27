/* duty — the shop at Arrivals, inside the ride: real records on a shelf round you, standing in the room itself (they keep their place when
   you look round or walk). Press a sleeve and it is in your hand: whose record it is, where the artist or the label sells it, and the record
   itself to hear. Nothing is sold here. Stock and rules: app/duty.json and app/rrduty.js; the covers come from the Cover Art Archive */
(() => {
  'use strict';
  const HERE = 'fresh/dutyfree', PX = 200, SIZE = 1.1, ARC = { x: 0, z: 4, r: 5.4, step: .25 }, NAME = { fresh: 'Just landed', tube: 'From Lakefield', global: 'From Global Groove', club: 'From Union Sq', clock: 'From State Library', cellar: 'From Haunted Powerhouse', taste: 'From Deepot' }, SHELF = Object.keys(NAME);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e };
  const box = el('div'); box.id = 'shelf'; document.querySelector('#doors').before(box); const more = el('button'); more.id = 'more'; more.onclick = () => next(); document.querySelector('#ad').after(more);
  let stock = null, at = 0, items = [], shown = false, held = null;
  function sleeve(it, size) {   /* a printed sleeve; the real cover is laid over it when it comes */
    const s = el('span', 'slv'); s.style.setProperty('--c', RRColor.level({ club: 0, global: 1, clock: 1, tube: 2, cellar: 2 }[it.p.split('/')[0]] ?? 3)); s.append(el('b', '', it.n || it.t), el('i', '', it.a));
    const i = new Image(); i.alt = ''; i.decoding = 'async'; i.onload = () => i.classList.add('on'); i.onerror = () => i.remove(); i.src = `https://coverartarchive.org/release-group/${encodeURIComponent(it.rg)}/front-${size}`; s.append(i); return s;
  }
  function fill() {
    box.textContent = ''; items = []; const k = SHELF[at], L = stock.filter(x => x.p.split('/')[0] === k).slice(0, 18), n = Math.ceil(L.length / 2);
    const put = (e, a, y, w, h) => { e.style.width = w * PX + 'px'; e.style.height = h * PX + 'px'; e.style.margin = `${-h * PX / 2}px 0 0 ${-w * PX / 2}px`; box.append(e); items.push([e, a, y]) };
    L.forEach((it, i) => { const b = el('button', 'rec'); b.setAttribute('aria-label', `${it.n || it.t}, ${it.a}`); b.append(sleeve(it, 250)); b.onclick = () => hold(it); put(b, ((i >> 1) - (n - 1) / 2) * ARC.step, i % 2 ? 1 : 2.35, SIZE, SIZE) });
more.replaceChildren(el('b', '', NAME[k]), el('small', '', 'Next: ' + NAME[SHELF[(at + 1) % SHELF.length]].replace(/^From /, '')));
  }
  function next() { at = (at + 1) % SHELF.length; fill() }
  /* the record in your hand */
  function hold(it) {
    held = it; CRUISE.panel(true); const s = document.querySelector('#info'); s.dataset.k = 'duty'; s.textContent = ''; const h = el('div', 'hand'), t = el('div'), c = el('div', 'links'), a = (name, note, url, buy) => { const e = el('a', buy ? 'buy' : '', name); e.href = url; e.target = '_blank'; e.rel = 'noopener'; e.append(el('small', '', note)); c.append(e) };
    t.append(el('h2', '', it.n || it.t), el('p', '', it.a), el('p', '', [it.y, it.l, (it.f || []).join(', ')].filter(Boolean).join(', '))); h.append(sleeve(it, 500), t); s.append(h);
    a('Buy on Bandcamp', it.bl ? 'the label’s own page' : 'the artist’s own page', 'https://' + it.bc, true); const p = el('button', '', 'Hear it here'); p.append(el('small', '', it.t)); p.onclick = () => { CRUISE.play({ id: it.yt, yt: it.yt, a: it.a, t: it.t, y: it.y, p: HERE, from: 'me' }); CRUISE.panel(false) }; c.append(p); s.append(c, el('p', 'fact', 'On Bandcamp about 82% of the price goes to the artist or their label on average. rrradio takes nothing.'));
    if (typeof RRSupport === 'object') RRSupport.get({ a: it.a, t: it.t }).then(d => { if (held !== it || s.dataset.k !== 'duty' || s.hidden) return; for (const f of d.facts.slice(0, 3)) s.append(el('p', 'fact', f.s)); for (const b of d.buy.filter(b => b.id !== 'bc').slice(0, 2)) a(b.name, b.note, b.url) }).catch(() => {});
  }
  function frame() {
    requestAnimationFrame(frame); const C = window.CRUISE; if (!C) return; const S = C.G.state(), L = window.RRLook, cam = L && L.cam, see = C.micro === HERE && S.pic === HERE && !!S.inside && !!cam && L.camOf === HERE;
    if (see && !stock) { stock = []; fetch('duty.json').then(r => r.json()).then(j => { stock = j.items || []; fill() }).catch(() => { stock = null }) }
    if (see !== shown) { shown = see; box.classList.toggle('on', see) } const busy = !document.querySelector('#info').hidden || !document.querySelector('#sheet').hidden || C.scr.front; more.hidden = !see || !items.length || busy; if (!see || !items.length) return;
    if (!more.hidden) { const ad = document.querySelector('#ad'), q = ad.hidden ? null : ad.getBoundingClientRect(); more.style.top = (innerWidth < 700 ? q && q.left > 200 ? q.top : 336 : 112) + 'px' }
    if (document.querySelector('#info').dataset.k === 'duty' && !document.querySelector('#info').hidden) C.wait();   /* nobody is carried on with a record in the hand */
    const f = cam.f, view = `translateZ(${f.toFixed(1)}px) rotateX(${cam.pitch.toFixed(4)}rad) rotateY(${cam.yaw.toFixed(4)}rad)`; box.style.perspective = f.toFixed(1) + 'px'; box.style.perspectiveOrigin = `50% ${(cam.hy * 100).toFixed(2)}%`;
    for (const [e, a, y] of items) { const x = ARC.x + Math.sin(a) * ARC.r - cam.x, z = ARC.z + Math.cos(a) * ARC.r - cam.z; e.style.top = cam.hy * 100 + '%'; e.style.transform = `${view} translate3d(${(x * PX).toFixed(1)}px,${(-(y - cam.y) * PX).toFixed(1)}px,${(-z * PX).toFixed(1)}px) rotateY(${(-a).toFixed(4)}rad)` }
  }
  requestAnimationFrame(frame); window.RRDuty = { next, hold, get stock() { return stock } };
})();
