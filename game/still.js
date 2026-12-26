/* still.js — a tool for looking at the shots, v30. Only with #still=<place>&t=<seconds> in the address: after Go live it goes to that place
   and holds the camera at that second of its ride, with the buttons hidden, so that a picture of the frame can be taken. Change the address
   to look at another place or second. Without #still it does nothing. */
(function () {
  'use strict';
  const read = () => { const q = new URLSearchParams(location.hash.slice(1)); return q.get('still') ? { id: q.get('still'), t: +q.get('t') || 0, ui: q.get('ui') === '1' } : null };
  let want = read(); if (!want) return; let at = '';
  const st = document.createElement('style'); st.textContent = 'body.still header,body.still footer,body.still nav,body.still #acts,body.still #hint,body.still #ad,body.still #sleeve,body.still #info,body.still #place,body.still #travel,body.still #mirage,body.still #ask{visibility:hidden!important}'; document.head.appendChild(st);
  addEventListener('hashchange', () => { want = read(); at = '' });
  setInterval(() => {
    const C = window.CRUISE; if (!want || !C || !C.on) return; document.body.classList.toggle('still', !want.ui);
    if (at !== want.id) { if (C.micro !== want.id) C.go(want.id); at = want.id; return }
    C.at = want.t; if (C.scr) C.scr.front = false; const f = C.film || {}; document.title = `still ${want.id} t=${want.t} of ${f.all ? f.all.toFixed(1) : '?'} eye ${f.eye ? f.eye.z.toFixed(1) : '-'}`;
  }, 80);
})();
