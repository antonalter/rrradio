/* install.js (v32, Anton 26 Dec): rrradio as an app on the home screen, the dock or the Start menu, without any shop.
   Chrome, Edge, Samsung Internet (Android, Windows, Mac, Linux): the browser offers it, and a button on the door asks it to.
   iPhone and iPad: Safari has no such question, so the door says where Add to Home Screen is. Safari on a Mac: File, Add to Dock.
   Once it runs as an app, nothing of this shows. The box for YouTube's cookies stays on the door: on Android and computers the app shares
   the browser's sign-in to YouTube, on an iPhone the home-screen app has a storage of its own */
(function () {
  'use strict';
  const me = document.currentScript && document.currentScript.src, app = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  /* the keeper of the files: only on the game's own page, not in Telegram's copy of it */
  if (me && 'serviceWorker' in navigator && location.protocol === 'https:' && location.pathname.startsWith(new URL('./', me).pathname)) addEventListener('load', () => navigator.serviceWorker.register(new URL('sw.js', me)).catch(() => { }));
  if (app || window.Telegram && Telegram.WebApp && Telegram.WebApp.initData) return;
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, mac = /Macintosh/.test(ua) && !ios, safari = /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg\//.test(ua);
  const st = document.createElement('style'); st.textContent = `#rrinst{margin:14px auto 0;max-width:52ch;font-size:12.5px;line-height:1.45;color:var(--soft,#aaa);text-align:center}#rrinst button{font:inherit;font-size:13px;padding:7px 16px;border-radius:18px;border:1px solid #ffffff33;background:none;color:inherit;cursor:pointer}#rrinst button:hover{background:#ffffff12}#rrinst svg{width:14px;height:14px;vertical-align:-2px;fill:currentColor}`; document.head.append(st);
  const door = () => document.querySelector('#door'), put = n => { const d = door(); if (!d || document.querySelector('#rrinst')) return; const w = document.createElement('div'); w.id = 'rrinst'; w.append(n); d.append(w) }, gone = () => { const w = document.querySelector('#rrinst'); if (w) w.remove() };
  const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l4 4-1.4 1.4L13 6.8V15h-2V6.8L9.4 8.4 8 7zM5 11h3v2H7v6h10v-6h-1v-2h3v10H5z"/></svg>';
  if (ios && safari) { const p = document.createElement('p'); p.style.margin = 0; p.innerHTML = `As an app on your home screen: press ${SHARE} Share, then <b>Add to Home Screen</b>.`; addEventListener('DOMContentLoaded', () => put(p)); if (document.readyState !== 'loading') put(p); return }
  if (mac && safari) { const p = document.createElement('p'); p.style.margin = 0; p.innerHTML = 'As an app in your Dock: <b>File</b>, then <b>Add to Dock</b>.'; addEventListener('DOMContentLoaded', () => put(p)); if (document.readyState !== 'loading') put(p); return }
  let ask = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Install rrradio as an app'; b.onclick = async () => { const a = ask; ask = null; if (!a) return; a.prompt(); try { await a.userChoice } catch (x) { } gone() }; put(b) });
  addEventListener('appinstalled', gone);
})();
