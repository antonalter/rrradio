/* rrradio players · 23.12.2026
   One small interface over the official players, so the city and the feed never touch a media file of their own:
     YouTube   the IFrame Player API, shown on the record (YouTube's rules want the player seen, ≥200×200)
     Apple     the listener's own Apple Music subscription: MusicKit JS v3. Swipe feed only.
   rrradio only picks the records; the sound always comes from the service, with its ads, counts and royalties.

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
          this.p = new YT.Player(host.firstChild, {
            width: '100%', height: '100%',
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
      if (!show) { h.style.opacity = 0; return }
      const r = el.getBoundingClientRect(); let o = 1;
      for (let n = el; n && n !== document.body; n = n.parentElement) { const c = getComputedStyle(n); o *= +c.opacity; if (c.visibility === 'hidden' || c.display === 'none') o = 0 }
      h.style.transform = `translate(${r.left}px,${r.top}px)`; h.style.width = r.width + 'px'; h.style.height = r.height + 'px';
      h.style.borderRadius = getComputedStyle(el).borderRadius; h.style.opacity = o;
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
    unlock(on) { this.locked = on; if (this.host) { this.host.style.pointerEvents = on ? 'auto' : 'none'; this.host.classList.toggle('tap', on) } },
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

  /* ---------- the one interface ---------- */
  const B = { yt: YTP, apple: AM };
  const RR = {
    kind: 'yt', cfg: CFG,
    names: { yt: 'YouTube', apple: 'Apple Music' },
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
    volume(v) { if (v == null) return get('vol', 100); set('vol', v); YTP.volume(v) },
    showing: () => RR.kind === 'yt' && !!YTP.want && !!YTP.p,
    follow(el) { YTP.el = el; YTP.place() },
    on(n, f) { (ev[n] = ev[n] || []).push(f) },
    async load(t, at, play) {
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
