/* rrscene — the city-rings tunnel as a small 3D scene, shared by the prototype (design-library/arrival) and the city extension.
   The hairline tunnel of city-rings.html (variant 3), with a camera that can turn and walk: you ride the tunnel, it opens on
   the right into a platform drawn in depth (edge, tactile strip, columns, vaults, lamps, benches, clock, departure board),
   the train stops, you turn to the platform and walk on into the picture on the back wall: you are in the place now,
   the record in the middle, the equaliser ring and the clock ring around it. Leaving, you walk back out, turn, ride.
   The rings are an equaliser that breaks: every ring is cut into arcs, a loud band pushes its arc off the circle and splits it,
   and every ring carries the spectrum of a moment ago, so the sound runs down the tunnel.
   Coordinates: x right, y down, z forward along the track; the tunnel radius is 1.25; stations sit every GAP units.

     const S = new RRScene({ views: k => [url, …], name: k => '…', col: k => css, num: k => 4, lv: k => '…', nextName: k => '…', fg, bg });
     S.draw(ctx, { vpx, vpy, f, cam, bz, spec, acc, place: { a, k, v, zoom }, ring: { cx, cy, r, a, k, since }, zs: [{ z, k, label }] });
     RRScene.rest(z0) is the camera standing at the stop at z0; RRScene.plan(u) the ride from one stop to the next, u 0..1. */
