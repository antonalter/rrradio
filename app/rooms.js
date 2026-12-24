/* rrradio app · rooms in Deepot: a listener's own place with its own air (the server part is radio/rooms.py, the picture rrroom.js).
   A room behaves like a station: everybody in it hears the same record at the same second, nothing skips. While you are in one,
   S.room is that "station" and S.ch is Deepot. Making rooms, the list and bringing records belong to Deepot; anybody may listen by a link.
   Loaded before app.js and uses it only when called. Until the server says on:true nothing of this is seen. */
'use strict';
const ROOMS = {
  on: false, v: null, f: null, pics: {}, want: null, last: 0,
  free: () => typeof paid !== 'function' || paid(),
  key() { let k = store.get('roomkey', ''); if (!k) { k = [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); store.set('roomkey', k) } return store.get('roomkey', '') },
  async ask(o) {
    try { const r = await fetch(API + '/api/rooms', { method: 'POST', body: JSON.stringify({ key: this.key(), ...(TG && TG.initData ? { init: TG.initData } : {}), ...o }) }); return r.ok || r.status === 400 ? await r.json() : null } catch (e) { return null }
  },
  /* asks and says what went wrong in the server's own words */
  async tell(o) { const r = await this.ask(o); if (!r || !r.on) { toast('The rooms do not answer. Try again in a minute'); return null } if (r.error) { toast(r.error); return null } if (r.room && S.room && r.room.id === S.room.id) this.got(r.room); return r },

  start() {
    const place = RRGrow.place, view = ACT.view; RRGrow.place = id => /^taste\/room/.test(id) ? { id, parent: 'taste', name: S.room ? S.room.name : 'Rooms', tags: [] } : place(id);
    ACT.view = () => { view(); if (S.room && S.view === 'place') { S.micro = 'taste/room-' + S.room.id; paint(); mode() } };
    Object.assign(ACT, { rooms: () => this.sheetAll(), room: () => this.sheetRoom(), roommake: () => this.sheetForm(), roomedit: () => this.sheetForm(this.v), roomleave: () => this.leave() });
    $('.sheet').addEventListener('click', e => this.click(e)); $('.sheet').addEventListener('input', e => this.typed(e)); $('.sheet').addEventListener('submit', e => { e.preventDefault(); this.search() });
    const link = () => { const m = /^#room=([\w-]{4,20})$/.exec(location.hash) || /^room_([\w-]{4,20})$/.exec(TG && TG.initDataUnsafe && TG.initDataUnsafe.start_param || ''); return m && m[1] };
    this.want = link(); addEventListener('hashchange', () => { if (/^#room=/.test(location.hash) && link()) this.enter(link()) });
    if (this.want) { $('.first').classList.remove('on'); store.set('first', 1) }
    this.ask(this.want ? { do: 'open', id: this.want } : { do: 'list' }).then(r => { this.on = !!(r && r.on); if (!this.on) { if (this.want) toast('The rooms are closed at the moment. Here is the city, live') } else if (this.want) r.room ? this.enter(this.want, r.room) : toast(r.error || 'This room is closed'); mode() });
    setInterval(() => this.poll(), 10000); return !!this.want;
  },
  button() { return !this.on ? '' : S.room ? '<button class="myb" data-act="room">the room ›</button>' : S.ch === 'taste' ? '<button class="myb" data-act="rooms">rooms ›</button>' : '' },
  mode() { const r = this.v, n = r.live; return `<i></i><b>${esc(r.name)}</b><span>${n > 1 ? n + ' listening' : 'room'}</span>` + this.button() },

  /* ---------- in the room: the same calls the stations get ---------- */
  take(v) {
    this.v = { ...v, shelf: null }; const old = S.room && S.room.id === v.id ? S.room : null, a = v.air, was = old && old.now, t = Date.now() / 1e3 - (a ? a.pos : 0);
    const rec = x => ({ id: x.id, artist: x.a, title: x.t, yt: x.yt, dur: x.dur || 0, cover: false, why: x.why || (x.new ? 'new in this room' : 'from the shelf') });
    let now = a ? { ...rec(a), started: t } : { id: 'empty', none: 1, artist: v.name, title: 'The shelf is empty', dur: 0, cover: false, started: t, why: v.mine ? 'put a record on it' : 'come back later' };
    if (was && was.id === now.id) { was.why = now.why; was.dur = was.dur || now.dur; if (Math.abs(was.started - t) > 3 && v.live) was.started = t; now = was }
    S.room = { id: v.id, name: v.name, now, next: v.next.map(rec), listeners: v.live }; RRRoom.now = { look: v.look, seed: v.seed, people: Math.max(v.live, S.on ? 1 : 0) };
  },
  async poll(more) {
    if (!S.room) return; const id = S.room.id, n = S.room.now, plays = S.on && playing === 'taste|' + n.id;
    const r = await this.ask({ do: 'open', id, on: S.on, nick: store.get('nick', ''), ...(plays && PL.dur() > 0 ? { of: n.id, dur: PL.dur(), at: PL.time() } : {}), ...more }); if (!S.room || S.room.id !== id) return;
    if (r && r.room) { this.lost = 0; this.got(r.room) } else if (r && r.error) { toast(r.error); this.leave() } else if (++this.lost === 3) toast('The room does not answer');
  },
  /* the record is over, or YouTube refuses it: ask at once what is on */
  async over(bad) {
    const n = S.room.now; this.no = bad ? (this.no || 0) + 1 : 0; if (this.no > 4) { this.no = 0; stop(); toast('These records cannot be played here. Try again later'); return }
    await this.poll({ [bad ? 'bad' : 'end']: n.id }); if (S.room && S.room.now === n) bad ? toast('This record cannot be played here · the next one comes on its own') : tune();   /* the only record of the room plays again */
  },
  got(v) { const n = S.room.now; this.take(v); mode(); this.turn(n) },
  /* after every answer: another record is on */
  turn(n) { if (S.room.now.id === n.id) return; heard(true); showTrack(); tune() },
  /* play pressed: the room is told a moment later, when the player knows where it is */
  wake() { this.clock(S.room.now); setTimeout(() => this.poll(), 1200) },
  /* a room nobody listens to stands still */
  clock(n) { const a = this.v.air, d = PL.dur(); if (!S.on && !this.v.live && a) n.started = Date.now() / 1e3 - a.pos; if (S.on && d > 0 && playing === 'taste|' + n.id) { n.dur = d; if (PL.time() > 5) this.no = 0 } },
  say(kind) { const n = S.room.now; if (!n.none) this.ask({ do: 'say', id: S.room.id, track: n.id, kind }).then(r => { if (r && r.room && S.room && S.room.id === r.room.id) this.got(r.room) }) },

  async enter(id, room) {
    if (S.ride) return; const v = room || ((await this.tell({ do: 'open', id, on: false, nick: store.get('nick', '') })) || {}).room; if (!v) return;
    heard(false); if (S.my) MY.turn(false, false); if (!S.room) S.back = S.ch && S.ch !== 'taste' || this.free() && S.ch ? S.ch : firstStation(); face(false); S.room = null; this.take(v);
    S.ch = 'taste'; S.view = 'place'; viewLabel(); S.micro = 'taste/room-' + v.id; playing = null; closeSheet(); closeMap(); closeInfo(); paint(); showTrack(true); signal('room');
    this.no = 0; const sw = $('.sweep'); sw.textContent = v.name; sw.style.color = col('taste'); sw.classList.remove('fly'); void sw.offsetWidth; sw.classList.add('fly'); if (S.on) { tune(); this.wake() }
  },
  /* out of the room; to: the station the listener chose, without one back to where they came from */
  leave(to) {
    if (!S.room) return; const id = S.room.id; heard(false); this.ask({ do: 'open', id, on: false }); S.room = null; this.v = null; playing = null; closeSheet(); if (/^taste\/room/.test(S.micro)) S.micro = null; S.view = store.get('view', 'platform'); viewLabel(); if (/^#room=/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search);
    if (to) { paint(); return } const k = S.back || firstStation(); setStation(k); if (S.on) tune();
  },

  /* ---------- pictures of rooms ---------- */
  pic(look, seed) {
    const k = [look, seed, RRColor.now.bg, RRColor.now.fg].join(); if (this.pics[k]) return this.pics[k]; const c = document.createElement('canvas'), W = 320, H = 200; c.width = W; c.height = H; const s = new RRStops({ bg: RRColor.now.bg, fg: RRColor.now.fg, col });
    s.draw(c.getContext('2d'), 'taste/room', { W, H, t: 2, b: .4, move: .5, spec: Float32Array.from({ length: 32 }, (_, i) => .15 + .45 * Math.abs(Math.sin(i * 1.7 + seed % 7))), room: { look, seed, people: 0 } }); return this.pics[k] = c.toDataURL('image/jpeg', .82);
  },
  img(r) { return `<img src="${this.pic(r.look, r.seed)}" alt="" width="320" height="200">` },
  card(r) { return `<button class="rmc" data-room="${esc(r.id)}">${this.img(r)}<b>${esc(r.name)}</b><small>${r.now ? `<i class="lv"></i>${r.live} in · ${esc(r.now.a)}` : esc(r.artists.join(', '))}</small>${r.nick || r.mine ? `<small class="by">${r.mine ? r.hidden ? 'yours · not in the list, reported' : r.open ? 'yours' : 'yours · only by link' : 'by ' + esc(r.nick)}</small>` : ''}</button>` },
  async sheetAll() {
    if (!this.free()) { sheetDeepot('Rooms are part of Deepot: make your own, or walk into the ones other diggers keep. With a link from a friend you can always listen.'); return }
    sheet('<h3>Rooms</h3><p class="small">Opening the doors…</p>'); const r = await this.tell({ do: 'list' }); if (!r) { closeSheet(); return }
    sheet(`<h3>Rooms</h3><p class="rml">Every room is somebody’s shelf of records, on the air. Whoever is in hears the same second.</p>
     <h4>Yours</h4><div class="rmg">${r.mine.map(x => this.card(x)).join('')}${r.mine.length < r.most ? '<button class="rmc new" data-act="roommake"><span>+</span><b>Make a room</b><small>name, place, records</small></button>' : ''}</div>
     <h4>Open doors</h4>${r.rooms.length ? `<div class="rmg">${r.rooms.map(x => this.card(x)).join('')}</div>` : '<p class="rml">No open rooms yet. The first one could be yours.</p>'}`);
  },

  /* ---------- make a room, change a room ---------- */
  hearts: () => taste.get('likes', []).filter(l => l.a && l.t).map(l => ({ a: l.a, t: l.t, ...(/^[\w-]{11}$/.test(l.yt || '') ? { yt: l.yt } : {}) })),
  sheetForm(v) {
    if (!this.free()) return this.sheetAll(); this.f = v ? { id: v.id, name: v.name, about: v.about, look: v.look, seed: v.seed, auto: v.auto, far: v.far, open: v.open, guests: v.guests, nick: v.nick } : { name: '', about: '', look: RRRoom.LOOKS[Math.random() * 6 | 0], seed: 1 + (Math.random() * 1e9 | 0), auto: 1, far: 1, open: true, guests: false, nick: store.get('nick', ''), songs: [] };
    const f = this.f, inp = (k, l, m, ph) => `<label class="rmf"><span>${l}</span><input data-f="${k}" maxlength="${m}" value="${esc(f[k])}" placeholder="${ph}" autocomplete="off"></label>`;
    sheet(`<h3>${v ? 'Your room' : 'A new room'}</h3><div class="rmp"></div>${inp('name', 'Name', 40, 'Night shift')}${inp('about', 'In one line', 140, 'what is it for')}
     ${v ? '' : `<h4>Records</h4><div class="rmr"></div>${this.finder()}`}
     <h4>New music</h4>${this.seg('auto', ['None', 'Some', 'Half', 'Mostly'])}<p class="rml" data-say="auto"></p><div data-far>${this.seg('far', ['Close', 'Further', 'Far out'])}<p class="rml">How far it may go from the records on the shelf. A new one plays once and leaves, unless somebody gives it a heart.</p></div>
     <h4>Door</h4>${this.seg('open', ['Only by link', 'Open to all'])}<button class="row" data-fl="guests"><div><b>Guests bring records</b><small>up to five each</small></div><span class="tog"></span></button>${inp('nick', 'Your name in the rooms', 24, 'optional, others see it')}
     <button class="btn pri rmgo" data-r="save">${v ? 'Save' : 'Open the room'}</button>${v ? '<button class="btn rmx" data-r="remove">Remove the room</button>' : ''}`); this.fresh();
  },
  finder: () => `<form class="rms"><input type="search" enterkeyhint="search" placeholder="Artist – Title, or search" aria-label="Add a record" autocomplete="off"><button class="btn">Add</button></form><div class="rmh"></div><details class="rmt"><summary>Paste a list</summary><textarea rows="5" placeholder="Artist - Title, one on each line" aria-label="A list of records"></textarea><button class="btn" data-r="paste">Put them on the shelf</button></details>${ROOMS.hearts().length ? `<button class="btn rmw" data-r="hearts">♥ Take my hearts · ${ROOMS.hearts().length}</button>` : ''}`,
  seg: (k, L) => `<div class="seg" data-seg="${k}">${L.map((n, i) => `<button data-v="${i}">${n}</button>`).join('')}</div>`,
  fresh() {   /* draws only what a choice changes, so the fields keep the cursor */
    const f = this.f, s = $('.sheet'); if (!f || !s.querySelector('.rmp')) return;
    s.querySelectorAll('[data-seg]').forEach(g => g.querySelectorAll('button').forEach(b => { const on = +b.dataset.v === +f[g.dataset.seg]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on) }));
    s.querySelector('[data-fl=guests] .tog').classList.toggle('on', f.guests); s.querySelector('[data-far]').hidden = !f.auto;
    s.querySelector('[data-say=auto]').textContent = ['Only the records on the shelf.', 'Every fourth record is new to this room.', 'Every second record is new to this room.', 'Three of four records are new to this room.'][f.auto] + (f.auto ? ' Needs records by three artists.' : '');
    const p = s.querySelector('.rmp'), key = f.look + f.seed; if (p.dataset.k !== key) { p.dataset.k = key; p.innerHTML = `<div class="big">${this.img(f)}<button class="btn" data-r="dice">Furnish again</button></div><div class="rmk">${RRRoom.LOOKS.map(l => `<button data-look="${l}" class="${l === f.look ? 'on' : ''}" aria-pressed="${l === f.look}">${this.img({ look: l, seed: f.seed })}<small>${RRRoom.NAME[l]}</small></button>`).join('')}</div>`; const on = p.querySelector('.rmk .on'); on && (p.querySelector('.rmk').scrollLeft = on.offsetLeft - 60) }
    const r = s.querySelector('.rmr'); if (r) r.innerHTML = f.songs.length ? f.songs.map((x, i) => `<div class="row"><div><b>${esc(x.t)}</b><small>${esc(x.a)}</small></div><button class="ib" data-r="un" data-i="${i}" aria-label="Take off">×</button></div>`).join('') : '<p class="rml">Three or more records tell the room what it is about.</p>';
  },
  /* records go to the form of a new room, or straight on the shelf of the one you are in */
  async put(L) {
    if (!L.length) { toast('One record on each line: Artist - Title'); return false }
    if (this.f && !this.f.id && $('.sheet .rmr')) { const k = x => nm(x.a) + '|' + nm(x.t), have = new Set(this.f.songs.map(k)), n = this.f.songs.length; L.forEach(x => { if (!have.has(k(x)) && this.f.songs.length < 300) { have.add(k(x)); this.f.songs.push(x) } }); toast(this.f.songs.length > n ? `${this.f.songs.length - n} on the shelf` : 'Already on the shelf'); this.fresh(); return true }
    const r = await this.tell({ do: 'add', id: this.v.id, songs: L }); if (r) { toast(`${r.added} on the shelf`); this.sheetRoom(r.room) } return !!r;
  },
  lines: t => String(t).split(/\n/).map(l => l.replace(/^\s*(\d{1,4}[.)]\s+|[•*·▪►-]\s+)/, '').split(/\s+[-–—―]\s+/)).filter(p => p.length > 1 && p[0].trim() && p[1].trim()).map(p => ({ a: p[0].trim().slice(0, 120), t: p.slice(1).join(' - ').trim().slice(0, 160) })).slice(0, 300),
  async search() {
    const i = $('.sheet .rms input'), out = $('.sheet .rmh'), q = i.value.trim(); if (!q) return; const L = this.lines(q); if (L.length) { if (await this.put(L)) { const j = $('.sheet .rms input'); if (j) j.value = '' } return }
    out.innerHTML = '<p class="rml">Looking…</p>'; const w = q.replace(/[^\p{L}\p{N}' ]+/gu, ' ').trim(), my = this.sn = (this.sn || 0) + 1; let R = null;
    try { R = (await (await fetch('https://musicbrainz.org/ws/2/recording/?fmt=json&limit=25&query=' + encodeURIComponent(`(${w}) AND status:official AND video:false`))).json()).recordings || [] } catch (e) { }
    if (my !== this.sn || !out.isConnected) return; const seen = new Set(), S_ = (R || []).map(x => ({ a: (x['artist-credit'] || []).map(c => c.name + (c.joinphrase || '')).join(''), t: x.title })).filter(x => { const k = nm(x.a) + '|' + nm(x.t); return x.a && x.t && !seen.has(k) && seen.add(k) }).slice(0, 8); this.found = S_;
    out.innerHTML = S_.length ? S_.map((x, n) => `<button class="row" data-r="hit" data-i="${n}"><div><b>${esc(x.t)}</b><small>${esc(x.a)}</small></div><span class="m">+</span></button>`).join('') : `<p class="rml">${R ? 'Nothing found.' : 'The search does not answer.'} You can type it whole: Artist – Title</p>`;
  },
  async save(b) {
    const f = this.f; if (f.name.trim().length < 2) { toast('Give the room a name'); $('.sheet [data-f=name]').focus(); return } if (!f.id && !f.songs.length) { toast('Put at least one record on the shelf'); return } if (this.busy) return; this.busy = true; b.classList.add('wait');
    const r = await this.tell({ ...f, do: f.id ? 'set' : 'make', open: !!+f.open }); this.busy = false; b.classList.remove('wait'); if (!r) return; store.set('nick', f.nick.trim()); this.f = null;
    if (f.id) { mode(); toast('Saved'); this.sheetRoom() } else { await this.enter(r.room.id, r.room); if (S.room && !S.on) listen(); toast('Your room is open') }
  },

  /* ---------- the room you are in ---------- */
  link: id => LANDING + 'app/#room=' + id,
  async share() {
    const u = this.link(this.v.id), t = `${this.v.name}: a room on rrradio`; if (TG) { TG.openTelegramLink('https://t.me/share/url?url=' + encodeURIComponent(u) + '&text=' + encodeURIComponent(t)); return }
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: t, url: u }) } catch (e) { } return } try { await navigator.clipboard.writeText(u); toast('The link is copied') } catch (e) { prompt_(u) }
    function prompt_(u) { const i = document.createElement('input'); i.className = 'rmu'; i.readOnly = true; i.value = u; $('.sheet .rma').after(i); i.select() }
  },
  async sheetRoom(v) {
    if (!S.room) return; this.f = null; if (!v) { const r = await this.tell({ do: 'open', id: S.room.id, on: S.on, full: 1, nick: store.get('nick', '') }); if (!r || !S.room) return; v = r.room }
    const who = v.nicks.length ? v.nicks.map(esc).join(', ') + (v.in > v.nicks.length ? ` and ${v.in - v.nicks.length} more` : '') : v.in > 1 ? v.in + ' people' : 'only you', add = (v.mine || v.guests) && this.free(), have = new Set(v.shelf.map(x => nm(x.a) + '|' + nm(x.t)));
    this.gone = v.gone; const rec = (x, tail) => `<div class="row"><div><b>${esc(x.t)}</b><small>${esc(x.a)}${x.why ? ' · ' + esc(x.why) : ''}</small></div>${tail}</div>`;
    sheet(`<h3>${esc(v.name)}</h3>${v.about ? `<p class="rml">${esc(v.about)}</p>` : ''}<p class="rml">${v.nick ? 'Kept by ' + esc(v.nick) + ' · ' : ''}In the room now: ${who}</p>
     <div class="rma"><button class="btn pri" data-r="share">Invite</button>${v.mine ? '<button class="btn" data-act="roomedit">Change</button>' : ''}<button class="btn" data-act="roomleave">Leave</button></div>
     ${v.few ? '<p class="rml note">New music starts when there are records by three artists on the shelf.</p>' : v.auto && !v.ready && v.looking ? '<p class="rml note">Looking for new music…</p>' : ''}
     <h4>Coming up</h4>${v.next.map(x => rec(x, x.new ? '<span class="m">new</span>' : '')).join('') || '<p class="rml">Nothing yet.</p>'}
     ${add ? `<h4>Bring a record</h4>${this.finder()}` : ''}
     ${v.gone.length && v.mine ? `<h4>New ones that passed</h4>${v.gone.map((x, i) => rec({ ...x, why: '' }, have.has(nm(x.a) + '|' + nm(x.t)) ? '<span class="m">on the shelf</span>' : `<button class="ib" data-r="back" data-i="${i}" aria-label="Put on the shelf">+</button>`)).join('')}` : ''}
     <h4>The shelf · ${v.shelf.length}</h4>${v.shelf.map(x => rec({ ...x, why: x.guest ? 'from a guest' : '' }, (x.h ? `<span class="m">♥ ${x.h}</span>` : '') + (x.own ? `<button class="ib" data-r="drop" data-i="${x.id}" aria-label="Take off">×</button>` : ''))).join('')}
     <h4>More</h4>${this.free() ? '<button class="row" data-act="rooms"><div><b>All rooms</b></div><span class="m">›</span></button>' : ''}${v.mine ? '' : '<button class="row" data-r="report"><div><b>Report this room</b><small>something in its name or text is not right</small></div></button>'}${deskKey() || taste.get('okey', '') ? '<button class="row" data-r="hide"><div><b>Owner: take it off the list</b><small>the link keeps working</small></div></button>' : ''}`);
  },
  /* the record that is on, for one of your rooms */
  row() { return this.on && this.free() && !S.room && nowOn() ? '<button class="row" data-r="keep"><div><b>Put this record in a room</b><small>one of yours in Deepot</small></div><span class="m">+</span></button>' : '' },
  async keep(to) {
    const n = nowOn(), x = { a: n.artist, t: n.title, yt: n.yt }; if (to) { const r = await this.tell({ do: 'add', id: to, songs: [this.rec] }); if (r) { closeSheet(); toast('On the shelf of ' + r.room.name) } return }
    this.rec = x; const r = await this.tell({ do: 'list' }); if (!r) return; if (!r.mine.length) { this.sheetForm(); this.put([x]); return }
    sheet(`<h3>Which room?</h3><p class="rml">${esc(x.t)} · ${esc(x.a)}</p><div class="rmg">${r.mine.map(m => this.card(m).replace('data-room', 'data-keep')).join('')}</div>`);
  },

  typed(e) { const k = e.target.dataset.f; if (k && this.f) this.f[k] = e.target.value },
  click(e) {
    const c = s => e.target.closest(s); let b;
    if (b = c('[data-room]')) { const id = b.dataset.room; if (S.room && S.room.id === id) closeSheet(); else this.enter(id).then(() => S.room && !S.on && listen()); return } if (b = c('[data-keep]')) { this.keep(b.dataset.keep); return }
    if (this.f) { if (b = c('[data-seg] button')) { this.f[b.parentNode.dataset.seg] = +b.dataset.v; this.fresh(); return } if (c('[data-fl]')) { this.f.guests = !this.f.guests; this.fresh(); return } if (b = c('[data-look]')) { this.f.look = b.dataset.look; this.fresh(); return } }
    if (!(b = c('[data-r]'))) return; const i = b.dataset.i, w = b.dataset.r;
    if (w === 'dice') { this.f.seed = 1 + (Math.random() * 1e9 | 0); this.fresh() } else if (w === 'un') { this.f.songs.splice(+i, 1); this.fresh() } else if (w === 'hit') this.put([this.found[+i]]); else if (w === 'hearts') this.put(this.hearts()); else if (w === 'save') this.save(b); else if (w === 'share') this.share(); else if (w === 'keep') this.keep();
    else if (w === 'paste') { const t = $('.sheet .rmt textarea'); this.put(this.lines(t.value)).then(ok => { if (ok) t.value = '' }) } else if (w === 'back') { const x = this.gone[+i]; this.put([{ a: x.a, t: x.t, yt: x.yt }]) }
    else if (w === 'drop') this.tell({ do: 'drop', id: this.v.id, track: i }).then(r => r && this.sheetRoom(r.room)); else if (w === 'report') this.tell({ do: 'report', id: this.v.id }).then(r => { if (r) { closeSheet(); toast('Thank you. We will look at it') } })
    else if (w === 'hide') fetch(API + '/api/admin/rooms', { method: 'POST', headers: { 'X-Key': taste.get('okey', '') || deskKey() }, body: JSON.stringify({ id: this.v.id, do: 'hide' }) }).then(r => toast(r.ok ? 'Off the list' : 'The key was not accepted'), () => toast('The radio server does not answer'));
    else if (w === 'remove') { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Press again: the room and its shelf are gone for good'; return } this.tell({ do: 'remove', id: this.f.id }).then(r => { if (r) { this.leave(); toast('The room is gone') } }) }
  }
};
