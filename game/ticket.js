/* ticket.js — the ticket, the inspector and the posters, v19 · 25.12.2026.
   The product as a city: a free ride through six stations, and a City Pass that opens the rest. A pass is a thank-you for a donation.
   Nothing is on sale yet, so there are no prices and no buy button here; when the levels are decided, they go into PASS.
   Stamps are for being at a station, never for watching anything. All of it stays in this browser (localStorage rr-live-ticket). */
(function () {
  'use strict';
  const ST = [['fresh', 'Arrivals'], ['tube', 'Lakefield'], ['global', 'Global'], ['club', 'Union Sq'], ['clock', 'Library'], ['cellar', 'Powerhouse'], ['taste', 'Deepot']], $ = q => document.querySelector(q);
  const PASS = [['149 places', 'All of the city. This ride shows 42 of them'], ['Void', 'The deepest of the four depths, far from what you know'], ['A room of your own', 'In Deepot. It finds new records by itself, and friends visit by link'], ['Your colours', 'Paint the whole city your way']];
  /* what the walls say. Short, true, no prices */
  const WALL = [['149 PLACES', 'You are in one', 'CITY PASS'], ['VOID', 'Nobody you know', 'listens to this'], ['OWN A ROOM', 'in Deepot.', 'No rent.'], ['MIND THE GAP', 'between 42 places', 'and 149'], ['PAINT THE CITY', 'your own colours', 'CITY PASS'], ['FREE RIDE', '36 places,', 'no questions asked'],
    /* v30: what the ride can do, said on the same light boxes */
    ['STAY HERE', 'Press the pin.', 'The air of this place stays'], ['GO ANYWHERE', 'Press V:', 'by train or at once'], ['FOR YOU', 'One button,', 'and the air is yours'], ['NOT THE VIBE?', 'Say so.', 'This place listens'], ['FOCUS', 'More of one sound,', 'here, nowhere else'], ['YOUR DEEPOT', 'Every record you loved,', 'kept for you'], ['ONE AIR', 'Everybody hears', 'the same record now'], ['DIG DEEPER', 'Core · Orbit', 'Drift · Void']];
  let m; try { m = JSON.parse(localStorage.getItem('rr-live-ticket')) } catch (e) { } m = Object.assign({ been: [], day: '', met: 0 }, m); const save = () => { try { localStorage.setItem('rr-live-ticket', JSON.stringify(m)) } catch (e) { } };
  if (!m.no) { m.no = String(1000 + Math.floor(Math.random() * 9000)); save() }
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e };
  const card = () => { const c = el('div', 'ticket'), h = el('p', 'th'); h.append(el('b', '', 'Free ride'), el('span', '', 'No. ' + m.no)); const g = el('div', 'holes'); for (const [k, n] of ST) { const d = el('span', m.been.includes(k) ? 'in' : ''); d.style.setProperty('--c', getComputedStyle(document.documentElement).getPropertyValue('--' + k) || ''); d.append(el('i'), n); g.append(d) } c.append(h, g, el('p', 'tf', m.been.length > 5 ? 'The whole line. Not many have seen it all.' : `${m.been.length} of 6 stations stamped`)); return c };
  const draw = s => { s.append(el('h2', '', 'Your ticket'), card(), ...(window.RRTrial ? [el('p', 'fact', RRTrial.status())] : []), el('p', '', 'Seven stations, 42 places, the live air and For you: this is the free ride, and it is valid.'), el('h3', '', 'What a City Pass opens')); for (const [t, x] of PASS) { const d = el('div', 'row'); d.append(el('b', '', t), el('small', '', x)); s.append(d) } s.append(el('p', 'fact', 'A pass is a thank-you for a donation: the more you give, the more of the city opens. Passes are not on sale yet.')); const l = el('div', 'links'), a = el('a', '', 'Get the extension'); a.href = new URL('../', document.baseURI).href; a.target = '_blank'; a.rel = 'noopener'; a.append(el('small', '', 'your own radio, free, for the computer')); l.append(a); s.append(l) };

  /* ---- the inspector: once a day, after a while, only to those without a key, and never while an ad or a panel is open ---- */
  const box = el('section'); box.id = 'ask'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Ticket inspector'); document.body.insertBefore(box, $('footer'));
  let g = null, since = 0, last = 0; const say = (text, acts, extra) => { box.textContent = ''; box.append(el('p', '', text)); if (extra) box.append(extra); const d = el('div'); for (const [n, f] of acts) { const b = el('button', '', n); b.onclick = f; d.append(b) } box.append(d); box.hidden = false; fit() };
  /* the bubble never lies on the YouTube screen: where the ticket would reach it, the words stay and the ticket goes */
  const over = () => { const a = box.getBoundingClientRect(), b = $('#player').getBoundingClientRect(); return b.width && a.left < b.right + 8 && a.right > b.left - 8 && a.top < b.bottom + 8 && a.bottom > b.top - 8 }, fit = () => { if (box.hidden) return; const t = box.querySelector('.ticket'); if (t && over()) t.remove() };
  const keyed = () => { try { return !!JSON.parse(localStorage.getItem('rr-feed-okey') || '""') } catch (e) { return false } }, busy = () => !$('#info').hidden || !$('#sheet').hidden || window.CRUISE.scr.front || document.hidden;
  const leave = () => { if (!g || g.out) return; box.hidden = true; g.out = g.t }, pass = () => { leave(); window.CRUISE.ticket() };
  const TALK = [() => say('Ticket, please.', [['Here you are', TALKS.show], ['I ride for free', TALKS.free]])], TALKS = {
    show() { g.clip = 'direct'; say(m.been.length > 5 ? 'All six. I have to salute.' : 'Stamped. Have a good ride.', [['City Pass?', TALKS.pass], ['Ride on', leave]], card()) },
    free() { g.clip = 'laugh'; say('That is allowed. Seven stations, 42 places, nobody throws you out.', [['With a pass?', TALKS.pass], ['Ride on', leave]]) },
    pass() { g.clip = 'direct'; say('The other 113 places, the Void, and a room of your own in Deepot. I am not allowed in there.', [['Show me', pass], ['Ride on', leave]]) }
  };
  const call = () => { if (g) return; g = { t: 0, clip: 'proud', far: innerWidth < 700 ? 4.3 : 2.9, side: innerWidth < 700 ? -.42 : -.24 }; m.day = new Date().toDateString(); m.met++; save() };
  const near = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a };
  function frame(now) {
    requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; if (!window.CRUISE || !window.CRUISE.G) return; const LK = window.RRLook, C = LK.abs, room = !!C;
    if (room && !g) { since += busy() ? 0 : dt; if (since > 140 && m.day !== new Date().toDateString() && !keyed() && !busy()) { since = 0; call() } }
    if (!g) return; if (!room || window.CRUISE.scr.front) { box.hidden = true; LK.guest = null; if (!room && (g.gone = (g.gone || 0) + dt) > 1) g = null; return }
    g.gone = 0; if (g.said && box.hidden && !g.out) box.hidden = false; g.t += dt; const u = Math.min(1, g.t / 3.2), e = 1 - Math.pow(1 - u, 2), o = g.out ? Math.min(1, (g.t - g.out) / 2.6) : 0; if (o >= 1) { LK.guest = null; g = null; return }
    const a = C.yaw + (LK.lean || 0) + g.side * (1 + 1.6 * (1 - e)) - o * 1.5, far = g.far + 4.6 * (1 - e) + o * 1.5; g.x = C.x + Math.sin(a) * far; g.z = C.z + Math.cos(a) * far;
    LK.guest = { who: 'inspector', clip: u < 1 || o ? 'proud' : g.clip, x: g.x, z: g.z, face: near(a + Math.PI + (o ? 1.7 : 0)) }; if (u >= 1 && !g.said) { g.said = 1; g.clip = 'direct'; TALK[0]() }
  }
  requestAnimationFrame(frame);
  let was = ''; setInterval(() => { const id = window.CRUISE && window.CRUISE.micro, k = id && String(id).split('/')[0]; if (k && window.RRLook.abs && ST.some(s => s[0] === k) && !m.been.includes(k)) { m.been.push(k); save() } if (k && window.RRLook.abs && id !== was) { was = id; m.at = m.at || {}; m.at[id] = (m.at[id] || 0) + 1; save() } }, 2000);

  /* ---- posters: a light box of the city in every room that has a floor for it. rrsites.js calls it while the room is built ---- */
  const hash = s => { let n = 3; for (const c of s) n = (n * 33 + c.charCodeAt(0)) % 9973; return n };
  const poster = (k, id, bx, seam, fl) => { const T = window.RRSites.tools.m, W = WALL[hash(id) % WALL.length], h_ = hash(id + 'p'), s = h_ % 2 ? -1 : 1; let x = Math.min(3.5, bx.x - .95); if (fl) { const q = fl.reduce((a, f) => Math.max(a, Math.abs(f[1])), 0); if (q < 2.5) return; x = Math.min(x, q) } if (x < 1.9) return; const z = seam + 10.6 + h_ % 5, X = s * x; if (z > bx.b - 1) return; if (window.RRSites.free && !window.RRSites.free(k, X, z + .06, .82, .2, .03, 2.5)) return;   /* v30: not into a thing of the room */
    k.at(X, 0, z, 0, () => { k.box(0, 0, .06, 1.5, .34, .2, T('F', .3)); k.box(0, .34, .06, 1.56, 2.2, .16, T('F', .35)); k.quad([-.7, .42, -.03], [.7, .42, -.03], [.7, 2.46, -.03], [-.7, 2.46, -.03], T('K', .3, .9)); k.quad([-.7, .42, -.035], [.7, .42, -.035], [.7, .56, -.035], [-.7, .56, -.035], T('C', 1, 1)); k.quad([-.7, .42, .15], [.7, .42, .15], [.7, 2.46, .15], [-.7, 2.46, .15], T('C', .8, .9)); k.glow(0, 1.5, -.3, 1.7, .16, 'X', -1);
      const n = k.words.length; for (const [r, c] of [[.5, 0], [.36, .12], [.22, .24]]) k.disc(c - .1, 1.12, -.05 - c * .02, r, T(c ? c > .2 ? 'C' : 'K' : 'X', c ? .75 : .9, .9), 'z', r - .035); k.word(W[0], 0, 2.12, -.06, .2, 'F'); k.word(W[1], 0, 1.86, -.06, .115, 'F', .85); k.word(W[2], 0, 1.7, -.06, .115, 'F', .85); for (let i = n; i < k.words.length; i++) { k.words[i][5] = z; k.words[i][6] = 1.3 } }) };
  window.RRTicket = { draw, call, poster, get met() { return g }, m };
})();
