/* rrradio players · 09.12.2026 (first version)
   One small interface over the official players, so the city and the feed never touch a media file of their own:
     YouTube   the free way: the IFrame Player API, shown on the record (YouTube's rules want the player seen, ≥200×200)
     Spotify   for supporters who have Spotify Premium: the Web Playback SDK, their own account
     Apple     for supporters who have Apple Music: MusicKit JS v3, their own account
   rrradio only picks the records; the sound always comes from the service, with its ads, counts and royalties.

   RRPlay.use(kind)                 'yt' | 'spotify' | 'apple'  (falls back to 'yt' when a paid one is locked or not set up)
   RRPlay.follow(el)                the element the YouTube player sits on (the record); it tracks its box every frame
   RRPlay.load(track, at, play)     track = { id, a, t, yt?, sp?, am? }; at = seconds to start from; resolves when it is loading
   RRPlay.play() .pause() .toggle() .seek(s) .time() .dur() .paused()
   RRPlay.on('ended' | 'state' | 'error', fn)
   RRPlay.energy(now)               { bass, flux, spec[32] } — the services give no audio data, so the visuals get a soft pulse
   RRPlay.paid()                    supporter or owner (GUESS: the Deepot key is not wired into the web app yet, see below)

   GUESSES and things to set up, marked GUESS in the code:
   - Spotify needs a client id from developer.spotify.com with this page as a redirect URI. New apps start in development
     mode (25 named users); for the public, Spotify's extended quota is needed.
   - Apple needs a MusicKit developer token (a JWT signed with a MusicKit key). It must be made on a server; this file asks
     the worker for it at /api/musickit-token, which does not exist yet.
   - Which tracks have a YouTube id: tracks from /api/tracks carry `yt` when the server knows it; the rest are looked up
     through /api/links (the same call the feed already uses for the YouTube export). */