(function (G) {
  'use strict';
  const R0 = 1.25, STEP = .6, FAR = 44, GAP = 34, ZONE = 9, TAU = Math.PI * 2;
  const A0 = -.95, A1 = .62;               // the right wall opens between these angles inside a station
  const PL = { edge: 1.2, floor: .7, track: 1.15, back: 4.4, ceil: -1.9, vault: -2.7, colX: 2.9, tact: 1.42 };
  const PANEL = { y0: -1.55, y1: .4, z: 1.73 };   // the location on the back wall, 16:9
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) };
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const raw = z => [Math.sin(z * .11) * 2.2 + Math.sin(z * .04) * 1.2, Math.cos(z * .09) * .7];
  /* the track bends between stations and runs straight through them */
  /* 6.28: the platform has no fixed length. TR says where the platform you stand on would end if the train left now (v: its middle)
     and how much of the bend beyond it is there already (b: 0 standing, everything ahead is straight, 1 riding). Without TR the
     stations sit every GAP units, as before. */
  let TR = null;
  const off = z => {
    if (TR) { const q = z - TR.v; if (!TR.b || q <= ZONE + 1 || q >= GAP - ZONE - 1) return [0, 0]; const w = sm(ZONE + 1, ZONE + 8, q) * (1 - sm(GAP - ZONE - 8, GAP - ZONE - 1, q)) * TR.b, o = raw(q); return [o[0] * w, o[1] * w] }
    const n = Math.round(z / GAP), w = sm(ZONE + 1, ZONE + 9, Math.abs(z - n * GAP)), o = raw(z); return [o[0] * w, o[1] * w];
  };
  const inGap = a => { const n = Math.atan2(Math.sin(a), Math.cos(a)); return n > A0 && n < A1 };
  const rgb = c => {
    c = String(c || '#efebe2').trim(); let m;
    if ((m = c.match(/^rgba?\(([^)]+)\)/))) return m[1].split(',').slice(0, 3).map(Number);
    if ((m = c.match(/^hsla?\(\s*([\d.]+)[ ,]+([\d.]+)%[ ,]+([\d.]+)%/))) { const h = +m[1] / 360, s = +m[2] / 100, l = +m[3] / 100, f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))) }; return [f(0), f(8), f(4)] }
    if (c[0] !== '#') return [239, 235, 226];
    if (c.length === 4) c = '#' + [...c.slice(1)].map(v => v + v).join('');
    const n = parseInt(c.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  const RGB = {}; const rgba = (c, a) => { const p = RGB[c] || (RGB[c] = rgb(c)); return `rgba(${p[0]},${p[1]},${p[2]},${clamp(a).toFixed(3)})` };
  const hhmm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');

  function RRScene(o) { this.o = o; this.tex = {}; this.hist = []; this.img = {}; this.Z = new Float32Array(32) }
  RRScene.track = t => { TR = t || null }; RRScene.GAP = GAP; RRScene.PITCH = 19.2; RRScene.ZONE = ZONE; RRScene.R0 = R0; RRScene.PL = PL; RRScene.PANEL = PANEL; RRScene.off = off; RRScene.rgba = rgba; RRScene.rgb = rgb;

  /* ---------- camera: it only turns (yaw), so vertical lines stay vertical ---------- */
  RRScene.prototype.cam = function (c, vpx, vpy, f) { this.C = Object.assign(this.C || {}, { x: c.x, y: c.y, z: c.z, co: Math.cos(c.yaw), si: Math.sin(c.yaw), vpx, vpy, f }) };
  RRScene.prototype.v = function (x, y, z) { const C = this.C, dx = x - C.x, dy = y - C.y, dz = z - C.z; return [dx * C.co - dz * C.si, dy, dx * C.si + dz * C.co] };
  RRScene.prototype.s = function (v) { const C = this.C; return [C.vpx + C.f * v[0] / v[2], C.vpy + C.f * v[1] / v[2], C.f / v[2]] };
  const NEAR = .12;
  /* a polyline in world space, clipped at the near plane */
  RRScene.prototype.path = function (x, pts) {
    let prev = null, pen = false;
    for (const p of pts) {
      const v = this.v(p[0], p[1], p[2]);
      if (prev) {
        if (prev[2] >= NEAR || v[2] >= NEAR) {
          let A = prev, B = v;
          if (A[2] < NEAR) { const t = (NEAR - A[2]) / (B[2] - A[2]); A = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, NEAR]; pen = false }
          if (B[2] < NEAR) { const t = (NEAR - A[2]) / (B[2] - A[2]); B = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, NEAR] }
          const sa = this.s(A), sb = this.s(B);
          if (!pen) { x.moveTo(sa[0], sa[1]); pen = true } x.lineTo(sb[0], sb[1]);
          if (v[2] < NEAR) pen = false;
        } else pen = false;
      }
      prev = v;
    }
  };
  RRScene.prototype.line = function (x, pts, style, lw) { x.beginPath(); this.path(x, pts); x.strokeStyle = style; x.lineWidth = lw || .7; x.stroke() };
  /* a picture on a vertical plane from (ax,az) to (bx,bz), between heights y0 (top) and y1.
     Cut into strips a couple of pixels wide in screen space (each strip's texture column found by inverting the projection),
     so text on a wall running away from you stays smooth instead of breaking into steps. Seen straight on, one draw.
     near: fade the picture out where it comes closer than this (letters a hand away are noise, not type). */
  RRScene.prototype.plane = function (x, src, ax, az, bx, bz, y0, y1, alpha, near, shift, ur) {
    if (!src || alpha <= .004) return; const C = this.C, SH = src.height, NZ = .15, U0 = ur ? ur[0] * src.width : 0, SW = src.width * (ur ? ur[1] - ur[0] : 1), FW = src.width;   /* ur: only this part of the picture, 0..1 */
    const va = this.v(ax, 0, az), vb = this.v(bx, 0, bz), za = va[2], dz = vb[2] - za, xa = va[0], dx = vb[0] - xa;
    if (za < NZ && za + dz < NZ) return;
    let ta = 0, tb = 1; if (za < NZ) ta = (NZ - za) / dz; if (za + dz < NZ) tb = (NZ - za) / dz;
    const zr = t => za + dz * t, sx = t => C.vpx + C.f * (xa + dx * t) / zr(t), Y0 = y0 - C.y, Y1 = y1 - C.y, Wd = C.W || 4000;
    x.save();
    if (Math.abs(dz) < 1e-4 * Math.abs(za)) {                       // straight on: an affine draw
      const z = za, u0 = sx(ta), u1 = sx(tb), top = C.vpy + C.f * Y0 / z, h = C.f * (Y1 - Y0) / z;
      x.globalAlpha = Math.min(1, alpha * (near ? clamp((z - near * .6) / near) : 1));
      if (u1 >= u0) x.drawImage(src, U0 + ta * SW, 0, (tb - ta) * SW, SH, u0, top, u1 - u0, h);
      else { x.translate(u0, 0); x.scale(-1, 1); x.drawImage(src, U0 + ta * SW, 0, (tb - ta) * SW, SH, 0, top, u0 - u1, h) }
      x.restore(); return;
    }
    const tOf = u => { const s = (u - C.vpx) / C.f, d = dx - s * dz; return Math.abs(d) < 1e-9 ? null : (s * za - xa) / d };
    /* keep to the part on screen */
    let u0 = sx(ta), u1 = sx(tb); const lo = -8, hi = Wd + 8, dir = u1 >= u0 ? 1 : -1;
    if (dir > 0) { if (u0 < lo) { const t = tOf(lo); if (t != null) { ta = clamp(t, ta, tb); u0 = lo } } if (u1 > hi) { const t = tOf(hi); if (t != null) { tb = clamp(t, ta, tb); u1 = hi } } }
    else { if (u0 > hi) { const t = tOf(hi); if (t != null) { ta = clamp(t, ta, tb); u0 = hi } } if (u1 < lo) { const t = tOf(lo); if (t != null) { tb = clamp(t, ta, tb); u1 = lo } } }
    const span = Math.abs(u1 - u0); if (span < .5 || tb <= ta) { x.restore(); return }
    const bend = Math.abs((Y1 - Y0) / 2 * C.f * (1 / zr(tb) - 1 / zr(ta))) / span, n = Math.min(900, Math.max(6, Math.ceil(span / clamp(.5 / bend, 1.6, 6)))); x.globalCompositeOperation = 'source-over';   // strips overlap a hair: screen would stripe them
    /* the strips step along the slanted edges: the true outline trims them smooth */
    { const e = [[u0 - dir, Y0, ta], [u1 + dir, Y0, tb], [u1 + dir, Y1, tb], [u0 - dir, Y1, ta]]; x.beginPath(); e.forEach(([X, Y, t], i) => x[i ? 'lineTo' : 'moveTo'](X, C.vpy + C.f * Y / zr(t))); x.clip() }
    let tp = ta, up = u0; const DP = C.D || 1, px = u => Math.round(u * DP) / DP;   // strips end on whole device pixels: no seams, no overlap to show through a fade
    for (let i = 1; i <= n; i++) {
      const u = u0 + (u1 - u0) * i / n; let t = i === n ? tb : tOf(u); if (t == null) continue; t = clamp(t, ta, tb);
      const z = zr((tp + t) / 2), al = alpha * (near ? clamp((z - near * .6) / near) : 1);
      if (al > .004 && z > NZ) { x.globalAlpha = Math.min(1, al); let sx0 = (U0 + Math.min(tp, t) * SW) / FW, sw = Math.max(.35, Math.abs(t - tp) * SW); if (shift) sx0 = ((sx0 + shift) % 1 + 1) % 1; sx0 *= FW; if (sx0 + sw > FW) sx0 = Math.max(0, FW - sw); const f0 = C.f / zr(tp), f1 = C.f / zr(t), top = Math.min(Y0 * f0, Y0 * f1), bot = Math.max(Y1 * f0, Y1 * f1); const L = Math.min(px(up), px(u)), wd = Math.abs(px(u) - px(up)), sl = (Y0 + Y1) / 2 * (f1 - f0) / (u - up || 1);
        if (Math.abs(sl) * wd * DP < .5) x.drawImage(src, sx0, 0, sw, SH, L, C.vpy + top, wd, bot - top);
        else { const fm = (f0 + f1) / 2, m = L + wd / 2; x.transform(1, sl, 0, 1, 0, 0); x.drawImage(src, sx0, 0, sw, SH, L, C.vpy + Y0 * fm - sl * m - .5, wd, (Y1 - Y0) * fm + 1); x.transform(1, -sl, 0, 1, 0, 0) } }   /* a steep strip leans with the picture, or the letters turn into stairs */
      tp = t; up = u;
    }
    x.restore();
  };

  /* ---------- textures, built once per station (again once the fonts are in) ---------- */
  RRScene.prototype.T = function (k) {
    const o = this.o, ready = !document.fonts || document.fonts.status === 'loaded', key = o.name(k) + o.col(k) + ready + (o.nextName ? o.nextName(k) : '') + (o.ticker ? o.ticker().join('|') : ''), have = this.tex[k];
    if (have && have.key === key) return have;
    const fg = o.fg || '#efebe2', bg = o.bg || '#0b0b0c', c = o.col(k), nm = o.name(k), mk = (w, h) => { const e = document.createElement('canvas'); e.width = w; e.height = h; return [e, e.getContext('2d')] };
    const T = { key };
    /* one line of words that joins up with itself: whole repeats fill the strip, so it can run without a seam */
    const strip = (g, parts, W, y, gap) => {
      const put = p => { g.font = p.f; if ('fontStretch' in g) g.fontStretch = p.w || 'normal'; if ('letterSpacing' in g) g.letterSpacing = p.ls || '0px'; g.fillStyle = p.c }, wd = parts.map(p => { put(p); return g.measureText(p.t).width }), one = wd.reduce((a, b) => a + b + gap, 0);
      const n = Math.max(1, Math.round(W / one)), k = Math.min(1, W / n / one), step = W / n;
      for (let i = 0; i < n; i++) { g.save(); g.translate(i * step, 0); g.scale(k, 1); let q = gap / 2; parts.forEach((p, j) => { put(p); g.fillText(p.t, q, y); q += wd[j] + gap }); g.restore() }
    };
    /* the name band along the back wall: Roboto Flex, a little expanded, platform number */
    let [e, g] = mk(4096, 120); g.fillStyle = bg; g.fillRect(0, 0, 4096, 120); g.textBaseline = 'middle';
    const sub = `PLATFORM ${o.num(k)} · ${String(o.lv(k)).toUpperCase()}`; let xx = 60;
    if (o.ticker) { const N = { t: nm, f: '680 92px "Roboto Flex", sans-serif', w: 'semi-expanded', c: fg }, S = t => ({ t, f: '600 40px Geologica, sans-serif', ls: '3px', c }); strip(g, [N, S('PLATFORM ' + o.num(k)), N, S(String(o.lv(k)).toUpperCase())], 4096, 58, 64) }
    else while (xx < 4096) { g.fillStyle = fg; g.font = `640 64px "Roboto Flex", sans-serif`; if ('fontStretch' in g) g.fontStretch = 'semi-expanded'; g.fillText(nm, xx, 58); xx += g.measureText(nm).width + 44; g.fillStyle = c; g.font = `500 22px Geologica, sans-serif`; if ('fontStretch' in g) g.fontStretch = 'normal'; if ('letterSpacing' in g) g.letterSpacing = '2px'; g.fillText(sub, xx, 60); if ('letterSpacing' in g) g.letterSpacing = '0px'; xx += g.measureText(sub).width + 220 }
    g.fillStyle = c; g.fillRect(0, 112, 4096, 4); T.band = e;
    /* the departure board: dark glass, a joke in the timetable */
    [e, g] = mk(900, 200); g.fillStyle = '#060607'; g.fillRect(0, 0, 900, 200); g.strokeStyle = rgba(fg, .5); g.lineWidth = 2; g.strokeRect(4, 4, 892, 192);
    g.font = `500 22px Geologica, sans-serif`; g.fillStyle = rgba(fg, .55); g.fillText('NEXT TRAIN', 34, 46); g.textAlign = 'right'; g.fillText('ON TIME, MORE OR LESS', 866, 46); g.textAlign = 'left';
    g.font = `300 54px Geologica, sans-serif`; g.fillStyle = c; g.fillText(o.nextName ? o.nextName(k) : '', 34, 120);
    g.font = `500 22px Geologica, sans-serif`; g.fillStyle = rgba(fg, .45); g.fillText('ALL STOPS · NO SKIPS · MIND THE RRRHYTHM', 34, 172); T.board = e;
    /* painted along the platform edge: one phrase, spaced, so it reads as you look down the platform */
    [e, g] = mk(4096, 72); g.fillStyle = c; g.fillRect(0, 0, 4096, 72); const ink = globalThis.RRColor ? RRColor.on(c) : '#08080a'; g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, 0, 4096, 5); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 66, 4096, 6); g.font = `700 38px Geologica, sans-serif`; g.textBaseline = 'middle'; if ('letterSpacing' in g) g.letterSpacing = '7px';
    const TICK = ['MIND THE GAP', 'MIND THE RRRHYTHM', 'DO NOT LEAN ON THE BEAT', 'STAND BEHIND THE LINE · LISTEN AHEAD'];
    if (o.ticker) strip(g, o.ticker().map((t, i) => ({ t: i ? t.toUpperCase() : t, f: i ? '600 34px Geologica, sans-serif' : '800 50px Geologica, sans-serif', ls: i ? '4px' : '1px', c: rgba(ink, i ? .8 : .96) })), 4096, 39, 90);
    else for (let i = 0, x2 = 40; x2 < 4096; i++) { const s = TICK[i % 4]; g.fillStyle = rgba(ink, i % 2 ? .7 : .94); g.fillText(s, x2, 38); x2 += g.measureText(s).width + 260 }
    T.edge = e;
    this.tex[k] = T; return T;
  };
  /* the drawn places (design-library/halls), grey, loaded only when first needed */
  RRScene.prototype.pic = function (url) {
    const inv = this.tone === 'light', own = !inv && this.tone === 'dark' && this.o.colour && /-0-hall/.test(url), key = url + (inv ? '#inv' : own ? '#own' : ''), have = this.img[key]; if (have) return have.ok ? have.c : null;
    const rec = this.img[key] = { ok: false }, im = new Image();
    im.onload = () => { const c = document.createElement('canvas'); c.width = 1600; c.height = 900; const g = c.getContext('2d'); g.filter = inv ? 'grayscale(1) invert(1) contrast(1.1)' : own ? 'contrast(1.05) brightness(1.15)' : 'grayscale(1) contrast(1.08)'; g.drawImage(im, 0, 0, 1600, 900); rec.c = c; rec.ok = true };
    im.src = url; return null;
  };
  RRScene.prototype.views = function (k) { return this.o.views ? this.o.views(k) : [this.o.hall(k)] };
  RRScene.prototype.hall = function (k) { return this.pic(this.views(k)[0]) };
  /* ---------- the place: after the platform the view dissolves into the location itself, close, slowly drifting;
     it shows the station's drawings one after another (P.v: which one, fractional = crossfading to the next) ---------- */
  RRScene.prototype.place = function (x, o) {
    const P = o.place; if (!P || !(P.a > .005)) return;
    const C = this.C, W = C.W, H = C.H, vs = this.views(P.k), n = vs.length, c = this.o.col(P.k);
    x.save(); x.globalAlpha = P.a; x.fillStyle = this.o.bg || '#0b0b0c'; x.fillRect(0, 0, W, H);
    const one = (i, al, age) => {
      const im = this.pic(vs[((i % n) + n) % n]); if (!im || al <= .005) return;
      const s = Math.max(W / im.width, H / im.height) * (1.1 + .07 * age) * (P.zoom || 1), w = im.width * s, h = im.height * s, k = i * 1.7;
      const px = C.vpx - w / 2 + Math.sin(k) * W * .03 * (age - .5), py = C.vpy - h * .52 + Math.cos(k) * H * .02 * (age - .5);
      const tn = this.tone; x.globalCompositeOperation = tn === 'light' ? 'multiply' : tn === 'colour' ? 'luminosity' : 'screen'; x.globalAlpha = P.a * al * (tn === 'colour' ? .55 : .78); x.drawImage(im, px, py, w, h);
    };
    const i0 = Math.floor(P.v), f = P.v - i0, fade = sm(.82, 1, f);
    one(i0, 1 - fade, f); if (fade > 0) one(i0 + 1, fade, f - 1 + .0);
    x.globalCompositeOperation = 'source-over';
    /* o.colour: the grey drawings take the light of their station; the first halls keep their own colours */
    if (this.o.colour && this.tone !== 'colour') { x.globalCompositeOperation = 'color'; x.globalAlpha = P.a * .3; x.fillStyle = c; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over' }
    const g = x.createRadialGradient(C.vpx, C.vpy, Math.min(W, H) * .22, C.vpx, C.vpy, Math.max(W, H) * .78); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, this.tone === 'light' ? 'rgba(18,26,56,.14)' : 'rgba(0,0,0,.62)');
    x.globalAlpha = P.a; x.fillStyle = g; x.fillRect(0, 0, W, H);
    const g2 = x.createLinearGradient(0, H * .55, 0, H); g2.addColorStop(0, rgba(c, 0)); g2.addColorStop(1, rgba(c, .1)); x.fillStyle = g2; x.fillRect(0, H * .55, W, H * .45);
    x.restore();
  };

  /* ---------- spectrum: 32 bands, a short history so the rings further away hold older sound ---------- */
  RRScene.prototype.feed = function (spec, bz) {
    const now = this.now = performance.now(), b = bz || 0; this.kicks = this.kicks || []; this.bzAvg = (this.bzAvg || 0) * .94 + b * .06;
    if (b > this.bzAvg * 1.25 + .1 && now - (this.lastKick || 0) > 220) { this.kicks.push({ t: now, s: Math.min(1, .4 + b) }); this.lastKick = now }
    this.kicks = this.kicks.filter(k => now - k.t < 1700);
    const s = new Float32Array(32); if (spec) for (let i = 0; i < 32; i++) s[i] = spec[i] || 0; this.hist.unshift(s); if (this.hist.length > 90) this.hist.pop() };
  const band = a => { const u = ((a / TAU) % 1 + 1) % 1, m = u < .5 ? u * 2 : (1 - u) * 2; return Math.min(31, Math.floor(m * 32)) };   // mirrored round the circle
  const rgb2 = (c, a) => c[0] === '#' ? rgba(c, a) : c.replace('rgb(', 'rgba(').replace(')', ',' + a + ')');
  const hash = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) };
  RRScene.hash = hash;
  /* ---------- the tunnel ----------
     rings: each one the spectrum of a moment ago, one unbroken line that kinks where a band is loud (gain: how hard);
     a kick sends a wave of light down the tunnel. Under them, layers you can switch: glow (light at the end, breathing with
     the bass), op (op-art bands between the rings), dust (specks that stream past when you ride). */
  RRScene.prototype.tunnel = function (x, o) {
    const C = this.C, fg = o.fg, ac = o.acc || fg, z0 = Math.ceil((C.z - 8) / STEP) * STEP, gain = o.gain || 1, Ly = o.layers || {}, lit = this.tone === 'light', lt = lit ? 1.8 : 1, now = this.now;
    const M = this.mat(((o.zs || [])[0] || {}).k), tn = M.tun, own = (o.zs || []).filter(s => s.b != null), open = own.length ? z => own.some(s => z > s.z + s.a && z < s.z + s.b) : z => { const n = Math.round(z / GAP); return Math.abs(z - n * GAP) < ZONE };
    const rings = []; for (let z = z0; z < C.z + FAR; z += STEP) rings.push(z);
    const H0 = this.hist[0], bass = H0 ? (H0[0] + H0[1] + H0[2] + H0[3]) / 4 : 0;
    if (Ly.glow) {
      const q = off(C.z + 26), v = this.v(q[0], q[1], C.z + 26);
      if (v[2] > NEAR) { const sp = this.s(v), R = Math.max(C.W, C.H) * .62, g = x.createRadialGradient(sp[0], sp[1], 0, sp[0], sp[1], R); const gl = Ly.glow * (lit ? .5 : 1); g.addColorStop(0, rgb2(M.lamp, (.2 + .4 * bass * gain) * gl)); g.addColorStop(.3, rgb2(M.lamp, (.05 + .1 * bass) * gl)); g.addColorStop(1, rgb2(M.lamp, 0)); x.save(); x.globalCompositeOperation = this.BL; x.fillStyle = g; x.fillRect(0, 0, C.W, C.H); x.restore() }
    }
    /* long lines, broken where the platform opens */
    x.beginPath();
    for (let k = 0; k < 20; k++) {
      const a = k / 20 * TAU, g = inGap(a); let seg = [];
      rings.forEach(z => { if (g && open(z)) { if (seg.length > 1) this.path(x, seg); seg = []; return } const p = off(z); seg.push([p[0] + Math.cos(a) * R0, p[1] + Math.sin(a) * R0, z]) });
      if (seg.length > 1) this.path(x, seg);
    }
    x.strokeStyle = rgb2(tn, (.08 + o.bz * .08) * lt); x.lineWidth = .6; x.stroke();
    /* the rings as points first: the op layer fills between them, then they are stroked */
    const R = rings.map(z => {
      const d = z - C.z, ad = Math.abs(d); let a = Math.max(0, Math.min(.4, .44 - ad * .011)); if (d < 0) a *= .6;
      const p = off(z), H = this.hist[Math.min(this.hist.length - 1, Math.floor(ad * 1.6))], g = open(z);
      const from = g ? A1 : 0, to = g ? A0 + TAU : TAU, N = 64, pts = [];
      for (let i = 0; i <= N; i++) { const an = from + (to - from) * i / N, e = H ? H[band(an)] : 0, rr = R0 * (1 - .24 * gain * e * Math.min(1, .35 + ad / 12)); pts.push([p[0] + Math.cos(an) * rr, p[1] + Math.sin(an) * rr, z]) }
      let w = 0; for (const k of this.kicks || []) { const pos = (now - k.t) / 1000 * 24; w += k.s * Math.exp(-Math.pow((ad - pos) / 1.4, 2)) * Math.max(0, 1 - pos / 40) }
      return { z, ad, a, pts, g, w: Math.min(.5, w * gain * .4), acc: Math.round(z / STEP) % 5 === 0 };
    });
    if (Ly.op) {
      x.save(); x.globalCompositeOperation = this.BL;
      for (let i = 0; i < R.length - 1; i += 2) { const A = R[i], B = R[i + 1]; if (A.g || B.g || A.a <= .02) continue; x.beginPath(); this.path(x, A.pts); x.closePath(); this.path(x, B.pts.slice().reverse()); x.closePath(); x.fillStyle = rgb2(i % 4 ? tn : M.wall, (i % 4 ? .03 : .16) * lt * (1 + A.w)); x.fill('evenodd') }
      x.restore();
    }
    if (Ly.dust) {
      const n0 = Math.ceil((C.z - 1) / .3), n1 = Math.floor((C.z + 30) / .3), sl = .15 + (o.vel || 0) * .05;
      x.beginPath();
      for (let n = n0; n <= n1; n++) { const z = n * .3, a = hash(n) * TAU, rr = R0 * (.25 + .7 * hash(n + 7.3)), p = off(z), q = off(z + sl); this.path(x, [[p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr, z], [q[0] + Math.cos(a) * rr, q[1] + Math.sin(a) * rr, z + sl]]) }
      x.strokeStyle = rgba(fg, .35 * lt); x.lineWidth = 1; x.stroke();
    }
    R.forEach(q => {
      if (q.a <= .01 && q.w < .05) return;
      const hot = q.w > .3;
      this.line(x, q.pts, hot ? rgba(ac, Math.min(1, (q.a * 2 + q.w * .6) * lt)) : rgb2(q.acc ? M.lamp : tn, (q.a * (q.acc ? 1.5 : 1) * (1 + o.bz * .5) + q.w * .3) * lt), (q.acc ? 1 : .7) + q.w * 1.6);
    });
  };
  /* the mouth of a station: three rings in its colour and, while you ride to it, its name above */
  RRScene.prototype.portal = function (x, zs, k, label) {
    const C = this.C, z = zs - ZONE, d = z - C.z; if (d < .3 || d > FAR) return;
    const fade = Math.min(1, (d - .3) / 1.2) * Math.max(0, 1 - d / 34), c = this.o.col(k), p = off(z);
    for (let i = 0; i < 3; i++) { const r = R0 - .04 * i, pts = []; for (let j = 0; j <= 64; j++) { const a = j / 64 * TAU; pts.push([p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, z]) } this.line(x, pts, rgba(c, fade * (.9 - .25 * i)), i ? .6 : 1.3) }
    if (label && d < 22) { const v = this.v(p[0], p[1] - R0 - .14, z); if (v[2] > NEAR) { const s = this.s(v), fs = Math.max(12, Math.min(34, (9 + 90 / d) * C.f / 520)); x.save(); x.font = `200 ${fs}px Geologica, system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; if ('letterSpacing' in x) x.letterSpacing = '-0.02em'; x.fillStyle = rgba(c, fade); x.fillText(this.o.name(k), s[0], s[1]); x.restore() } }
  };

  /* ---------- what a station is made of ----------
     The ring colour is only light: the edge you stand behind, a lamp, a door. Everything else is a material of its own, and it
     tells you where you are: floor, wall, pil(lar), tun(nel), lamp, and x, the one other colour of its culture (enamel, brass,
     rust, varnish). open: the far side of this platform has no wall, you look past the columns straight into the place. The tunnel
     itself never goes away: whoever stands on a platform, anywhere, has it in front of them, and it moves to the music.
     pic: the pigment of the place itself, where it is not that of the walls. Colours are said as full pigments; how much of
     them shows follows from the theme. A theme of one colour keeps the parts apart by lightness alone. */
  const MAT = {
    fresh: { open: 1, floor: '#7d8798', wall: '#5b6a86', pil: '#dfe4ee', tun: '#aeb8cc', lamp: '#e6f0ff', pic: '#6d7cae', x: '#f0c24a', lay: 'slab' },
    clock: { floor: '#9a6238', wall: '#3f7a63', pil: '#c9a064', tun: '#b8a88c', lamp: '#ffdcaa', x: '#3f9a78', lay: 'plank' },
    global: { floor: '#b0583c', wall: '#3a72a8', pil: '#e8dcc6', tun: '#8fb0c8', lamp: '#ffe6bd', x: '#3f8fc4', lay: 'tile' },
    club: { floor: '#4c4a6a', wall: '#77667f', pil: '#a9a7b4', tun: '#9c98ad', lamp: '#d8dcff', x: '#7f8cf0', lay: 'slab' },
    cellar: { floor: '#77736a', wall: '#a04e30', pil: '#b07a55', tun: '#a8a294', lamp: '#ffb76a', x: '#d9793c', lay: 'slab' },
    tube: { open: 1, floor: '#a07a55', wall: '#4a6a72', pil: '#b89b78', tun: '#93a9a6', lamp: '#ffe3b0', pic: '#4c8290', x: '#e0a868', lay: 'plank' },
    taste: { floor: '#5f7358', wall: '#b8895a', pil: '#a8abb0', tun: '#a7a095', lamp: '#f0ffdc', x: '#c98d4c', lay: 'slab' }
  };
  RRScene.MAT = MAT;
  RRScene.prototype.mat = function (k) {
    const m = MAT[k] || MAT.club, bg = this.o.bg || '#070708', fg = this.o.fg || '#f3eee5', lit = this.tone === 'light', key = k + bg + fg + this.tone + this.o.col(k); if ((this._m || (this._m = {})).key === key) return this._m.v;
    const one = this.o.col('club') === this.o.col('fresh'), M = (c, a) => mixc(bg, c, a);
    if (one) { const cream = '#fff6ea', N = a => mixc(bg, fg, a), v = lit ? { floor: mixc(bg, cream, .62), floor2: mixc(bg, cream, .45), wall: mixc(bg, cream, .3), wall2: mixc(bg, cream, .18), pil: fg, tun: N(.8), lamp: cream, x: fg } : { floor: N(.1), floor2: N(.06), wall: N(.17), wall2: N(.11), pil: fg, tun: N(.66), lamp: fg, x: N(.66) }; this._m = { key, v: Object.assign(v, { open: m.open, lay: m.lay }) }; return this._m.v }
    const v = { open: m.open, lay: m.lay, floor: M(m.floor, lit ? .34 : .3), floor2: M(m.floor, lit ? .2 : .13), wall: M(m.wall, lit ? .3 : .27), wall2: M(m.wall, lit ? .18 : .12), pil: lit ? mixc(m.pil, fg, .55) : m.pil, tun: lit ? mixc(m.tun, fg, .6) : m.tun, lamp: lit ? mixc(m.lamp, fg, .45) : m.lamp, x: lit ? mixc(m.x, fg, .35) : m.x }; this._m = { key, v }; return v;
  };
  /* the open side: how near you are to such a platform, 0 … 1 */
  RRScene.prototype.sky = function (o) { let u = 0, k = null; if (this.o.places) for (const s of o.zs || []) { if (!(MAT[s.k] || {}).open || !this.o.places.constructor.has(s.k)) continue; const a = s.a == null ? -ZONE : s.a, b = s.b == null ? ZONE : s.b, d = Math.max(s.z + a - this.C.z, this.C.z - s.z - b, 0), q = 1 - sm(0, 9, d); if (q > u) { u = q; k = s.k } } return { u, k } };
  RRScene.prototype.land = function (x, o) {
    const { u, k } = this._sky = this.sky(o); if (u < .01) return; const C = this.C, s0 = (o.zs || []).find(s => s.k === k), za = Math.max(C.z - 9, s0.z + (s0.a == null ? -ZONE : s0.a)), zb = Math.min(C.z + 400, s0.z + (s0.b == null ? ZONE : s0.b)), side = zb > za && this.quad([[PL.back, -1.62, za], [PL.back, -1.62, zb], [PL.back, PL.floor, zb], [PL.back, PL.floor, za]]); if (!side) return; const pl = this.o.places, D = pl.constructor.PLACES[k], f = this.s(this.v(C.x || 0, C.y || 0, C.z + 900)), h = Math.max(C.H * 1.12, C.W / 2.6);
    x.save(); x.beginPath(); side.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.clip();
    pl.draw(x, k, { cx: clamp(f[0], C.W * -.5, C.W * 1.5) + h * .95, cy: f[1] + (.5 - D.hz) * h, h, look: D.look, push: 1, a: u * (this.tone === 'light' ? .8 : .85), W: C.W, H: C.H, spec: this.hist[0], bz: o.bz, t: this.now / 1000, prog: o.prog, far: .5 }); x.restore();
  };

  /* Lakefield: the tunnel is a canal. The water takes the low notes as one slow swell and the rest as ripples, each band its own
     line, and the boat that takes you out is moored on it, across the edge from where you stand */
  RRScene.prototype.canal = function (x, st, o) {
    const C = this.C, E = PL, lo = Math.max(st.z + (st.a == null ? -ZONE : st.a), C.z + .3), hi = Math.min(st.z + (st.b == null ? ZONE : st.b), C.z + 26); if (hi <= lo) return;
    const M = this.mat(st.k), H = this.hist[0] || [], t = this.now / 1000, low = ((H[0] || 0) + (H[1] || 0) + (H[2] || 0)) / 3, y0 = E.track - .12, sw = this._sw = (this._sw || 0) + (low - (this._sw || 0)) * .06;
    const up = (X, z) => y0 + Math.sin(z * .8 - t * 1.1 + X * .6) * (.012 + .07 * sw), pic = rgb2(M.wall, .9);
    x.save(); x.globalCompositeOperation = 'source-over';
    const bed = this.quad([[-1.1, y0, lo], [E.edge, y0, lo], [E.edge, y0, hi], [-1.1, y0, hi]]); if (bed) { x.beginPath(); bed.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fillStyle = pic; x.fill() }
    for (let n = Math.floor(hi / .3); n * .3 > lo; n--) { const z = n * .3, d = z - C.z, v = clamp(1.2 - d / 20), h = H[(n * 7 & 31) >> 1] || 0, pts = []; for (let i = 0; i <= 26; i++) { const X = -1.1 + (E.edge + 1.1) * i / 26, c = .5 * Math.sin(t * .35 + n * 1.7), g = Math.exp(-Math.pow((X - c) / .42, 2)); pts.push([X, up(X, z) - g * h * .1, z]) } this.line(x, pts, rgb2(n % 5 ? M.tun : M.lamp, (.14 + .5 * h) * v), n % 5 ? .7 : 1.1) }
    /* the boat */
    const zb = Math.round((C.z + 7 - st.z) / P) * P + st.z - 2.4, d = zb - C.z; if (d > 3 && d < 24 && zb + 2 < hi && zb - 2 > lo) {
      const L = 1.7, W = .46, X0 = .42, roll = Math.sin(t * .9) * (.03 + .22 * sw), half = u => W * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)), .75), at = (u, s, h) => { const X = X0 + s * half(u) * (1 - .35 * (h < .08 ? 1 : 0)), z = zb + u * L; return [X, up(X0, zb) - h - s * roll * half(u) * 1.6 - .07 * u * u * u * u, z] };
      const face = (pts, f, st, w) => { const q = this.quad(pts); if (!q) return; x.beginPath(); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); if (f) { x.fillStyle = f; x.fill() } if (st) { x.strokeStyle = st; x.lineWidth = w; x.stroke() } }, N = 20, U = i => -1 + 2 * i / N, hh = .3, rim = [];
      for (let i = 0; i <= N; i++) rim.push(at(U(i), -1, hh)); for (let i = N; i >= 0; i--) rim.push(at(U(i), 1, hh));
      face(rim, rgb2(M.floor2, 1)); for (const s of [1, -1]) for (let i = 0; i < N; i++) { const a = at(U(i), s, hh), b = at(U(i + 1), s, hh), c = at(U(i + 1), s, 0), e = at(U(i), s, 0), out = s < 0 === a[0] > C.x; if (out || (s < 0 ? U(i) < -.4 : U(i) < 0)) face([a, b, c, e], rgb2(M.floor, 1), rgb2(M.floor, 1), .6) }
      for (const u of [-.45, .05, .52]) face([at(u - .06, -1, hh - .05), at(u + .06, -1, hh - .05), at(u + .06, 1, hh - .05), at(u - .06, 1, hh - .05)], rgb2(M.x, 1));
      this.line(x, rim.concat([rim[0]]), rgb2(M.pil, 1), 1.6); this.line(x, [at(.7, 1, hh), [E.edge - .1, E.floor + .1, zb + 1.35], [E.edge, E.floor, zb + 1.5]], rgb2(M.pil, .8), 1);
      const q = this.v(X0, up(X0, zb) - .95, zb + L * .86); if (q[2] > NEAR) { const s = this.s(q), r = s[2] * .05; this.line(x, [at(.88, 0, hh), [X0, up(X0, zb) - .95, zb + L * .86]], rgb2(M.pil, .9), 1.2); const g = x.createRadialGradient(s[0], s[1], 0, s[0], s[1], r * 9); g.addColorStop(0, rgb2(M.lamp, .5 + .4 * low)); g.addColorStop(1, rgb2(M.lamp, 0)); x.fillStyle = g; x.fillRect(s[0] - r * 9, s[1] - r * 9, r * 18, r * 18); x.beginPath(); x.arc(s[0], s[1], r, 0, 7); x.fillStyle = rgb2(M.lamp, 1); x.fill() }
    }
    x.restore();
  };

  /* ---------- the platform ----------
     It is built from bays 3.2 long (a column, a vault, two lamps) and stretches of six bays (an exit in the middle, two windows,
     a board, a clock, benches, whatever this station has). Both repeat for as long as the platform goes: st = { z, k, a, b },
     from a to b around z, b may be Infinity. When the train leaves, b comes in from afar and the platform is over.
     With o.places (rrplaces.js) the exit and the windows look out on the place itself; without it, on its old drawing. */
  const BAY = 3.2, P = 19.2;
  const WAY = { fresh: ['glass', 0], clock: ['lift', 1], global: ['stairs', 1], club: ['stairs', 1], cellar: ['freight', 1], tube: ['open', 0], taste: ['lift', -1] };   /* how you leave: through what, and up (1) or down (-1) */
  RRScene.WAY = WAY;
  const GATE = { z: 1.73, y0: -1.5, y1: PL.floor - .01 }, SIDE = { y0: -1.15, y1: .1, at: [[6.6, 4.4], [-4.4, -6.6]] };
  /* world points to a polygon on the screen, cut at the near plane */
  RRScene.prototype.quad = function (pts) {
    const v = pts.map(p => this.v(p[0], p[1], p[2])), out = [], N = .06;
    for (let i = 0; i < v.length; i++) { const a = v[i], b = v[(i + 1) % v.length]; if (a[2] >= N) out.push(a); if (a[2] >= N !== b[2] >= N) { const t = (N - a[2]) / (b[2] - a[2]); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, N]) } }
    return out.length > 2 ? out.map(q => this.s(q)) : null;
  };
  /* the place seen through an opening. ins: 0 from the train … 1 standing outside: the same picture grows until it is all there is */
  RRScene.prototype.outside = function (x, k, za, zb, y0, y1, ins, a, o) {
    const C = this.C, X = PL.back - .01, pl = this.o.places, q = this.quad([[X, y0, za], [X, y0, zb], [X, y1, zb], [X, y1, za]]); if (!q || a <= .01) return;
    if (Math.max(...q.map(p => p[0])) < 0 || Math.min(...q.map(p => p[0])) > C.W) return;
    const c = this.v(X, (y0 + y1) / 2, (za + zb) / 2), d = Math.max(.1, c[2]), sc = this.s([c[0], c[1], d]), hb = Math.max(C.f * (y1 - y0) / d * 1.24, ins ? 0 : 2.02 * Math.max(...q.map(p => Math.abs(p[1] - sc[1]))));
    if (!ins) { const im = pl.snap(k, { t: this.now / 1000, spec: this.hist[0], bz: o.bz, prog: o.prog, fig: this.figs }), w = hb * 4; x.save(); x.beginPath(); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.clip(); x.globalCompositeOperation = 'source-over'; x.globalAlpha = a; x.drawImage(im, sc[0] - w / 2, sc[1] - hb / 2, w, hb); x.restore(); return }
    const F = RRScene.full(C.W, C.H), T = F.h * .16, h = Math.min(hb, F.h * 2) > F.h * 1.9 ? F.h : -T * Math.log(Math.exp(-hb / T) + Math.exp(-F.h / T)), m = sm(.3, .92, ins), W0 = WAY[k] || ['open', 0], rise = -W0[1] * (1 - sm(.42, .99, ins)) * sm(.1, .5, ins) * .5;
    pl.draw(x, k, { cx: sc[0] + (C.W / 2 - sc[0]) * m, cy: sc[1] + (F.cy - sc[1]) * m + rise * h, h, look: (RRPlacesLook(pl, k)) + (o.look || 0) * m, push: sm(.2, 1, ins), clip: q, a, W: C.W, H: C.H, spec: this.hist[0], bz: o.bz, t: this.now / 1000, prog: o.prog, fig: this.figs });
    if (o.ride && ins > .98) o.ride(x, k, { h, cy: F.cy });   /* rrmove.js: the way goes on from here */
    /* a lift: the floors go by */
    if (W0[1] && W0[0] !== 'stairs' && rise) { x.save(); x.beginPath(); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.clip(); const cl = this.o.col(k), al = Math.sin(Math.PI * sm(.4, 1, ins)); for (let i = -4; i < 5; i++) { const y = C.H / 2 + (i * .34 + W0[1] * sm(.36, 1, ins) * 1.5) * h, b = h * .05; x.fillStyle = rgba(this.o.bg, .92 * al); x.fillRect(0, y, C.W, b); x.fillStyle = rgba(cl, .9 * al); x.fillRect(0, y + b, C.W, 1.5); x.fillStyle = rgba(o.fg, .35 * al); x.fillRect(0, y, C.W, 1) } x.restore() }
  };
  const RRPlacesLook = (pl, k) => { const p = pl.constructor.PLACES[k]; return p ? p.look : 0 };
  /* the place when you are in it: how tall the picture is on this screen, and where its middle goes */
  RRScene.full = (W, H) => { const h = W > H * 1.2 ? Math.max(H * 1.02, W / 4.5) : Math.max(H * .84, W / 1.6); return { h, cy: H * .5 + (h < H ? (H - h) * .12 : (h - H) * -.18) } };

  RRScene.prototype.platform = function (x, st, o) {
    const C = this.C, E = PL, zs = st.z, k = st.k, a = st.a == null ? -ZONE : st.a, b = st.b == null ? ZONE : st.b, lo = Math.max(zs + a, C.z - 9), hi = Math.min(zs + b, C.z + FAR - 2); if (hi <= lo) return;
    const fg = o.fg, c = this.o.col(k), T = this.T(k), ins = st.ins || o.inside || 0, out = 1 - sm(.5, .86, ins), L = (p, s, w) => this.line(x, p, s, w), now = this.now / 1000, tick = !!this.o.ticker, pl = this.o.places && this.o.places.constructor.has(k) ? this.o.places : null;
    const fade = z => clamp(1.28 - Math.max(0, z - C.z) / 28) * out;
    const n0 = Math.floor((lo - zs) / P + .5), n1 = Math.floor((hi - zs) / P + .5), hall = pl ? null : this.hall(k);
    x.save(); x.globalCompositeOperation = this.BL;
    /* the ground and the wall, each its own material, a slab at a time, so they fade with distance */
    const Mt = this.mat(k), air = !!Mt.open && pl, Mc = (key, v) => rgb2(Mt[key], v);
    { x.globalCompositeOperation = 'source-over'; const fill = (pts, f) => { const q = this.quad(pts); if (!q) return; x.beginPath(); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fillStyle = f; x.fill() }, w0 = 1.6;
      for (let z = Math.floor(hi / w0) * w0; z > lo - w0; z -= w0) { const p = Math.max(lo, z), q = Math.min(hi, z + w0); if (q <= p) continue; const v = fade((p + q) / 2), i = Math.round(z / w0); if (v < .02) continue; const X1 = air ? E.back + .5 : E.back;
        if (!air) { fill([[E.back, E.ceil, p], [E.back, E.ceil, q], [E.back, E.floor, q], [E.back, E.floor, p]], Mc('wall2', v)); fill([[E.back, -.2, p], [E.back, -.2, q], [E.back, E.floor, q], [E.back, E.floor, p]], Mc('wall', v)) }
        fill([[E.edge, E.floor, p], [X1, E.floor, p], [X1, E.floor, q], [E.edge, E.floor, q]], Mc('floor2', v));
        if (Mt.lay === 'plank') { for (let j = 0; j < 5; j++) { const xa = E.edge + .45 + j * .62 + (i & 1) * .31; if (xa + .58 < X1) fill([[xa, E.floor, p + .02], [xa + .58, E.floor, p + .02], [xa + .58, E.floor, q - .02], [xa, E.floor, q - .02]], Mc('floor', v * (.45 + .5 * hash(i * 3.1 + j)))) } }
        else if (Mt.lay === 'tile') { for (let j = 0; j < 4; j++) for (let e = 0; e < 2; e++) if ((i * 2 + e + j) & 1) { const xa = E.edge + .45 + j * .78, zz = p + e * w0 / 2; if (zz < q) fill([[xa, E.floor, zz], [Math.min(X1, xa + .78), E.floor, zz], [Math.min(X1, xa + .78), E.floor, Math.min(q, zz + w0 / 2)], [xa, E.floor, Math.min(q, zz + w0 / 2)]], Mc('floor', v * .8)) } }
        else fill([[E.edge + .45, E.floor, p + .03], [X1, E.floor, p + .03], [X1, E.floor, q - .03], [E.edge + .45, E.floor, q - .03]], Mc('floor', v * (.55 + .25 * hash(i * 1.7))));
        if (!air) fill([[E.back - .01, -.24, p], [E.back - .01, -.24, q], [E.back - .01, -.19, q], [E.back - .01, -.19, p]], Mc('x', v * .8)) }
      x.globalCompositeOperation = this.BL }
    /* the back wall, far to near: exits, windows, the name running along the top */
    for (let n = n1; n >= n0; n--) {
      const z0 = zs + n * P, Z = z => z0 + z, vis = fade(Math.max(lo, Z(-4))), main = st.gate != null && Math.abs(st.gate - z0) < 1, A = v => rgba(fg, v * vis), Ac = v => rgba(c, v * vis), inR = (p, q) => Z(p) > lo && Z(q) < hi;
      const wa = Math.min(hi, Z(P / 2)), wb = Math.max(lo, Z(-P / 2)), ur = [(Z(P / 2) - wa) / P, (Z(P / 2) - wb) / P];
      /* tiles */
      if (vis > .02 && !air) { x.beginPath(); for (let y = E.ceil + .2; y < E.floor; y += .32) this.path(x, [[E.back, y, wb], [E.back, y, wa]]); for (let z = Math.ceil(wb / .64) * .64; z <= wa; z += .64) this.path(x, [[E.back, E.ceil, z], [E.back, E.floor, z]]); x.strokeStyle = A(.045); x.lineWidth = .5; x.stroke() }
      const frame = (za, zb, y0, y1, d, s) => L([[E.back - .02, y1 + d, za], [E.back - .02, y0 - d, za], [E.back - .02, y0 - d, zb], [E.back - .02, y1 + d, zb], [E.back - .02, y1 + d, za]], s, .8);
      if (!air) SIDE.at.forEach(([p, q]) => { if (!inR(q, p) || Z(p) > hi || Z(q) < lo) return; if (pl) this.outside(x, k, Z(p), Z(q), SIDE.y0, SIDE.y1, 0, .8 * vis, o); else if (hall) this.plane(x, hall, E.back - .01, Z(p), E.back - .01, Z(q), SIDE.y0, SIDE.y1, .36 * vis, 1); frame(Z(p), Z(q), SIDE.y0, SIDE.y1, 0, A(.45)) });
      if (Z(GATE.z) < hi && Z(-GATE.z) > lo) {
        if (pl) this.gate(x, k, z0, main ? ins : 0, main ? 1 : fade(z0), o, n);
        else { if (hall) this.plane(x, hall, E.back - .01, Z(PANEL.z), E.back - .01, Z(-PANEL.z), PANEL.y0, PANEL.y1, .62 * vis, 0); frame(Z(PANEL.z), Z(-PANEL.z), PANEL.y0, PANEL.y1, 0, Ac(.75)); frame(Z(PANEL.z), Z(-PANEL.z), PANEL.y0, PANEL.y1, .06, A(.22)) }
      }
      if (vis < .02) continue;
      this.plane(x, T.band, E.back - .015, wa, E.back - .015, wb, tick ? -1.9 : -1.86, tick ? -1.57 : -1.68, .95 * vis, 1.2, tick ? (now * .02) % 1 : 0, ur);
      this.plane(x, T.edge, E.edge - .01, wa, E.edge - .01, wb, E.floor + .07, E.track - .1, vis, 1.1, (now * (tick ? .024 : .014)) % 1, ur);
    }
    if (out < .02) { x.restore(); return }
    /* bay by bay, far to near */
    const m0 = Math.floor((lo - zs) / BAY + .5), m1 = Math.floor((hi - zs) / BAY + .5), mid = (E.edge + E.back) / 2, lit = this.tone === 'light';
    for (let m = m1; m >= m0; m--) {
      const p = Math.max(lo, zs + m * BAY - BAY / 2), q = Math.min(hi, zs + m * BAY + BAY / 2); if (q <= p) continue;
      const vis = fade((p + q) / 2), A = v => rgba(fg, v * vis), Ac = v => rgba(c, v * vis), al = (X, Y) => [[X, Y, p], [X, Y, q]]; if (vis < .015) continue;
      /* the edge: the line you stand behind, its light on the track, the strip you feel with your feet */
      L(al(E.edge, E.floor), A(.75), 1); L(al(E.edge, E.track), A(.25), .6);
      [[18, .05], [8, .09]].forEach(([w, v]) => L(al(E.edge - .02, (E.floor + E.track) / 2), Ac(v * (.7 + .3 * o.bz)), w));
      const pu = (.55 + .45 * o.bz) * (lit ? 1.4 : 1); [[10, .045], [4.5, .12], [1.6, .9]].forEach(([w, v]) => L(al(E.edge + .015, E.floor + .004), Ac(v * pu), w));
      x.beginPath(); for (let z = Math.ceil(p / .32) * .32; z < q; z += .32) this.path(x, [[E.tact, E.floor, z], [E.tact, E.floor, Math.min(q, z + .18)]]); x.strokeStyle = Ac(.85); x.lineWidth = 1.4; x.stroke();
      x.beginPath(); [zs + m * BAY, zs + m * BAY + BAY / 2].forEach(z => { if (z >= p && z <= q) this.path(x, [[E.edge, E.floor, z], [E.back, E.floor, z]]) }); [1.9, 2.6, 3.4].forEach(X => this.path(x, al(X, E.floor))); x.strokeStyle = A(.1); x.lineWidth = .5; x.stroke();
      L(al(air ? E.back + .5 : E.back, E.floor), A(.35), .7);
      x.beginPath(); this.path(x, al(mid, E.vault)); [E.edge, E.back].forEach(X => this.path(x, al(X, E.ceil))); x.strokeStyle = A(.18); x.lineWidth = .6; x.stroke();
      /* a column and a vault at the far end of the bay */
      const zc = zs + m * BAY + BAY / 2; if (zc <= hi && zc >= lo) {
        const w = .11, X0 = E.colX - w, X1 = E.colX + w; x.beginPath(); [[X0, zc - w], [X1, zc - w], [X0, zc + w], [X1, zc + w]].forEach(([X, z]) => this.path(x, [[X, E.floor, z], [X, E.ceil, z]])); x.strokeStyle = Mc('pil', .75 * vis); x.lineWidth = 1; x.stroke();
        L([[X0 - .05, E.ceil + .02, zc - w - .05], [X1 + .05, E.ceil + .02, zc - w - .05], [X1 + .05, E.ceil + .02, zc + w + .05], [X0 - .05, E.ceil + .02, zc + w + .05], [X0 - .05, E.ceil + .02, zc - w - .05]], A(.3), .6);
        const arc = []; for (let i = 0; i <= 24; i++) { const t = i / 24 * Math.PI; arc.push([mid - Math.cos(t) * (E.back - E.edge) / 2, E.ceil + Math.sin(t) * (E.vault - E.ceil), zc]) } if (!air) L(arc, Mc('tun', .4 * vis), .7);
      }
      /* lamps under the vault: they breathe with the bass, never flicker */
      [.8, -.8].forEach(dz => { const z = zs + m * BAY + dz; if (z < lo || z > hi) return; const v = this.v(mid, E.vault + .14, z); if (v[2] < NEAR) return; const fl = k === 'cellar' ? .65 + .35 * Math.sin(now * 1.1 + z) : 1, s = this.s(v), r = Math.min(6, s[2] * .035) * (1 + o.bz * .3); x.beginPath(); x.arc(s[0], s[1], r, 0, 7); x.fillStyle = Mc('lamp', (.75 + .2 * o.bz) * fl * vis); x.fill(); x.beginPath(); x.arc(s[0], s[1], r * 3.4, 0, 7); x.fillStyle = Mc('lamp', (.06 + .06 * o.bz) * vis); x.fill() });
    }
    /* the end of the platform: the wall stops, a low gate, the tunnel goes on without you */
    if (isFinite(b) && zs + b < C.z + FAR - 4 && zs + b > C.z) { const z = zs + b, v = fade(z), pts = [[E.edge, E.track, z], [E.edge, E.floor, z], [E.back, E.floor, z], [E.back, E.ceil, z]]; for (let i = 0; i <= 24; i++) { const t = i / 24 * Math.PI; pts.push([mid + Math.cos(t) * (E.back - E.edge) / 2, E.ceil + Math.sin(t) * (E.vault - E.ceil), z]) } pts.push([E.edge, E.floor, z]); L(pts, rgba(c, .8 * v), 1.2); x.beginPath(); for (let X = E.edge + .1; X < E.back; X += .3) this.path(x, [[X, E.floor, z], [X, E.floor - .5, z]]); this.path(x, [[E.edge, E.floor - .5, z], [E.back, E.floor - .5, z]]); x.strokeStyle = rgba(c, .55 * v); x.lineWidth = .9; x.stroke() }
    /* what stands on it, stretch by stretch */
    for (let n = n1; n >= n0; n--) {
      const z0 = zs + n * P, Z = z => z0 + z, vis = fade(Z(-2)) * (1 - sm(.15, .6, ins)), A = v => rgba(fg, v * vis), Ac = v => rgba(c, v * vis); if (vis < .06 || Z(-9) < lo - 9 || Z(9.2) > zs + b + .4 || Z(-9.2) < zs + a - .4 || Z(-9) > C.z + 27) continue;
      [[2.4, 3.8], [-3.8, -2.4]].forEach(([a, b]) => { const y = .32, X0 = 3.75, X1 = 4.2; L([[X0, y, Z(a)], [X0, y, Z(b)], [X1, y, Z(b)], [X1, y, Z(a)], [X0, y, Z(a)]], A(.42), .7); x.beginPath(); [a + .15, b - .15].forEach(z => this.path(x, [[X0 + .05, y, Z(z)], [X0 + .05, E.floor, Z(z)]])); x.strokeStyle = A(.3); x.stroke(); L([[X1, y, Z(a)], [X1, y - .45, Z(a)], [X1, y - .45, Z(b)], [X1, y, Z(b)]], A(.3), .6) });
      { const zb = Z(3.2), y0 = -1.5, y1 = -1.1; x.beginPath(); this.path(x, [[1.9, E.ceil, zb], [1.9, y0, zb]]); this.path(x, [[3.5, E.ceil, zb], [3.5, y0, zb]]); x.strokeStyle = A(.3); x.lineWidth = .5; x.stroke(); x.globalCompositeOperation = 'source-over'; this.plane(x, T.board, 1.75, zb, 3.65, zb, y0, y1, vis, 0); x.globalCompositeOperation = this.BL }
      /* the clock: a face that breaks with the sound like the rings, the real time */
      { const zc = Z(-3.2), cx = 2.7, cy = -1.32, r = .24, d = new Date(), Hh = this.hist[0], face = []; for (let i = 0; i <= 48; i++) { const an = i / 48 * TAU, m = 1 + .16 * (Hh ? Hh[band(an)] : 0); face.push([cx + Math.cos(an) * r * m, cy + Math.sin(an) * r * m, zc]) } L(face, A(.65), .8);
        L([[cx, E.ceil, zc], [cx, cy - r, zc]], A(.3), .5);
        const hand = (g, l, w, s) => { const a = g * TAU - Math.PI / 2; L([[cx, cy, zc], [cx + Math.cos(a) * l * r, cy + Math.sin(a) * l * r, zc]], s, w) };
        hand(((d.getHours() % 12) + d.getMinutes() / 60) / 12, .5, 1.1, A(.85)); hand((d.getMinutes() + d.getSeconds() / 60) / 60, .82, .8, A(.85)); hand(d.getSeconds() / 60, .9, .6, Ac(.9)); }
      this.details(x, k, o, A, v => rgb2(Mt.x, v * vis), L, Z, !!pl); x.globalCompositeOperation = 'source-over'; this.people(x, z0, k, o, vis, n); x.globalCompositeOperation = this.BL;
    }
    x.restore();
  };

  /* ---------- the exit ----------
     Every station lets you out its own way: glass doors at the airport, a lift in the Library and in Deepot (one goes up, the
     other down), stairs that move up to the street, a freight lift in the Powerhouse; at the lake there is no door at all.
     The doors live by themselves: they open for someone, wait, and close. When you come, they stay open. */
  RRScene.prototype.gate = function (x, k, z0, ins, a, o, n) {
    const E = PL, X = E.back - .02, zA = z0 + GATE.z, zB = z0 - GATE.z, y0 = GATE.y0, y1 = GATE.y1, fg = o.fg, c = this.o.col(k), t = this.now / 1000, [way, dir] = WAY[k] || ['open', 0], air = this.mat(k).open, bl = x.globalCompositeOperation, H = y1 - y0;
    const ph = ((t + (n || 0) * 5.3 + k.length) % 15) / 15, idle = way === 'open' || way === 'stairs' ? 1 : .12 + .88 * (sm(.1, .24, ph) - sm(.72, .86, ph)), op = Math.max(idle, sm(.02, .34, ins)), A = v => rgba(fg, v * a), Ac = v => rgba(c, v * a), out = 1 - sm(.7, .95, ins);
    x.globalCompositeOperation = 'source-over';
    { const q = this.quad([[X, y0, zA], [X, y0, zB], [X, y1, zB], [X, y1, zA]]); if (!q) { x.globalCompositeOperation = bl; return } x.beginPath(); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fillStyle = rgba(this.o.bg, a * (air ? sm(0, .15, ins) : 1)); x.fill() }
    if (!air || ins) this.outside(x, k, zA, zB, y0, y1, ins, a * .96 * (air ? sm(0, .15, ins) : 1), o);
    const face = (p, q, ya, yb, f, s, w) => { const e = this.quad([[X, ya, p], [X, ya, q], [X, yb, q], [X, yb, p]]); if (!e) return; x.beginPath(); e.forEach((v, i) => x[i ? 'lineTo' : 'moveTo'](v[0], v[1])); x.closePath(); if (f) { x.fillStyle = f; x.fill() } if (s) { x.strokeStyle = s; x.lineWidth = w || .8; x.stroke() } };
    const steel = rgba(this.o.bg, .9 * a * out), glass = rgba(c, .1 * a * out);
    if (way === 'glass' || way === 'lift') {   /* two leaves, each slides into the wall */
      const half = GATE.z, w = half * (1 - op * .97); [[zA, zA - w], [zB + w, zB]].forEach(([p, q]) => { face(p, q, y0, y1, way === 'glass' ? glass : steel, A((way === 'glass' ? .7 : .5) * out), .9); if (way === 'glass') face(p, q, -.16, -.1, rgba(c, .55 * a * out)); else { const m = [.25, .5, .75].map(u => p + (q - p) * u); x.beginPath(); m.forEach(z => this.path(x, [[X, y0, z], [X, y1, z]])); x.strokeStyle = A(.16 * out); x.lineWidth = .6; x.stroke() } });
      if (op < .96) this.line(x, [[X, y0, zA - w], [X, y1, zA - w]], Ac(.9 * out), 1.4), this.line(x, [[X, y0, zB + w], [X, y1, zB + w]], Ac(.9 * out), 1.4);
    }
    if (way === 'freight') {   /* a heavy gate, one half goes up, the other into the floor */
      const h = H / 2 * (1 - op * .97); [[y0, y0 + h], [y1 - h, y1]].forEach(([p, q], j) => { face(zA, zB, p, q, steel, A(.5 * out), .9); const e = j ? p : q; x.beginPath(); for (let i = 0; i < 12; i++) { const z = zA + (zB - zA) * i / 12, z2 = zA + (zB - zA) * (i + .5) / 12, d = Math.min(.12, h) * (j ? 1 : -1); this.path(x, [[X, e, z], [X, e + d, z2]]) } x.strokeStyle = Ac(.8 * out); x.lineWidth = 1.6; x.stroke() });
    }
    if (way === 'stairs' && out > .02) {   /* moving stairs: they climb away behind the wall, somebody is always coming down */
      const q = this.quad([[X, y0, zA], [X, y0, zB], [X, y1, zB], [X, y1, zA]]); x.save(); x.beginPath(); q.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.clip();
      const N = 11, run = 2.9, up = 1.02, ride = (t * .32) % (1 / N * 2) / 2, col = [[.12, 1.5, 1], [-1.5, -.12, -1]], F = v => rgba(fg, v * a * out);
      col.forEach(([p, r, sd]) => { const base = this.quad([[X, y1, z0 + p], [X, y1, z0 + r], [X + run, y1 - up, z0 + r], [X + run, y1 - up, z0 + p]]); if (base) { x.beginPath(); base.forEach((v, i) => x[i ? 'lineTo' : 'moveTo'](v[0], v[1])); x.closePath(); x.fillStyle = rgba(this.o.bg, .86 * a * out); x.fill() }
        for (let i = 0; i < N; i++) { const u = ((i + (sd > 0 ? 1 - ride * N : ride * N)) % N) / N, Y = y1 - up * u, XX = X + run * u; this.line(x, [[XX, Y, z0 + p], [XX, Y, z0 + r]], i % 1 ? F(.4) : F(.62 * (1 - u * .5)), .9); this.line(x, [[XX, Y, z0 + p], [XX, Y - up / N, z0 + p]], F(.3), .6); this.line(x, [[XX, Y, z0 + r], [XX, Y - up / N, z0 + r]], F(.3), .6) }
        [p, r].forEach(z => this.line(x, [[X - .2, y1 - .5, z0 + z], [X + .1, y1 - .52, z0 + z], [X + run, y1 - up - .5, z0 + z]], Ac(.85 * out), 1.6)) });
      if (ins < .6) [[.35, 'traveller'], [.85, 'listener']].forEach(([s, kind], j) => { const u = 1 - ((t * .085 + s) % 1), v = this.v(X + run * u, y1 - up * u, z0 - .8); if (v[2] < 1) return; const sp = this.s(v), pc = this.o.places.constructor; void pc; this.figs(x, sp[0], sp[1], 1.0 * sp[2], kind, t + j * 4, this.inkOf(k), a * out) });
      x.restore();
    }
    /* the frame, the threshold of light on the floor, and which way it goes */
    x.globalCompositeOperation = bl; const fr = (d, s, w) => this.line(x, [[X, y1, zA + d], [X, y0 - d, zA + d], [X, y0 - d, zB - d], [X, y1, zB - d]], s, w); fr(0, Ac(.9 * out), 1.4); fr(.07, A(.25 * out), .7);
    const li = this.quad([[X, E.floor, zA], [X, E.floor, zB], [X - 1.5, E.floor, zB - .55], [X - 1.5, E.floor, zA + .55]]); if (li && op > .1) { const p = this.v(X, E.floor, z0), g0 = p[2] > .3 ? this.s(p) : null; if (g0) { const R = g0[2] * 1.9, g = x.createRadialGradient(g0[0], g0[1], 0, g0[0], g0[1], Math.max(1, R)); g.addColorStop(0, Ac(.42 * op * out)); g.addColorStop(1, Ac(0)); x.beginPath(); li.forEach((v, i) => x[i ? 'lineTo' : 'moveTo'](v[0], v[1])); x.closePath(); x.fillStyle = g; x.fill() } }
    if (dir) { const y = y0 - .012, s = .035, up = dir > 0; x.beginPath(); for (let i = 0; i < 3; i++) { const z = z0 + (i - 1) * .16, on = Math.floor(t * 2.4) % 3 === (up ? i : 2 - i); if (on) this.path(x, [[X, y + (up ? 0 : -s * 1.4), z + s], [X, y + (up ? -s * 1.4 : 0), z], [X, y + (up ? 0 : -s * 1.4), z - s]]) } x.strokeStyle = Ac(out); x.lineWidth = 1.6; x.stroke() }
  };

  /* ---------- what makes each platform its own ----------
     Arrivals: the baggage belt with suitcases going round and an escalator climbing out; Library: shelves of spines and
     green reading lamps; Global: market stalls with striped awnings; Dance: a mirror ball throwing light and speaker stacks
     that pump; Powerhouse: cables slung between the columns, a dynamo ring that turns with the beat, lamps that flicker;
     Lakefield: an opening in the wall onto the lake at night; Deepot: crates of records. */
  RRScene.prototype.details = function (x, k, o, A, Ac, L, Z) {
    const E = PL, t = this.now / 1000, bz = o.bz;
    const box = (x0, x1, y0, y1, z0, z1, st, lw) => { const P = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], Q = P.map(p => [p[0], y1, p[2]]); x.beginPath(); this.path(x, [...P, P[0]]); this.path(x, [...Q, Q[0]]); for (let i = 0; i < 4; i++) this.path(x, [P[i], Q[i]]); x.strokeStyle = st; x.lineWidth = lw || .7; x.stroke() };
    const disc = (X, Y, Zw, r, f) => { const v = this.v(X, Y, Zw); if (v[2] < NEAR) return null; const sp = this.s(v); x.beginPath(); x.arc(sp[0], sp[1], Math.min(60, sp[2] * r), 0, 7); x.fillStyle = f; x.fill(); return sp };
    const ringYZ = (X, cy, cz, rr, n) => { const pts = []; for (let i = 0; i <= (n || 28); i++) { const a = i / (n || 28) * TAU; pts.push([X, cy + Math.sin(a) * rr, cz + Math.cos(a) * rr]) } return pts };
    if (k === 'fresh') {
      const cx = 3.5, cz = Z(-5.4), a = .38, b = 1.5, y = E.floor - .24, loop = [];
      for (let i = 0; i <= 48; i++) { const q = i / 48 * TAU; loop.push([cx + Math.cos(q) * a, y, cz + Math.sin(q) * b]) }
      L(loop, Ac(.85), 1.2); L(loop.map(p => [cx + (p[0] - cx) * .55, y, cz + (p[2] - cz) * .78]), A(.3), .6);
      x.beginPath(); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => this.path(x, [[cx + sx * a * .7, y, cz + sz * b * .7], [cx + sx * a * .7, E.floor, cz + sz * b * .7]])); x.strokeStyle = A(.3); x.lineWidth = .6; x.stroke();
      for (let i = 0; i < 7; i++) { const q = (i / 7 + t * .045) % 1 * TAU, px = cx + Math.cos(q) * a * .8, pz = cz + Math.sin(q) * b * .9, sz = .1 + .04 * (i % 3); box(px - sz * .5, px + sz * .5, y - .01, y - sz * 1.5, pz - sz, pz + sz, i % 3 ? A(.6) : Ac(.95), .8) }
      const z0 = Z(5), z1 = Z(8.8), X0 = 3.25, X1 = 4.15, top = E.ceil + .35, ph = (t * .5) % 1;
      x.beginPath(); for (let i = 0; i < 16; i++) { const u = (i + ph) / 16, yy = E.floor + (top - E.floor) * u, zz = z0 + (z1 - z0) * u; this.path(x, [[X0, yy, zz], [X1, yy, zz]]) } x.strokeStyle = A(.5); x.lineWidth = .7; x.stroke();
      [X0, X1].forEach(X => { L([[X, E.floor, z0], [X, top, z1]], A(.4), .7); L([[X, E.floor - .55, z0 - .2], [X, top - .55, z1]], Ac(.8), 1.1) });
    }
    if (k === 'clock') {
      [[-8.7, -7.0], [7.0, 8.7]].forEach(([a, b]) => { x.beginPath(); [-1.5, -.9, -.3, .3].forEach((yy, rw) => { this.path(x, [[E.back - .03, yy, Z(a)], [E.back - .03, yy, Z(b)]]); for (let zz = a + .05; zz < b - .04; zz += .075) { const hh = .3 + .22 * hash(zz * 13 + rw * 5); this.path(x, [[E.back - .03, yy, Z(zz)], [E.back - .03, yy - hh, Z(zz)]]) } }); x.strokeStyle = A(.42); x.lineWidth = .6; x.stroke() });
      [3.1, -3.1].forEach(zz => { const sp = disc(3.98, .02, Z(zz), .1, Ac(.9)); if (sp) { x.beginPath(); x.arc(sp[0], sp[1] + 4, Math.min(160, sp[2] * .55), 0, 7); x.fillStyle = Ac(.05 + .07 * bz); x.fill() } });
    }
    if (k === 'global') {
      [-6.2, 5.6].forEach(zc => {
        const X0 = 2.4, X1 = 3.9, z0 = Z(zc - .9), z1 = Z(zc + .9), top = -1.0, eave = -.4, rx = (X0 + X1) / 2;
        x.beginPath(); [[X0, z0], [X1, z0], [X0, z1], [X1, z1]].forEach(([px, pz]) => this.path(x, [[px, E.floor, pz], [px, eave, pz]])); x.strokeStyle = A(.5); x.lineWidth = .7; x.stroke();
        for (let i = 0; i <= 10; i++) { const zz = z0 + (z1 - z0) * i / 10; L([[X0 - .12, eave + .08, zz], [rx, top, zz], [X1 + .12, eave + .08, zz]], i % 2 ? Ac(.9) : A(.35), i % 2 ? 1.3 : .6) }
        L([[rx, top, z0], [rx, top, z1]], Ac(.95), 1.1); L([[X0, .08, z0], [X0, .08, z1]], A(.55), .9);
        for (let gq = 0; gq < 7; gq++) disc(X0 + .06, -.02, z0 + (z1 - z0) * (gq + .5) / 7, .045, gq % 2 ? Ac(.85) : A(.65));
      });
    }
    if (k === 'club') {
      L([[3, E.ceil, Z(0)], [3, -1.55 - .3, Z(0)]], A(.35), .5);
      const sp = disc(3, -1.55, Z(0), .3, A(.12));
      if (sp) { const rr = Math.min(60, sp[2] * .3); x.beginPath(); x.arc(sp[0], sp[1], rr, 0, 7); for (let i = 1; i < 6; i++) { const yy = sp[1] - rr + 2 * rr * i / 6, hw = Math.sqrt(Math.max(0, rr * rr - (yy - sp[1]) ** 2)); x.moveTo(sp[0] - hw, yy); x.lineTo(sp[0] + hw, yy) } for (let i = 0; i < 6; i++) { const ph = ((i / 6 + t * .12) % 1) * Math.PI, xx = sp[0] - Math.cos(ph) * rr; x.moveTo(xx, sp[1] - Math.sin(ph) * rr); x.lineTo(xx, sp[1] + Math.sin(ph) * rr) } x.strokeStyle = A(.8); x.lineWidth = .8; x.stroke();
        for (let i = 0; i < 12; i++) { const q = i / 12 * TAU + t * .6; x.beginPath(); x.moveTo(sp[0], sp[1]); x.lineTo(sp[0] + Math.cos(q) * rr * 9, sp[1] + Math.abs(Math.sin(q)) * rr * 7 + rr); x.strokeStyle = Ac(.04 + .2 * bz); x.lineWidth = 1.2; x.stroke() } }
      [-5.4, 5.4].forEach(zz => { box(3.7, 4.25, E.floor, E.floor - 1.45, Z(zz - .32), Z(zz + .32), A(.5)); [[-.3, .2], [-.8, .2], [-1.2, .1]].forEach(([yy, rr]) => { L(ringYZ(3.69, E.floor + yy, Z(zz), rr * (1 + .2 * bz)), Ac(.9), 1.1); L(ringYZ(3.69, E.floor + yy, Z(zz), rr * .35), A(.5), .7) }) });
    }
    if (k === 'cellar') {
      x.beginPath(); for (let i = 0; i < 5; i++) { const za = -8 + i * 3.2, pts = []; for (let j = 0; j <= 16; j++) { const u = j / 16; pts.push([3.55 - i % 2 * .5, -1.8 + Math.sin(u * Math.PI) * (.3 + .1 * (i % 2)), Z(za + 3.2 * u)]) } this.path(x, pts) } x.strokeStyle = A(.45); x.lineWidth = .7; x.stroke();
      const cz = Z(-7.4), cy = -.6, RR = .58, q = t * .9 + bz * 1.5; L(ringYZ(E.back - .03, cy, cz, RR, 40), Ac(.9), 1.3); L(ringYZ(E.back - .03, cy, cz, RR * .3, 20), A(.6), .8);
      x.beginPath(); for (let i = 0; i < 8; i++) { const a = q + i / 8 * TAU; this.path(x, [[E.back - .03, cy + Math.sin(a) * RR * .3, cz + Math.cos(a) * RR * .3], [E.back - .03, cy + Math.sin(a) * RR, cz + Math.cos(a) * RR]]) } x.strokeStyle = A(.5); x.lineWidth = .7; x.stroke();
    }
    if (k === 'tube') {
      const a = 5.0, b = 8.7, X = E.back + 3.2, hz = -.35;
      L([[E.back - .02, E.floor, Z(a)], [E.back - .02, -1.2, Z(a)], [E.back - .02, -1.2, Z(b)], [E.back - .02, E.floor, Z(b)]], Ac(.85), 1.1);
      x.beginPath(); for (let i = 0; i < 10; i++) { const yy = hz + .1 + i * i * .018, pts = []; for (let j = 0; j <= 28; j++) { const u = j / 28; pts.push([X, yy + Math.sin(u * 16 + t * 1.5 + i * 1.3) * .014 * (1 + i * .35) * (1 + bz), Z(a - 1.4 + (b - a + 2.8) * u)]) } this.path(x, pts) } x.strokeStyle = A(.42); x.lineWidth = .6; x.stroke();
      L([[X, hz, Z(a - 1.4)], [X, hz, Z(b + 1.4)]], A(.75), .8);
      const mz = Z((a + b) / 2 + .7); disc(X, -.95, mz, .22, Ac(.85));
      x.beginPath(); for (let i = 0; i < 7; i++) { const yy = hz + .05 + i * .07; this.path(x, [[X, yy, mz - .1 + Math.sin(t * 2 + i) * .04], [X, yy, mz + .1 + Math.sin(t * 2 + i) * .04]]) } x.strokeStyle = Ac(.6); x.lineWidth = 1; x.stroke();
    }
    if (k === 'taste') {
      [-7.7, -6.9, 6.7, 7.5].forEach(zz => { box(3.75, 4.3, E.floor, E.floor - .55, Z(zz - .36), Z(zz + .36), A(.55)); x.beginPath(); for (let j = 0; j < 9; j++) { const z2 = Z(zz - .3 + j * .075), yy = E.floor - .5 - .07 * (j % 3); this.path(x, [[3.8, yy, z2], [4.25, yy, z2]]) } x.strokeStyle = Ac(.85); x.lineWidth = .9; x.stroke() });
    }
  };

  /* ---------- the people who live on the platforms ----------
     Architectural scale figures, the kind an architect puts into a drawing: true proportions (the head is 1/7.5 of the
     height), real joints, the clothes make the silhouette. One even tone lit from the lamps above (the far side a step
     darker, so it has a body), and one thing in the station colour: a suitcase, headphones, a book, a record. */
  const mixc = RRScene.mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join(',')})` };
  const CAST = {
    fresh: [['pilot', 2.7, -3.6], ['traveller', 3.45, .8], ['kid', 2.55, 2.6]],
    clock: [['librarian', 3.4, -2.2], ['reader', 2.6, 2.6]],
    global: [['vendor', 3.35, -4.2], ['drummer', 2.5, 1.2], ['dancer', 3.3, 3.9]],
    club: [['raver', 2.5, -1.4], ['listener', 3.35, 1.6], ['jumper', 2.7, 3.9]],
    cellar: [['stoker', 3.0, -3.0], ['smoker', 3.6, 2.2]],
    tube: [['fisher', 3.55, 3.6], ['bather', 2.6, -1.8]],
    taste: [['digger', 3.3, -4.2], ['keeper', 2.7, 1.6]]
  };
  /* who walks: speed in platform units a second (the rest keep their spot and do their thing) */
  const WANDER = { pilot: .75, traveller: .7, kid: 1.25, librarian: .45, reader: .35, listener: .55, smoker: .3, bather: .6, keeper: .4, dancer: .25, vendor: .2 };
  const hsh = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s) };
  /* a stroll: from spot to spot on the platform, a pause at each; where you are follows from the clock alone */
  const stroll = (seed, X, z, sp, t) => {
    const SEG = 8, n = Math.floor(t / SEG), f = t / SEG - n;
    const wp = j => [2.15 + 1.7 * hsh(seed * 13 + j), clamp(z + (hsh(seed * 7 + j * 3.1) - .5) * 9, -7.6, 7.6)];
    const a = wp(n), b = wp(n + 1), d = Math.hypot(b[0] - a[0], b[1] - a[1]), walkT = Math.min(SEG * .75, d / sp) / SEG, q = clamp(f / walkT), e = q * q * (3 - 2 * q);
    return { X: a[0] + (b[0] - a[0]) * e, z: a[1] + (b[1] - a[1]) * e, walk: q > 0 && q < 1 ? 1 : 0, ph: t * sp * 7.5 };
  };
  RRScene.prototype.people = function (x, zs, k, o, vis, n) {
    const cast = CAST[k]; if (!cast || o.people === false) return;
    if (this.crowd && this.crowd.up) { this.crowd.col = this.o.col(k); this.crowd.platform(this, x, zs, k, o, vis, n || 0); return }   // rrcrowd.js: the people in three dimensions
    const t = this.now / 1000, bz = o.bz;
    const list = cast.map(([kind, X, z], i) => { const sp = WANDER[kind], w = sp ? stroll(i + 1 + k.length * 5 + (n || 0) * 17, X, z, sp, t + i * 2.3) : null, v = this.v(w ? w.X : X, PL.floor, zs + (w ? w.z : z)); return { kind, v, X, w } }).filter(q => q.v[2] > 2.4).sort((a, b) => b.v[2] - a.v[2]);
    if (!list.length) return;
    /* drawn whole on a sheet of their own, then laid on at once: the parts of a body never show their seams when it fades */
    const cv = x.canvas, oc = this._pc || (this._pc = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(cv.width, cv.height) : Object.assign(document.createElement('canvas'), { width: cv.width, height: cv.height }));
    if (oc.width !== cv.width || oc.height !== cv.height) { oc.width = cv.width; oc.height = cv.height }
    const g = oc.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, oc.width, oc.height); g.setTransform(x.getTransform());
    const fg = o.fg, lit = this.tone === 'light', c = this.o.col(k), bg = lit ? '#f3efe6' : '#0b0b0e';
    const pal = lit ? { top: mixc(o.bg, fg, .8), low: mixc(o.bg, fg, .7), ftop: mixc(o.bg, fg, .6), flow: mixc(o.bg, fg, .5), H: mixc(o.bg, fg, .92), sh: rgba(fg, .14) }
      : { top: mixc(fg, bg, .24), low: mixc(fg, bg, .64), ftop: mixc(fg, bg, .46), flow: mixc(fg, bg, .76), H: mixc(fg, bg, .8), sh: 'rgba(0,0,0,.5)' };
    pal.c = c; pal.cd = mixc(c, '#000', .42); pal.cl = mixc(c, '#fff', .35);
    for (const q of list) { const sp = this.s(q.v), h = 1.62 * sp[2]; if (h < 6 || h > (this.C.H || 900) * 1.4) continue; this.fig(g, sp[0], sp[1], h, q.kind, t + q.X * 3, bz, pal, q.w) }
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = vis; x.globalCompositeOperation = 'source-over'; x.drawImage(oc, 0, 0); x.restore();
  };
  /* the same people in the places outside (rrplaces.js): X, Y the feet, h the height in the units of the picture; k gives the colour */
  RRScene.prototype.placeFig = function (g, X, Y, h, kind, t, I) {
    if (this.crowd && this.crowd.up && this.crowd.role(this, g, X, Y, h, kind, t, I)) return;
    const u = 400, lit = I.light, pal = { top: I.T(lit ? .92 : .86, .1), low: I.T(lit ? .74 : .4, .2), ftop: I.T(lit ? .74 : .58, .15), flow: I.T(lit ? .6 : .26, .2), H: I.T(lit ? 1 : .13, .1), sh: I.B(.45), c: I.C(1) };
    pal.cd = mixc(pal.c, '#000', .42); pal.cl = mixc(pal.c, '#fff', .35); g.save(); g.translate(X, Y); g.scale(h / u, h / u); this.fig(g, 0, 0, u, kind, t, this.bz || 0, pal, null); g.restore();
  };
  RRScene.prototype.fig = function (g, X, Y, u, kind, t, bz, pal, W) {
    const beat = Math.max(0, Math.sin(t * 7.7)), pump = Math.min(1, beat * (.45 + bz * 1.2)), br = Math.sin(t * 1.7);
    const P = p => [X + p[0] * u, Y - p[1] * u];
    const poly = (pts, f) => { g.beginPath(); pts.forEach((p, i) => { const q = P(p); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]) }); g.closePath(); g.fillStyle = f; g.fill() };
    const dot = (p, r, f) => { const q = P(p); g.beginPath(); g.arc(q[0], q[1], Math.max(.4, r * u), 0, TAU); g.fillStyle = f; g.fill() };
    const ell = (p, rx, ry, f, rot, a0, a1) => { const q = P(p); g.beginPath(); g.ellipse(q[0], q[1], Math.max(.4, rx * u), Math.max(.4, ry * u), rot || 0, a0 || 0, a1 == null ? TAU : a1); g.fillStyle = f; g.fill() };
    const seg = (a, b, ra, rb, f) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-6, nx = -dy / L, ny = dx / L; poly([[a[0] + nx * ra, a[1] + ny * ra], [b[0] + nx * rb, b[1] + ny * rb], [b[0] - nx * rb, b[1] - ny * rb], [a[0] - nx * ra, a[1] - ny * ra]], f); dot(a, ra, f); dot(b, rb, f) };
    const line = (a, b, w, f) => { const p = P(a), q = P(b); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.strokeStyle = f; g.lineWidth = Math.max(.7, w * u); g.lineCap = 'round'; g.stroke() };
    const at = (p, s, a, l) => [p[0] + s * Math.sin(a) * l, p[1] - Math.cos(a) * l];
    /* the light: from the lamps above, the near side full, the far side a step down */
    const S0 = kind === 'kid' ? .6 : 1, grad = (a, b) => { const q = g.createLinearGradient(0, Y - u * S0, 0, Y); q.addColorStop(0, a); q.addColorStop(.5, a); q.addColorStop(1, b); return q };
    const N = grad(pal.top, pal.low), F = grad(pal.ftop, pal.flow), H = pal.H, C = pal.c, CD = pal.cd;
    ell([0, 0], .2 * S0, .028 * S0, pal.sh);
    /* a body: S = {h, sh, wa, hp, sway, ox, oy, la, ra, ll, rl (absolute angles of the bones, 0 = down, + = outwards), tilt, hx, hy, wear, hair, hat} */
    const body = S => {
      if (W && W.walk) { const s = Math.sin(W.ph), c2 = Math.abs(Math.cos(W.ph)); S.ll = [.05 + s * .09, .05 + s * .09 - Math.max(0, -s) * .22]; S.rl = [.05 - s * .09, .05 - s * .09 - Math.max(0, s) * .22]; S.oy = (S.oy || 0) + c2 * .014; if (!S.la) S.la = [.1 + s * .16, .06 + s * .2]; if (!S.ra || S.swing) S.ra = [.1 - s * .16, .06 - s * .2] }
      const k = S.h || 1, ox = S.ox || 0, oy = S.oy || 0, sw = S.sway || 0, sh = S.sh || .1, wa = S.wa || .07, hp = S.hp || .088;
      const sc = p => [ox + p[0] * k, oy + p[1] * k];
      const leg = (s, a) => { const hip = sc([s * .05 + sw, .5]), kn = at(hip, s, a[0], .235 * k), an = at(kn, s, a[1], .225 * k); return { hip, kn, an, s } };
      const arm = (s, a) => { const r = sc([s * sh + sw * .6, .8]), el = at(r, s, a[0], .17 * k), wr = at(el, s, a[1], .15 * k); return { sh: r, el, wr, s } };
      const J = { k, L: leg(-1, S.ll || [.04, .01]), R: leg(1, S.rl || [.04, .01]), la: arm(-1, S.la || [.1, .04]), ra: arm(1, S.ra || [.1, .04]) };
      J.neck = sc([sw * .7, .85]); J.head = sc([sw * .8 + (S.hx || 0), .925 + (S.hy || 0)]);
      const fleg = (L, f) => { seg(L.hip, L.kn, .044 * k, .031 * k, f); seg(L.kn, L.an, .031 * k, .02 * k, f); ell([L.an[0] + L.s * .012 * k, L.an[1] - .006 * k], .032 * k, .017 * k, S.shoe || H) };
      const farm = (A, f) => { const sl = S.sleeve; seg(A.sh, A.el, .03 * k, .023 * k, sl === 'c' ? C : f); seg(A.el, A.wr, .023 * k, .017 * k, sl === 'c' ? C : f); dot(at(A.wr, A.s, Math.atan2(A.wr[0] - A.el[0], -(A.wr[1] - A.el[1])) * A.s, .02 * k), .019 * k, f) };
      const torso = f => {
        const x0 = J.neck[0], Q = (dx, dy) => P([x0 + dx * k, oy + dy * k]);
        g.beginPath(); let q = Q(-.03, .866); g.moveTo(q[0], q[1]);
        const B = (a, b, e) => { const p1 = Q(...a), p2 = Q(...b), p3 = Q(...e); g.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]) };
        B([-.06, .852], [-sh + .012, .842], [-sh, .802]); B([-sh - .01, .76], [-sh + .012, .69], [-wa, .63]); B([-wa - .012, .58], [-hp, .56], [-hp, .5]);
        q = Q(-hp + .012, .44); g.lineTo(q[0], q[1]); q = Q(hp - .012, .44); g.lineTo(q[0], q[1]); q = Q(hp, .5); g.lineTo(q[0], q[1]);
        B([hp, .56], [wa + .012, .58], [wa, .63]); B([sh - .012, .69], [sh + .01, .76], [sh, .802]); B([sh - .012, .842], [.06, .852], [.03, .866]);
        g.closePath(); g.fillStyle = f; g.fill();
      };
      const hc = J.head, w = S.wear || '', hair = S.hair || 'short', hat = S.hat || '';
      /* behind the body: long hair, a hood, a backpack */
      if (hair === 'long') ell([hc[0], hc[1] - .045 * k], .062 * k, .1 * k, H);
      if (hat === 'hood') { ell([hc[0], hc[1] - .005 * k], .07 * k, .082 * k, S.hoodc || F); poly([[hc[0] - .07 * k, hc[1] - .02 * k], [hc[0] + .07 * k, hc[1] - .02 * k], [sh * k + ox, .8 * k + oy], [-sh * k + ox, .8 * k + oy]], S.hoodc || F) }
      if (S.pack) poly([[ox - (sh + .03) * k, .82 * k + oy], [ox + (sh + .03) * k, .82 * k + oy], [ox + (sh + .04) * k, .5 * k + oy], [ox - (sh + .04) * k, .5 * k + oy]], C);
      /* far side, then the near side */
      fleg(J.L, F); farm(J.la, F);
      fleg(J.R, N);
      if (w === 'dress' || w === 'skirt') { const lo = w === 'dress' ? .07 : .3, fl = (S.flare || .07) + (S.swish || 0) * Math.sin(t * 3); poly([[ox - wa * k, .63 * k + oy], [ox + wa * k, .63 * k + oy], [ox + (hp + fl + (S.swish || 0) * .5) * k, lo * k + oy], [ox - (hp + fl - (S.swish || 0) * .5) * k, lo * k + oy]], S.skirtc || N) }
      torso(S.topc || N);
      if (w === 'coat') poly([[ox + (-sh - .006) * k, .8 * k + oy], [ox + (sh + .006) * k, .8 * k + oy], [ox + (hp + .05) * k, .27 * k + oy], [ox - (hp + .05) * k, .27 * k + oy]], S.coatc || N);
      if (S.apron) poly([[ox - .06 * k, .66 * k + oy], [ox + .06 * k, .66 * k + oy], [ox + .085 * k, .3 * k + oy], [ox - .085 * k, .3 * k + oy]], S.apron);
      if (S.strap) line([ox + (S.strap > 0 ? -.07 : .07) * k, .83 * k + oy], [ox + S.strap * .09 * k, .52 * k + oy], .014 * k, S.strapc || C);
      seg(J.neck, [hc[0], hc[1] - .04 * k], .021 * k, .021 * k, N);
      farm(J.ra, N);
      ell(hc, .05 * k, .062 * k, N, S.tilt || 0);
      if (hair === 'short') ell([hc[0], hc[1] + .014 * k], .052 * k, .052 * k, H, S.tilt || 0, Math.PI, TAU);
      if (hair === 'long') ell([hc[0], hc[1] + .016 * k], .055 * k, .054 * k, H, S.tilt || 0, Math.PI, TAU);
      if (hair === 'bun') { ell([hc[0], hc[1] + .016 * k], .052 * k, .052 * k, H, 0, Math.PI, TAU); dot([hc[0], hc[1] + .078 * k], .03 * k, H) }
      if (hat === 'cap') { poly([[hc[0] - .056 * k, hc[1] + .03 * k], [hc[0] + .056 * k, hc[1] + .03 * k], [hc[0] + .07 * k, hc[1] + .07 * k], [hc[0] - .07 * k, hc[1] + .07 * k]], H); line([hc[0] - .062 * k, hc[1] + .032 * k], [hc[0] + .062 * k, hc[1] + .032 * k], .012 * k, C) }
      if (hat === 'beanie') ell([hc[0], hc[1] + .02 * k], .056 * k, .06 * k, C, 0, Math.PI, TAU);
      if (hat === 'bucket') { ell([hc[0], hc[1] + .03 * k], .085 * k, .016 * k, S.hatc || H); ell([hc[0], hc[1] + .03 * k], .052 * k, .05 * k, S.hatc || H, 0, Math.PI, TAU) }
      if (hat === 'hard') { ell([hc[0], hc[1] + .025 * k], .058 * k, .055 * k, C, 0, Math.PI, TAU); ell([hc[0], hc[1] + .025 * k], .074 * k, .011 * k, C) }
      if (hat === 'flat') { ell([hc[0] + .006 * k, hc[1] + .035 * k], .062 * k, .028 * k, H); ell([hc[0] + .02 * k, hc[1] + .028 * k], .05 * k, .01 * k, H) }
      if (hat === 'turban') ell([hc[0], hc[1] + .04 * k], .062 * k, .05 * k, C);
      if (hat === 'phones') { const p = P([hc[0], hc[1] + .005 * k]); g.beginPath(); g.ellipse(p[0], p[1], .066 * k * u, .078 * k * u, 0, Math.PI * 1.05, Math.PI * 1.95); g.strokeStyle = C; g.lineWidth = Math.max(1, .014 * k * u); g.stroke(); ell([hc[0] - .056 * k, hc[1] - .005 * k], .018 * k, .03 * k, C); ell([hc[0] + .056 * k, hc[1] - .005 * k], .018 * k, .03 * k, C) }
      return J;
    };
    const sway = Math.sin(t * .8) * .008, nod = -pump * .012;
    switch (kind) {
      case 'pilot': { const J = body({ sh: .108, hat: 'cap', sway, ra: [.33, .2], la: [.08, .02], topc: N }); line([J.ra.wr[0] + .01, J.ra.wr[1]], [.24, .37], .01, H); poly([[.15, .03], [.32, .03], [.32, .37], [.15, .37]], C); line([.17, .3], [.3, .3], .005, CD); dot([.17, .015], .013, H); dot([.3, .015], .013, H); break }
      case 'traveller': { body({ sh: .095, wa: .064, hp: .092, hair: 'long', wear: 'coat', coatc: N, pack: 1, sway: -sway, ra: [.12, -2.55], hy: -.008, tilt: .06 }); const p = [.05, .77]; poly([[p[0] - .022, p[1] - .03], [p[0] + .022, p[1] - .03], [p[0] + .022, p[1] + .03], [p[0] - .022, p[1] + .03]], pal.cl); const q = P([.03, .86]), r = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], .12 * u); r.addColorStop(0, rgba(pal.cl, .28)); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.beginPath(); g.arc(q[0], q[1], .12 * u, 0, TAU); g.fill(); break }
      case 'kid': { const hop = Math.abs(Math.sin(t * 2.2)) * .02; const J = body({ h: .58, sh: .11, wa: .085, hp: .095, hat: 'beanie', oy: hop, ra: [2.5 + Math.sin(t * 1.4) * .2, 2.85], la: [.2, .1] }); const p = J.ra.wr; poly([[p[0] - .07, p[1] + .03], [p[0] + .07, p[1] + .03], [p[0] + .07, p[1] + .045], [p[0] - .07, p[1] + .045]], C); poly([[p[0] - .012, p[1] - .01], [p[0] + .012, p[1] - .01], [p[0] + .006, p[1] + .1], [p[0] - .006, p[1] + .1]], C); break }
      case 'librarian': { body({ sh: .094, wa: .064, hp: .095, hair: 'bun', wear: 'dress', flare: .05, skirtc: F, la: [.12, -1.42], ra: [.12, -1.42], sway, hy: nod * .5 }); [[.6, C], [.625, N], [.648, CD], [.672, C]].forEach(([y, f], i) => poly([[-.085 + i * .006, y], [.085 - i * .004, y], [.085 - i * .004, y + .022], [-.085 + i * .006, y + .022]], f)); break }
      case 'reader': { body({ wear: 'coat', coatc: N, hair: 'short', la: [.08, -2.35], ra: [.08, -2.35], hy: -.012, tilt: 0, sway: sway * .5 }); poly([[-.002, .7], [-.095, .725], [-.095, .8], [-.002, .775]], pal.cl); poly([[.002, .7], [.095, .725], [.095, .8], [.002, .775]], C); break }
      case 'vendor': { body({ sh: .112, wa: .085, hp: .092, hat: 'flat', apron: C, sway, ra: [1.6 + pump * .5, 2.6 + pump * .3], la: [.15, .05], hy: nod }); break }
      case 'drummer': { const a = beat > .5 ? -.5 : -.2, b = beat > .5 ? -.15 : -.5; body({ sh: .108, hair: 'short', ll: [.22, .05], rl: [.22, .05], la: [.25, a - .2], ra: [.25, b - .2], hy: nod * 1.4, sleeve: '' }); poly([[-.11, .5], [.11, .5], [.07, .3], [.04, .05], [-.04, .05], [-.07, .3]], C); ell([0, .5], .11, .018, CD); break }
      case 'dancer': { const s = Math.sin(t * 3.1); body({ sh: .09, wa: .06, hp: .09, hair: 'long', wear: 'dress', flare: .09, swish: .04, skirtc: C, sway: s * .025, la: [2.2 + s * .25, 2.8 + s * .2], ra: [1.3 - s * .3, .9 - s * .3], tilt: s * .08 }); break }
      case 'raver': { const up = 2.55 - pump * .5; body({ hat: 'bucket', hatc: C, oy: pump * .012, la: [up, 2.95], ra: [up + .1, 3.0], hy: nod * 1.6, ll: [.07, .03], rl: [.07, .03] }); break }
      case 'listener': { body({ wear: 'coat', coatc: N, hair: 'short', hat: 'phones', ra: [1.9, -1.9], la: [.1, .05], hy: nod * 2.2, sway: sway * 1.5 }); break }
      case 'jumper': { const j = pump * .06, kn = (1 - pump) * .3; body({ hair: 'long', sleeve: 'c', oy: j, ll: [.1 + kn, -.1 - kn * .4], rl: [.1 + kn, -.1 - kn * .4], la: [2.6, 2.9], ra: [2.6, 2.9], hy: nod }); break }
      case 'stoker': { const J = body({ sh: .114, wa: .085, hp: .092, hat: 'hard', topc: F, la: [.6, -2.4], ra: [.15, 0], sway: sway * .4 }); const a = J.la.wr, b = J.ra.wr, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), m = (b[1] - .1) / -dy * l, e = [b[0] + dx / l * m, .1]; line([a[0] - dx / l * .12, a[1] - dy / l * .12], e, .016, H); poly([[e[0] - .05, .0], [e[0] + .07, .02], [e[0] + .06, .12], [e[0] - .04, .1]], C); break }
      case 'smoker': { body({ wear: 'coat', coatc: F, hat: 'hood', hoodc: F, ra: [1.9, -1.9], la: [.06, .02], ll: [.02, .02], rl: [-.05, .02], sway: 0 }); const q = P([.12, .9]), e = .5 + .5 * Math.sin(t * 1.3); g.fillStyle = pal.cl; g.beginPath(); g.arc(q[0], q[1], Math.max(1, .008 * u), 0, TAU); g.fill(); const r = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], .05 * u); r.addColorStop(0, rgba(pal.c, .25 + .3 * e)); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.beginPath(); g.arc(q[0], q[1], .05 * u, 0, TAU); g.fill(); break }
      case 'fisher': { const J = body({ hat: 'bucket', wear: 'coat', coatc: F, la: [.3, -.9], ra: [.5, -.5], sway: sway * .5 }); const h0 = J.ra.wr, tip = [-.75, 1.35 + Math.sin(t * .7) * .02]; line(h0, tip, .008, H); line(tip, [-.78, .4 + Math.sin(t * .9) * .02], .0025, pal.cl); poly([[-.3, .02], [-.18, .02], [-.16, .16], [-.32, .16]], C); break }
      case 'bather': { const J = body({ sh: .092, wa: .064, hp: .09, hair: 'long', hat: 'turban', wear: 'dress', flare: .03, skirtc: N, la: [.1, -1.2], ra: [.1, .04] }); poly([[.03, .84], [.1, .82], [.12, .5], [.06, .5]], C); break }
      case 'digger': { body({ hair: 'short', strap: 1, la: [.25, -2.2], ra: [.25, -2.2], hy: nod * 1.2 - .01, tilt: .02 }); poly([[-.075, .64], [.075, .64], [.075, .79], [-.075, .79]], C); dot([0, .715], .03, CD); dot([0, .715], .008, C); poly([[-.32, .02], [-.12, .02], [-.12, .22], [-.32, .22]], CD); for (let i = 0; i < 5; i++) line([-.3 + i * .04, .22], [-.3 + i * .04, .29], .012, i % 2 ? C : N); break }
      case 'keeper': { const J = body({ sh: .11, wa: .09, hp: .095, hair: 'short', apron: H, ra: [2.45, 2.95], la: [.95, -.45], sway: sway * .6, hy: nod * .6 }); const p = J.ra.wr; poly([[p[0] - .08, p[1] + .005], [p[0] + .08, p[1] + .005], [p[0] + .08, p[1] + .165], [p[0] - .08, p[1] + .165]], C); dot([p[0], p[1] + .085], .05, CD); dot([p[0], p[1] + .085], .012, C); break }
    }
  };

  /* ---------- around the record (screen space, it follows the record, not the wall) ----------
     the equaliser: a circle cut into arcs, the loud ones pushed out and split; around it the clock ring:
     minutes as an arc in the station colour, the hour as a notch, the seconds as a dot running round.
     Under it, now and then, the time: when you arrived, every new minute; in the Library always (it is the clock station). */
  RRScene.prototype.aura = function (x, o) {
    const R = o.ring; if (!R || !(R.a > .01)) return;
    const H = this.hist[0], c = this.o.col(R.k), fg = o.fg, a = R.a, cx = R.cx, cy = R.cy, r = R.r, d = new Date();
    x.save(); x.lineCap = 'round';
    x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.strokeStyle = rgba(fg, .13 * a); x.lineWidth = .6; x.stroke();
    x.beginPath(); for (let i = 0; i <= 128; i++) { const an = i / 128 * TAU, rr = r * (1 + .15 * (H ? H[band(an)] : 0)), px = cx + Math.sin(an) * rr, py = cy - Math.cos(an) * rr; i ? x.lineTo(px, py) : x.moveTo(px, py) }
    x.strokeStyle = rgba(c, .9 * a); x.lineWidth = 1.3; x.stroke();
    const r2 = r * 1.24, m = d.getMinutes() + d.getSeconds() / 60, h = (d.getHours() % 12) + m / 60, s = d.getSeconds() + d.getMilliseconds() / 1000, top = -Math.PI / 2;
    x.beginPath(); x.arc(cx, cy, r2, 0, TAU); x.strokeStyle = rgba(fg, .24 * a); x.lineWidth = .6; x.stroke();
    x.beginPath(); for (let i = 0; i < 12; i++) { const an = i / 12 * TAU + top, l = i % 3 ? 3 : 6; x.moveTo(cx + Math.cos(an) * (r2 - l), cy + Math.sin(an) * (r2 - l)); x.lineTo(cx + Math.cos(an) * r2, cy + Math.sin(an) * r2) } x.strokeStyle = rgba(fg, .3 * a); x.lineWidth = .7; x.stroke();
    x.beginPath(); x.arc(cx, cy, r2, top, top + m / 60 * TAU); x.strokeStyle = rgba(c, .8 * a); x.lineWidth = 2; x.stroke();
    const ah = top + h / 12 * TAU; x.beginPath(); x.moveTo(cx + Math.cos(ah) * (r2 - 9), cy + Math.sin(ah) * (r2 - 9)); x.lineTo(cx + Math.cos(ah) * (r2 + 9), cy + Math.sin(ah) * (r2 + 9)); x.strokeStyle = rgba(fg, .85 * a); x.lineWidth = 1.4; x.stroke();
    const as = top + s / 60 * TAU; x.beginPath(); x.arc(cx + Math.cos(as) * r2, cy + Math.sin(as) * r2, 2, 0, TAU); x.fillStyle = rgba(fg, .8 * a); x.fill();
    /* the line of time */
    const since = R.since == null ? 99 : R.since, lib = R.k === 'clock', arr = R.k === 'fresh';
    let txt = '', la = 0;
    if (lib) { txt = hhmm(d) + ' · reading room time'; la = 1 }
    else if (since < 7) { txt = (arr ? 'landed ' : 'arrived ') + hhmm(new Date(d - since * 1000)); la = clamp(since / .6) * clamp((7 - since) / 1) }
    else if (s < 4) { txt = hhmm(d) + (arr ? ' · arrivals' : ''); la = clamp(s / .5) * clamp((4 - s) / .8) }
    if (la > .01) { x.font = `400 11px Geologica, system-ui, sans-serif`; if ('letterSpacing' in x) x.letterSpacing = '.14em'; x.textAlign = 'center'; x.textBaseline = 'top'; x.fillStyle = rgba(fg, .75 * a * la); x.fillText(txt.toUpperCase(), cx, cy + r2 + 14) }
    x.restore();
  };

  /* ---------- the record as an advert on the tunnel wall ----------
     o.poster = { im, prev, mix (0..1 between them), front (0 on the wall, 1 flat before you), size (px, flat), k }.
     6.27: it hangs flat along the left wall like the light boxes in a metro, running to the same vanishing point as the track:
     a case with a visible side, a dim halo on the wall, its picture darker with distance, and again further along the track.
     this.hit: where the nearest one is on the screen, for a real button on top. */
  const AD = { x: -1.24, side: 1.62, dz: .965, dx: .26, y: 0, deep: .06, gap: 4.6 };   /* side: the square; dz, dx: how its foot runs along and off the wall; deep: the case behind it; gap: from one to the next */
  RRScene.prototype.posters = function (x, o) {
    const P = o.poster, C = this.C; this.hit = null; if (!P || !P.im) return;
    const fr = clamp(P.front || 0), W = C.W, H = C.H, ls = [];
    /* as near as its close edge still fits the screen; bigger where the screen is tall */
    const th = Math.atan(W / 2 / C.f) * .95 - REST.yaw, zn = Math.max(1.75, -AD.x / Math.tan(th)), sd = AD.side * clamp(.62 * H * zn / (AD.side * C.f), .62, 1.4), yy = H < 300 ? .1 : AD.y;
    (o.zs || []).forEach(s => { for (let j = 4; j >= 0; j--) ls.push({ z: s.z + REST.z + zn + sd * AD.dz / 2 + j * AD.gap, k: s.k, main: !j && Math.abs(s.z + REST.z - C.z) < .6 }) });
    ls.sort((a, b) => b.z - a.z || (a.main ? 1 : -1));
    const one = (q, fr) => {
      const d = q.z - C.z; if (d < .4 || d > 30) return; const vis = clamp((30 - d) / 14) * (fr ? 1 : clamp((d - .4) / 1.1)), p = off(q.z), c = this.o.col(q.k), t = -.5, u = .5;
      let A = [p[0] + AD.x, q.z + t * sd * AD.dz], B = [p[0] + AD.x + sd * AD.dx, q.z + u * sd * AD.dz], y0 = p[1] + yy - sd / 2, y1 = p[1] + yy + sd / 2;
      if (fr) {                                              /* comes off the wall and turns to face you */
        const D = 2.2, w = (P.size || Math.min(W, H) * .7) / C.f * D / 2, wd = X => [C.x + X * C.co + D * C.si, C.z - X * C.si + D * C.co], L = wd(-w), Q = wd(w), m = (a, b) => a + (b - a) * fr;
        A = [m(A[0], L[0]), m(A[1], L[1])]; B = [m(B[0], Q[0]), m(B[1], Q[1])]; y0 = m(y0, C.y - w); y1 = m(y1, C.y + w);
      }
      const box = g => [[A[0], y0 - g, A[1]], [B[0], y0 - g, B[1]], [B[0], y1 + g, B[1]], [A[0], y1 + g, A[1]], [A[0], y0 - g, A[1]]];
      x.globalCompositeOperation = 'source-over';
      const wall = vis * (1 - fr), quad = pts => { const v = pts.map(g => this.v(g[0], g[1], g[2])); if (v.some(q => q[2] <= NEAR)) return null; const e = v.map(q => this.s(q)); x.beginPath(); e.forEach((n, i) => x[i ? 'lineTo' : 'moveTo'](n[0], n[1])); x.closePath(); return e };
      if (wall > .01) {
        /* the halo its light leaves on the wall behind, then the near side of the case */
        const bx = AD.deep;
        const h = quad(box(0).slice(0, 4));
        if (h && this.tone !== 'light') { const X = (h[0][0] + h[1][0]) / 2, Y = (h[0][1] + h[3][1]) / 2, rx = Math.abs(h[1][0] - h[0][0]) * 1.05, k = Math.abs(h[3][1] - h[0][1]) * .78 / rx; x.save(); x.globalCompositeOperation = 'screen'; x.translate(X, Y); x.scale(1, k); const g = x.createRadialGradient(0, 0, rx * .3, 0, 0, rx); g.addColorStop(0, rgba(c, .34 * wall * (.8 + .5 * o.bz))); g.addColorStop(.6, rgba(c, .1 * wall)); g.addColorStop(1, rgba(c, 0)); x.fillStyle = g; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore() }
        const e = quad([[A[0] - bx, y0 - .03, A[1]], [A[0], y0 - .03, A[1]], [A[0], y1 + .03, A[1]], [A[0] - bx, y1 + .03, A[1]]]);
        if (e) { const g = x.createLinearGradient(e[0][0], 0, e[1][0], 0); g.addColorStop(0, `rgba(12,12,14,${wall})`); g.addColorStop(1, `rgba(74,76,82,${wall})`); x.fillStyle = g; x.fill() }
        if (quad(box(.03).slice(0, 4))) { x.fillStyle = `rgba(30,31,35,${wall})`; x.fill() }
      }
      if (P.prev && P.mix < 1) this.plane(x, P.prev, A[0], A[1], B[0], B[1], y0, y1, vis, 0);
      this.plane(x, P.im, A[0], A[1], B[0], B[1], y0, y1, vis * (P.prev ? P.mix : 1), 0);
      if (wall > .01) {   /* the far end takes less light, and the glass catches a little of the lamps */
        const e = quad(box(0).slice(0, 4));
        if (e) { const g = x.createLinearGradient(e[0][0], 0, e[1][0], 0), k = clamp((d - 1.5) / 26) * .4; g.addColorStop(0, `rgba(4,4,6,${k * wall})`); g.addColorStop(1, `rgba(4,4,6,${(k + .34) * wall})`); x.fillStyle = g; x.fill();
          const h = x.createLinearGradient(e[0][0], e[0][1], e[2][0], e[2][1]); h.addColorStop(.18, 'rgba(255,255,255,0)'); h.addColorStop(.3, `rgba(255,255,255,${.1 * wall})`); h.addColorStop(.36, `rgba(255,255,255,${.04 * wall})`); h.addColorStop(.37, 'rgba(255,255,255,0)'); x.fillStyle = h; x.fill() }
      }
      /* the frame: metal on the wall, a line of the station's light when it comes to you */
      this.line(x, box(.02), `rgba(214,218,226,${.62 * wall})`, clamp(5 / d, .6, 2.4)); if (fr) this.line(x, box(.008), rgba(c, .95 * vis * fr), 1.4);
      if (wall > .01) this.line(x, box(.045), rgba(c, wall * (.3 + .3 * o.bz)), 1);
      if (q.main) { const pts = box(.008).slice(0, 4).map(g => this.v(g[0], g[1], g[2])).filter(v => v[2] > NEAR).map(v => this.s(v)), xs = pts.map(s => s[0]), ys = pts.map(s => s[1]); if (pts.length === 4) this.hit = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) } }
    };
    x.save(); ls.filter(q => !q.main).forEach(q => one(q, 0));
    const m = ls.find(q => q.main);
    if (m) { if (fr) { x.globalCompositeOperation = 'source-over'; x.globalAlpha = .72 * fr; x.fillStyle = this.o.bg || '#0b0b0c'; x.fillRect(0, 0, W, H); x.globalAlpha = 1 } one(m, fr) }
    x.restore();
  };

  /* ---------- the queue in the tunnel ----------
     The light boxes along the left wall are the queue: the first is the track that plays, behind it hang the next ones, each with
     its own cover. o.rows = [{ k, z, pos, slots: [{ i, im, prev, mix, hot }] }]: slot i hangs i - pos places ahead, z is where the
     train stands. Going from track to track moves the train by one stretch of the platform, and the row with it.
     The first box is flat on the wall; the ones behind turn to you a little, or you would see only their edges.
     this.hits: where each of them is on the screen, for real buttons on top; this.hit: the first one. */
  const NEXT = .68;                         /* each box takes this much of the space the one before it left free up to the vanishing point */
  RRScene.prototype.box = function (q, look) {
    const C = this.C, W = C.W, H = C.H, th = Math.atan(W / 2 / C.f) * .955 - look, z0 = Math.max(1.42, 1.24 / Math.tan(Math.max(.2, th))), r0 = -1.24 / z0, r1 = r0 * .57, side = Math.min(H * .66 * z0 / C.f, (r1 - r0) * 1.9 * z0), yy = H < 300 ? .05 : -.02;
    const zb = z0 + side * .84, one = { A: [-1.24, z0], B: [r1 * zb, zb], h: side, y: yy }; if (q <= 0) { const m = -q * z0 * 1.1; return { A: [one.A[0], z0 - m], B: [one.B[0], zb - m], h: side, y: yy } }
    const at = q => { const o = r1 * Math.pow(NEXT, q - 1) * .965, i = r1 * Math.pow(NEXT, q), d = z0 * 1.45 * Math.pow(1.42, q), w = i - o; return { A: [o * d, d], B: [i * (d + w * d * .55), d + w * d * .55], h: w * d * 1.24, y: yy * .5 } };
    if (q >= 1) return at(q); const a = at(1), m = (p, s) => p + (s - p) * q; return { A: [m(one.A[0], a.A[0]), m(one.A[1], a.A[1])], B: [m(one.B[0], a.B[0]), m(one.B[1], a.B[1])], h: m(one.h, a.h), y: m(one.y, a.y) };
  };
  RRScene.prototype.row = function (x, o, R, al) {
    const C = this.C, fr = clamp(o.front || 0), c = this.o.col(R.k), light = this.tone === 'light', list = R.slots.filter(s => s.i - R.pos > -1.25 && s.i - R.pos < 7.5 && (s.im || s.prev)).sort((a, b) => b.i - a.i);
    const draw = (s, fr) => {
      const q = s.i - R.pos, g = this.box(q, o.gaze || 0), hot = s.hot || 0, zz = v => R.z + v, near = Math.min(zz(g.A[1]), zz(g.B[1])) - C.z; if (Math.max(zz(g.A[1]), zz(g.B[1])) - C.z < .25) return;
      let A = [g.A[0], zz(g.A[1])], B = [g.B[0], zz(g.B[1])], y0 = g.y - g.h / 2 * (1 + .1 * hot), y1 = g.y + g.h / 2 * (1 + .1 * hot); if (hot && q > .5) { const e = .05 * hot, dx = B[0] - A[0], dz = B[1] - A[1]; A = [A[0] - dx * e, A[1] - dz * e]; B = [B[0] + dx * e, B[1] + dz * e] }
      const far = clamp(1 - (q - 4.2) / 3), vis = al * (fr ? 1 : clamp((near + .1) / .9)) * far; if (vis < .01) return;
      if (fr) { const D = 2.2, w = (o.size || Math.min(C.W, C.H) * .7) / C.f * D / 2, wd = X => [C.x + X * C.co + D * C.si, C.z - X * C.si + D * C.co], L = wd(-w), Q = wd(w), m = (a, b) => a + (b - a) * fr; A = [m(A[0], L[0]), m(A[1], L[1])]; B = [m(B[0], Q[0]), m(B[1], Q[1])]; y0 = m(y0, C.y - w); y1 = m(y1, C.y + w) }
      const box = d => [[A[0], y0 - d, A[1]], [B[0], y0 - d, B[1]], [B[0], y1 + d, B[1]], [A[0], y1 + d, A[1]], [A[0], y0 - d, A[1]]], wall = vis * (1 - fr), fill = (p, f) => { const e = this.quad(p); if (!e) return null; x.beginPath(); e.forEach((v, i) => x[i ? 'lineTo' : 'moveTo'](v[0], v[1])); x.closePath(); if (f) { x.fillStyle = f; x.fill() } return e };
      x.globalCompositeOperation = 'source-over';
      if (wall > .01) {
        const h = this.quad(box(0).slice(0, 4));   /* the halo on the wall, brighter under the pointer */
        if (h && h.length === 4 && !light) { const X = (h[0][0] + h[1][0]) / 2, Y = (h[0][1] + h[3][1]) / 2, rx = Math.max(4, Math.abs(h[1][0] - h[0][0]) * 1.05), ky = Math.abs(h[3][1] - h[0][1]) * .78 / rx; x.save(); x.globalCompositeOperation = 'screen'; x.translate(X, Y); x.scale(1, ky); const e = x.createRadialGradient(0, 0, rx * .3, 0, 0, rx); e.addColorStop(0, rgba(c, (.3 + .5 * hot) * wall * (.8 + .5 * o.bz))); e.addColorStop(.6, rgba(c, (.09 + .2 * hot) * wall)); e.addColorStop(1, rgba(c, 0)); x.fillStyle = e; x.fillRect(-rx, -rx, rx * 2, rx * 2); x.restore() }
        const m = g.h * .02; fill([[A[0] - m * 2, y0 - m, A[1]], [A[0], y0 - m, A[1]], [A[0], y1 + m, A[1]], [A[0] - m * 2, y1 + m, A[1]]], `rgba(58,60,66,${wall})`); fill(box(m).slice(0, 4), `rgba(30,31,35,${wall})`);
      }
      if (s.prev && s.mix < 1) this.plane(x, s.prev, A[0], A[1], B[0], B[1], y0, y1, vis, 0);
      if (s.im) this.plane(x, s.im, A[0], A[1], B[0], B[1], y0, y1, vis * (s.prev ? s.mix : 1), 0);
      if (wall > .01) { const e = this.quad(box(0).slice(0, 4)); if (e && e.length === 4) { const k = clamp(q * .09, 0, .4) * (1 - hot), l = x.createLinearGradient(e[0][0], 0, e[1][0], 0); l.addColorStop(0, `rgba(4,4,6,${k * wall})`); l.addColorStop(1, `rgba(4,4,6,${(k + .22 * (1 - hot)) * wall})`); fill(box(0).slice(0, 4), l) } }
      this.line(x, box(g.h * .012), hot > .02 ? rgba(c, wall * (.6 + .4 * hot)) : `rgba(214,218,226,${.62 * wall})`, clamp(5 / near, .6, 2.4) + hot); if (fr) this.line(x, box(.008), rgba(c, .95 * vis * fr), 1.4);
      const e = this.quad(box(0).slice(0, 4)); if (al > .9 && e && Math.abs(q - Math.round(q)) < .2) { const xs = e.map(p => p[0]), ys = e.map(p => p[1]); (this.hits = this.hits || []).push({ i: s.i, q: Math.round(q), x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }) }
    };
    x.save(); let first = null; for (const s of list) { if (Math.abs(s.i - R.pos) < .3) first = s; else draw(s, 0) }
    if (first) { if (fr) { x.globalCompositeOperation = 'source-over'; x.globalAlpha = .72 * fr; x.fillStyle = this.o.bg || '#0b0b0c'; x.fillRect(0, 0, C.W, C.H); x.globalAlpha = 1 } draw(first, fr) }
    x.restore();
  };
  /* the same row outside: light boxes on two thin legs, walking away towards the horizon */
  RRScene.prototype.boards = function (x, o, R, al) {
    if (al < .01) return; const C = this.C, W = C.W, H = C.H, port = W < H * 1.2, lo = clamp(o.low || 0), S = (port ? Math.min(W * .2, H * .25) : Math.min(H * .27, W * .13)) * (1 - (port ? .32 : .4) * lo), K = .76, X0 = port ? W * .05 : W * .035, c = this.o.col(R.k), fr = clamp(o.front || 0), gy = H * (port ? .8 + .07 * lo : .93), hz = H * .66 + (gy - H * .012 - H * .66) * lo   /* low: small and along the lower edge, so that they do not stand before the people */, lit = this.tone === 'light';
    const draw = (s, fr) => { const q = s.i - R.pos, hot = s.hot || 0, k = Math.pow(K, q), w0 = S * k, far = clamp(1 - (q - 4.2) / 1.2) * clamp(1 + (q + .15) * 1.2), a = al * far; if (a < .01) return; const X = X0 + S * 1.09 * (1 - k) / (1 - K), B = hz + (gy - hz) * k, y = B - w0 * 1.34; const g = w0 * .05 * hot, F = o.size || Math.min(W, H) * .7, m = (p, s2) => p + (s2 - p) * fr, bx = m(X - g, W / 2 - F / 2), by = m(y - g, H / 2 - F / 2), w = m(w0 + g * 2, F);
      x.globalAlpha = a * (1 - fr); x.strokeStyle = rgba(o.fg, .8); x.lineWidth = Math.max(1, w0 * .014); x.beginPath(); [.2, .8].forEach(u => { x.moveTo(X + w0 * u, y + w0); x.lineTo(X + w0 * u, B) }); x.stroke(); x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(X + w0 / 2, B, w0 * .5, w0 * .035, 0, 0, 7); x.fill();
      if (!lit) { const e = x.createRadialGradient(X + w0 / 2, y + w0 / 2, w0 * .3, X + w0 / 2, y + w0 / 2, w0 * 1.1); e.addColorStop(0, rgba(c, .2 + .3 * hot)); e.addColorStop(1, rgba(c, 0)); x.globalCompositeOperation = 'screen'; x.fillStyle = e; x.fillRect(X - w0, y - w0, w0 * 3, w0 * 3); x.globalCompositeOperation = 'source-over' }
      const d = w * .018; x.globalAlpha = a; x.fillStyle = 'rgb(26,27,31)'; x.fillRect(bx - d, by - d, w + d * 2, w + d * 2); if (s.prev && s.mix < 1) x.drawImage(s.prev, bx, by, w, w); if (s.im) { x.globalAlpha = a * (s.prev ? s.mix : 1); x.drawImage(s.im, bx, by, w, w) } x.globalAlpha = a; x.fillStyle = `rgba(4,4,6,${clamp(q * .08, 0, .3) * (1 - hot)})`; x.fillRect(bx, by, w, w); x.strokeStyle = hot > .02 || fr ? rgba(c, .6 + .4 * Math.max(hot, fr)) : 'rgba(214,218,226,.6)'; x.lineWidth = 1 + hot; x.strokeRect(bx - d, by - d, w + d * 2, w + d * 2);
      if (al > .9 && Math.abs(q - Math.round(q)) < .2) (this.hits = this.hits || []).push({ i: s.i, q: Math.round(q), x: bx, y: by, w, h: w }) };
    x.save(); let first = null; R.slots.filter(s => s.i - R.pos > -.9 && s.i - R.pos < 5.4 && (s.im || s.prev)).sort((a, b) => b.i - a.i).forEach(s => { if (Math.abs(s.i - R.pos) < .3) first = s; else draw(s, 0) }); if (first) { if (fr) { x.globalAlpha = .66 * fr * al; x.fillStyle = this.o.bg || '#0b0b0c'; x.fillRect(0, 0, W, H); x.globalAlpha = 1 } draw(first, fr) } x.restore();
  };
  RRScene.prototype.inkOf = function (k) { const c = this.o.col(k), fg = this.o.fg, bg = this.o.bg, lit = this.tone === 'light', key = c + fg + bg; this._ink = this._ink || {}; if (this._ink[k] && this._ink[k].key === key) return this._ink[k]; const g = lit ? .72 : 1; return this._ink[k] = { key, light: lit, T: (l, m = 0) => { const a = mixc(bg, fg, Math.min(1, l * g)); return m ? mixc(a, c, m * .8) : a }, B: a => rgba(bg, a), C: a => rgba(c, a) } };

  /* ---------- the scene since 6.28 ----------
     o.zs the platforms ({ z, k, a, b, gate, label }), o.rows the queues, o.inside how far outside you are (0 the train … 1 the place),
     o.look where you look there. One camera goes all the way, so nothing is cut or dissolved. */
  RRScene.prototype.walk = function (x, o) {
    const ins = clamp(o.inside || 0), R = o.rows; this.bz = o.bz; this.hits = null; this.hit = null;
    if (!this.figs) this.figs = (g, X, Y, h, kind, t, I, a) => { if (a != null) { g.save(); g.globalAlpha = a } this.placeFig(g, X, Y, h, kind, t, I); if (a != null) g.restore() };
    x.save(); x.lineCap = 'round';
    if (ins < .8) { x.save(); x.globalAlpha = 1; this._sky = null; this.land(x, o); this.tunnel(x, o); (o.zs || []).forEach(s => { if (s.k === 'tube') this.canal(x, s, o) }); if (o.under) o.under(x); x.restore() }
    if (ins < .995) (o.zs || []).forEach(s => { if (ins < .5) this.portal(x, s.z, s.k, s.label); if (!ins || s.gate != null) this.platform(x, s, ins && s.gate != null ? Object.assign({}, o, { inside: ins }) : Object.assign({}, o, { inside: 0 })) });
    else { const s = o.zs.find(s => s.gate != null) || o.zs[0], F = RRScene.full(this.C.W, this.C.H); if (!o.ride || !o.whole) this.o.places.draw(x, s.k, { cx: this.C.W / 2, cy: F.cy, h: F.h, look: RRPlacesLook(this.o.places, s.k) + (o.look || 0), W: this.C.W, H: this.C.H, spec: this.hist[0], bz: o.bz, t: this.now / 1000, prog: o.prog, fig: this.figs }); if (o.ride) o.ride(x, s.k, { h: F.h, cy: F.cy }) }
    if (ins < .4) (R || []).forEach(r => this.row(x, o, r, (r.a == null ? 1 : r.a) * (1 - sm(.05, .38, ins))));
    if (ins > .78 && R) this.boards(x, o, R[R.length - 1], sm(.8, 1, ins));
    if (this.hits) { this.hits.sort((a, b) => a.q - b.q); this.hit = this.hits.find(h => !h.q) || null }
    x.restore();
  };

  RRScene.prototype.draw = function (x, o) {
    o.fg = o.fg || this.o.fg || '#efebe2'; o.bz = o.bz || 0;
    this.cam(o.cam, o.vpx, o.vpy, o.f); const tr = x.getTransform(); this.C.D = tr.a || 1; this.C.W = x.canvas.width / (tr.a || 1); this.C.H = x.canvas.height / (tr.d || 1); this.feed(o.spec, o.bz);
    this.tone = o.tone || 'dark'; this.BL = this.tone === 'light' ? 'multiply' : 'screen';
    const deep = (o.inside || 0) > .985 || (o.place && o.place.a > .995);
    if (o.rows && this.o.places) { this.walk(x, o); return }
    x.save(); x.lineCap = 'round';
    this._sky = null; if (!deep) { this.land(x, o); this.tunnel(x, o) }
    if (o.under) o.under(x);   /* the station visuals dissolve into the tunnel here, under the platforms */
    (o.zs || []).forEach(s => { if (!deep) this.portal(x, s.z, s.k, s.label); this.platform(x, s, o) });
    if (!deep) this.posters(x, o); else this.hit = null;
    x.restore();
    this.place(x, o);
    this.aura(x, o);
  };

  /* ---------- the choreography ----------
     You stay in the front of the train. At a stop it stands at the start of the platform, the gaze a little to the right:
     the tunnel ahead, the platform, its board, its picture (REST). A trip: the gaze comes back to the track, the train pulls
     away and runs the bends (the camera sits on the track and turns with it, it never slides sideways), slows along the next
     platform and stands; the gaze goes right again. The place itself comes as a dissolve on top (RRScene.prototype.place). */
  const REST = { z: -8, yaw: .24 };
  RRScene.REST = REST;
  const slope = z => (off(z + .6)[0] - off(z - .6)[0]) / 1.2;
  RRScene.rest = (z0, look) => { const p = off(z0 + REST.z); return { x: p[0], y: p[1], z: z0 + REST.z, yaw: look == null ? REST.yaw : look } };
  RRScene.plan = function (u, glance) {
    u = clamp(u); const e = u * u * (3 - 2 * u), z = REST.z + GAP * e, p = off(z), look = (glance == null ? REST.yaw : glance) * (1 - sm(0, .14, u) + sm(.84, 1, u));
    return { phase: 'ride', u, cam: { x: p[0], y: p[1], z, yaw: Math.atan(slope(z)) + look }, vel: GAP * 6 * u * (1 - u) };
  };
  /* the same ride from wherever you stand on an endless platform: v is the middle the platform would have if it ended ahead of you */
  RRScene.leave = function (u, v, look) {
    u = clamp(u); const e = u * u * (3 - 2 * u), z = v + REST.z + GAP * e; RRScene.track({ v, b: sm(0, .16, u) }); const p = off(z), g = look * (1 - sm(0, .14, u) + sm(.84, 1, u));
    return { u, cam: { x: p[0], y: p[1], z, yaw: Math.atan(slope(z)) + g }, vel: GAP * 6 * u * (1 - u), end: ZONE + 24 * (1 - sm(0, .2, u)) };
  };
  /* off the train, along the platform and through the exit: s 0 in the train, 1 outside. One movement, no cut. */
  RRScene.step = function (cam, gate, s) {
    if (!(s > 0)) return cam; const q = (a, b) => { const t = clamp((s - a) / (b - a)); return t * t * t * (t * (t * 6 - 15) + 10) };
    return { x: cam.x + (PL.back - .28 - cam.x) * q(.12, 1), y: cam.y + (-.36 - cam.y) * q(.1, .9), z: cam.z + (gate - cam.z) * q(0, .82), yaw: cam.yaw + (Math.PI / 2 - cam.yaw) * q(.06, .8) };
  };
  /* kept for older callers */
  const FRONT = { x: 1.5, y: (PANEL.y0 + PANEL.y1) / 2 };
  RRScene.FRONT = FRONT;

  G.RRScene = RRScene;
})(typeof window !== 'undefined' ? window : this);
