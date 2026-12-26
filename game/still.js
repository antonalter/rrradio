/* still.js — a tool for looking at the shots, v30. Only with #still=<place> in the address. After Go live it goes to that place and puts the
   camera where the ride would have it: &s=push&u=0.6 (the way in, 0 … 1), &s=dwell (stopped at the arrival), &s=orbit&u=0.25 (the turn),
   &s=pull&u=0.5 (back). The buttons are hidden (&ui=1 keeps them). Change the address to look at another place or moment. Without #still
   it does nothing. */
(function () {
  'use strict';
  const read = () => { const q = new URLSearchParams(location.hash.slice(1)); return q.get('still') ? { id: q.get('still'), s: q.get('s') || 'push', u: +(q.get('u') || 0), ui: q.get('ui') === '1', yaw: +(q.get('yaw') || 0) } : null };
  let want = read(); if (!want) return; let tried = 0;
  const st = document.createElement('style'); st.textContent = 'body.still header,body.still footer,body.still nav,body.still #acts,body.still #hint,body.still #ad,body.still #sleeve,body.still #info,body.still #place,body.still #travel,body.still #mirage,body.still #ask{visibility:hidden!important}'; document.head.appendChild(st);
  addEventListener('hashchange', () => { want = read() });
  const hold = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, u) => a + (b - a) * u, TAU = Math.PI * 2;
  setInterval(() => {
    const C = window.CRUISE, L = window.RRLook; if (!want || !C || !C.on || !L || !L.room) return; document.body.classList.toggle('still', !want.ui);
    if (C.micro !== want.id) { window.__still = null; if (performance.now() - tried > 1500) { tried = performance.now(); C.go(want.id) } return }
    const M = L.room(want.id); if (!M) return; const r = hold(M.box.x * .34, 1, 3), z0 = M.seam + 1.3, deep = hold(Math.min(M.box.b - r - 1.6, M.box.mid + 1), z0 + 4, z0 + 19), mid = z0 + (deep - z0) * .36, u = want.u;
    let p; if (want.s === 'orbit') { const a = u * TAU; p = { x: r * (1 - Math.cos(a)), z: deep + r * Math.sin(a), yaw: a } } else if (want.s === 'dwell') p = { x: 0, z: deep + .35, yaw: 0 }; else if (want.s === 'pull') p = { x: 0, z: lerp(deep, mid, u), yaw: 0 }; else p = { x: 0, z: lerp(z0, deep, u), yaw: 0 };
    p.yaw += want.yaw; p.y = 1.6; p.pitch = 0; window.__still = p; if (C.scr) C.scr.front = false;
    const sc = window.RRSites && RRSites.screens && RRSites.screens[want.id]; document.title = `still ${want.id} ${want.s} ${u} z=${p.z.toFixed(1)} deep=${deep.toFixed(1)} back=${M.box.b.toFixed(1)} w=${M.box.x.toFixed(1)}${sc ? ' screen ' + sc.kind + ' at ' + sc.c[2].toFixed(1) : ' no screen'}`;
  }, 60);
})();