'use strict';
(function () {
  const API = 'https://rrradio-radio.rrradio.workers.dev';
  const CFG = Object.assign({
    spotifyClientId: '',                                   /* GUESS: fill in from the Spotify developer dashboard */
    appleTokenUrl: API + '/api/musickit-token',            /* GUESS: the worker endpoint still has to be written */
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
              onReady: () => ok(),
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
    paused() { return !this.p || !this.p.getPlayerState || this.p.getPlayerState() !== 1 },
    stop() { clearTimeout(this.lockT); this.unlock(false); this.want = null; this.p && this.p.stopVideo && this.p.stopVideo() }
  };

  /* ---------- Spotify (Premium, Web Playback SDK, PKCE login: no secret on the page) ---------- */
  const SP = {
    pl: null, dev: null, st: null, ready: null, last: 0,
    token: get('sp-tok', null),
    async login() {
      if (!CFG.spotifyClientId) throw new Error('spotify-not-set-up');
      const v = [...crypto.getRandomValues(new Uint8Array(48))].map(b => ('0' + b.toString(16)).slice(-2)).join('');
      const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v));
      const ch = btoa(String.fromCharCode(...new Uint8Array(h))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      sessionStorage.setItem('rr-sp-v', v); sessionStorage.setItem('rr-sp-back', location.href);
      const q = new URLSearchParams({ client_id: CFG.spotifyClientId, response_type: 'code', redirect_uri: redirect(), code_challenge_method: 'S256', code_challenge: ch,
        scope: 'streaming user-read-email user-read-private user-modify-playback-state user-read-playback-state' });
      location.href = 'https://accounts.spotify.com/authorize?' + q;
    },
    async tokenCall(body) {
      const r = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(Object.assign({ client_id: CFG.spotifyClientId }, body)) });
      if (!r.ok) throw new Error('spotify-token ' + r.status);
      const j = await r.json(); this.token = { a: j.access_token, r: j.refresh_token || (this.token && this.token.r), exp: Date.now() + (j.expires_in - 60) * 1000 }; set('sp-tok', this.token); return this.token.a;
    },
    async access() {
      if (!this.token) throw new Error('spotify-login');
      if (Date.now() < this.token.exp) return this.token.a;
      return this.tokenCall({ grant_type: 'refresh_token', refresh_token: this.token.r });
    },
    async api(path, opt) {
      const a = await this.access();
      const r = await fetch('https://api.spotify.com/v1' + path, Object.assign({}, opt, { headers: { Authorization: 'Bearer ' + a, 'Content-Type': 'application/json' } }));
      if (r.status === 204) return null; if (!r.ok) throw new Error('spotify ' + r.status); return r.json();
    },
    boot() {
      if (this.ready) return this.ready;
      this.ready = new Promise((ok, no) => {
        window.onSpotifyWebPlaybackSDKReady = () => {
          this.pl = new Spotify.Player({ name: 'rrradio', volume: .9, getOAuthToken: cb => this.access().then(cb, () => emit('error', { svc: 'spotify', code: 'login' })) });
          this.pl.addListener('ready', ({ device_id }) => { this.dev = device_id; ok() });
          this.pl.addListener('not_ready', () => { this.dev = null });
          ['initialization_error', 'authentication_error', 'account_error'].forEach(n => this.pl.addListener(n, e => { emit('error', { svc: 'spotify', code: n, msg: e && e.message }); no(e) }));
          this.pl.addListener('player_state_changed', s => {
            const was = this.st; this.st = s; this.at = performance.now(); if (!s) return;
            /* the SDK has no "ended": the track was playing, now it is paused back at 0 */
            if (was && !was.paused && s.paused && s.position === 0 && was.position > 0) emit('ended');
            emit('state', s.paused ? 'paused' : s.loading ? 'loading' : 'playing');
          });
          this.pl.connect();
        };
        script('https://sdk.scdn.co/spotify-player.js').catch(no);
      });
      return this.ready;
    },
    async find(t) {
      const k = known(t, 'sp'); if (k) return k;
      const q = `track:${t.t.replace(/[()[\]"]/g, ' ')} artist:${first(t.a)}`;
      const r = await this.api('/search?type=track&limit=1&q=' + encodeURIComponent(q));
      const v = r && r.tracks && r.tracks.items[0] && r.tracks.items[0].id; if (v) remember(t, 'sp', v); return v;
    },
    async load(t, at, play) {
      await this.boot(); this.pl.activateElement && this.pl.activateElement();
      const id = await this.find(t); if (!id) { emit('error', { svc: 'spotify', code: 'none' }); return false }
      await this.api('/me/player/play?device_id=' + this.dev, { method: 'PUT', body: JSON.stringify({ uris: ['spotify:track:' + id], position_ms: Math.round((at || 0) * 1000) }) });
      if (!play) setTimeout(() => this.pause(), 300);
      return true;
    },
    play() { this.pl && this.pl.resume() }, pause() { this.pl && this.pl.pause() }, seek(s) { this.pl && this.pl.seek(Math.round(s * 1000)) },
    time() { const s = this.st; if (!s) return 0; return (s.position + (s.paused ? 0 : performance.now() - this.at)) / 1000 },
    dur() { return this.st ? this.st.duration / 1000 : 0 }, paused() { return !this.st || this.st.paused },
    stop() { this.pause() }
  };
  /* back from Spotify's login: swap the code for a token, then return to where the person was */
  function redirect() { return location.origin + location.pathname }
  async function spotifyReturn() {
    const q = new URLSearchParams(location.search), code = q.get('code'), v = sessionStorage.getItem('rr-sp-v');
    if (!code || !v) return;
    try { await SP.tokenCall({ grant_type: 'authorization_code', code, redirect_uri: redirect(), code_verifier: v }); RR.use('spotify') } catch (e) { console.warn(e) }
    sessionStorage.removeItem('rr-sp-v'); const back = sessionStorage.getItem('rr-sp-back') || redirect(); history.replaceState(null, '', back.replace(/[?&]code=[^&#]*/, ''));
  }

  /* ---------- Apple Music (MusicKit JS v3) ---------- */
  const AM = {
    mk: null, ready: null,
    boot() {
      if (this.ready) return this.ready;
      this.ready = (async () => {
        const tok = await fetch(CFG.appleTokenUrl).then(r => { if (!r.ok) throw new Error('apple-not-set-up'); return r.json() }).then(j => j.token);
        await new Promise((ok, no) => { document.addEventListener('musickitloaded', ok, { once: true }); script('https://js-cdn.music.apple.com/musickit/v3/musickit.js').catch(no); if (window.MusicKit && MusicKit.configure) ok() });
        this.mk = await MusicKit.configure({ developerToken: tok, app: { name: CFG.appName, build: '1' } });
        this.mk.addEventListener('playbackStateDidChange', ({ state }) => {
          const P = MusicKit.PlaybackStates;
          if (state === P.completed || state === P.ended) emit('ended');
          emit('state', state === P.playing ? 'playing' : state === P.paused ? 'paused' : state === P.loading || state === P.waiting ? 'loading' : 'idle');
        });
      })();
      return this.ready;
    },
    async login() { await this.boot(); await this.mk.authorize(); set('apple-ok', 1); RR.use('apple') },
    async find(t) {
      const k = known(t, 'am'); if (k) return k;
      const r = await this.mk.api.music('/v1/catalog/{{storefrontId}}/search', { term: first(t.a) + ' ' + t.t, types: 'songs', limit: 1 });
      const s = r && r.data && r.data.results && r.data.results.songs && r.data.results.songs.data[0]; const v = s && s.id; if (v) remember(t, 'am', v); return v;
    },
    async load(t, at, play) {
      await this.boot(); if (!this.mk.isAuthorized) await this.mk.authorize();
      const id = await this.find(t); if (!id) { emit('error', { svc: 'apple', code: 'none' }); return false }
      await this.mk.setQueue({ song: id, startPlaying: !!play }); if (at) await this.mk.seekToTime(at);
      return true;
    },
    play() { this.mk && this.mk.play() }, pause() { this.mk && this.mk.pause() }, seek(s) { this.mk && this.mk.seekToTime(s) },
    time() { return this.mk ? this.mk.currentPlaybackTime || 0 : 0 }, dur() { return this.mk ? this.mk.currentPlaybackDuration || 0 : 0 },
    paused() { return !this.mk || !this.mk.isPlaying }, stop() { this.mk && this.mk.stop() }
  };

  /* ---------- the one interface ---------- */
  const B = { yt: YTP, spotify: SP, apple: AM };
  const RR = {
    kind: 'yt', cfg: CFG,
    names: { yt: 'YouTube', spotify: 'Spotify', apple: 'Apple Music' },
    /* GUESS: who is a supporter. The extension checks a Gumroad key; the web app has no key yet, so: the owner link,
       or a plan saved on this device by a future checkout. Spotify and Apple stay paid features by choice, not by law:
       the person's own subscription is what makes that playback licensed. */
    paid: () => /owner|admin/.test(location.hash) || get('plan', '') === 'deepot',
    ready: k => k === 'yt' || (k === 'spotify' ? !!(CFG.spotifyClientId && SP.token) : k === 'apple' ? !!get('apple-ok', 0) : false),
    use(k) {
      if (!B[k]) k = 'yt';
      if (k !== 'yt' && !RR.paid()) k = 'yt';
      if (k !== RR.kind) { try { B[RR.kind].stop() } catch (e) { } }
      RR.kind = k; set('kind', k); return k;
    },
    async connect(k) { if (k === 'spotify') return SP.login(); if (k === 'apple') return AM.login() },
    warm: () => YTP.boot(),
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
  RR.kind = (() => { const k = get('kind', 'yt'); return B[k] && (k === 'yt' || RR.paid()) ? k : 'yt' })();
  RR.back = spotifyReturn();
  window.RRPlay = RR;
})();
