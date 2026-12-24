/* rrradio shell · 09.12.2026
   Makes the same page feel like a native app wherever it opens:
   - Telegram: full screen on phones, insets under Telegram's own buttons, no swipe-to-close, home screen shortcut
   - mobile web: installable PWA (manifest + service worker), install / "Add to Home Screen" hint, browser full screen on Android
   Writes --sat/--sab/--sal/--sar on <html>, which app.css and feed.css already use for every edge.
   Loaded before app.js / feed.js; app.js only asks RRShell for its settings rows. */
(function () {
  'use strict';
  const H = document.documentElement, W = window;
  const TGW = W.Telegram && Telegram.WebApp;
  const TG = TGW && TGW.platform && TGW.platform !== 'unknown' ? TGW : null;
  const ver = v => { try { return !!(TG && TG.isVersionAtLeast(v)) } catch (e) { return false } };
  const ua = navigator.userAgent || '';
  const IOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const PHONE = TG ? /^(ios|android|android_x)$/.test(TG.platform) : matchMedia('(pointer:coarse)').matches;
  const EMBED = /[?&]embed=1/.test(location.search), small = () => !!TG && PHONE && !!store.get('small', false);
  const STANDALONE = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('rr-shell-' + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } },
    set(k, v) { try { localStorage.setItem('rr-shell-' + k, JSON.stringify(v)) } catch (e) { } }
  };
  const visits = store.get('visits', 0) + 1; store.set('visits', visits);

  H.classList.add(TG ? 'tg' : 'web', PHONE ? 'phone' : 'wide');
  if (TG) H.classList.add('tg-' + TG.platform);
  if (STANDALONE()) H.classList.add('pwa');

  /* ---------- edges: one set of variables for every host ---------- */
  const px = n => Math.max(0, Math.round(+n || 0)) + 'px';
  function edges() {
    if (TG && ver('8.0')) {
      /* safeAreaInset = notch / home bar; contentSafeAreaInset = Telegram's own close and ⋯ buttons in full screen */
      const s = TG.safeAreaInset || {}, c = TG.contentSafeAreaInset || {};
      H.style.setProperty('--sat', px((s.top || 0) + (c.top || 0)));
      H.style.setProperty('--sab', px((s.bottom || 0) + (c.bottom || 0)));
      H.style.setProperty('--sal', px((s.left || 0) + (c.left || 0)));
      H.style.setProperty('--sar', px((s.right || 0) + (c.right || 0)));
    } else {
      ['--sat', '--sab', '--sal', '--sar'].forEach(v => H.style.removeProperty(v));
    }
    /* stable height for anything that wants it (Telegram's viewport jumps while the sheet is dragged) */
    const h = TG && TG.viewportStableHeight ? TG.viewportStableHeight : W.innerHeight;
    H.style.setProperty('--vh', px(h));
    /* the small window (24.12.2026): Telegram's half-height sheet, or half of a split screen. Telegram may keep the page taller than what
       is seen of it, so there the app takes the seen height; app.css html.mini draws the player whole and one short dock under it.
       While somebody types, the keyboard takes the height: the view stays as it was */
    const part = !!TG && PHONE && !TG.isExpanded && !TG.isFullscreen && h < W.innerHeight - 4, f = document.activeElement;
    H.classList.toggle('part', part);
    if (!(f && /^(INPUT|TEXTAREA)$/.test(f.tagName))) { const m = PHONE && !EMBED && W.innerWidth <= 480 && h < 560; H.classList.toggle('mini', m); H.classList.toggle('tiny', m && h < 430) }
    H.classList.toggle('fs', !!(TG ? TG.isFullscreen : document.fullscreenElement || STANDALONE()));
  }
  let rq = 0;
  function relayout() { edges(); cancelAnimationFrame(rq); rq = requestAnimationFrame(() => W.dispatchEvent(new Event('resize'))) }

  /* ---------- Telegram ---------- */
  function telegram() {
    if (/[?&]small=1/.test(location.search) || (TG.initDataUnsafe || {}).start_param === 'small') store.set('small', true);
    try { TG.ready(); if (!small()) TG.expand() } catch (e) { }
    if (ver('7.7')) try { TG.disableVerticalSwipes() } catch (e) { }       /* swipes are ours: they change stations */
    const bg = getComputedStyle(H).getPropertyValue('--bg').trim() || '#060607';
    try { TG.setHeaderColor(bg); TG.setBackgroundColor(bg) } catch (e) { }
    if (ver('7.10')) try { TG.setBottomBarColor(bg) } catch (e) { }
    ['viewportChanged', 'safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged'].forEach(ev => { try { TG.onEvent(ev, relayout) } catch (e) { } });
    try { TG.onEvent('fullscreenFailed', e => { H.classList.remove('fs'); if (e && e.error !== 'ALREADY_FULLSCREEN') store.set('tgfsfail', e && e.error || 1) }) } catch (e) { }
    /* full screen on phones unless the listener switched it off; desktop Telegram keeps its window */
    if (ver('8.0') && PHONE && store.get('tgfs', true) && !small() && !TG.isFullscreen) try { TG.requestFullscreen() } catch (e) { }
    if (ver('8.0')) try { TG.checkHomeScreenStatus(st => { R.homeStatus = st; if (st === 'missed' && visits >= 3 && !store.get('homeAsked', 0)) later(offer, 25000) }) } catch (e) { }
    try { TG.onEvent('homeScreenAdded', () => { R.homeStatus = 'added'; note('rrradio is on your home screen') }) } catch (e) { }
  }

  /* ---------- web: service worker, install ---------- */
  let deferred = null;
  function web() {
    if ('serviceWorker' in navigator && location.protocol === 'https:' && /\/app\//.test(location.pathname)) {
      W.addEventListener('load', () => navigator.serviceWorker.register('sw.js', { scope: './' }).catch(() => { }));
    }
    W.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; if (PHONE && visits >= 2 && !store.get('homeAsked', 0)) later(offer, 20000) });
    W.addEventListener('appinstalled', () => { deferred = null; store.set('homeAsked', 1); note('Installed · rrradio opens like an app now') });
    /* iPhone Safari never fires beforeinstallprompt: show the Share → Add to Home Screen hint instead */
    if (IOS && PHONE && !STANDALONE() && visits >= 2 && !store.get('homeAsked', 0)) later(offer, 20000);
    document.addEventListener('fullscreenchange', relayout);
    matchMedia('(display-mode: standalone)').addEventListener && matchMedia('(display-mode: standalone)').addEventListener('change', relayout);
  }

  /* ---------- small UI: one offer card, one note ---------- */
  function later(f, ms) { setTimeout(() => { if (!document.hidden) f() }, ms) }
  function card(html) {
    let c = document.querySelector('.rr-offer'); if (c) c.remove();
    c = document.createElement('div'); c.className = 'rr-offer'; c.setAttribute('role', 'dialog'); c.innerHTML = html;
    (document.querySelector('main') || document.body).appendChild(c);
    requestAnimationFrame(() => c.classList.add('on'));
    c.addEventListener('click', e => { const b = e.target.closest('[data-shell]'); if (b) { e.stopPropagation(); act(b.dataset.shell) } });
    c.addEventListener('pointerdown', e => e.stopPropagation());
    return c;
  }
  function closeCard() { const c = document.querySelector('.rr-offer'); if (c) { c.classList.remove('on'); setTimeout(() => c.remove(), 400) } }
  function note(t) { const c = card(`<p>${t}</p>`); setTimeout(closeCard, Math.max(3200, t.length * 65)); return c }
  function offer() {
    if (STANDALONE() || store.get('homeAsked', 0)) return;
    const ios = !TG && IOS;
    card(`<img src="icon.png" alt=""><div><b>rrradio on your home screen</b><small>${ios ? 'Tap <svg viewBox="0 0 24 24"><path d="M12 15V3M8 7l4-4 4 4M6 11H4v10h16V11h-2"/></svg> Share, then “Add to Home Screen”. It opens full screen, like an app.' : 'One tap from the home screen, full screen, no browser bars.'}</small></div>
      ${ios ? '' : '<button class="go" data-shell="install">Add</button>'}<button class="x" data-shell="dismiss" aria-label="Not now">×</button>`);
  }

  function act(a) {
    if (a === 'dismiss') { store.set('homeAsked', 1); closeCard(); return }
    if (a === 'install') { store.set('homeAsked', 1); closeCard(); R.install(); return }
    if (a === 'fs') { R.toggleFullscreen(); return }
    if (a === 'small') { R.setSmall(true); return }
    if (a === 'grow') { R.setSmall(false); return }
  }

  /* ---------- public ---------- */
  const R = W.RRShell = {
    tg: TG, phone: PHONE, ios: IOS, homeStatus: null,
    standalone: STANDALONE,
    canInstall() { return !STANDALONE() && (TG ? ver('8.0') && R.homeStatus !== 'added' && R.homeStatus !== 'unsupported' : !!deferred || IOS) },
    install() {
      if (TG) { if (ver('8.0')) try { TG.addToHomeScreen() } catch (e) { } return }
      if (deferred) { deferred.prompt(); deferred.userChoice.finally(() => { deferred = null }); return }
      if (IOS) { store.set('homeAsked', 0); offer() }
    },
    isFullscreen() { return TG ? !!TG.isFullscreen : !!document.fullscreenElement },
    canFullscreen() { return TG ? ver('8.0') : !STANDALONE() && !!(H.requestFullscreen) && !IOS },
    toggleFullscreen() {
      if (TG) {
        if (!ver('8.0')) return;
        const on = !TG.isFullscreen; store.set('tgfs', on); if (on) store.set('small', false);
        try { on ? TG.requestFullscreen() : TG.exitFullscreen() } catch (e) { }
        return;
      }
      if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
      else H.requestFullscreen({ navigationUI: 'hide' }).catch(() => { });
    },
    /* Telegram lets a page grow by itself, but only the listener's finger makes it lower: so leave full screen, say what to pull, and
       remember it. The next time the app does not ask for more height, and Telegram opens it at half */
    canSmall: () => !!TG && PHONE,
    isSmall: () => small(),
    setSmall(on) {
      store.set('small', on);
      if (on) { try { if (TG.isFullscreen) TG.exitFullscreen() } catch (e) { } setTimeout(() => { if (!H.classList.contains('mini')) note('Pull Telegram’s bar at the top down to the middle. Next time rrradio opens small by itself') }, 700); return }
      R.grow(); if (ver('8.0') && store.get('tgfs', true)) try { TG.requestFullscreen() } catch (e) { }
    },
    grow() { if (TG && H.classList.contains('mini')) try { TG.expand() } catch (e) { } },
    /* rows for the app's Settings sheet; clicks come back here, not to app.js */
    settingsRows() {
      const rows = [];
      if (R.canFullscreen()) rows.push(`<button class="row" data-shell="fs"><div><b>Full screen</b><small>${TG ? 'over Telegram’s header, edge to edge' : 'hide the browser bars'}</small></div><span class="tog ${R.isFullscreen() ? 'on' : ''}"></span></button>`);
      if (R.canSmall()) rows.push(`<button class="row" data-shell="${small() ? 'grow' : 'small'}"><div><b>Small window</b><small>half the screen: the video, the title, the buttons</small></div><span class="tog ${small() ? 'on' : ''}"></span></button>`);
      if (R.canInstall()) rows.push(`<button class="row" data-shell="install"><div><b>Add to home screen</b><small>${TG ? 'opens straight into rrradio, full screen' : IOS ? 'Share → Add to Home Screen' : 'install as an app'}</small></div><span class="m">＋</span></button>`);
      return rows.length ? '<h4>This device</h4>' + rows.join('') : '';
    }
  };
  /* settings rows live inside app.js's sheet: one delegated listener, then repaint the toggle */
  document.addEventListener('click', e => {
    const b = e.target.closest('#app [data-shell]'); if (!b) return;
    e.stopPropagation(); act(b.dataset.shell);
    if (/^(small|grow)$/.test(b.dataset.shell) && b.matches('.row')) { const on = R.isSmall(); b.dataset.shell = on ? 'grow' : 'small'; b.querySelector('.tog').classList.toggle('on', on) }
    if (b.dataset.shell === 'fs') setTimeout(() => { const t = b.querySelector('.tog'); t && t.classList.toggle('on', R.isFullscreen()) }, 350);
  }, true);

  /* ---------- pages: on a phone every sheet and the artist story open as a whole page ----------
     Pull down (from the top of the page) or swipe right closes it, the page follows the finger.
     Closing goes through the page's own close button, so app.js / feed.js keep their logic (Telegram Back button too). */
  const PAGES = matchMedia('(max-width: 759px), (pointer: coarse) and (max-width: 1024px)');
  const pagesOn = () => H.classList.toggle('pages', PAGES.matches);
  pagesOn(); PAGES.addEventListener && PAGES.addEventListener('change', pagesOn);
  const PAGE_SEL = '.sheet.on, .info.on';
  const closer = el => el.querySelector(':scope > [data-act=close], :scope > [data-act=readclose], :scope > .grab, :scope > .ix');
  const scroller = (el, t) => { for (let n = t; n && n !== el.parentNode; n = n.parentNode) if (n.nodeType === 1 && n.scrollHeight > n.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(n).overflowY)) return n; return el };
  let G = null;
  document.addEventListener('touchstart', e => {
    if (!H.classList.contains('pages') || e.touches.length > 1) return;
    const el = e.target.closest && e.target.closest(PAGE_SEL); if (!el || e.target.closest('textarea,input,.seg,.via')) return;
    const t = e.touches[0];
    G = { el, x: t.clientX, y: t.clientY, t: performance.now(), ax: null, sc: scroller(el, e.target), d: 0, edge: t.clientX < 32 };
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (!G) return; const t = e.touches[0], dx = t.clientX - G.x, dy = t.clientY - G.y;
    if (!G.ax) {
      if (Math.hypot(dx, dy) < 10) return;
      const vert = Math.abs(dy) > Math.abs(dx);
      if (vert && dy > 0 && G.sc.scrollTop <= 0) G.ax = 'y';                    /* pulled down at the top */
      else if (!vert && dx > 0 && (G.edge || G.el.classList.contains('info') || Math.abs(dx) > Math.abs(dy) * 2)) G.ax = 'x';
      else { G = null; return }                                                   /* an ordinary scroll */
      G.el.style.transition = 'none'; G.el.classList.add('dragging');
    }
    e.preventDefault();
    G.d = Math.max(0, G.ax === 'y' ? dy : dx);
    G.el.style.transform = G.ax === 'y' ? `translateY(${G.d}px)` : `translateX(${G.d}px)`;
    G.el.style.setProperty('--pull', Math.min(1, G.d / 240).toFixed(3));
  }, { passive: false });
  const release = () => {
    if (!G) return; const g = G; G = null; if (!g.ax) return;
    const size = g.ax === 'y' ? g.el.clientHeight : g.el.clientWidth, v = g.d / Math.max(1, performance.now() - g.t);
    const shut = g.d > size * .22 || (g.d > 50 && v > .5);
    g.el.classList.remove('dragging'); g.el.style.removeProperty('--pull');
    if (shut) {
      /* finish the motion in the same direction, then hand over to the page's own close */
      g.el.style.transition = 'transform .28s cubic-bezier(.2,.7,.2,1)';
      g.el.style.transform = g.ax === 'y' ? 'translateY(100%)' : 'translateX(100%)';
      try { TG && TG.HapticFeedback.impactOccurred('light') } catch (e) { }
      setTimeout(() => { const c = closer(g.el); g.el.style.transition = 'none'; c ? c.click() : g.el.classList.remove('on'); requestAnimationFrame(() => { g.el.style.transform = ''; requestAnimationFrame(() => { g.el.style.transition = '' }) }) }, 260);
    } else { g.el.style.transition = ''; g.el.style.transform = '' }
  };
  document.addEventListener('touchend', release); document.addEventListener('touchcancel', release);

  edges();
  W.addEventListener('resize', edges);
  if (TG) telegram(); else web();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) relayout() });
})();
