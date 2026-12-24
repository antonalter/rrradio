/* rrradio · the line of stations with its rings (Anton's variant A). Union Sq in the middle, a ring for every depth, cut by the
   height of the bar into brackets; lit up to the station you are at, in its colour. Small stations that are open stand on the
   brackets as dots. It draws behind buttons that are already there, wherever the page puts them. Needs rrgrow.js and rrline.css.
     RRLine(host, { buttons: 'button[data-c]', key: b => b.dataset.c }) → { draw({ at, open }) }      at: 'tube' or 'tube/pier' */
(function (root) {
  'use strict';
  const G = root.RRGrow, NS = 'http://www.w3.org/2000/svg', f1 = v => v.toFixed(1);
  root.RRLine = function (host, o) {
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'rrarc'); svg.setAttribute('aria-hidden', 'true'); host.insertBefore(svg, host.firstChild); host.classList.add('rrline');
    let now = { at: G.CENTRE, open: [] }, was = '';
    function draw(n) {
      if (n) now = { ...now, ...n }; const box = host.getBoundingClientRect(), w = box.width, h = box.height; if (!w || !h) return;
      const X = {}; host.querySelectorAll(o.buttons).forEach(b => { const r = b.getBoundingClientRect(); X[o.key(b)] = r.left - box.left + r.width / 2 }); if (X.club == null) return;
      const y = o.y ? o.y(h) : h * .42, key = JSON.stringify([X, w, h, now]); if (key === was) return; was = key; svg.setAttribute('viewBox', `0 0 ${f1(w)} ${f1(h)}`);
      const k = String(now.at).split('/')[0], L = G.LEVEL[k], cx = X.club, c = s => `var(--c${G.LEVEL[s]})`, a = [];
      a.push(`<path class="m" d="M${f1(o.x0 || 0)} ${f1(y)}H${f1(w - (o.x0 || 0))}"/>`);
      [1, 2, 3].forEach(i => { const [l, r] = G.LINE.filter(s => G.LEVEL[s] === i), R = (X[r] - X[l]) / 2, on = i <= L; a.push(`<circle class="r${on ? ' on' : ''}" cx="${f1((X[l] + X[r]) / 2)}" cy="${f1(y)}" r="${f1(R)}"${on ? ` style="stroke:${c(k)}"` : ''}/>`) });
      /* the open small stations: on the arc over the line (the names are under it), the farther ones closer to the edge */
      now.open.forEach(id => { const s = G.spot(id), q = id.split('/')[0], R = Math.abs(X[q] - cx); if (!s) return; const dy = -(y - 4) * (.42 + .4 * (s.i + (s.up > 0 ? .5 : 0)) / s.n), x = R ? cx + Math.sign(X[q] - cx) * Math.sqrt(Math.max(0, R * R - dy * dy)) : cx, here = id === now.at; a.push(`<circle class="s${here ? ' on' : ''}" cx="${f1(x)}" cy="${f1(y + dy)}" r="${here ? 3.4 : 2}"${q === k ? ` style="--h:${c(q)}"` : ''}/>`) });
      /* only where you are has a colour; everything else is ink */
      G.LINE.forEach(s => { const on = s === k; a.push(on ? `<circle class="h" cx="${f1(X[s])}" cy="${f1(y)}" r="9.5" style="--h:${c(s)}"/><circle class="i" cx="${f1(X[s])}" cy="${f1(y)}" r="5.4" style="--h:${c(s)}"/>` : `<circle class="n" cx="${f1(X[s])}" cy="${f1(y)}" r="4.2"/>`) });
      svg.innerHTML = a.join('');
    }
    new ResizeObserver(() => draw()).observe(host); draw(); return { draw };
  };
})(globalThis);
