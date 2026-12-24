/* rrradio · the metro map. Needs rrgrow.js (the plan and the growing), rrcity.js (the city it lies in) and rrmetro.css.
     const m = new RRMetro(element, { at: 'club', full: true, onGo({from, to, route}), onArrive(id), onPlant(id) → is it open now, onOffer(stop), onLeave() });
     m.set({ map: RRGrow.grow(events, today), full, at, now: 'club/dungeon' });   m.go('club/dungeon');   m.focus('club');   m.love('club');
   The city from above, leaning back a little (Anton chose it, 24.12.2026). One line of seven stations runs through it. One tap on a
   place and you ride there at once, also when it has not grown yet; the camera flies down to its district, where every small station
   has its own house. The row of stations over a district leads straight to the next one. The way there is the one bright line. Colour marks where you are and what you chose (--c0…--c3,
   rrcolor.js); all else is ink. The city is a canvas, drawn only while the camera moves; the line, marks and names are SVG over it.
   full: the listener has Deepot. Without it the main stations are open and every small one leads to onOffer.
   now: the small station the music of this moment belongs to, marked for everybody. */
(function (root) {
  'use strict';
  const G = root.RRGrow, NS = 'http://www.w3.org/2000/svg', { LINE, HUB, LEVEL, DEPTH } = G, RING = LINE, C = root.RRCity;
  const ST = {
    fresh: { n: 'Arrivals Hall', s: 'Arrivals', t: 'Everything that came out in the last months.', g: '<path d="M3 21h18M12 21V9M8.500 9h7L14 4h-4zM12 4V2M4 21l4-7M20 21l-4-7"/>' },
    global: { n: 'Global Groove Center', s: 'Global', t: 'The whole world, two stops apart.', g: '<path d="M3 20h18M4.500 20a7.500 7.500 0 0 1 15 0M12 12.500V20M12 12.500c-3 2-4 5-4 7.500M12 12.500c3 2 4 5 4 7.500M12 12.500V8M12 8l4 1.300L12 11"/>' },
    club: { n: 'Dance Union Square', s: 'Union Sq', t: 'Dance music only, from Detroit to the bass bins.', g: '<path d="M3 3h18v18H3z"/><circle cx="12" cy="12" r="5.500"/><circle cx="12" cy="12" r="1"/>' },
    cellar: { n: 'Haunted Powerhouse', s: 'Powerhouse', t: 'Dark, heavy and experimental, still generating.', g: '<path d="M2 21h20M4 21l1-14h3l1 14M11 21l1-14h3l1 14M16 14l5 2v5M5 4c1-2 3 0 4-2M12 4c1-2 3 0 4-2"/>' },
    tube: { n: 'Lakefield', s: 'Lakefield', t: 'Psych, folk and guitars by the water.', g: '<path d="M2 17c2-2 3.500-2 5 0s3 2 5 0 3.500-2 5 0 3 2 5 0M2 21c2-2 3.500-2 5 0s3 2 5 0 3.500-2 5 0 3 2 5 0M11 14V3l6 9h-6M11 6l-4 6h4"/>' },
    clock: { n: 'State Library', s: 'Library', t: 'Quiet and attentive, for work and reading.', g: '<path d="M2 21h20M3 18h18M3 9h18L12 3zM6 9v9M10 9v9M14 9v9M18 9v9"/>' },
    taste: { n: 'Deepot', s: 'Deepot', t: 'The depot at the end of the line. Whatever you keep, anywhere, ends up here.', g: '<path d="M3 21V10a9 9 0 0 1 18 0v11M7 21V11a5 5 0 0 1 10 0v10M10 21v-8h4v8M2 21h20"/>' }
  };
  const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, f1 = v => v.toFixed(1), mixn = (a, b, q) => a + (b - a) * q;
  const home = id => String(id).split('/')[0], hue = k => `var(--c${LEVEL[k]})`;
  /* a small station is marked at the foot of its house */
  const pos = id => id.includes('/') && C.lot(id) ? C.lot(id).p : C.at(home(id));

  /* a line as many small steps, so that anything can travel along it */
  class Line {
    constructor(P) { this.p = P; this.d = [0]; for (let i = 1; i < P.length; i++) this.d.push(this.d[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); this.len = this.d[P.length - 1] }
    at(s) { const D = this.d, P = this.p; if (s <= 0) return P[0]; if (s >= this.len) return P[P.length - 1]; let a = 0, b = D.length - 1; while (b - a > 1) { const m = a + b >> 1; D[m] <= s ? a = m : b = m } const u = (s - D[a]) / (D[b] - D[a] || 1); return [P[a][0] + (P[b][0] - P[a][0]) * u, P[a][1] + (P[b][1] - P[a][1]) * u] }
    cut(a, b) { a = clamp(a, 0, this.len); b = clamp(b, 0, this.len); if (b - a < .01) return []; const o = [this.at(a)]; for (let i = 0; i < this.d.length; i++) if (this.d[i] > a && this.d[i] < b) o.push(this.p[i]); o.push(this.at(b)); return o }
  }
  const dOf = P => P.length ? 'M' + P.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L') : '';

  class RRMetro {
    constructor(host, o) {
      this.o = o || {}; this.map = { stops: {}, works: {}, depot: [], log: [] }; RING.forEach(k => { this.map.stops[k] = []; this.map.works[k] = [] });
      this.at = this.o.at || 'fresh'; this.full = !!this.o.full; this.sel = null; this.N = new Map(); this.fly = null; this.trip = null; this.cam = null; this.dots = [];
      this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const b = this.box = document.createElement('div'); b.className = 'rrm'; host.appendChild(b);
      this.svg = el('svg', { class: 'map', role: 'group', 'aria-label': 'Metro map' }, b);
      this.cv = document.createElement('canvas'); this.cv.className = 'city'; this.cv.setAttribute('aria-hidden', 'true'); b.insertBefore(this.cv, this.svg); this.x = this.cv.getContext('2d', { alpha: false });
      this.first = true; this.gLine = el('g', {}, this.svg); this.gMove = el('g', {}, this.svg); this.gNode = el('g', {}, this.svg);
      this.card = document.createElement('section'); this.card.className = 'card'; this.card.hidden = true; this.card.setAttribute('aria-live', 'polite'); b.appendChild(this.card);
      this.note = document.createElement('div'); this.note.className = 'say'; this.note.setAttribute('role', 'status'); b.appendChild(this.note);
      this.card.addEventListener('click', e => { const t = e.target.closest('[data-a]'); if (!t) return; const v = t.dataset.v;
        if (t.dataset.a === 'x') this.focus(null); else if (t.dataset.a === 'go') this.go(v); else if (t.dataset.a === 'see') this.tap(v); else if (t.dataset.a === 'offer') this.offer(v); else if (t.dataset.a === 'out') this.o.onLeave && this.o.onLeave() });
      this.rail = document.createElement('nav'); this.rail.className = 'mrail'; this.rail.hidden = true; this.rail.setAttribute('aria-label', 'Stations'); b.appendChild(this.rail);
      this.rail.innerHTML = LINE.map(k => `<button type="button" data-k="${k}" aria-label="${esc(ST[k].n)}" style="--h:${hue(k)}"><svg viewBox="0 0 24 24" aria-hidden="true">${ST[k].g}</svg><span>${esc(ST[k].s)}</span></button>`).join('');
      this.rail.addEventListener('click', e => { const t = e.target.closest('[data-k]'); if (t) { this.moved = false; this.tap(t.dataset.k) } });
      this.hands(); this.ro = new ResizeObserver(() => this.size()); this.ro.observe(b); this.size();
      const loop = t => { this.raf = requestAnimationFrame(loop); if (!document.hidden) this.frame(t) }; this.raf = requestAnimationFrame(loop);
    }
    destroy() { this.off.abort(); cancelAnimationFrame(this.raf); this.ro.disconnect(); this.box.remove() }

    /* ---------- the plan on this screen ---------- */
    size() {
      const w = this.box.clientWidth, h = this.box.clientHeight; if (!w || !h) return; const tall = w / h < .95, was = this.tall; this.W = w; this.H = h; this.tall = tall; const D = this.D = Math.min(2, devicePixelRatio || 1); this.cv.width = Math.round(w * D); this.cv.height = Math.round(h * D);
      if (was !== tall) this.build(); this.fly = null; this.cam = this.view(this.sel); this.place()
    }
    all(k) { return [...this.map.stops[k], ...this.map.works[k]] }
    find(id) { return this.all(home(id)).find(s => s.id === id) }
    pos(id) { return pos(id) }
    /* the whole way of a route, as one line to ride on */
    way(stops) {
      const P = [pos(stops[0])], add = L => L.forEach(p => { const q = P[P.length - 1]; if (p[0] !== q[0] || p[1] !== q[1]) P.push(p) });
      for (let i = 1; i < stops.length; i++) { const a = stops[i - 1], b = stops[i]; if (home(a) === home(b) && a !== b) { add(C.walk(a, b)); continue } if (a.includes('/')) add(C.leg(a).reverse()); add(C.run(home(a), home(b))); if (b.includes('/')) add(C.leg(b)) }
      return new Line(P);
    }

    /* ---------- drawing: built when the map changes, moved every frame ---------- */
    set(s) {
      if (s.map) this.map = s.map; if ('now' in s) this.now = s.now && G.place(s.now) ? s.now : null;
      if ('full' in s) this.full = s.full; if (s.at) this.at = s.at;
      if (this.at.includes('/') && !G.place(this.at)) this.at = home(this.at);
      if (this.sel && this.sel.includes('/') && !G.place(this.sel)) this.sel = home(this.sel);
      this.build(); if (this.sel) { this.panel(); if (s.map && !this.trip) this.to(this.view(this.sel), 500) } else if (s.map && !this.trip && !this.held && this.cam) { const v = this.view(null); if (Math.abs(v.s - (this.fly ? this.fly.b.s : this.cam.s)) > .004) this.to(v, 700) } this.place();
    }
    shut(id) { return !this.full && (id.includes('/') || (id === HUB && !!this.o.hubKey)) }
    open(id) { return !id.includes('/') || this.map.stops[home(id)].some(s => s.id === id) }
    node(id, cls, k, name) {
      let n = this.N.get(id); if (!n) { const g = el('g', { tabindex: 0, role: 'button' }, this.gNode); n = { id, k, g }; g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.moved = false; this.tap(id) } }); g.style.setProperty('--h', hue(k)); this.N.set(id, n); n.fresh = true }
      n.live = true; if (n.cls !== cls) { n.g.replaceChildren(); n.cls = cls; n.parts = null } n.g.setAttribute('aria-label', name); return n;
    }
    build() {
      if (this.tall == null) return; if (!this.road) this.plan(); this.N.forEach(n => { n.live = false });
      LINE.forEach(k => {
        const s = this.node(k, 'rs', k, ST[k].n); if (!s.parts) { s.parts = 1; el('circle', { class: 'hit', r: 24 }, s.g); if (k === HUB) el('circle', { class: 'sh', r: 15 }, s.g); el('circle', { class: 'o', r: 9 }, s.g); el('circle', { class: 'c', r: 4 }, s.g); s.t = this.text(s.g, 'st', '') }
        const open = new Map(this.map.stops[k].map(m => [m.id, m])), works = new Map(this.map.works[k].map(m => [m.id, m]));
        for (const p of G.PLACES[k]) {
          const id = k + '/' + p[0], w = works.get(id), o = open.has(id), old = this.N.get(id), cls = o ? 'mi' : w ? 'wk' : 'no', n = this.node(id, cls, k, p[1] + (this.shut(id) ? ', opens with Deepot' : o ? '' : w ? ', growing, ' + Math.round(w.progress * 100) + ' percent' : ', new'));
          if (!n.parts) { n.parts = 1; el('circle', { class: 'hit', r: 13 }, n.g); if (o) { el('circle', { class: 'o', r: 6 }, n.g); el('circle', { class: 'c', r: 2.7 }, n.g) } else if (w) { el('circle', { class: 'o', r: 5 }, n.g); n.p = el('circle', { class: 'p', r: 5, pathLength: 100, transform: 'rotate(-90)' }, n.g) } else el('circle', { class: 'd', r: 1.9 }, n.g); n.t = this.text(n.g, o ? 'ml' : 'wl', p[1]); if (o && !this.first) n.born = performance.now(); void old }
          if (w) n.p.setAttribute('stroke-dasharray', Math.round(w.progress * 100) + ' 100');
        }
      });
      this.N.forEach((n, id) => n.g.setAttribute('class', 'nd ' + n.cls + (id === this.at ? ' on' : '') + (id === this.sel ? ' sel' : '') + (this.shut(id) ? ' shut' : '') + (id === this.now ? ' now' : '') + (n.born && performance.now() - n.born < 1500 ? ' new' : '')));
      this.light(); this.shade(); this.first = false; this.rail.hidden = !this.sel; if (!this.sel) this.card.hidden = true;
    }
    light() { if (this.road) { this.gDepth.querySelectorAll('text').forEach((t, i) => t.classList.toggle('on', i === this.o.depth)); this.stale = true } }
    text(g, c, s) { const t = el('text', { class: c }, g); t.textContent = s; return t }
    plan() {
      this.main = [el('path', { class: 'bed' }, this.gLine), el('path', { class: 'main' }, this.gLine)]; this.road = el('path', { class: 'road gone', pathLength: 1 }, this.gLine);
      this.gDepth = el('g', { class: 'depth' }, this.svg); this.svg.insertBefore(this.gDepth, this.gMove); DEPTH.forEach((d, i) => { const t = this.text(this.gDepth, 'dp', d); if (this.o.onDepth) t.addEventListener('click', e => { e.stopPropagation(); if (!this.moved) this.o.onDepth(i) }) });
      if (!this.calm) { this.dots = []; this.s1 = el('path', { class: 'tr' }, this.gMove) }
      this.train = el('path', { class: 'tr go gone' }, this.gMove); this.you = el('circle', { class: 'you' }, this.gMove);
    }
    shade() {   /* what you chose is clear, the rest of the city steps back; the way there draws itself */
      const go = this.trip ? this.trip.to : this.sel, k = go ? home(go) : null, k0 = home(this.at), way = go && go !== this.at ? this.at + '>' + go : '';
      /* over the whole city only the places you play most carry a sign; the houses of the others stand there without one */
      const top = new Set(LINE.flatMap(q => this.all(q)).sort((a, b) => (b.opened != null) - (a.opened != null) || b.heat - a.heat).slice(0, 6).map(s => s.id));
      this.N.forEach(n => { const own = n.k === k0 || n.k === k; n.g.classList.toggle('own', own); n.g.classList.toggle('dim', !!k && !own); n.g.classList.toggle('hid', n.cls !== 'rs' && n.k !== k && n.id !== this.now && n.id !== this.at && !(top.has(n.id) && !k)) });
      this.svg.classList.toggle('way', !!way); if (way === this.wasWay || !this.road) return; this.wasWay = way; this.road.classList.add('gone');
      if (way) { const e = this.road, f = e.cloneNode(); this.roadP = this.way(G.route(this.at, go).stops).p; if (this.cam) f.setAttribute('d', dOf(this.roadP.map(p => this.scr(p)))); f.style.stroke = hue(k); f.setAttribute('class', 'road'); e.replaceWith(f); this.road = f }
    }

    /* ---------- the camera ---------- */
    /* the whole city: on a tall screen the line runs down, on a wide one across; a district is turned so that its names have room */
    view(sel) {
      const w = this.W, h = this.H, narrow = w <= 640, k = sel ? home(sel) : null, I = { l: 14, r: 14, t: 26, b: 22 };
      const a = k ? C.turn[k] - (narrow ? 0 : .96) : this.tall ? 0 : -Math.PI / 4, t = k ? .6 : .74, c = Math.cos(a), s0 = Math.sin(a), pts = [];
      if (!k) { LINE.forEach(q => pts.push([pos(q), 24])); LINE.forEach(q => this.all(q).forEach(s => pts.push([pos(s.id), 10]))); I.l = I.r = narrow ? 34 : 44 }
      else { G.PLACES[k].forEach(p => pts.push([pos(k + '/' + p[0]), 8])); pts.push([pos(k), 10]); if (narrow) { I.l = I.r = 116; I.t = 78; I.b = Math.min(h * .44, 236) + 18 } else { I.l = I.r = 130; I.t = 96; I.b = 34; I[this.side(k) ? 'r' : 'l'] += 372 } }
      const B = [1e9, 1e9, -1e9, -1e9]; pts.forEach(([p, m]) => { const x = p[0] * c - p[1] * s0, y = (p[0] * s0 + p[1] * c) * t; B[0] = Math.min(B[0], x - m); B[1] = Math.min(B[1], y - m); B[2] = Math.max(B[2], x + m); B[3] = Math.max(B[3], y + m) });
      const aw = Math.max(90, w - I.l - I.r), ah = Math.max(90, h - I.t - I.b), s = clamp(Math.min(aw / (B[2] - B[0]), ah / (B[3] - B[1])), .16, 2.2), qx = (B[0] + B[2]) / 2 - (I.l + aw / 2 - w / 2) / s, qy = ((B[1] + B[3]) / 2 - (I.t + ah / 2 - h / 2) / s) / t;
      return { s, a, t, x: qx * c + qy * s0, y: -qx * s0 + qy * c };
    }
    side(k) { return LINE.indexOf(k) < 3 ? 1 : 0 }   /* the card stands where the rest of the city is */
    to(v, ms) { if (this.calm || !ms) { this.fly = null; this.cam = v; return this.place() } this.fly = { a: { ...this.cam }, b: v, t0: performance.now(), ms } }
    scr(p, h) { return this.pr(p, h) }
    place() {
      const c = this.cam; if (!c || !this.road) return; this.pr = C.project(c, this.W, this.H); this.stale = true; const Q = dOf(C.curve.map(p => this.scr(p))); this.main.forEach(e => e.setAttribute('d', Q)); if (this.roadP) this.road.setAttribute('d', dOf(this.roadP.map(p => this.scr(p))));
      const narrow = this.W <= 640, sel = this.sel ? home(this.sel) : null, z = clamp(.62 + c.s * .3, narrow ? .72 : .85, 1.2), boxes = [], T = (t, x, y, a) => { t.setAttribute('x', f1(x)); t.setAttribute('y', f1(y)); t.setAttribute('text-anchor', a) };
      const free = (p, x, y, a, len, fs) => { const w = len * fs * .56, l = p[0] + x - (a === 'middle' ? w / 2 : a === 'end' ? w : 0), b = [l - 2, p[1] + y - fs, l + w + 2, p[1] + y + 3]; if (boxes.some(q => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1])) return false; boxes.push(b); return true };
      const P = new Map(); this.N.forEach((n, id) => { const p = this.scr(pos(id)); P.set(id, p); n.g.setAttribute('transform', `translate(${f1(p[0])} ${f1(p[1])})`); n.g.querySelectorAll('.hit,.o,.c,.p,.d,.sh').forEach(e => { const r = +(e.dataset.r || (e.dataset.r = e.getAttribute('r'))); e.setAttribute('r', f1(e.classList.contains('hit') ? n.cls === 'rs' ? r : clamp(17 * c.s, 9, 20) : r * z)) }); if (n.cls !== 'no') boxes.push([p[0] - 7, p[1] - 6, p[0] + 7, p[1] + 6]) });
      /* names: the big stations always, then whatever fits, the open ones first */
      this.N.forEach((n, id) => { if (n.cls !== 'rs') return; const p = P.get(id), low = narrow && LINE.indexOf(id) % 2, fs = narrow ? 11.5 : 14; n.t.textContent = sel === id && !narrow ? ST[id].n : ST[id].s; n.t.style.fontSize = fs + 'px'; const y = low ? -15 : 20 * Math.max(.95, z) + 6; T(n.t, 0, y, 'middle'); const own = narrow && sel === id; n.t.classList.toggle('gone', own); if (!own) free(p, 0, y, 'middle', n.t.textContent.length, fs) });
      const order = ['on', 'mi', 'wk', 'no'], rank = n => n.id === this.sel ? -3 : n.id === this.now ? -2 : n.id === this.at ? -1 : order.indexOf(n.cls);
      [...this.N.values()].filter(n => n.cls !== 'rs').sort((a, b) => rank(a) - rank(b)).forEach(n => {
        const p = P.get(n.id), k = n.k, x = Math.sign(p[0] - P.get(k)[0]) || 1, want = !n.g.classList.contains('hid') && (n.id === this.sel || n.id === this.at || n.id === this.now || (sel ? sel === k : narrow ? n.cls === 'mi' : n.cls !== 'no')), fs = n.cls === 'mi' ? 12.5 : 11.5; let ok = false;
        const gap = sel === k ? clamp(24 * c.s, 13, 46) : 13, side = [gap * x, 4, x > 0 ? 'start' : 'end'], off = [0, 21, 'middle']; if (want && p[0] > -40 && p[0] < this.W + 40) for (const [dx, dy, a] of [side, off, [0, -13, 'middle'], [-13 * x, 4, x > 0 ? 'end' : 'start']]) { const w = n.t.textContent.length * fs * .56, l = p[0] + dx - (a === 'start' ? 0 : a === 'middle' ? w / 2 : w); if (l < 4 || l + w > this.W - 4) continue; if (free(p, dx, dy, a, n.t.textContent.length, fs)) { T(n.t, dx, dy, a); ok = true; break } }
        n.t.classList.toggle('gone', !ok) });
      [...this.gDepth.children].forEach((t, i) => { const r = C.ROAD[i], p = this.scr(i ? [r * .5, -r * .866] : [0, 0]); T(t, p[0], p[1] - (i ? 9 : 22), 'middle'); t.classList.toggle('gone', !!sel || !!this.trip || !i || p[0] < 20 || p[0] > this.W - 20 || p[1] < 14) });
      const y = P.get(this.at) || this.scr(pos(this.at)); this.you.setAttribute('cx', f1(y[0])); this.you.setAttribute('cy', f1(y[1])); this.you.style.setProperty('--h', hue(home(this.at)));
    }
    frame(now) {
      if (!this.cam || !this.road) return; const f = this.fly; let moved = false;
      if (f) { const u = clamp((now - f.t0) / f.ms, 0, 1), e = ease(u); const d = Math.atan2(Math.sin(f.b.a - f.a.a), Math.cos(f.b.a - f.a.a)), s = f.a.s * Math.pow(f.b.s / f.a.s, e), g = Math.abs(f.b.s - f.a.s) < .02 ? e : (1 / f.a.s - 1 / s) / (1 / f.a.s - 1 / f.b.s);   /* zooming in on a point keeps that point still */
        this.cam = { s, a: f.a.a + d * e, t: mixn(f.a.t, f.b.t, e), x: mixn(f.a.x, f.b.x, g), y: mixn(f.a.y, f.b.y, g) }; if (u >= 1) this.fly = null; moved = true }
      if (moved) this.place(); if (this.stale) this.paint();
      const seg = (L, s, l) => dOf(L.cut(s - l, s).map(p => this.scr(p)));
      if (this.trip) { const T = this.trip, u = clamp((now - T.t0) / T.ms, 0, 1); this.train.setAttribute('d', seg(T.line, 22 / this.cam.s + (T.line.len - 22 / this.cam.s) * ease(u), 22 / this.cam.s)); if (u >= 1) this.arrive() }
      if (this.calm) { this.you.setAttribute('r', 17); return }
      this.you.setAttribute('r', f1(16 + 9 * ((now / 1900) % 1))); this.you.setAttribute('opacity', (1 - (now / 1900) % 1).toFixed(2));
      { const n = C.curve.length - 3, u = (now / 26000) % 2, i = Math.min(n, (u > 1 ? 2 - u : u) * n), j = i | 0, m = i - j, q = o => { const a = C.curve[j + o], b = C.curve[j + o + 1]; return this.scr([mixn(a[0], b[0], m), mixn(a[1], b[1], m)]) }; this.s1.setAttribute('d', dOf([q(0), q(1)])); this.s1.classList.toggle('gone', !!this.sel || !!this.trip) }
      /* everything kept flows along the arcs and the line into Deepot */
      if (now > (this.nextDot || 0) && this.dots.length < 3 && !this.sel) { this.nextDot = now + 1600; const W = RING.map(k => [k, .6 + this.map.stops[k].reduce((a, s) => a + s.heat, 0)]); let r = Math.random() * W.reduce((a, x) => a + x[1], 0); const k = (W.find(x => (r -= x[1]) <= 0) || W[0])[0], S = this.map.stops[k]; this.love(S.length ? S[Math.random() * S.length | 0].id : k) }
      this.dots = this.dots.filter(d => { const s = (now - d.t0) * .3; if (s >= d.line.len) { d.e.remove(); return false } const p = this.scr(d.line.at(s)); d.e.setAttribute('cx', f1(p[0])); d.e.setAttribute('cy', f1(p[1])); d.e.setAttribute('opacity', Math.min(1, (d.line.len - s) / 60).toFixed(2)); return true });
    }
    paint() {
      this.stale = false; const c = getComputedStyle(this.box), v = n => { const t = c.getPropertyValue(n).trim(); return /^#[0-9a-f]{6}$/i.test(t) ? t : null }, open = new Map(); LINE.forEach(k => { this.map.stops[k].forEach(s => open.set(s.id, { on: 1 })); this.map.works[k].forEach(s => open.set(s.id, { on: 0, p: s.progress })) });
      const fg = v('--fg') || '#f3eee5', sel = this.sel ? home(this.sel) : null; this.x.setTransform(this.D, 0, 0, this.D, 0, 0); C.draw(this.x, this.cam, this.W, this.H, { bg: v('--bg') || '#070708', fg, c: [0, 1, 2, 3].map(i => v('--c' + i) || fg), open, sel, own: home(this.at), depth: sel || this.trip ? null : this.o.depth });
    }
    love(id) { if (this.calm || !this.road) return; const k = home(id); if (id === HUB) return; this.dots.push({ line: this.way(G.route(id, HUB).stops), t0: performance.now(), e: el('circle', { class: 'pt', r: 1.8 }, this.gMove) }) }

    /* ---------- riding ---------- */
    go(id) {
      if (this.shut(id)) return this.offer(id); if (this.trip) this.land(); if (id === this.at) return this.focus(id);
      if (!this.open(id) && this.o.onPlant && this.o.onPlant(id) === false) return this.say('This place opens a little later');
      const from = this.at, route = G.route(from, id), line = this.way(route.stops); this.o.onGo && this.o.onGo({ from, to: id, route }); this.sel = id; this.held = false;
      if (this.calm) { this.at = id; this.focus(id); return this.o.onArrive && this.o.onArrive(id) }
      this.trip = { to: id, line, t0: performance.now(), ms: clamp(420 + line.len * .3, 450, 900) }; this.train.style.stroke = hue(home(id)); this.train.classList.remove('gone'); this.you.classList.add('gone');
      this.build(); this.panel(); this.card.hidden = false; this.to(this.view(id), 420);
    }
    land() { const id = this.trip.to; this.trip = null; this.at = id; this.train.classList.add('gone'); this.you.classList.remove('gone'); return id }
    arrive() { const id = this.land(); this.build(); if (this.sel) this.panel(true); this.place(); this.o.onArrive && this.o.onArrive(id) }
    /* one tap is enough: open places are ridden to at once, the others say what they are and how they open */
    tap(id) { if (this.moved) return; this.shut(id) || id === this.at && !this.trip ? this.focus(id) : this.go(id) }
    focus(id) { this.held = false; this.sel = id; this.build(); if (id) this.panel(); this.card.hidden = !id; this.to(this.view(id), 380) }
    offer(id) { this.o.onOffer ? this.o.onOffer(id) : this.say('Opens with Deepot') }
    say(t) { this.note.textContent = t; this.note.classList.add('on'); clearTimeout(this.nt); this.nt = setTimeout(() => this.note.classList.remove('on'), 2600) }

    /* ---------- the card ---------- */
    panel(keep) {
      const id = this.sel, k = home(id), c = this.card, y = c.scrollTop, here = id === this.at || !!this.trip && this.trip.to === id; c.classList.toggle('r', !!this.side(k)); c.style.setProperty('--h', hue(k));
      this.rail.querySelectorAll('button').forEach(b => { const on = b.dataset.k === k; b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current') });
      const head = n => `<div class="top"><svg viewBox="0 0 24 24" aria-hidden="true">${ST[k].g}</svg><h2>${esc(n)}</h2><button class="x" data-a="x" aria-label="The whole city">×</button></div>`, up = t => esc(t[0].toUpperCase() + t.slice(1));
      const ride = here ? this.o.onLeave ? '<button class="go alt" data-a="out">To the platform</button>' : '' : `<button class="go" data-a="go" data-v="${esc(id)}">Ride here</button>`;
      /* every place of the district, a finger wide: open ones first, then the growing ones */
      const rank = i => i === this.now ? 0 : this.open(i) ? 1 : this.find(i) ? 2 : 3, all = G.PLACES[k].map(p => [k + '/' + p[0], p[1]]).sort((a, b) => rank(a[0]) - rank(b[0]));
      const chips = `<div class="chips">${all.map(([i, n]) => `<button data-a="see" data-v="${esc(i)}" class="${this.shut(i) ? 's' : this.open(i) ? 'o' : ''}${i === id ? ' on' : ''}${i === this.now ? ' now' : ''}"${i === this.now ? ' aria-label="' + esc(n) + ', this music belongs here"' : ''}>${esc(n)}</button>`).join('')}</div>`;
      if (id === k) {
        const D = k === HUB && this.full ? this.map.depot.slice(0, 5) : [];
        c.innerHTML = head(ST[k].n) + `<p class="t">${ST[k].t}</p>` + (this.shut(k) ? `<button class="go" data-a="offer" data-v="${HUB}">Open with a Deepot key</button>` : here ? '' : ride) + (this.full ? '' : '<p class="q">The small stations open with Deepot.</p>') + chips +
          (D.length ? `<p class="q" style="margin-top:14px">Asleep in the sheds. Go there and they wake up.</p><ul class="rows">${D.map(s => `<li><button style="--h:${hue(s.parent)}" class="s" data-a="see" data-v="${esc(s.id)}"><i></i><b>${esc(s.name)}</b><small>near ${esc(ST[s.parent].s)}</small></button></li>`).join('')}</ul>` : '') + (here ? ride : '');
      } else {
        const s = this.find(id), p = G.place(id), sh = this.shut(id), art = s ? s.artists.slice(0, 4).map(esc).join(', ') : '', who = G.hands(id).slice(0, 4).map(esc).join(', '), now = id === this.now ? '<p class="q belongs">This music belongs here.</p>' : '';
        c.innerHTML = head(p.name) + `<p>${up(p.idea)}.</p>${now}` + (sh ? `<button class="go" data-a="offer" data-v="${esc(id)}">Open with Deepot</button><p class="q">Its music also comes up at <button class="ln" data-a="see" data-v="${k}">${esc(ST[k].n)}</button>, which is free.</p>`
          : (s && s.kept ? `<p class="q">Grown from ${s.kept} plays by ${s.artists.length} artists you stayed with: ${art}${s.artists.length > 4 ? ' and others' : ''}.</p>` : who ? `<p class="q">It starts with ${who}.</p>` : '') + ride) + `<p class="q near">Nearby</p>` + chips;
      }
      c.scrollTop = keep ? y : 0;
    }

    /* ---------- hands: drag, pinch, wheel ---------- */
    hands() {
      const P = new Map(), s = this.svg, w = { signal: (this.off = new AbortController()).signal, capture: true };   /* capture: the page around the map may stop these events, and a finger that never lifts would block every tap after it */
      const far = e => e.pointerType === 'mouse' ? 5 : 12;  let g = null; const xy = e => { const r = this.box.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] };
      const zoom = (x, y, k) => { this.held = true; const c = this.cam, n = clamp(c.s * k, .16, 4), a = C.ground(c, this.W, this.H, x, y), v = { ...c, s: n }, b = C.ground(v, this.W, this.H, x, y); this.fly = null; this.cam = { ...v, x: c.x + a[0] - b[0], y: c.y + a[1] - b[1] }; this.keep(); this.place() };
      this.keep = () => { this.cam.x = clamp(this.cam.x, -900, 900); this.cam.y = clamp(this.cam.y, -1200, 1200) };
      s.addEventListener('pointerdown', e => { if (e.isPrimary) P.clear(); P.set(e.pointerId, xy(e)); if (P.size === 1) { this.moved = false; g = xy(e) } });
      const move = e => { if (!P.has(e.pointerId)) return; if (e.pointerType === 'mouse' && !e.buttons) return up(e); const a = P.get(e.pointerId), b = xy(e); if (P.size === 1) { if (!this.moved && Math.hypot(b[0] - g[0], b[1] - g[1]) < far(e)) return; this.moved = true; s.classList.add('drag'); this.held = true; this.fly = null; const p = C.ground(this.cam, this.W, this.H, ...a), q = C.ground(this.cam, this.W, this.H, ...b); this.cam = { ...this.cam, x: this.cam.x + p[0] - q[0], y: this.cam.y + p[1] - q[1] }; this.keep(); this.place() }
        else { this.moved = true; const o = [...P].find(q => q[0] !== e.pointerId)[1]; zoom(o[0], o[1], Math.hypot(b[0] - o[0], b[1] - o[1]) / (Math.hypot(a[0] - o[0], a[1] - o[1]) || 1)) } P.set(e.pointerId, b) };
      const up = e => { P.delete(e.pointerId); s.classList.remove('drag') };
      addEventListener('pointermove', move, w); addEventListener('pointerup', up, w); addEventListener('pointercancel', up, w);
      s.addEventListener('wheel', e => { e.preventDefault(); const p = xy(e); zoom(p[0], p[1], Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0016))) }, { passive: false });
      /* a finger is wider than a dot: the nearest place within reach is meant, and a big station wins over a small one beside it */
      s.addEventListener('click', e => {
        if (this.moved) return; const b = xy(e), on = e.target.closest('.nd'); let id = null, d = e.pointerType === 'mouse' ? 20 : 36;
        if (e.clientX || e.clientY) this.N.forEach((n, i) => { if (n.g.classList.contains('hid')) return; const p = this.scr(pos(i)), q = Math.hypot(p[0] - b[0], p[1] - b[1]) - (n.cls === 'rs' ? 8 : 0); if (q < d) { d = q; id = i } });
        if (!id && on) this.N.forEach((n, i) => { if (n.g === on) id = i }); if (id) this.tap(id); else this.focus(null) });
      this.box.addEventListener('keydown', e => { if (e.key === 'Escape' && this.sel) { e.stopPropagation(); this.focus(null) } });
    }
  }
  RRMetro.ST = ST; root.RRMetro = RRMetro;
})(globalThis);
