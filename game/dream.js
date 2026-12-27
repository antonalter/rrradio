/* dream.js, v37 · 27.12.2026 (Anton: «эффект дрим машины… надетый как в оригинале на виниловый проигрыватель»). At the six places of
   Lakefield (Anton, 02:01), a Dreamachine after Brion Gysin and Ian Sommerville: a slotted cylinder on the turntable, turning, and a warm light behind
   it that rises and falls about ten times a second, to be watched with the eyes closed.
   Flicker in this band can bring on a seizure in people with photosensitive epilepsy. So, always:
   - it is never started by itself, by a recommendation or by idling: only by its button, and only after the warning is confirmed, every time;
   - the light only rises and falls softly (a sine, never on and off) and its brightness changes by less than 9% of the screen's whole range,
     under the 10% that WCAG counts as a flash; warm amber, never saturated red; the intensity starts low;
   - Stop is always on the screen; any key or a tap anywhere but the slider stops it at once; it stops by itself after 12 minutes;
   - with "reduce motion" asked by the system, it is not offered at all;
   - YouTube's player stays above it, seen and whole. */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const HERE = new Set(['tube/pier', 'tube/lido', 'tube/boathouse', 'tube/fog', 'tube/weir', 'tube/croft']), MAX = 12 * 60e3, CAP = .085, Y0 = .12, BASE = [1, .402, .045], YB = .2126 * BASE[0] + .7152 * BASE[1] + .0722 * BASE[2];
  const enc = v => Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - .055));
  const col = Y => { const k = Y / YB; return `rgb(${BASE.map(c => enc(Math.min(1, c * k))).join(',')})` };
  const st = document.createElement('style'); st.textContent = `
#rrdreamb{position:fixed;left:calc(16px + env(safe-area-inset-left));top:calc(96px + env(safe-area-inset-top));z-index:9;padding:8px 14px;border-radius:18px;background:#ffffff14;color:var(--ink,#eee);font:inherit;font-size:13px;display:none}#rrdreamb.on{display:block}
#rrdream{position:fixed;inset:0;z-index:65;display:none;color:#f3e6d6}#rrdream.on{display:block}#rrdream canvas{position:absolute;inset:0;width:100%;height:100%}
#rrdream .warn,#rrdream .ctl{position:absolute;left:50%;transform:translateX(-50%);width:min(520px,calc(100vw - 32px))}
#rrdream .warn{top:50%;transform:translate(-50%,-50%);background:#0b0a09f2;padding:22px 22px 18px;border-radius:16px;box-shadow:0 0 0 1px #ffffff26;font-size:15px;line-height:1.55}
#rrdream .warn h2{margin:0 0 8px;font-size:20px}#rrdream .warn b{color:#ffd29a}#rrdream button{font:inherit;padding:9px 16px;border-radius:20px;border:0;margin:12px 8px 0 0;cursor:pointer}
#rrdream .go{background:#f3e6d6;color:#111;font-weight:600}#rrdream .no{background:#ffffff1f;color:inherit}
#rrdream .ctl{bottom:calc(18px + env(safe-area-inset-bottom));display:flex;gap:12px;align-items:center;justify-content:center;font-size:13px;background:#0b0a09b3;padding:10px 14px;border-radius:24px}
#rrdream .ctl .stop{margin:0;background:#f3e6d6;color:#111;font-weight:700;padding:10px 22px}#rrdream .ctl input{width:120px}`; document.head.append(st);
  const btn = document.createElement('button'); btn.id = 'rrdreamb'; btn.type = 'button'; btn.textContent = 'Dreamachine';
  const box = document.createElement('div'); box.id = 'rrdream'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Dreamachine');
  box.innerHTML = `<canvas></canvas><div class="warn"><h2>Dreamachine</h2><p><b>Flickering light.</b> Do not use it if you or anyone in your family has epilepsy, or if flashing light has ever made you unwell. Stop at once if you feel dizzy, sick or strange.</p><p>Brion Gysin and Ian Sommerville made the first one in Paris around 1960, at the Beat Hotel: a slotted cylinder turning on a record player around a light bulb, watched with closed eyes. This one is its soft copy on the screen.</p><p>Sit about 30 cm from the screen, close your eyes and face it. The light here stays soft and low, and it stops by itself after 12 minutes. Any key or a tap stops it.</p><button class="go" type="button">I understand, start</button><button class="no" type="button">Not now</button></div><div class="ctl" hidden><button class="stop" type="button">Stop</button><label>Light <input type="range" min="0.1" max="1" step="0.05" value="0.3" aria-label="Light"></label><label>Speed <input type="range" min="8" max="13" step="0.5" value="10" aria-label="Flickers a second"></label></div>`;
  let on = false, t0 = 0, raf = 0;
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), warn = box.querySelector('.warn'), ctl = box.querySelector('.ctl'), [li, sp] = box.querySelectorAll('input');
  const stop = () => { on = false; cancelAnimationFrame(raf); box.classList.remove('on'); ctl.hidden = true; warn.hidden = false };
  const draw = now => { if (!on) return; raf = requestAnimationFrame(draw); const t = (now - t0) / 1000; if (now - t0 > MAX) return stop();
    const d = devicePixelRatio || 1, w = innerWidth, h = innerHeight; if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d) }
    /* the machine: a bulb inside a slotted cylinder on the turntable. Its N slots throw N soft beams that sweep the room; a place on the
       screen gets a beam f times a second. Shadow and beam differ by under CAP in brightness, and the beams' edges are soft */
    const N = 8, f = +sp.value, A = CAP * +li.value, om = 2 * Math.PI * f / N, a0 = om * t, cx = w / 2, cy = h * .58, Rr = Math.hypot(w, h);
    g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = col(Y0); g.fillRect(0, 0, w, h);
    const beam = col(Y0 + A), half = Math.PI / N * .55;
    for (const [k, al] of [[1, .35], [.7, .35], [.4, .3]]) { g.globalAlpha = al; g.fillStyle = beam; g.beginPath(); for (let n = 0; n < N; n++) { const c = a0 + n * 2 * Math.PI / N, hw = half * k; g.moveTo(cx, cy); g.arc(cx, cy, Rr, c - hw, c + hw); g.closePath() } g.fill() }
    g.globalAlpha = 1;
    /* the bulb's glow, steady, and the cylinder on the platter, faint, its slots going round */
    const gl = g.createRadialGradient(cx, cy, 0, cx, cy, Math.min(w, h) * .22); gl.addColorStop(0, col(Y0 + A)); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gl; g.fillRect(0, 0, w, h);
    const R = Math.min(w, h) * .12; g.strokeStyle = 'rgba(40,20,0,.12)'; g.lineWidth = 1.5;
    g.beginPath(); g.ellipse(cx, cy + R * 1.5, R * 2.1, R * .5, 0, 0, 2 * Math.PI); g.stroke();
    g.beginPath(); g.ellipse(cx, cy - R * 1.3, R * .9, R * .22, 0, 0, 2 * Math.PI); g.stroke(); g.beginPath(); g.ellipse(cx, cy + R * 1.3, R * .9, R * .22, 0, 0, 2 * Math.PI); g.stroke();
    g.beginPath(); g.moveTo(cx - R * .9, cy - R * 1.3); g.lineTo(cx - R * .9, cy + R * 1.3); g.moveTo(cx + R * .9, cy - R * 1.3); g.lineTo(cx + R * .9, cy + R * 1.3); g.stroke();
    for (let n = 0; n < N; n++) { const b = a0 + n * 2 * Math.PI / N; if (Math.cos(b) < 0) continue; const X = cx + Math.sin(b) * R * .9; g.beginPath(); g.moveTo(X, cy - R * 1.1); g.lineTo(X, cy + R * 1.1); g.stroke() } };
  const start = () => { warn.hidden = true; ctl.hidden = false; on = true; t0 = performance.now(); raf = requestAnimationFrame(draw) };
  box.querySelector('.go').onclick = e => { e.stopPropagation(); start() }; box.querySelector('.no').onclick = e => { e.stopPropagation(); stop() };
  box.querySelector('.stop').onclick = e => { e.stopPropagation(); stop() };
  box.addEventListener('pointerdown', e => { if (on && !e.target.closest('input,label')) stop() });
  addEventListener('keydown', e => { if (on && !(e.target.tagName === 'INPUT' && /Arrow/.test(e.key))) { e.preventDefault(); stop() } else if (!on && box.classList.contains('on') && e.key === 'Escape') stop() }, true);
  addEventListener('visibilitychange', () => { if (document.hidden && on) stop() });
  btn.onclick = () => { box.classList.add('on'); warn.hidden = false; ctl.hidden = true };
  addEventListener('DOMContentLoaded', () => { document.body.append(btn, box) });
  if (document.readyState !== 'loading') document.body.append(btn, box);
  setInterval(() => { const C = window.CRUISE; btn.classList.toggle('on', !!(C && HERE.has(C.now)) && !document.body.classList.contains('rrmini')) }, 1500);
})();
