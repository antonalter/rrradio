/* rrradio · phone (09.12.2026)
   The second Telegram mini app: the real rrradio app (../app/) running inside an iPhone 16 Pro or a Pixel 9 frame,
   with the insets each phone and Telegram's full screen mode give it, so you see on a desktop exactly what a phone shows.
   No changes in app/: the frame is same-origin, so it writes the edges (--sat/--sab/...) straight into the app's page. */
(function () {
  'use strict';
  const W = window, D = document, H = D.documentElement;
  const TGW = W.Telegram && Telegram.WebApp;
  const TG = TGW && TGW.platform && TGW.platform !== 'unknown' ? TGW : null;
  const ver = v => { try { return !!(TG && TG.isVersionAtLeast(v)) } catch (e) { return false } };
  const RU = /^(ru|uk|be)/i.test((TG && TG.initDataUnsafe && TG.initDataUnsafe.user && TG.initDataUnsafe.user.language_code) || navigator.language || '');

  /* ---------- words ---------- */
  const T = RU ? {
    title: 'телефон', both: 'Оба', app: 'Приложение', city: 'Город', feed: 'Лента',
    foot: 'Настоящее приложение, вживую. Тяните мышью, как пальцем. Звук идёт из того телефона, по которому нажали.',
    close: 'Закрыть', closeTip: 'Здесь Telegram закрывает мини-апп', moreTip: 'Меню Telegram: настройки бота, на экран «Домой»',
    capTg: 'в Telegram, полный экран', capApp: 'с экрана «Домой»', capApk: 'приложение APK'
  } : {
    title: 'phone', both: 'Both', app: 'App', city: 'City', feed: 'Feed',
    foot: 'The real app, live. Drag with the mouse like a finger. Sound plays from the phone you tapped.',
    close: 'Close', closeTip: 'Telegram closes the mini app here', moreTip: 'Telegram menu: bot settings, add to home screen',
    capTg: 'in Telegram, full screen', capApp: 'from the home screen', capApk: 'Android app (APK)'
  };
  D.querySelectorAll('[data-i]').forEach(el => { if (T[el.dataset.i]) el.textContent = T[el.dataset.i] });
  if (RU) H.lang = 'ru';

  /* ---------- the two phones: screen size and the insets the app gets ----------
     safe = status bar / home bar (Telegram's safeAreaInset, or env(safe-area-inset-*) in a home screen app);
     tg   = Telegram's own Close and ⋯ buttons in full screen (contentSafeAreaInset). */
  const DEV = {
    ios: { name: 'iPhone 16 Pro', w: 402, h: 874, safe: { t: 62, b: 34 }, tg: { t: 46 }, frames: ['#3b3a37', '#b9a58c', '#d9d7d2', '#16161a'] },
    android: { name: 'Pixel 9', w: 412, h: 915, safe: { t: 42, b: 24 }, tg: { t: 48 }, frames: ['#202226', '#e6e1d8', '#b9c7b4', '#e8c6c0'] }
  };

  /* ---------- state: link > saved > default ---------- */
  const q = new URLSearchParams(location.search), sp = (TG && TG.initDataUnsafe && TG.initDataUnsafe.start_param) || '';
  const saved = (() => { try { return JSON.parse(localStorage.getItem('rr-phone') || '{}') } catch (e) { return {} } })();
  const pick = (k, ok, d) => { const v = q.get(k) || (sp.split(/[_-]/).find(x => ok.includes(x))) || saved[k]; return ok.includes(v) ? v : d };
  const S = {
    dev: pick('dev', ['ios', 'android', 'both'], innerWidth > 1000 ? 'both' : 'ios'),
    host: pick('host', ['tg', 'app'], 'tg'),
    page: pick('page', ['index', 'feed'], 'index'),
    frame: saved.frame || { ios: 0, android: 0 }, fsAsked: saved.fsAsked || 0
  };
  const save = () => { try { localStorage.setItem('rr-phone', JSON.stringify(S)) } catch (e) { } };

  const stage = D.querySelector('.stage'), tpl = D.getElementById('phone');

  function insets(kind) {
    const d = DEV[kind], tg = S.host === 'tg';
    return { t: d.safe.t + (tg ? d.tg.t : 0), b: d.safe.b, l: 0, r: 0, tgTop: d.safe.t + 8 };
  }

  /* ---------- write the phone's edges into the app's own page ---------- */
  function fit(frame, kind) {
    let doc; try { doc = frame.contentDocument } catch (e) { return false }
    if (!doc || !doc.documentElement || !doc.head) return false;
    const e = insets(kind), h = doc.documentElement;
    let st = doc.getElementById('rr-phone-sim');
    if (!st) { st = doc.createElement('style'); st.id = 'rr-phone-sim'; doc.head.appendChild(st) }
    st.textContent = `html{--sat:${e.t}px!important;--sab:${e.b}px!important;--sal:0px!important;--sar:0px!important}
      *{cursor:inherit}html,body{cursor:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='34' height='34'%3E%3Ccircle cx='17' cy='17' r='13' fill='%23fff' fill-opacity='.22' stroke='%23fff' stroke-opacity='.7' stroke-width='1.5'/%3E%3C/svg%3E") 17 17,pointer}
      ::-webkit-scrollbar{display:none}`;
    h.classList.remove('wide', 'web'); h.classList.add('phone', 'sim', 'sim-' + kind, S.host === 'tg' ? 'tg' : 'pwa');
    if (S.host === 'tg') h.classList.add('fs', 'tg-' + kind);
    try { frame.contentWindow.dispatchEvent(new Event('resize')) } catch (e) { }
    return true;
  }
  function watch(frame, kind) {
    let n = 0;
    const tick = () => { if (fit(frame, kind) && ++n > 3) return; if (n < 200) setTimeout(tick, 40) };
    frame.addEventListener('load', () => { n = 0; tick(); setTimeout(() => fit(frame, kind), 600) });
  }

  /* ---------- build ---------- */
  function phone(kind) {
    const el = tpl.content.firstElementChild.cloneNode(true), d = DEV[kind], e = insets(kind);
    el.classList.add(kind, 'host-' + S.host); el.dataset.kind = kind;
    el.style.setProperty('--frame', d.frames[(S.frame[kind] || 0) % d.frames.length]);
    el.querySelector('figcaption').textContent = d.name + ' · ' + (S.host === 'tg' ? T.capTg : kind === 'android' ? T.capApk : T.capApp);
    el.querySelector('.tgbar').style.top = e.tgTop + 'px';
    el.querySelector('.tgx').textContent = kind === 'ios' ? T.close : '';
    const f = el.querySelector('iframe');
    f.title = 'rrradio · ' + d.name;
    watch(f, kind);
    f.src = '../app/' + S.page + '.html?sim=' + kind + (S.host === 'tg' ? '&src=tg' : '&src=' + (kind === 'android' ? 'apk' : 'pwa'));
    el.querySelectorAll('[data-tg]').forEach(b => b.addEventListener('click', () => tip(el, b.dataset.tg === 'close' ? T.closeTip : T.moreTip)));
    return el;
  }
  function tip(el, t) {
    const n = el.querySelector('.tip'); n.textContent = t; n.classList.add('on');
    clearTimeout(n._t); n._t = setTimeout(() => n.classList.remove('on'), 1800);
  }
  function render() {
    stage.textContent = '';
    (S.dev === 'both' ? ['ios', 'android'] : [S.dev]).forEach(k => stage.appendChild(phone(k)));
    D.querySelectorAll('.seg').forEach(s => s.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === S[s.dataset.k])));
    clock(); scale();
    requestAnimationFrame(() => requestAnimationFrame(() => stage.querySelectorAll('.dev').forEach((d, i) => setTimeout(() => d.classList.add('in'), i * 120))));
    save();
  }

  /* ---------- size: the largest phone that fits, never above 1:1 ---------- */
  function scale() {
    const devs = [...stage.querySelectorAll('.dev')]; if (!devs.length) return;
    const gap = devs.length > 1 ? 56 : 0, cs = getComputedStyle(stage);
    const aw = stage.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - gap * (devs.length - 1);
    const ah = stage.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 34;
    let s = 1;
    devs.forEach(d => { const k = DEV[d.dataset.kind]; s = Math.min(s, ah / (k.h + 24), aw / devs.length / (k.w + 24)) });
    s = Math.max(.3, s);
    devs.forEach(d => d.style.setProperty('--s', s.toFixed(4)));
  }
  let rq = 0; W.addEventListener('resize', () => { cancelAnimationFrame(rq); rq = requestAnimationFrame(scale) });

  function clock() {
    const d = new Date(), t = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0');
    stage.querySelectorAll('.clock').forEach(c => c.textContent = t);
  }
  setInterval(clock, 15000);

  /* ---------- controls ---------- */
  D.querySelectorAll('.seg').forEach(s => s.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || S[s.dataset.k] === b.dataset.v) return;
    S[s.dataset.k] = b.dataset.v; haptic(); render();
  }));
  D.querySelector('.tools').addEventListener('click', e => {
    const b = e.target.closest('[data-do]'); if (!b) return; haptic();
    const a = b.dataset.do;
    if (a === 'reload') stage.querySelectorAll('iframe').forEach(f => { try { f.contentWindow.location.reload() } catch (x) { f.src = f.src } });
    if (a === 'theme') {
      stage.querySelectorAll('.dev').forEach(d => {
        const k = d.dataset.kind; S.frame[k] = ((S.frame[k] || 0) + 1) % DEV[k].frames.length;
        d.style.setProperty('--frame', DEV[k].frames[S.frame[k]]);
      }); save();
    }
    if (a === 'fs') {
      if (TG && ver('8.0')) { try { TG.isFullscreen ? TG.exitFullscreen() : TG.requestFullscreen() } catch (x) { } }
      else if (D.fullscreenElement) D.exitFullscreen().catch(() => { });
      else H.requestFullscreen && H.requestFullscreen().catch(() => { });
    }
  });
  D.addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea')) return;
    if (e.key === '1') { S.dev = 'ios'; render() } else if (e.key === '2') { S.dev = 'android'; render() } else if (e.key === '3') { S.dev = 'both'; render() }
  });
  function haptic() { try { TG && TG.HapticFeedback && TG.HapticFeedback.selectionChanged() } catch (e) { } }

  /* ---------- Telegram: this bot lives on desktops, so ask for the whole screen there ---------- */
  if (TG) {
    try { TG.ready(); TG.expand() } catch (e) { }
    try { TG.setHeaderColor('#060607'); TG.setBackgroundColor('#060607') } catch (e) { }
    if (ver('7.10')) try { TG.setBottomBarColor('#060607') } catch (e) { }
    if (ver('7.7')) try { TG.disableVerticalSwipes() } catch (e) { }
    const edges = () => {
      if (!ver('8.0')) return;
      const s = TG.safeAreaInset || {}, c = TG.contentSafeAreaInset || {};
      H.style.setProperty('--sat', ((s.top || 0) + (c.top || 0)) + 'px');
      H.style.setProperty('--sab', ((s.bottom || 0) + (c.bottom || 0)) + 'px');
      requestAnimationFrame(scale);
    };
    ['viewportChanged', 'safeAreaChanged', 'contentSafeAreaChanged', 'fullscreenChanged'].forEach(ev => { try { TG.onEvent(ev, edges) } catch (e) { } });
    edges();
    /* desktop Telegram opens a narrow window: the phones need the screen (once; the ⤢ button toggles it after) */
    if (ver('8.0') && /^(tdesktop|macos)$/.test(TG.platform) && !saved.fsAsked) { S.fsAsked = 1; try { TG.requestFullscreen() } catch (e) { } }
  }

  render();
})();
