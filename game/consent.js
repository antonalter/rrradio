/* consent.js (v32, Anton 26 Dec): the yes to YouTube's cookies, on the door. Ticking the box keeps rr-yt-cookies = yes in this browser and
   nothing else; players.js then loads the player from www.youtube.com, where YouTube can see a Premium listener's sign-in. Unticked, the
   player comes from www.youtube-nocookie.com. A site cannot make the browser accept cookies; the hint under it says how to allow them. */
(function () {
  'use strict';
  const st = document.createElement('style'); st.textContent = `
#ytok{display:flex;gap:9px;align-items:flex-start;max-width:52ch;margin:16px auto 0;text-align:left;font-size:13px;line-height:1.4;color:var(--soft,#bbb);cursor:pointer}
#ytok input{margin-top:2px;width:16px;height:16px;accent-color:#f2ede4;flex:none}
#ythow{max-width:60ch;margin:10px auto 0;font-size:12.5px;color:var(--soft,#aaa);text-align:left}#ythow summary{cursor:pointer;text-align:center}#ythow p{margin:8px 0 0;line-height:1.45}
@media(pointer:coarse){#ythow{display:none}}`;
  document.head.append(st);
  const box = document.querySelector('#ytok input'); if (!box) return;
  try { box.checked = localStorage.getItem('rr-yt-cookies') === 'yes' } catch (e) { }
  box.addEventListener('change', () => { try { localStorage.setItem('rr-yt-cookies', box.checked ? 'yes' : 'no') } catch (e) { } });
})();
