/* share.js: the ticket as a picture and a link. It adds itself to the ticket page of the game (ticket.js, RRTicket.draw).
   The picture (1080 × 1920) is drawn here, in the browser, from what this browser already keeps: stamps, the place you were in most, the
   depth, artists you loved. Nothing is sent anywhere; it leaves only when the listener presses Send or Save. It never lies over the
   YouTube player: it is a part of the ticket page. */
(function () {
  'use strict';
  const HOME = new URL('./', document.currentScript.src).href, ROOT = new URL('../', HOME).href, T = window.RRTicket; if (!T || !T.draw) return;
  const ST = [['fresh', 'Arrivals'], ['tube', 'Lakefield'], ['global', 'Global'], ['club', 'Union Sq'], ['clock', 'Library'], ['cellar', 'Powerhouse'], ['taste', 'Deepot']], DEEP = ['Core', 'Orbit', 'Drift', 'Void'];
  const FULL = { fresh: 'Arrivals', tube: 'Lakefield', global: 'Global Groove', club: 'Union Sq', clock: 'State Library', cellar: 'Haunted Powerhouse', taste: 'Deepot' };
  const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e };
  const font = (w, px) => `${w} ${px}px "Roboto Flex",Geologica,system-ui,sans-serif`, name = id => ((window.RRGrow && RRGrow.place(id)) || {}).name || id.split('/')[1];
  /* only places that have a page in /go/: the 42 of the ride */
  const known = id => { try { return RRAir.places(id.split('/')[0]).includes(id) } catch (e) { return false } };
  const trip = () => { const at = T.m.at || {}, best = Object.keys(at).filter(known).sort((a, b) => at[b] - at[a])[0], now = window.CRUISE && CRUISE.micro, id = best || (known(now) ? now : 'fresh/gate-a');
    const loved = window.RRMe ? RRMe.loved().map(r => r.a) : []; return { id, st: id.split('/')[0], name: name(id), no: T.m.no, been: T.m.been, arts: [...new Set(loved)].slice(0, 3), depth: DEEP[window.CRUISE && CRUISE.deep] || '' } };
  const link = t => `${ROOT}go/${t.id.replace('/', '-')}/`;
  const image = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src });
  /* one line that always fits: smaller first, then cut */
  const line = (g, s, x, y, w, wt, px, min) => { let p = px; g.font = font(wt, p); while (g.measureText(s).width > w && p > min) g.font = font(wt, --p); while (g.measureText(s).width > w && s.length > 2) s = s.slice(0, -2).trimEnd() + '…'; g.fillText(s, x, y) };
  async function paint(t) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), W = c.width = 1080, H = c.height = 1920, P = await image(`${HOME}img/${t.st}-card.jpg`); try { await document.fonts.load(font(700, 90)) } catch (e) { }
    g.fillStyle = '#070708'; g.fillRect(0, 0, W, H); g.drawImage(P, 0, 0, W, W); const f = g.createLinearGradient(0, 860, 0, 1080); f.addColorStop(0, '#07070800'); f.addColorStop(1, '#070708'); g.fillStyle = f; g.fillRect(0, 860, W, 222);
    const x = 70, y = 930, w = 940, h = 720, r = 26, tear = y + 470; g.fillStyle = '#f3c22f'; g.beginPath(); g.roundRect(x, y, w, h, 14); g.fill();
    g.fillStyle = '#070708'; for (const e of [x, x + w]) { g.beginPath(); g.arc(e, tear, r, 0, 7); g.fill() }
    g.strokeStyle = '#17171b'; g.lineWidth = 3; g.setLineDash([4, 12]); g.beginPath(); g.moveTo(x + r + 14, tear); g.lineTo(x + w - r - 14, tear); g.stroke(); g.setLineDash([]);
    const L = x + 56, R = x + w - 56, wide = R - L; g.fillStyle = '#17171b'; g.textBaseline = 'alphabetic'; g.font = font(700, 40); g.fillText('Boarding pass', L, y + 80); g.textAlign = 'right'; g.font = font(400, 36); g.fillText('No. ' + t.no, R, y + 80); g.textAlign = 'left';
    line(g, t.name, L, y + 212, wide, 700, 112, 56); line(g, FULL[t.st] + (t.depth ? `, ${t.depth}` : ''), L, y + 274, wide, 400, 44, 30);
    if (t.arts.length) { g.font = font(400, 32); g.fillText('Found on the way', L, y + 364); line(g, t.arts.join(', '), L, y + 418, wide, 700, 44, 30) } else line(g, 'Music I don’t know yet', L, y + 400, wide, 700, 48, 30);
    ST.forEach(([k, n], i) => { const X = L + (i % 4) * 214, Y = tear + 82 + (i > 3 ? 92 : 0), on = t.been.includes(k); g.globalAlpha = on ? 1 : .55; g.lineWidth = 3; g.beginPath(); g.arc(X + 16, Y - 12, 15, 0, 7); on ? g.fill() : g.stroke(); g.font = font(on ? 700 : 400, 26); g.fillText(n, X + 40, Y) }); g.globalAlpha = 1;
    g.fillStyle = '#efebe2'; g.font = font(700, 46); g.fillText('rrradio', L, 1762); g.font = font(400, 34); g.fillText('A city of radio. Where do you fly?', L, 1816); return new Promise(ok => c.toBlob(ok, 'image/png'));
  }
  const css = el('style', '', '#pass{margin:14px 0 4px}#pass .out{display:flex;gap:14px;align-items:flex-start}#pass .out .links{flex:1;min-width:0;flex-direction:column;margin-top:0}#pass img{flex:none;display:block;width:132px;height:auto;aspect-ratio:9/16;border-radius:10px;background:#17171b}#pass .say{min-height:1.4em}'); document.head.append(css);
  let url = '';
  function part() {
    const s = el('section'), t = trip(), open = el('div', 'links'), b = el('button', '', 'Make a picture of it'), say = el('p', 'say'); s.id = 'pass'; say.setAttribute('role', 'status'); open.append(b); s.append(open, say);
    b.onclick = async () => { b.disabled = true; say.textContent = 'Printing…'; let blob; try { blob = await paint(t) } catch (e) { say.textContent = 'The picture did not come out. Try once more.'; b.disabled = false; return }
      const file = new File([blob], `rrradio-pass-${t.no}.png`, { type: 'image/png' }), to = link(t), im = el('img'); if (url) URL.revokeObjectURL(url); im.src = url = URL.createObjectURL(blob); im.alt = `Boarding pass to ${t.name}, ${FULL[t.st]}`; say.textContent = '';
      open.textContent = ''; const can = navigator.canShare && navigator.canShare({ files: [file] }), add = (n, f) => { const q = el('button', '', n); q.onclick = f; open.append(q) };
      if (can) add('Send', async () => { try { await navigator.share({ files: [file], text: `My stop is ${t.name}. ${to}` }) } catch (e) { if (e.name !== 'AbortError') say.textContent = 'Sending did not work here. Save the picture instead.' } });
      add('Save the picture', () => { const a = el('a'); a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove() });
      add('Copy the link', async () => { try { await navigator.clipboard.writeText(to); say.textContent = `Copied. It opens ${t.name}.` } catch (e) { say.textContent = to } }); const o = el('div', 'out'); s.insertBefore(o, open); o.append(im, open); s.scrollIntoView({ block: 'nearest' }) };
    return s;
  }
  const draw = T.draw; T.draw = s => { draw(s); const c = s.querySelector('.ticket'); if (c) c.after(part()); else s.append(part()) };
  window.RRShare = { paint, trip, link };
})();
