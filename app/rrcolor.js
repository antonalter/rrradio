/* rrradio · one set of colours for everything: page, scene, line and map.
   Colour says how far from the centre you are, warm to cold: Core, Orbit, Drift, Void. Two stations on one ring share it, so a
   screen never shows more than one or two colours beside the ink. Four versions, and one the listener makes with a single slider:
   whatever the slider says, text keeps a contrast of 7:1, small text and names 4.5:1, lines and marks 3:1.
     RRColor.THEMES.night → { tone, bg, bg2, fg, mut, c: [core, orbit, drift, void] }
     RRColor.make({ h: 0…360, m: 'dark' | 'light' | 'full' }) → the same, in one hue
     RRColor.use(theme) makes it the current one;  RRColor.level(0…3) is its colour;  RRColor.on(colour) is ink that reads on it */
(function (root) {
  'use strict';
  const THEMES = {
    night: { name: 'black', tone: 'dark', bg: '#070708', bg2: '#101012', fg: '#f3eee5', mut: '#9b968d', c: ['#ff5b2e', '#eab54e', '#62b3bd', '#a3a0f5'] },
    paper: { name: 'white', tone: 'light', bg: '#f4f3ef', bg2: '#ffffff', fg: '#131316', mut: '#5b5a5c', c: ['#c93a12', '#835800', '#0b6777', '#4a46bd'] },
    contrast: { name: 'contrast', tone: 'dark', bg: '#000000', bg2: '#000000', fg: '#ffffff', mut: '#dcdcdc', c: ['#ffdd00', '#ffdd00', '#ffdd00', '#ffdd00'] },
    signal: { name: 'signal', tone: 'light', bg: '#ff6d3a', bg2: '#ff8052', fg: '#140803', mut: '#3f1a0b', c: ['#140803', '#140803', '#140803', '#140803'] }
  };
  const hex = v => '#' + v.map(x => Math.round(Math.max(0, Math.min(1, x)) * 255).toString(16).padStart(2, '0')).join('');
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
  const lum = h => { const [r, g, b] = rgb(h).map(v => v <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * r + .7152 * g + .0722 * b };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05) };
  /* OKLCH: the same lightness looks equally light in every hue; chroma gives way where the screen cannot show it */
  function lch(L, C, h) {
    for (; ; C -= .008) {
      const a = C * Math.cos(h * Math.PI / 180), b = C * Math.sin(h * Math.PI / 180), l = Math.pow(L + .3963377774 * a + .2158037573 * b, 3), m = Math.pow(L - .1055613458 * a - .0638541728 * b, 3), s = Math.pow(L - .0894841775 * a - 1.291485548 * b, 3);
      const v = [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
      if (C <= .008 || v.every(x => x > -.002 && x < 1.002)) return hex(v.map(x => { x = Math.max(0, x); return x <= .0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - .055 }));
    }
  }
  /* go lighter or darker until it reads on that ground */
  function fit(L, C, h, bg, min, up) { let c = lch(L, C, h); while (contrast(c, bg) < min && L > .04 && L < .985) { L += up ? .01 : -.01; c = lch(L, C, h) } return c }
  function make(o) {
    const h = ((+(o && o.h) || 0) % 360 + 360) % 360, m = (o && o.m) || 'dark', up = m === 'dark';
    if (m === 'full') { const L = .72 + .12 * Math.max(0, Math.cos((h - 100) * Math.PI / 180)), bg = lch(L, .19, h), fg = fit(.2, .03, h, bg, 7, false), c = fit(.2, .05, h, bg, 6, false); return { name: 'your own', tone: 'light', bg, bg2: lch(L + .05, .16, h), fg, mut: fit(.34, .06, h, bg, 4.6, false), c: [c, c, c, c] } }
    const bg = up ? lch(.12, .012, h) : lch(.965, .008, h), c = up ? fit(.76, .16, h, bg, 6, true) : fit(.52, .17, h, bg, 4.8, false);
    return { name: 'your own', tone: up ? 'dark' : 'light', bg, bg2: up ? lch(.17, .015, h) : '#ffffff', fg: up ? lch(.95, .012, h) : lch(.18, .02, h), mut: fit(up ? .66 : .47, .02, h, bg, 4.8, up), c: [c, c, c, c] };
  }
  /* the names the player's own theme table uses */
  const table = t => ({ il: t.fg, ia: t.c[0], bg: t.bg, bg2: t.bg2, fg: t.fg, mut: t.mut, line: t.fg + (t.tone === 'light' ? '2e' : '26'), a: t.fg, a2: t.c[0], cs: t.tone === 'light' ? 'light' : 'dark', g: ['transparent', 'transparent', t.bg, 'transparent'] });
  let now = THEMES.night; const on = c => contrast(c, '#0a0a0b') >= contrast(c, '#fffaf2') ? '#0a0a0b' : '#fffaf2';
  root.RRColor = { THEMES, make, table, contrast, on, use: t => { now = t || THEMES.night; return now }, level: i => now.c[i] || now.c[0], get now() { return now } };
  if (typeof module === 'object' && module.exports) module.exports = root.RRColor;
})(typeof globalThis === 'object' ? globalThis : this);
