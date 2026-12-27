/* intro.js, v37 · 27.12.2026: the first run (Anton, 02:48–02:50: «философия проекта и бренда… простой эффективный тест из 3 вопросов для
   первоначальной настройки радио… спокойный интротрек эмбиентный из State Library, пока проходит текст… позволь тоннелю увидеть тебя»).
   Only on the test copy /game-first/ (or ?first in the address). A calm record from State Library's Archive plays while a few lines are
   read over the tunnel's pupil; then three questions lean the radio towards some stations and set how far it digs. The answers stay in
   this browser (rr-live-me, as every heart does); nothing is sent. YouTube's player stays above this page, whole. Skip is always there. */
(function () {
  'use strict';
  if (!/\/game-first\//.test(location.pathname) && !/[?&]first\b/.test(location.search)) return;
  try { if (localStorage.getItem('rr-first-done') && !/[?&]again\b/.test(location.search)) return; localStorage.setItem('rr-welcomed', '1') } catch (e) { }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, TAU = Math.PI * 2, $ = s => document.querySelector(s);
  const LINES = ['Let the tunnel see you.', 'Its empty middle is a pupil, and it looks back.', 'Every heart, every skip, every record you let run teaches it who you are. When something really hits you, it widens a little.', 'Behind it there is no bottom: the Void, the endless dig of the Deepot, for records you don\u2019t know yet.', 'Three questions, and it can begin.'];
  const Q = [
    ['What should the radio be for you right now?', [['A quiet room to think', { clock: 2 }], ['A floor to move on', { club: 2 }], ['A window onto the whole world', { global: 2 }], ['Something dark and heavy', { cellar: 2 }]]],
    ['Pick a sound.', [['Guitars and voices by the water', { tube: 2 }], ['Out this week, still warm', { fresh: 2 }], ['Rare grooves and old soul', { taste: 1.5, global: .5 }], ['Machines and a pulse', { club: 1, cellar: 1 }]]],
    ['How far may it take you from what you know?', [['Stay close to my sound', { d: 0 }], ['Mostly near, now and then a door', { d: 1 }], ['Far from my usual', { d: 2 }], ['Into the Void', { d: 3 }]]]];
  const FIRST = { fresh: 'fresh/gate-a', tube: 'tube/pier', global: 'global/lagos', club: 'club/mirror', clock: 'clock/reading', cellar: 'cellar/cable', taste: 'taste/soul' };
  const st = document.createElement('style'); st.textContent = `
#rrfirst{position:fixed;inset:0;z-index:60;background:#050506;color:#f2efe8;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 24px calc(9vh + env(safe-area-inset-bottom));text-align:center;transition:opacity 1.2s}
#rrfirst.out{opacity:0;pointer-events:none}#rrfirst canvas{position:absolute;inset:0;width:100%;height:100%}
#rrfirst .say{position:relative;max-width:34em;font-size:clamp(19px,2.6vw,28px);line-height:1.4;min-height:3.2em;transition:opacity .9s}#rrfirst .say.h{opacity:0}
#rrfirst .opts{position:relative;display:flex;flex-wrap:wrap;gap:10px;justify-content:center;max-width:720px;margin-top:20px;transition:opacity .6s}
#rrfirst button{font:inherit;font-size:16px;border:0;border-radius:24px;padding:12px 20px;background:#ffffff14;color:inherit;cursor:pointer;box-shadow:0 0 0 1px #ffffff26}#rrfirst button:hover,#rrfirst button:focus-visible{background:#ffffff26}
#rrfirst .go{background:#f2efe8;color:#111;font-weight:600}#rrfirst .skip{position:absolute;right:calc(18px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));font-size:13px;padding:8px 14px;background:none;box-shadow:none;color:#a9a49b}
#rrfirst .n{position:relative;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#a9a49b;margin-bottom:10px}`; document.head.append(st);
  const box = document.createElement('div'); box.id = 'rrfirst'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'rrradio, the first ride');
  box.innerHTML = '<canvas aria-hidden="true"></canvas><div class="n"></div><p class="say" aria-live="polite">Music you don\u2019t know yet.</p><div class="opts"><button class="go" type="button">Begin</button></div><button class="skip" type="button">Skip</button>';
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), say = box.querySelector('.say'), opts = box.querySelector('.opts'), num = box.querySelector('.n');
  let pup = 0, pg = 0, live = true, t0 = performance.now(); const seed = {}; let deep = 1;
  /* the tunnel and its pupil: thin rings going in, a dark middle that breathes and widens at every answer */
  function draw(now) { if (!live) return; requestAnimationFrame(draw); const d = Math.min(2, devicePixelRatio || 1), w = innerWidth, h = innerHeight; if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d) }
    const t = calm ? 0 : (now - t0) / 1000, cx = w / 2, cy = h * .38, R = Math.min(w, h) * .42; pg *= .985; pup += (pg - pup) * .05; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const z0 = (t * .12) % 1; for (let i = 24; i > 0; i--) { const z = i - z0, r = R * 3 / (z + 2), a = Math.min(.5, 1.6 / z); g.strokeStyle = `rgba(234,181,78,${a * .55})`; g.lineWidth = Math.max(.6, 1.4 / Math.sqrt(z)); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke() }
    const pr = R * (.11 + .015 * Math.sin(t * .7) + .09 * pup), gr = g.createRadialGradient(cx, cy, pr * .6, cx, cy, pr * 2.4); gr.addColorStop(0, '#000'); gr.addColorStop(.4, 'rgba(0,0,0,.85)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, pr * 2.4, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(242,239,232,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, pr, 0, TAU); g.stroke() }
  const wait = ms => new Promise(r => setTimeout(r, calm ? Math.min(ms, 400) : ms));
  const show = async txt => { say.classList.add('h'); await wait(700); say.textContent = txt; say.classList.remove('h') };
  const ask = (q, list) => new Promise(res => { opts.textContent = ''; for (const [label, val] of list) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.onclick = () => { pg = 1; res(val) }; opts.append(b) } opts.querySelector('button').focus() });
  function done(skipped) { live = false; box.classList.add('out'); setTimeout(() => box.remove(), 1300); try { localStorage.setItem('rr-first-done', '1') } catch (e) { }
    if (skipped) return; try { if (window.RRMe && RRMe.seed) RRMe.seed(seed) } catch (e) { } const C = window.CRUISE; if (!C) return;
    try { if (C.depth) C.depth(deep) } catch (e) { } const top = Object.keys(seed).sort((a, b) => seed[b] - seed[a])[0]; try { if (top && FIRST[top]) C.go(FIRST[top]) } catch (e) { } if (window.RRPupil) RRPupil.open(1, 6000) }
  async function run() { opts.textContent = ''; const enter = $('#enter'); if (enter) enter.click();
    /* a calm record from State Library's Archive while the lines are read */
    setTimeout(() => { try { window.CRUISE && CRUISE.go('clock/archive') } catch (e) { } }, 1200);
    for (const l of LINES) { await show(l); await wait(Math.max(3200, l.length * 65)) }
    for (let i = 0; i < Q.length; i++) { num.textContent = `${i + 1} of 3`; await show(Q[i][0]); const v = await ask(Q[i][0], Q[i][1]); if ('d' in v) deep = v.d; else for (const k in v) seed[k] = (seed[k] || 0) + v[k]; opts.textContent = '' }
    num.textContent = ''; await show(deep === 3 ? 'The Void is looking back. Go deeper whenever you like.' : 'It sees you now.'); await wait(2200); done(false) }
  box.querySelector('.go').onclick = () => run(); box.querySelector('.skip').onclick = () => { const e = $('#enter'); if (e && !$('#door.gone')) e.click(); done(true) };
  const put = () => { document.body.append(box); requestAnimationFrame(draw) }; if (document.readyState !== 'loading') put(); else addEventListener('DOMContentLoaded', put);
})();
