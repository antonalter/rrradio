/* get.js (27 Dec 2026, Anton: the landing leads to the app in the browser and to the extension, whatever the device). One quiet card at
   the foot: what fits this device and browser. The app runs in any browser and installs to the home screen or the dock; on a computer
   it also comes as an extension that plays on the YouTube page itself. Free, with YouTube's own player and its ads, and links to buy the
   music and to the streaming services. A × puts the card away for good (rr-get-off). */
(function () {
  'use strict';
  try { if (localStorage.getItem('rr-get-off') === '1') return } catch (e) { }
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, and = /Android/i.test(ua), mob = ios || and || /Mobi/i.test(ua);
  const ff = /Firefox\//.test(ua), edge = /Edg\//.test(ua), opera = /OPR\//.test(ua), chrome = /Chrome\//.test(ua) && !edge && !opera, safari = /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg\//.test(ua), mac = /Macintosh/.test(ua) && !ios;
  const APP = 'game-v37/', EXT = 'game-v37/ext/rrradio-extension.zip', FFX = 'game-v37/ext/rrradio-firefox.zip';
  const W = {
    en: { h: 'rrradio, free in your browser', s: 'With YouTube’s own player and its ads, and links to buy the music or to play it on your streaming service.', open: 'Open rrradio',
      ios: 'For an app on your home screen: in Safari press Share, then Add to Home Screen.', iosx: 'For an app on your home screen, open this page in Safari, then Share, Add to Home Screen.',
      and: 'For an app on your home screen: the browser’s menu, then Install app or Add to Home screen.', mac: 'For an app in your Dock: in Safari, File, then Add to Dock.',
      desk: 'It installs as an app too: the install icon at the end of the address bar.', ext: n => `Or as an extension for ${n}, on the YouTube page itself`, get: 'Download', how: 'How to install', no: 'Not now' },
    ru: { h: 'rrradio бесплатно в браузере', s: 'Со своим плеером YouTube и его рекламой, и со ссылками, где купить музыку или включить её в вашем стриминге.', open: 'Открыть rrradio',
      ios: 'Чтобы было приложение на экране «Домой»: в Safari «Поделиться», затем «На экран „Домой“».', iosx: 'Чтобы было приложение на экране «Домой», откройте эту страницу в Safari, затем «Поделиться», «На экран „Домой“».',
      and: 'Чтобы было приложение на главном экране: меню браузера, затем «Установить приложение» или «Добавить на главный экран».', mac: 'Чтобы было приложение в Dock: в Safari «Файл», затем «Добавить в Dock».',
      desk: 'Его можно поставить и как приложение: значок установки в конце адресной строки.', ext: n => `Или расширением для ${n}, прямо на странице YouTube`, get: 'Скачать', how: 'Как поставить', no: 'Не сейчас' } };
  const go = () => {
    const L = W[(document.documentElement.lang || 'en').slice(0, 2)] || W.en, c = document.createElement('aside'); c.id = 'rrget'; c.setAttribute('aria-label', L.h);
    const name = edge ? 'Edge' : opera ? 'Opera' : ff ? 'Firefox' : 'Chrome';
    const tip = ios ? (safari ? L.ios : L.iosx) : and ? L.and : mac && safari ? L.mac : (chrome || edge) ? L.desk : '';
    const ext = !mob && (chrome || edge || opera || ff) ? `<p class="e">${L.ext(name)}: <a href="${ff ? FFX : EXT}" download>${L.get}</a> · <a href="#install">${L.how}</a></p>` : '';
    c.innerHTML = `<button class="x" type="button" aria-label="${L.no}">×</button><b>${L.h}</b><p>${L.s}</p><a class="go" href="${APP}">${L.open}</a>${tip ? `<p class="t">${tip}</p>` : ''}${ext}`;
    c.querySelector('.x').onclick = () => { try { localStorage.setItem('rr-get-off', '1') } catch (e) { } c.remove() };
    const st = document.createElement('style'); st.textContent = '#rrget{position:fixed;right:calc(16px + env(safe-area-inset-right));top:calc(76px + env(safe-area-inset-top));width:min(400px,calc(100vw - 24px));z-index:50;padding:14px 16px 12px;border-radius:14px;background:#0b0b0cf0;color:#eee;box-shadow:0 0 0 1px #ffffff22,0 10px 40px #000a;font:13px/1.45 system-ui,sans-serif}#rrget b{display:block;font-size:15px;margin:0 24px 4px 0}#rrget p{margin:4px 0;color:#bbb}#rrget a{color:inherit}#rrget .go{display:inline-block;margin:6px 0 2px;padding:8px 16px;border-radius:18px;background:#eee;color:#111;text-decoration:none;font-weight:600}#rrget .x{position:absolute;right:8px;top:6px;border:0;background:none;color:#aaa;font-size:20px;cursor:pointer}#rrget .e{font-size:12px}';
    document.head.append(st); document.body.append(c) };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', () => setTimeout(go, 1200)); else setTimeout(go, 1200);
})();
