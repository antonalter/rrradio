/* rrradio · Duty Free: the shop at Arrivals. Real records on real shelves, and behind every sleeve the artist's own counter.
   Nothing is sold here: a sleeve opens in the hand (OWN.sheet in app.js) with the page of that very record on Bandcamp first.
   Stock: duty.json, made by tools/links (new records whose artist or label has a page of the record itself). Open to everybody, no key.
   A sleeve is printed here from artist and title; the real cover (Cover Art Archive) is laid over it when it comes. */
const DUTY = {
  d: null, at: 0,
  load() { return this.d ? Promise.resolve(this.d) : fetch('duty.json?v=' + (this.V || '')).then(r => r.json()).then(j => this.d = j.items || []) },
  cover: (it, px) => it.rg ? `<img src="https://coverartarchive.org/release-group/${esc(it.rg)}/front-${px}" alt="" loading="lazy" decoding="async" onload="this.classList.add('on')" onerror="this.remove()">` : '',
  sleeve(it, px = 250) { const h = nm(it.a).length + nm(it.n || it.t).length; return `<span class="slv s${h % 4}" style="--c:${col(String(it.p || S.ch).split('/')[0])}"><b>${esc(it.n || it.t)}</b><i>${esc(it.a)}</i>${this.cover(it, px)}</span>` },
  open(at) {
    sheet(`<div class="duty"><header><span class="m">Arrivals · airside</span><h3>Duty Free</h3><p>Records straight from the people who made them. Take one off the shelf: behind it is the counter of the artist or their label.</p></header><div class="shv"><p class="small">Bringing the records…</p></div></div>`); signal('duty');
    this.load().then(L => this.draw(L, at)).catch(() => { const e = $('.shv'); if (e) e.innerHTML = '<p class="small">The shop is closed for a moment. Try again a little later.</p>' });
  },
  draw(L, at) {
    const e = $('.shv'); if (!e) return; const n = nowOn(), d = OWN.d, now = n && d && d.rec && d.buy.some(b => b.direct) ? { a: n.artist, t: n.title, n: d.rec.n } : null;
    const shelf = (k, name, A) => `<section class="shf" style="--c:${col(k)}"><h4>${name}</h4><div class="rail">${A.map(x => `<button data-duty="${L.indexOf(x)}" aria-label="${esc((x.n || x.t) + ', ' + x.a)}">${this.sleeve(x)}<small><b>${esc(x.a)}</b>${esc([x.y, x.l].filter(Boolean).join(' · '))}</small></button>`).join('')}</div></section>`;
    e.innerHTML = (now ? `<section class="cnt"><h4>On the air now</h4><button class="row" data-act="own"><div><b>${esc(now.n)}</b><small>${esc(now.a)}</small></div><span class="m">to the artist ›</span></button></section>` : '')
      + LINE.map(k => [k, L.filter(x => x.p.split('/')[0] === k)]).filter(x => x[1].length).sort((a, b) => (b[0] === 'fresh') - (a[0] === 'fresh')).map(([k, A]) => shelf(k, k === 'fresh' ? 'Just landed' : 'From ' + ST[k].short, A)).join('')
      + `<p class="small">Every sleeve leads to Bandcamp, where on average 82% of the money goes to the artist or their label. rrradio takes nothing and sells nothing here.</p>`;
    $$('.rail').forEach(r => { let go; const turn = () => { go = 0; const c = r.scrollLeft + r.clientWidth / 2, w = r.clientWidth / 2 || 1; for (const b of r.children) { const q = Math.max(-1, Math.min(1, (b.offsetLeft + b.offsetWidth / 2 - c) / w)); b.style.setProperty('--q', q.toFixed(3)) } }; r.addEventListener('scroll', () => { go = go || requestAnimationFrame(turn) }, { passive: true }); turn() });
    if (at != null) { $('.sheet').scrollTop = at; }
  },
  take(i) { const it = this.d && this.d[i]; if (!it) return; this.at = $('.sheet').scrollTop; signal('duty', { a: it.a, t: it.t }); OWN.sheet(it) },
  /* the head of the sheet when a record is in the hand: the sleeve, and the disc sliding out of it */
  hand(it) { return it.rg ? `<button class="back" data-act="dutyback">‹ Duty Free</button><div class="hand"><span class="disc" style="--c:${col(it.p.split('/')[0])}"></span>${this.sleeve(it, 500)}</div>` : '' }
};
