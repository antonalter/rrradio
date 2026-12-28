/* interval.js, v35 · 26.12.2026: the intermission (Anton: «антракт с этим напоминанием»).
   While YouTube plays an ad, the station closes its doors over the room, the YouTube screen comes into the middle and the ad plays on it
   whole, and one line under it says that with YouTube Premium there are no intermissions. When the record itself runs again, the doors
   open. The game never touches the ad: it does not mute it, speed it up, skip it or lie over it. The doors stay under the player and above
   nothing of it, and the controls stay usable below them.
   How an ad is told from the record: YouTube says it is playing, but the time of the record does not move. The game cannot ask YouTube
   whether an ad plays, so this is a guess; a record frozen by a bad network looks the same and gets the doors too, until it moves. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), PL = window.RRPlay; if (!PL || !PL.on) return;
  const st = document.createElement('style'); st.textContent = `
#ivl{position:fixed;left:0;right:0;top:calc(52px + env(safe-area-inset-top));bottom:var(--foot,150px);z-index:8;pointer-events:none;overflow:hidden;visibility:hidden;transition:visibility 0s 1.1s}
#ivl i{position:absolute;top:0;bottom:0;width:50.5%;background:linear-gradient(90deg,#0b0b0e,#16161b 40%,#0e0e12);box-shadow:inset 0 0 0 1px #ffffff12;transition:transform 1.1s cubic-bezier(.7,0,.2,1)}
#ivl i::after{content:"";position:absolute;top:12%;bottom:12%;width:2px;background:color-mix(in srgb,var(--ring,#eab54e) 55%,#0000);border-radius:1px}
#ivl .l{left:0;transform:translateX(-101%)}#ivl .l::after{right:22px}#ivl .r{right:0;transform:translateX(101%)}#ivl .r::after{left:22px}
#ivl p{position:absolute;left:50%;bottom:18px;transform:translateX(-50%);margin:0;width:max-content;max-width:calc(100vw - 32px);text-align:center;font-size:13px;line-height:1.4;color:var(--soft,#b4aea4);opacity:0;transition:opacity .6s;pointer-events:auto}
#ivl p b{display:block;font-weight:400;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:var(--ring,#eab54e);margin-bottom:3px}#ivl p a{color:inherit;text-underline-offset:3px}
body.ivl #ivl{visibility:visible;transition:visibility 0s}body.ivl #ivl i{transform:none}body.ivl #ivl p{opacity:1;transition:opacity .6s .9s}
@media(prefers-reduced-motion:reduce){#ivl i{transition:none}}`; document.head.append(st);
  const box = document.createElement('div'); box.id = 'ivl'; box.setAttribute('role', 'status');
  box.innerHTML = '<i class="l"></i><i class="r"></i><p><b>Intermission</b>An ad on YouTube. With <a href="https://www.youtube.com/premium" target="_blank" rel="noopener">YouTube Premium</a> there are no intermissions.</p>';
  document.body.append(box);
  let hold = 0, state = '', last = -1, still = 0, runs = 0, open = false, mine = false, vid = '';
  PL.on('state', s => { state = s; if (s !== 'playing') { still = 0; if (open) shut(false) } });
  const C = () => window.CRUISE, front = () => C() && C().scr && C().scr.front;
  function shut(x) { if (!x && Date.now() < hold) return;
    open = x; document.body.classList.toggle('ivl', x);
    /* the YouTube screen comes into the middle for the ad, with YouTube's own button, and goes back after it if it was we who brought it */
    const b = $('#ad'); if (x && b && !front()) { mine = true; b.click() } else if (!x && mine) { mine = false; if (b && front()) b.click() }
  }
  setInterval(() => {
    const c = C(), on = c && c.on && PL.kind === 'yt' && PL.showing() && !$('#player').hidden; if (!on) { if (open) shut(false); last = -1; return }
    const v = (PL.rec && PL.rec.yt) || (c.rec && c.rec.yt) || ''; if (v !== vid) { vid = v; last = -1; still = 0; runs = 0 }
    const t = PL.time ? PL.time() : 0, moved = last >= 0 && t - last > .2; last = t;
    if (state === 'playing' && !moved) { still++; runs = 0 } else if (moved) { runs++; still = 0 }
    if (!open && still >= 4) shut(true);          /* two seconds of playing without the record moving */
    else if (open && runs >= 2) shut(false);      /* the record runs again: the doors open */
  }, 500);
  if (/ivltest/.test(location.hash)) setTimeout(() => { hold = Date.now() + 25e3; shut(true) }, 4000);   /* #ivltest: closes the doors once, to look at them */
  window.RRInterval = { get on() { return open } };
})();
