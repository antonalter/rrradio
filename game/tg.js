/* tg.js (v32, Anton 26 Dec): the game as the Telegram mini app. Loaded only by tg.html, after Telegram's own script. Outside Telegram it does nothing.
   Telegram's window opens to its full height, a drag in the city does not close it, its Back button walks back out of the map and the
   panels (as Esc does), and links that leave the game open in the browser rather than inside the mini app */
(function () {
  'use strict';
  const T = window.Telegram && Telegram.WebApp; if (!T || !T.initData && !T.platform || T.platform === 'unknown') return;
  document.documentElement.classList.add('tg');
  try { T.ready(); T.expand(); if (T.disableVerticalSwipes) T.disableVerticalSwipes(); T.setHeaderColor && T.setHeaderColor('#070708'); T.setBackgroundColor && T.setBackgroundColor('#070708') } catch (e) { }
  const open = () => document.querySelector('#nav, #sheet:not([hidden]), #info:not([hidden]), #line .sub.on'); let shown = false;
  setInterval(() => { const o = !!open(); if (o === shown || !T.BackButton) return; shown = o; o ? T.BackButton.show() : T.BackButton.hide() }, 300);
  if (T.BackButton) T.BackButton.onClick(() => { const t = document.activeElement && document.activeElement !== document.body ? document.activeElement : document; t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true })) });
  addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="http"]'); if (!a || a.target !== '_blank' && new URL(a.href).origin === location.origin) return; e.preventDefault(); /^https:\/\/t\.me\//.test(a.href) ? T.openTelegramLink(a.href) : T.openLink(a.href) }, true);
})();
