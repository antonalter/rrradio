/* A copy of ../app/players.js for the game, with one change (v32, Anton 26 Dec): the YouTube player loads from www.youtube.com, where
   YouTube knows a signed-in Premium listener and plays without ads, only when the listener said yes to YouTube's cookies on the door
   (rr-yt-cookies = yes, kept in this browser and nothing else). Without that yes it loads from www.youtube-nocookie.com, which keeps
   YouTube's cookies until you press play. Ads are never hidden or blocked either way. */
/* rrradio players · 23.12.2026
   One small interface over the official players, one per service:
     YouTube   the IFrame Player API, shown on the record (YouTube's rules want the player seen, ≥200×200)
     Apple     the listener's own Apple Music subscription: MusicKit JS v3. Swipe feed only.
     Air       the station's own stream from the radio server, only behind the owner's key.
   For listeners rrradio only picks the records; the sound comes from the service, with its ads, counts and royalties.

   The services' terms, read 23.12.2026. Check them again before changing any of this:
   - Apple (Developer Program License Agreement 3.3.6 D): no payment for, or indirect monetising of, access to Apple Music,
     so Apple is never behind Deepot. The listener starts playback and has play, pause and skip, so it is not offered in the
     live city, which has no skip.
   - Spotify (Developer Policy, in force 07.01.2027, III.5 and IV.2): a streaming app may not be commercial and may not be
     combined with another service's streams. So there is no Spotify player here; records open in Spotify by a link.

   RRPlay.services()                the players on offer here: ['yt'] or ['yt', 'apple']
   RRPlay.use(kind)                 'yt' | 'apple'  (falls back to 'yt' when Apple is not switched on)
   RRPlay.prepare()                 load MusicKit before the tap on "Apple Music", so its sign-in window is not blocked
   RRPlay.follow(el)                the element the YouTube player sits on (the record); it tracks its box every frame
   RRPlay.load(track, at, play)     track = { id, a, t, yt?, am? }; at = seconds to start from; resolves when it is loading
   RRPlay.play() .pause() .toggle() .seek(s) .time() .dur() .paused()
   RRPlay.on('ended' | 'state' | 'error', fn)
   RRPlay.volume(0..100)            YouTube only; without a value it tells the saved one
   RRPlay.showing()                 true once a YouTube record is on the screen
   RRPlay.air(station, now)         the station live from the radio server (owner only), no seeking; now = { id, title, artist, cover }
   RRPlay.airKey = () => key        the page gives the owner's key; the player trades it for a two-day pass (airReady() does it early)
   RRPlay.energy(now)               { bass, flux, spec[32] } — the services give no audio data, so the visuals get a soft pulse

   To switch Apple Music on: put the MusicKit key into the worker (radio/tunnel/worker.js, /api/musickit-token), then set
   CFG.apple to true below. */
