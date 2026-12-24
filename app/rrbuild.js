/* rrradio · laying your own line, inside the app (Telegram and the site). Loads after app.js and uses its S, ST, LINE, MY, $, esc, col.
   Seven lines of the city stand on the screen with artists as stops. A tap moves an artist onto your line, drawn on top; its neighbours
   get on beside it. Three are enough. A list, a file or a ListenBrainz name are for those who want them.
   The server (radio/tgline.py) does the rest. The same names stand in radio/wall.json: they are looked up ahead, so a line is ready at once. */
const WALL = {
  fresh: "Oklou; Smerz; Nala Sinephro; Floating Points; Fred again..; Arooj Aftab; Tirzah; ML Buch; Astrid Sonne; KMRU; Sofia Kourtesis; Overmono; Kelela; Yaeji; Mk.gee; Nourished by Time",
  clock: "Brian Eno; Nils Frahm; Hiroshi Yoshimura; Arvo Pärt; Boards of Canada; Ryuichi Sakamoto; Alice Coltrane; Max Richter; Harold Budd; Stars of the Lid; William Basinski; Grouper; Tim Hecker; Philip Glass; Bill Evans; Erik Satie",
  global: "Fela Kuti; Mulatu Astatke; Khruangbin; Tinariwen; Altın Gün; Ali Farka Touré; Nusrat Fateh Ali Khan; Erkin Koray; Os Mutantes; Buena Vista Social Club; Jorge Ben Jor; Mdou Moctar; Cesária Évora; Omar Souleyman; Caetano Veloso; William Onyeabor",
  club: "Daft Punk; Four Tet; Burial; Aphex Twin; Moodymann; Drexciya; Jamie xx; Jeff Mills; Ricardo Villalobos; Larry Heard; Basic Channel; Theo Parrish; DJ Koze; Robert Hood; Kerri Chandler; Autechre",
  cellar: "Massive Attack; Portishead; Nine Inch Nails; Joy Division; Swans; Coil; Throbbing Gristle; Sunn O))); The Prodigy; Einstürzende Neubauten; Godflesh; Andy Stott; Death Grips; Ben Frost; Merzbow; Suicide",
  tube: "Radiohead; Cocteau Twins; Björk; Slowdive; Beach House; Nick Drake; My Bloody Valentine; Sigur Rós; Mazzy Star; The Velvet Underground; Bon Iver; Talk Talk; Elliott Smith; Yo La Tengo; Low; Big Thief",
  taste: "Can; Miles Davis; J Dilla; David Bowie; Kraftwerk; Arthur Russell; John Coltrane; Sun Ra; MF DOOM; Madlib; Broadcast; Stereolab; Serge Gainsbourg; Moondog; Frank Zappa; Captain Beefheart"
};
const BLD = {
  picks: [], rows: null, brought: null, view: 'wall', far: ['Near', 'Further', 'Far out'],
  STEP: { artists: () => 'Finding your artists', genres: () => 'Listening to what they share', near: a => `Asking who plays next to them · ${a[1]} of ${a[2]}`, picking: () => 'Choosing the first records' },
  BAD: { no_tracks: 'No artists found in there. One per line works', nothing: 'These names were not found. Add a few better-known ones', no_near: 'The music databases are busy. Try again in a minute, or tap someone on the lines', lb_none: 'ListenBrainz does not know this name', lb_empty: 'Nothing was played under this name yet', bad_file: 'This file cannot be read. CSV, TXT or the zip from the service works', too_big: 'The file is over 10 MB. Send only the playlist part' },
  el() {
    let e = $('.bld'); if (e) return e;
    e = document.createElement('section'); e.className = 'bld'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', 'Lay your own line'); app.appendChild(e);
    e.addEventListener('click', x => { x.stopPropagation(); this.tap(x) }); e.addEventListener('pointerdown', x => x.stopPropagation()); e.addEventListener('keydown', x => { x.stopPropagation(); if (x.key === 'Escape') this.close(); if (x.key === 'Enter' && x.target.matches('.bn')) { this.typed(x.target); x.preventDefault() } });
    e.addEventListener('input', x => { if (x.target.matches('.bn')) this.suggest(x.target.value) });
    e.addEventListener('change', x => { if (x.target.type === 'file') this.file(x.target.files[0]) });
    return e;
  },
  open() {
    if (S.on) stop(); closeSheet();                     /* YouTube's player may not be covered, so it rests while the line is laid */
    if (!this.rows) this.rows = LINE.map(k => ({ k, A: WALL[k].split('; ') }));
    if (!this.picks.length && MY.line) this.picks = MY.line.stops.map(a => ({ a, k: this.home(a) }));
    this.view = 'wall'; this.el(); this.draw(); requestAnimationFrame(() => this.el().classList.add('on')); if (TG) try { TG.BackButton.show() } catch (e) { }
  },
  close() { const e = $('.bld'); if (!e || !e.classList.contains('on')) return false; this.busy = 0; e.classList.remove('on'); if (TG) try { TG.BackButton.hide() } catch (x) { } return true },
  home(a) { const r = (this.rows || []).find(r => r.A.includes(a)); return r ? r.k : LINE[[...a].reduce((s, c) => s + c.charCodeAt(0), 0) % 7] },
  same: a => a.toLowerCase().normalize('NFKD').replace(/&/g, 'and').replace(/^the\s+/, '').replace(/[^\p{L}\p{N}]/gu, ''),
  buzz(k) { if (TG) try { TG.HapticFeedback.impactOccurred(k || 'light') } catch (e) { } },

  /* ---------- your line: a drawing like the map of a metro ---------- */
  chart(grown) {
    const P = this.picks, n = Math.max(P.length, 3), gap = 78, w = Math.max(innerWidth > 760 ? 560 : innerWidth, n * gap + 64), y = i => 62 + [0, 0, 22, 22, 0, 0, -16, -16][i % 8], x = i => (w - (n - 1) * gap) / 2 + i * gap;
    const leg = i => { const a = [x(i - 1), y(i - 1)], b = [x(i), y(i)], d = Math.abs(b[1] - a[1]), m = (a[0] + b[0]) / 2; return `M${a}L${m - d / 2} ${a[1]}L${m + d / 2} ${b[1]}L${b}` };
    let s = `<path class="gh" d="M0 ${y(0)}H${x(0)}"/>`;
    for (let i = 1; i < n; i++) s += `<path class="gh" d="${leg(i)}"/>` + (i < P.length ? `<path class="lg${grown && i === P.length - 1 ? ' new' : ''}" pathLength="1" style="stroke:${col(P[i].k)}" d="${leg(i)}"/>` : '');
    for (let i = 0; i < n; i++) { const p = P[i], up = i % 2; s += p ? `<g class="sp${grown && i === P.length - 1 ? ' new' : ''}" data-off="${i}" style="--h:${col(p.k)}"><rect x="${x(i) - 38}" y="${y(i) - 34}" width="76" height="68" fill="transparent"/><circle cx="${x(i)}" cy="${y(i)}" r="8"/><text x="${x(i)}" y="${y(i) + (up ? 28 : -18)}">${esc(p.a.length > 15 ? p.a.slice(0, 14) + '…' : p.a)}</text></g>` : `<circle class="gs" cx="${x(i)}" cy="${y(i)}" r="5"/>` }
    return `<svg width="${w}" height="124" viewBox="0 0 ${w} 124" role="img" aria-label="Your line: ${esc(P.map(p => p.a).join(', ') || 'no stops yet')}">${s}</svg>`;
  },
  line(grown) { const c = this.el().querySelector('.bl'); if (!c) return; c.innerHTML = this.chart(grown); if (grown) c.scrollTo({ left: 1e4, behavior: 'smooth' }); else c.scrollLeft = (c.scrollWidth - c.clientWidth) / 2 },
  cta() {
    const b = this.el().querySelector('.bgo'); if (!b) return; const left = 3 - this.picks.length, ok = left <= 0 || this.brought;
    b.disabled = !ok; b.textContent = ok ? 'Lay the line' : left === 3 ? 'Tap three you love' : left === 2 ? 'Two more' : 'One more';
  },
  draw() {
    const e = this.el(), more = MY.line ? '<button class="bx" data-b="gone">delete my line</button>' : '';
    e.innerHTML = `<header><h2>${this.view === 'wall' ? 'Your own line' : 'Bring your music'}</h2><button class="ib" data-b="close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header><div class="bl"></div>` + (this.view === 'wall'
      ? `<div class="bw">${this.rows.map((r, i) => this.row(r, i)).join('')}</div><div class="bs" aria-live="polite"></div><footer><label class="bi"><input class="bn" type="text" autocomplete="off" autocapitalize="words" enterkeyhint="done" maxlength="80" placeholder="Someone else" aria-label="Another artist"><button data-b="add" aria-label="Add">+</button></label><button class="btn pri bgo" data-b="go"></button><div class="bm"><button class="bx" data-b="bring">bring a list or a file</button>${more}</div></footer>`
      : `<div class="bb"><textarea rows="5" maxlength="60000" placeholder="Paste artists or tracks, one per line" aria-label="Artists or tracks"></textarea><label class="row"><div><b>A file</b><small class="bfn">your data from Spotify, Apple Music or YouTube Music, CSV, TXT</small></div><span class="m">+</span><input type="file" accept=".zip,.csv,.txt,.json,.xml,.tsv,text/plain" hidden></label><label class="row"><div><b>ListenBrainz</b><small>your name there</small></div><input class="blb" type="text" autocomplete="off" autocapitalize="off" maxlength="60" aria-label="ListenBrainz name" placeholder="name"></label><p class="small">Only artists and titles are read. The list itself is not kept.</p></div><footer><button class="btn pri bgo" data-b="brought">Lay the line</button><div class="bm"><button class="bx" data-b="back">back to the artists</button></div></footer>`);
    this.line(); if (this.view === 'wall') { this.cta(); e.querySelectorAll('.br').forEach((r, i) => { r.scrollLeft = [0, 46, 14, 70, 28, 58, 8][i] }) }
  },
  row(r, i) { return `<div class="br" data-r="${i}" style="--h:${col(r.k)};--i:${i}"><div>${r.A.map(a => this.stop(a)).join('')}</div></div>` },
  stop(a, fresh) { return `<button class="bt${this.picks.some(p => p.a === a) ? ' on' : ''}${fresh ? ' new' : ''}" data-a="${esc(a)}" aria-pressed="${this.picks.some(p => p.a === a)}"><i></i><span>${esc(a)}</span></button>` },

  tap(x) {
    const off = x.target.closest('[data-off]'); if (off && this.view === 'wall') { this.drop(this.picks[+off.dataset.off].a); return }
    const t = x.target.closest('.bt'); if (t) { const a = t.dataset.a; this.picks.some(p => p.a === a) ? this.drop(a) : this.pick(a, this.rows[+t.closest('.br').dataset.r].k, t); return }
    const g = x.target.closest('[data-g]'); if (g) { const i = this.el().querySelector('.bn'); i.value = ''; this.suggest(''); this.pick(g.dataset.g, this.home(g.dataset.g)); return }
    const l = x.target.closest('[data-n]'); if (l) { this.layer(+l.dataset.n); return }
    const b = x.target.closest('[data-b]'); if (!b) return;
    ({ close: () => this.close(), add: () => this.typed(this.el().querySelector('.bn')), go: () => this.lay({}), bring: () => { this.view = 'bring'; this.brought = null; this.draw() }, back: () => { this.view = 'wall'; this.brought = null; this.draw() }, brought: () => this.bring(), gone: () => this.gone(b), ride: () => this.ride(), again: () => { this.view = 'wall'; this.draw() } })[b.dataset.b]();
  },
  pick(a, k, t) {
    if (this.picks.length >= 40 || this.picks.some(p => p.a.toLowerCase() === a.toLowerCase())) return; this.picks.push({ a, k }); this.buzz(); this.line(true); this.cta(); this.mark(a, true); if (t) this.near(a, t);
  },
  drop(a) { this.picks = this.picks.filter(p => p.a !== a); this.line(); this.cta(); this.mark(a, false) },
  mark(a, on) { this.el().querySelectorAll('.bt').forEach(b => { if (b.dataset.a === a) { b.classList.toggle('on', on); b.setAttribute('aria-pressed', on) } }) },
  /* who plays next to the one that was tapped gets on right after it */
  async near(a, t) {
    const r = await MY.ask({ do: 'near', a }), row = t.closest('.br'); if (!r || !r.near || !t.isConnected) return; const R = this.rows[+row.dataset.r], all = new Set(this.rows.flatMap(r => r.A));
    const N = r.near.filter(n => !all.has(n) && n.length < 26 && /[a-zа-яё]/i.test(n)).slice(0, 3); if (!N.length) return;
    R.A.splice(R.A.indexOf(a) + 1, 0, ...N); t.insertAdjacentHTML('afterend', N.map(n => this.stop(n, true)).join('')); row.scrollTo({ left: t.offsetLeft - 18, behavior: 'smooth' });
  },
  suggest(v) {
    v = v.trim().toLowerCase(); const s = this.el().querySelector('.bs'), L = v.length < 2 ? [] : [...new Set(this.rows.flatMap(r => r.A))].filter(a => a.toLowerCase().split(/\s/).some((w, i) => w.startsWith(v) || !i && a.toLowerCase().startsWith(v))).filter(a => !this.picks.some(p => p.a === a)).slice(0, 4);
    s.innerHTML = L.map(a => `<button data-g="${esc(a)}">${esc(a)}</button>`).join('');
  },
  typed(i) { const v = i.value.trim(); if (v.length < 2) { i.focus(); return } const k = [...new Set(this.rows.flatMap(r => r.A))].find(a => a.toLowerCase() === v.toLowerCase()); i.value = ''; this.suggest(''); this.pick(k || v, this.home(k || v)) },
  file(f) {
    if (!f) return; if (f.size > 10e6) { toast(this.BAD.too_big); return } const r = new FileReader();
    r.onload = () => { this.upload = { name: f.name, b64: String(r.result).split(',')[1] || '' }; const n = this.el().querySelector('.bfn'); if (n) n.textContent = f.name }; r.readAsDataURL(f);
  },
  bring() { const e = this.el(), text = e.querySelector('textarea').value.trim(), lb = e.querySelector('.blb').value.trim(), o = {}; if (text) o.text = text; if (lb) o.lb = lb; if (this.upload) o.file = this.upload; if (!Object.keys(o).length && this.picks.length < 3) { toast('Paste a few artists, or choose a file'); return } this.lay(o) },

  /* ---------- laying it ---------- */
  async lay(o) {
    const e = this.el(), run = this.busy = Date.now(), ts = $('.toast'); if (ts) ts.classList.remove('on'); e.innerHTML = `<header><h2>Laying the line</h2></header><div class="bl run"></div><p class="bst" role="status">Finding your artists</p>`; this.line(); this.buzz('medium');
    let r = await MY.ask({ do: 'build', picks: this.picks.map(p => p.a), ...o }, true);
    while (r && r.busy && this.busy === run) { const s = e.querySelector('.bst'); if (s) s.textContent = (this.STEP[r.step[0]] || this.STEP.artists)(r.step); await new Promise(y => setTimeout(y, 1500)); r = await MY.ask({ do: 'state' }) }
    if (this.busy !== run) return; this.busy = 0;
    if (!r || r.bad || !r.on) { this.view = 'wall'; this.draw(); toast(r && this.BAD[r.bad] || 'The radio does not answer. Your picks are kept, try again'); return }
    this.upload = null; MY.q = []; MY.got(r); const lost = r.line.stops.length < 9 ? this.picks.filter(p => !r.line.stops.some(a => this.same(a) === this.same(p.a))).map(p => p.a) : []; if (lost.length) toast('Not found: ' + lost.slice(0, 3).join(', ')); this.picks = r.line.stops.map(a => this.picks.find(p => p.a === a) || { a, k: this.home(a) }); this.done();
  },
  done() {
    const L = MY.line, e = this.el(); this.view = 'done';
    e.innerHTML = `<header><h2>Your line is open</h2><button class="ib" data-b="close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header><div class="bl"></div><div class="bd">${L.dirs.slice(0, 4).map(([n, w], i) => `<div style="--w:${w}%;--i:${i}"><b>${esc(n || 'mixed')}</b><span>${w}%</span></div>`).join('')}</div><p class="bh">How far from what you know</p><div class="seg">${this.far.map((n, i) => `<button data-n="${i}" class="${L.layer === i ? 'on' : ''}">${n}</button>`).join('')}</div><p class="bf"></p><footer><button class="btn pri" data-b="ride">Ride</button><div class="bm"><button class="bx" data-b="again">change the stops</button></div></footer>`;
    this.line(); this.first();
  },
  first() { const f = this.el().querySelector('.bf'); if (f) f.innerHTML = '<small>First on the line</small>' + MY.q.slice(0, 3).map(n => `<b>${esc(n.artist)}</b>`).join('') },
  async layer(n) { this.el().querySelectorAll('[data-n]').forEach(b => b.classList.toggle('on', +b.dataset.n === n)); const f = this.el().querySelector('.bf'); f.classList.add('wait'); const r = await MY.ask({ do: 'layer', n }); f.classList.remove('wait'); if (r && r.on) { MY.q = []; MY.got(r); this.first() } },
  ride() { store.set('first', 1); $('.first').classList.remove('on'); this.close(); if (S.my) showTrack(true); else MY.turn(true); if (!S.on) listen() },
  async gone(b) {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'sure? delete it'; return }
    const r = await MY.ask({ do: 'forget' }); if (!r) { toast('The radio does not answer. Try again'); return } if (S.my) MY.turn(false); MY.got(r); this.picks = []; store.set('my-key', null); this.close(); mode(); toast('Your line is deleted');
  }
};
