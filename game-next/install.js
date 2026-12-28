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
  if (app || window.Telegram && Telegram.WebApp && Telegram.WebApp.initData || /-extension:$/.test(location.protocol)) return;
  /* v37 (Anton, 27 Dec): one quiet offer on the door, the one that fits this device and browser; a × puts it away for good (rr-inst-off) */
  try { if (localStorage.getItem('rr-inst-off') === '1') return } catch (e) { }
  const ua = navigator.userAgent, ios = /iPhone|iPad|iPod/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1, mac = /Macintosh/.test(ua) && !ios, safari = /Safari\//.test(ua) && !/Chrome|Chromium|CriOS|FxiOS|EdgiOS|Edg\//.test(ua);
  const st = document.createElement('style'); st.textContent = `#rrinst{margin:14px auto 0;max-width:52ch;font-size:12.5px;line-height:1.45;color:var(--soft,#aaa);text-align:center}#rrinst button{font:inherit;font-size:13px;padding:7px 16px;border-radius:18px;border:1px solid #ffffff33;background:none;color:inherit;cursor:pointer}#rrinst button:hover{background:#ffffff12}#rrinst svg{width:14px;height:14px;vertical-align:-2px;fill:currentColor}#rrinst .x{border:0;padding:2px 8px;margin-left:6px;opacity:.6}#rrinst details{margin-top:8px}#rrinst summary{cursor:pointer}#rrinst ol{text-align:left;margin:6px auto 0;padding-left:20px;max-width:44ch}#rrinst a{color:inherit}`; document.head.append(st);
  const door = () => document.querySelector('#door'), put = n => { const d = door(); if (!d || document.querySelector('#rrinst')) return; const w = document.createElement('div'); w.id = 'rrinst'; w.append(n); const x = document.createElement('button'); x.type = 'button'; x.className = 'x'; x.textContent = '×'; x.setAttribute('aria-label', 'Do not offer this again'); x.onclick = () => { try { localStorage.setItem('rr-inst-off', '1') } catch (e) { } w.remove() }; w.append(x); if (EXT) w.append(EXT); d.append(w) }, gone = () => { const w = document.querySelector('#rrinst'); if (w) w.remove() };
  const mob = ios || /Android|Mobi/i.test(ua), ff = /Firefox\//.test(ua), chromium = /Chrome\//.test(ua) && !/Edg\/|OPR\//.test(ua), edge = /Edg\//.test(ua), opera = /OPR\//.test(ua);
  const here = me ? new URL('../game-v37/ext/', me).href : '';
  let EXT = null;
  if (!mob && here && (chromium || edge || opera || ff)) {
    EXT = document.createElement('details'); const name = edge ? 'Edge' : opera ? 'Opera' : ff ? 'Firefox' : 'Chrome';
    EXT.innerHTML = ff ? `<summary>Or as an extension for Firefox, on the YouTube page itself</summary><ol><li>Download <a href="${here}rrradio-firefox.zip" download>rrradio for Firefox</a>.</li><li>Open <b>about:debugging</b>, This Firefox, <b>Load Temporary Add-on</b>, and pick the file. Firefox keeps it until it restarts, until the extension is in Firefox's own shop.</li></ol>`
      : `<summary>Or as an extension for ${name}, on the YouTube page itself</summary><ol><li>Download <a href="${here}rrradio-extension.zip" download>rrradio for ${name}</a> and unzip it.</li><li>Open <b>${edge ? 'edge' : opera ? 'opera' : 'chrome'}://extensions</b>, turn on <b>Developer mode</b>, press <b>Load unpacked</b> and pick the folder.</li></ol><p>Until it is in the browser's own shop, it is installed this way.</p>`;
    if (mac && safari) EXT = null }
  if (!mob && !EXT && !(mac && safari)) { /* a computer whose browser takes neither: the app, if the browser asks, and nothing else */ }
  const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l4 4-1.4 1.4L13 6.8V15h-2V6.8L9.4 8.4 8 7zM5 11h3v2H7v6h10v-6h-1v-2h3v10H5z"/></svg>';
  if (ios && safari) { const p = document.createElement('p'); p.style.margin = 0; p.innerHTML = `As an app on your home screen: press ${SHARE} Share, then <b>Add to Home Screen</b>.`; addEventListener('DOMContentLoaded', () => put(p)); if (document.readyState !== 'loading') put(p); return }
  if (mac && safari) { const p = document.createElement('p'); p.style.margin = 0; p.innerHTML = 'As an app in your Dock: <b>File</b>, then <b>Add to Dock</b>.'; addEventListener('DOMContentLoaded', () => put(p)); if (document.readyState !== 'loading') put(p); return }
  let ask = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Install rrradio as an app'; b.onclick = async () => { const a = ask; ask = null; if (!a) return; a.prompt(); try { await a.userChoice } catch (x) { } gone() }; put(b) });
  addEventListener('appinstalled', gone);
  if (/Android/i.test(ua) && ff) { const p = document.createElement('p'); p.style.margin = 0; p.innerHTML = 'As an app on your home screen: open the menu <b>⋮</b>, then <b>Install</b> or <b>Add to Home screen</b>.'; addEventListener('DOMContentLoaded', () => put(p)); if (document.readyState !== 'loading') put(p) }
  /* a computer: if the browser does not ask about the app, the extension's line still shows */
  if (!mob && EXT) setTimeout(() => { if (!document.querySelector('#rrinst')) put(document.createTextNode('')) }, 2500);
})();