'use strict';
(function () {
  const API = 'https://rrradio-radio.rrradio.workers.dev';
  const CFG = Object.assign({
    apple: false,                                          /* true once the worker has the MusicKit key */
    appleTokenUrl: API + '/api/musickit-token',
    appName: 'rrradio'
  }, window.RR_PLAY_CFG || {});
  const K = 'rr-play-';
  const get = (k, d) => { try { const v = localStorage.getItem(K + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } };
  const set = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)) } catch (e) { } };
  const nm = s => String(s || '').toLowerCase().replace(/[([].*?[)\]]/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const first = a => String(a || '').split(/,\s|\s&\s|\sfeat\.?\s|\sx\s/i)[0];
  const keyOf = t => nm(first(t.a)) + '|' + nm(t.t);
  const script = src => new Promise((ok, no) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const s = document.createElement('script'); s.src = src; s.async = true; s.onload = ok; s.onerror = no; document.head.appendChild(s) });
  const ev = {}; const emit = (n, x) => (ev[n] || []).forEach(f => { try { f(x) } catch (e) { console.error(e) } });

  /* ---------- ids: where a record lives on each service (cached on the device) ---------- */
  const ids = get('ids', {});
  const remember = (t, svc, v) => { const k = keyOf(t); ids[k] = ids[k] || {}; ids[k][svc] = v; const ks = Object.keys(ids); if (ks.length > 3000) ks.slice(0, 500).forEach(x => delete ids[x]); set('ids', ids) };
  const known = (t, svc) => (t[svc]) || (ids[keyOf(t)] || {})[svc];
  async function ytId(t) {
    const k = known(t, 'yt'); if (k) return k;
    try {
      const r = await fetch(API + '/api/links', { method: 'POST', body: JSON.stringify({ items: [{ a: first(t.a), t: t.t }] }), signal: AbortSignal.timeout ? AbortSignal.timeout(7000) : undefined }).then(r => r.json());
      const v = r && r.yt && r.yt[0]; if (v) { remember(t, 'yt', v); return v }
    } catch (e) { }
    return null;
  }

  /* ---------- YouTube ---------- */
  const YTP = {
    p: null, ready: null, host: null, el: null, want: null, _ended: false,
    boot() {
      if (this.ready) return this.ready;
      const host = this.host = document.createElement('div'); host.className = 'rrplay'; host.innerHTML = '<div></div>';
      host.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;overflow:hidden;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .4s;background:#000';
      (document.querySelector('#feed,#app') || document.body).appendChild(host);
      this.ready = new Promise(ok => {
        const prev = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          prev && prev();
          let yes = false; try { yes = localStorage.getItem('rr-yt-cookies') === 'yes' } catch (x) { }
          this.p = new YT.Player(host.firstChild, {
            width: '100%', height: '100%', host: yes ? 'https://www.youtube.com' : 'https://www.youtube-nocookie.com',
            playerVars: { playsinline: 1, controls: 0, rel: 0, iv_load_policy: 3, cc_load_policy: 0, disablekb: 1, fs: 0, enablejsapi: 1, origin: location.origin },
            events: {
              onReady: () => { this.volume(get('vol', 100)); ok() },
              onStateChange: e => { const S = YT.PlayerState; if (e.data === S.PLAYING) { this.unlock(false); try { this.p.unloadModule('captions'); this.p.unloadModule('cc') } catch (x) { } } if (e.data === S.ENDED) emit('ended'); emit('state', e.data === S.PLAYING ? 'playing' : e.data === S.PAUSED ? 'paused' : e.data === S.BUFFERING ? 'loading' : 'idle') },
              /* 100 not found, 101/150 the owner does not allow embedding: the caller skips the record */
              onError: e => emit('error', { svc: 'yt', code: e.data })
            }
          });
        };
        script('https://www.youtube.com/iframe_api');
      });
      const loop = () => { requestAnimationFrame(loop); this.place() }; loop();
      return this.ready;
    },
    /* sit exactly on the record; follow its opacity so rides and swipes still look like one object */
    place() {
      const h = this.host; if (!h) return;
      const el = this.el, show = el && el.isConnected && RR.kind === 'yt' && this.want;
      if (!show) { h.style.opacity = 0; h.style.pointerEvents = 'none'; return }
      const r = el.getBoundingClientRect(); let o = 1;
      for (let n = el; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); o *= +c.opacity; if (c.visibility === 'hidden' || c.display === 'none') o = 0 }
      h.style.transform = `translate(${r.left}px,${r.top}px)`; h.style.width = r.width + 'px'; h.style.height = r.height + 'px';
      h.style.borderRadius = getComputedStyle(el).borderRadius; h.style.opacity = o;
      /* a finger has to reach YouTube's own buttons: Skip inside an ad cannot be pressed from outside the frame. RR.touch = false: only when a tap is asked for */
      const pe = o > .9 && (RR.touch || this.locked) ? 'auto' : 'none'; if (h.style.pointerEvents !== pe) h.style.pointerEvents = pe;
    },
    async load(t, at, play) {
      await this.boot(); const id = await ytId(t);
      if (!id) { emit('error', { svc: 'yt', code: 'none' }); return false }
      this.want = id;
      const o = { videoId: id, startSeconds: Math.max(0, at || 0) };
      play ? this.p.loadVideoById(o) : this.p.cueVideoById(o);
      /* 6.20: phones (iOS Safari, some webviews) refuse sound started from outside the YouTube frame until the person
         taps the frame once. If it has not started in 3.5 s, let taps reach the frame and ask for one tap. */
      clearTimeout(this.lockT);
      if (play) this.lockT = setTimeout(() => { if (this.want === id && this.p.getPlayerState && this.p.getPlayerState() !== 1 && this.p.getPlayerState() !== 2) { this.unlock(true); emit('needtap') } }, 3500);
      return true;
    },
    unlock(on) { this.locked = on; if (this.host) { if (!RR.touch) this.host.style.pointerEvents = on ? 'auto' : 'none'; this.host.classList.toggle('tap', on) } },
    play() { this.p && this.p.playVideo() }, pause() { clearTimeout(this.lockT); this.p && this.p.pauseVideo() },
    seek(s) { this.p && this.p.seekTo(Math.max(0, s), true) },
    time() { return this.p && this.p.getCurrentTime ? this.p.getCurrentTime() || 0 : 0 },
    dur() { return this.p && this.p.getDuration ? this.p.getDuration() || 0 : 0 },
    volume(v) { this.p && this.p.setVolume && this.p.setVolume(v) },
    paused() { return !this.p || !this.p.getPlayerState || this.p.getPlayerState() !== 1 },
    stop() { clearTimeout(this.lockT); this.unlock(false); this.want = null; this.p && this.p.stopVideo && this.p.stopVideo() }
  };

  /* ---------- Apple Music (MusicKit JS v3) ---------- */
  const AM = {
    mk: null, ready: null, seq: 0, over: true,
    boot() {
      if (this.ready) return this.ready;
      this.ready = (async () => {
        const tok = await fetch(CFG.appleTokenUrl).then(r => { if (!r.ok) throw new Error('apple-not-set-up'); return r.json() }).then(j => j.token);
        if (!window.MusicKit) await new Promise((ok, no) => { document.addEventListener('musickitloaded', ok, { once: true }); script('https://js-cdn.music.apple.com/musickit/v3/musickit.js').catch(no) });
        this.mk = await MusicKit.configure({ developerToken: tok, app: { name: CFG.appName, build: '1' } });
        this.mk.addEventListener('playbackStateDidChange', ({ state }) => {
          const P = MusicKit.PlaybackStates;
          /* the end of a record comes as "ended" and then "completed": tell the page once */
          if ((state === P.completed || state === P.ended) && !this.over) { this.over = true; emit('ended') }
          emit('state', state === P.playing ? 'playing' : state === P.paused ? 'paused' : state === P.loading || state === P.waiting ? 'loading' : 'idle');
        });
      })();
      this.ready.catch(() => { this.ready = null });   /* a failed start can be tried again */
      return this.ready;
    },
    async login() { await this.boot(); await this.mk.authorize(); if (!this.mk.isAuthorized) throw new Error('apple-login'); set('apple-ok', 1) },
    async find(t) {
      const k = known(t, 'am'); if (k) return k;
      const r = await this.mk.api.music('/v1/catalog/{{storefrontId}}/search', { term: first(t.a) + ' ' + t.t, types: 'songs', limit: 5 });
      const L = (r && r.data && r.data.results && r.data.results.songs && r.data.results.songs.data) || [], a = nm(first(t.a));
      const s = L.find(x => nm(x.attributes && x.attributes.artistName).includes(a)); const v = s && s.id; if (v) remember(t, 'am', v); return v;
    },
    async load(t, at, play) {
      const my = ++this.seq; this.over = true;
      await this.boot(); if (!this.mk.isAuthorized) throw new Error('apple-login');
      const id = await this.find(t); if (my !== this.seq) return false;
      if (!id) { this.mk.stop(); emit('error', { svc: 'apple', code: 'none' }); return false }
      await this.mk.setQueue({ song: id, startPlaying: !!play }); if (my !== this.seq) return false;
      this.over = false; if (at) await this.mk.seekToTime(at);
      return true;
    },
    play() { this.mk && this.mk.play() }, pause() { this.mk && this.mk.pause() }, seek(s) { this.mk && this.mk.seekToTime(s) },
    time() { return this.mk ? this.mk.currentPlaybackTime || 0 : 0 }, dur() { return this.mk ? this.mk.currentPlaybackDuration || 0 : 0 },
    paused() { return !this.mk || !this.mk.isPlaying }, stop() { this.seq++; this.over = true; this.mk && this.mk.stop() }
  };

  /* ---------- the station itself, live from the radio server (23.12.2026) ----------
     One endless MP3 per station: what everyone hears at this moment, so there is no seeking. Only for the owner's key (app.js):
     the server's library has no rights marked, so listeners get the same air through YouTube's player. */
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const AIR = {
    a: null, st: null, on: false, tries: 0, seen: 0, last: 0, an: null, cx: null, bins: null, avg: 0,
    el() {
      if (this.a) return this.a;
      const a = this.a = new Audio(); a.preload = 'none'; a.crossOrigin = 'anonymous'; this.volume(get('vol', 100));
      a.addEventListener('playing', () => { this.tries = 0; if (this.on) emit('state', 'playing') });
      a.addEventListener('error', () => this.again()); a.addEventListener('ended', () => this.again());
      /* a stream can also just stand still, without an error */
      setInterval(() => { if (!this.on || a.paused) return; if (a.currentTime !== this.last) { this.last = a.currentTime; this.seen = Date.now() } else if (Date.now() - this.seen > 12000) this.again() }, 3000);
      return a;
    },
    graph() {   /* iPhones silence sound that goes through Web Audio when the screen locks: there the visuals keep the soft pulse */
      if (IOS) return; if (this.cx) { this.cx.resume(); return }
      try { const C = this.cx = new (window.AudioContext || window.webkitAudioContext)(), an = C.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .7; C.createMediaElementSource(this.a).connect(an); an.connect(C.destination); this.an = an; this.bins = new Uint8Array(128); C.resume() } catch (e) { }
    },
    /* the server plays only to the owner. The key goes in a header and buys a pass for two days; the pass goes in the address,
       because <audio> cannot send headers and the key itself must not be in an address. Kept here, so that Play starts at once. */
    pass() { const p = get('pass', null); return p && p.exp * 1000 - Date.now() > 6e4 ? p : null },
    fetchPass() {
      return this.pq = this.pq || fetch(API + '/api/admin/pass', { headers: { 'X-Key': RR.airKey() }, cache: 'no-store' })
        .then(r => { if (r.status === 401) { set('pass', null); return 'key' } if (!r.ok) return 'off'; return r.json().then(p => { set('pass', p); return '' }) })
        .catch(() => 'off').finally(() => { this.pq = null });
    },
    load(st) { this.st = st; this.on = true; this.tries = 0; return this.start() },
    async start() {
      const a = this.el(); clearTimeout(this.T); this.seen = Date.now(); this.graph();
      const my = this.turn = (this.turn || 0) + 1, had = this.pass();
      if (!had) { emit('state', 'loading'); const e = await this.fetchPass(); if (!this.on || my !== this.turn) return false; if (e === 'key') { emit('error', { svc: 'air', code: 'key' }); return false } if (e) { this.again(); return false } }
      else if (had.exp * 1000 - Date.now() < 864e5) this.fetchPass();   /* the last day: a fresh one for next time */
      a.src = `${API}/stream/${this.st}.mp3?pass=${this.pass().pass}&t=${Date.now()}`; emit('state', 'loading');
      return a.play().then(() => true, e => { if (this.on && e.name === 'NotAllowedError') emit('error', { svc: 'air', code: 'tap' }); return false });
    },
    again() { if (!this.on) return; clearTimeout(this.T); if (this.tries === 1) set('pass', null); /* refused maybe: a new pass */ if (++this.tries > 3) { emit('error', { svc: 'air', code: 'off' }); return } this.seen = Date.now(); this.T = setTimeout(() => this.on && this.start(), this.tries * 1500) },
    pause() { this.on = false; clearTimeout(this.T); if (this.a) { this.a.pause(); this.a.removeAttribute('src'); this.a.load() } emit('state', 'paused') },
    play() { return this.load(this.st) }, stop() { this.pause(); this.meta(null) }, seek() { }, time: () => 0, dur: () => 0,
    paused() { return !this.on || !this.a || this.a.paused || this.a.readyState < 3 },
    volume(v) { if (this.a) this.a.volume = Math.max(0, Math.min(1, v / 100)) },
    /* the lock screen: what is on, play and pause; the live air has no other buttons */
    meta(t) {
      const m = navigator.mediaSession; if (!m || !window.MediaMetadata) return;
      try { m.metadata = t && new MediaMetadata({ title: t.title || '', artist: t.artist || '', album: t.album || 'rrradio', artwork: t.cover ? [{ src: `${API}/api/cover/${t.id}`, sizes: '512x512' }] : [] });
        for (const k of ['play', 'pause']) m.setActionHandler(k, t && (() => emit('remote', k))) } catch (e) { }
    },
    energy() {
      this.an.getByteFrequencyData(this.bins); const b = this.bins, spec = new Float32Array(32); for (let i = 0; i < 32; i++) spec[i] = (b[i * 3] + b[i * 3 + 1] + b[i * 3 + 2]) / 765;
      const bass = (b[1] + b[2] + b[3] + b[4]) / 1020, flux = Math.max(0, bass - this.avg); this.avg += (bass - this.avg) * .12;
      return { on: true, bass, flux: Math.min(1, flux * 3), beat: flux > .12, spec };
    }
  };

  /* ---------- the one interface ---------- */
  /* game-bc (Anton, 27 Dec): Bandcamp as a second player, for the listener to choose. Only Bandcamp's own embedded player, as the
     artist shares it (Share / Embed on the record's page), in a frame of ours; its sound is never taken out of it. It has no controls
     from outside: it starts with a press on its own Play, our Pause takes it away, the next record comes with Next or with the clock
     (Live), and it never says when a record ends. A record with no Bandcamp player here plays from YouTube, as before.
     The list of players: bandcamp.json (by YouTube id), and the ones added in this browser (rr-play-bc-mine) */
  const BCOK = /^https:\/\/bandcamp\.com\/EmbeddedPlayer\/[a-z0-9=\/_.-]+$/i;
  const BC = {
    list: {}, got: false, st: null, on: false,
    async boot() { if (this.got) return; this.got = true; try { const r = await fetch('../game-bc/bandcamp.json?v=' + Date.now().toString(36).slice(0, 5)); if (r.ok) Object.assign(this.list, (await r.json()).records || {}) } catch (e) { } Object.assign(this.list, get('bc-mine', {})) },
    of(t) { const x = t && (this.list[t.yt] || this.list[t.id]); return x && BCOK.test(x.src) ? x : null },
    src(x) { const one = /\/track=\d+/.test(x.src); return x.src.replace(/\/(size|bgcol|linkcol|artwork|tracklist|transparent)=[^/]*/g, '').replace(/\/?$/, '/') + `size=large/bgcol=0a0a0a/linkcol=e8b45a/artwork=small/tracklist=${one ? 'false' : 'true'}/transparent=true/` },
    /* the record's page on Bandcamp, from MusicBrainz (its links of releases to Bandcamp, open data): for Buy, and to find the embed code.
       Nothing is read from bandcamp.com itself: its rules forbid scripts that collect from the site */
    async page(t) { if (!t || !t.a || !t.t) return ''; const k = 'bcpage-' + (t.yt || t.id), had = get(k, null); if (had != null) return had; let u = '';
      try { const q = `artist:"${t.a.replace(/"/g, '')}" AND recording:"${t.t.replace(/"/g, '')}"`, r = await fetch(`https://musicbrainz.org/ws/2/recording?query=${encodeURIComponent(q)}&fmt=json&limit=3`).then(r => r.json()); if (!r || r.error) return '';   /* MusicBrainz busy: ask again next time, keep nothing */
        const rels = [...new Set((r.recordings || []).flatMap(x => (x.releases || []).map(y => y.id)))].slice(0, 3);
        for (const id of rels) { await new Promise(z => setTimeout(z, 1100)); const R = await fetch(`https://musicbrainz.org/ws/2/release/${id}?inc=url-rels&fmt=json`).then(r => r.json()); if (!R || R.error) return ''; const b = (R.relations || []).map(x => x.url && x.url.resource).find(x => /^https:\/\/[a-z0-9-]+\.bandcamp\.com\/(album|track)\//i.test(x || '')); if (b) { u = b; break } }
      } catch (e) { return '' } set(k, u); return u },
    host() { let h = document.getElementById('bcplay'); if (h) return h; h = document.createElement('div'); h.id = 'bcplay'; h.innerHTML = '<iframe title="Bandcamp player" allow="autoplay" loading="eager"></iframe><a class="buy" target="_blank" rel="noopener">Buy on Bandcamp</a>'; document.body.append(h);
      const st = document.createElement('style'); st.textContent = 'body.bcon #frame,body.bcon #ad,body.bcon #player{visibility:hidden!important}#bcplay{position:fixed;right:16px;top:64px;z-index:7;width:min(360px,calc(100vw - 32px));display:none;flex-direction:column;gap:6px}#bcplay.on{display:flex}#bcplay iframe{border:0;width:100%;height:var(--bch,120px);border-radius:6px;background:#0a0a0a;box-shadow:0 0 0 1px #ffffff26}#bcplay .buy{align-self:flex-end;font:600 13px/1 inherit;color:#111;background:#e8b45a;border-radius:16px;padding:8px 14px;text-decoration:none}@media (max-width:620px){#bcplay{top:auto;bottom:calc(150px + env(safe-area-inset-bottom));right:12px;width:calc(100vw - 24px)}}'; document.head.append(st); return h },
    async load(t) { await this.boot(); const x = this.of(t); if (!x) throw new Error('no bandcamp player for this record'); const h = this.host(), f = h.querySelector('iframe'), a = h.querySelector('.buy');
      this.st = t; const u = this.src(x); if (f.src !== u) f.src = u; h.style.setProperty('--bch', /tracklist=true/.test(u) ? '300px' : '120px'); a.href = /^https:\/\/[a-z0-9-]+\.bandcamp\.com\//i.test(x.url || '') ? x.url : 'https://bandcamp.com/search?q=' + encodeURIComponent([t.a, t.t].filter(Boolean).join(' '));
      h.classList.add('on'); this.on = true; document.body.classList.add('bcon'); this.sit(); emit('state', 'playing'); return true },
    /* it sits where the YouTube screen sits (#player), over its frame, which goes away meanwhile */
    sit() { if (this.loop) return; const go = () => { this.loop = this.on ? requestAnimationFrame(go) : 0; const h = document.getElementById('bcplay'), p = document.getElementById('player'); if (!h || !p) return; const r = p.getBoundingClientRect(); if (r.width > 150 && r.height > 80) { h.style.left = r.left + 'px'; h.style.top = r.top + 'px'; h.style.right = 'auto'; h.style.width = Math.max(300, r.width) + 'px' } else { h.style.left = ''; h.style.top = ''; h.style.right = ''; h.style.width = '' } }; go() },
    play() { if (this.st) return this.load(this.st) }, pause() { const h = document.getElementById('bcplay'); if (h) { h.querySelector('iframe').src = 'about:blank'; h.classList.remove('on') } this.on = false; document.body.classList.remove('bcon'); emit('state', 'paused') },
    stop() { this.pause(); this.st = null },
    /* while YouTube plays a record that is on Bandcamp: its page, under the screen */
    tag(u) { let a = document.getElementById('bclink'); if (!a) { a = document.createElement('a'); a.id = 'bclink'; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'On Bandcamp: listen and buy'; document.body.append(a); const st = document.createElement('style'); st.textContent = '#bclink{position:fixed;z-index:7;font:600 13px/1 inherit;color:#111;background:#e8b45a;border-radius:16px;padding:8px 14px;text-decoration:none;display:none}#bclink.on{display:block}body.bcon #bclink{display:none}'; document.head.append(st);
        const go = () => { requestAnimationFrame(go); if (!a.classList.contains('on')) return; const p = document.getElementById('player'), r = p && p.getBoundingClientRect(); if (r && r.width > 150) { a.style.left = (r.right - a.offsetWidth) + 'px'; a.style.top = (r.bottom + 8) + 'px'; a.style.right = 'auto' } else { a.style.left = 'auto'; a.style.right = '16px'; a.style.top = '64px' } }; go() }
      if (u) a.href = u; a.classList.toggle('on', !!u) }, seek() { }, time: () => 0, dur: () => 0, paused() { return !this.on }, volume() { }
  };
  const B = { yt: YTP, apple: AM, air: AIR, bc: BC };
  const RR = {
    kind: 'yt', cfg: CFG, touch: false,
    names: { yt: 'YouTube', apple: 'Apple Music', bc: 'Bandcamp' },
    get pref() { return get('pref', 'yt') }, set pref(k) { set('pref', k === 'bc' ? 'bc' : 'yt') },
    bc: { page: t => BC.page(t), known: t => t ? get('bcpage-' + (t.yt || t.id), '') : '', has: t => (BC.boot(), !!BC.of(t)), add(t, code) { const m = String(code || '').match(/https:\/\/bandcamp\.com\/EmbeddedPlayer\/[^"'\s>]+/i), u = m && m[0].replace(/&amp;/g, '&'), h = String(code || '').match(/href="(https:\/\/[a-z0-9-]+\.bandcamp\.com\/[^"]+)"/i); if (!u || !BCOK.test(u) || !t || !t.yt) return false; const mine = get('bc-mine', {}); mine[t.yt] = { src: u, url: h ? h[1] : '', a: t.a, t: t.t }; set('bc-mine', mine); BC.list[t.yt] = mine[t.yt]; return true }, mine: () => get('bc-mine', {}) },
    services: () => CFG.apple ? ['yt', 'apple'] : ['yt'],
    /* Telegram's and the Android app's built-in browsers have no pop-up windows, and Apple's sign-in is one */
    embedded: () => !!window.TelegramWebviewProxy || /; wv\)/.test(navigator.userAgent),
    ready: k => k === 'yt' || (k === 'apple' && CFG.apple && !!(AM.mk && AM.mk.isAuthorized)),
    prepare() { if (CFG.apple && !RR.embedded()) AM.boot().catch(e => console.warn('rrplay apple', e)) },
    use(k) {
      if (!RR.services().includes(k)) k = 'yt';
      if (k !== RR.kind) { try { B[RR.kind].stop() } catch (e) { } }
      RR.kind = k; set('kind', k); return k;
    },
    async connect(k) { if (k === 'apple') return AM.login() },
    warm: () => { if (RR.kind === 'apple') RR.prepare(); return YTP.boot() },
    /* 0 to 100, remembered; iPhones and iPads leave the volume to their own buttons */
    volume(v) { if (v == null) return get('vol', 100); set('vol', v); YTP.volume(v); AIR.volume(v) },
    /* the live air of a station, from the radio server; the next load() goes back to YouTube */
    air(st, now) { if (RR.kind !== 'air') { try { B[RR.kind].stop() } catch (e) { } RR.kind = 'air' } AIR.meta(now); return AIR.load(st) },
    airMeta: now => AIR.meta(now),
    airKey: () => '',                                      /* the page sets it: where the owner's key is kept */
    airReady: () => AIR.pass() || AIR.fetchPass(),         /* get the pass before Play is pressed (iPhones want sound right after the tap) */
    showing: () => RR.kind === 'bc' || (RR.kind === 'yt' && !!YTP.want && !!YTP.p),
    follow(el) { YTP.el = el; YTP.place() },
    on(n, f) { (ev[n] = ev[n] || []).push(f) },
    async load(t, at, play) {
      if (RR.kind === 'air') { AIR.stop(); RR.kind = 'yt' }
      if (RR.pref === 'bc' && RR.kind !== 'apple') { await BC.boot(); const k = BC.of(t) ? 'bc' : 'yt'; if (k !== RR.kind) { try { B[RR.kind].stop() } catch (e) { } RR.kind = k } if (k === 'bc') { BC.tag(''); return BC.load(t, at, play) } BC.tag(''); BC.page(t).then(u => { if (RR.kind === 'yt' && RR.pref === 'bc') BC.tag(u) }) } else BC.tag('')
      try { return await B[RR.kind].load(t, at, play) }
      catch (e) {
        console.warn('rrplay', RR.kind, e);
        if (RR.kind !== 'yt') { emit('error', { svc: RR.kind, code: 'fallback', msg: e.message }); RR.kind = 'yt'; return YTP.load(t, at, play) }
        emit('error', { svc: 'yt', code: 'load' }); return false;
      }
    },
    play: () => B[RR.kind].play(), pause: () => B[RR.kind].pause(), stop: () => B[RR.kind].stop(),
    toggle: () => RR.paused() ? RR.play() : RR.pause(),
    seek: s => B[RR.kind].seek(s), time: () => B[RR.kind].time(), dur: () => B[RR.kind].dur(), paused: () => B[RR.kind].paused(),
    /* no audio data from any service: a slow, musical-looking pulse instead, only while it plays (GUESS: 120 bpm feel) */
    energy(now) {
      if (RR.kind === 'air' && AIR.an && !AIR.paused()) return AIR.energy();
      const on = !RR.paused(), t = now / 1000, beat = Math.pow(Math.max(0, Math.cos(t * Math.PI * 2)), 8);
      const spec = new Float32Array(32);
      if (on) for (let i = 0; i < 32; i++) spec[i] = Math.max(0, .45 - i / 70 + .18 * Math.sin(t * (1.3 + i * .21) + i) + (i < 6 ? beat * .4 : 0));
      return { on, bass: on ? .25 + beat * .45 : 0, flux: on ? beat * .6 : 0, beat: on && beat > .9, spec };
    }
  };
  RR.kind = CFG.apple && get('kind', 'yt') === 'apple' && !RR.embedded() ? 'apple' : 'yt';
  try { localStorage.removeItem(K + 'sp-tok') } catch (e) { }   /* the Spotify sign-in is gone: leave no old token behind */
  window.RRPlay = RR;
})();
