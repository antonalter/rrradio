/* rrtunnel — the city-rings tunnel (design-library/city-rings.html, variant 3 «ride»), shared by the app, Telegram and the extension.
   Hairline rings run into perspective along a gently bending path, twenty long lines hold them together,
   stations are portals of three rings with the name above. The camera always sits in the tunnel: slow when you listen,
   a run to the next portal when you ride. Usage:
     const T = new RRTunnel();
     each frame: T.tick(dt, bass); T.draw(ctx, { w, h, cx, cy, fg, a, bz, font, hole });
     on a ride:  T.go(colour, name) once, then T.ride(u) with u 0→1, T.end() when the ride is over. */
(function (G) {
  'use strict';
  const R0 = 1.25, STEP = .6, FAR = 40, DIST = 26;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const off = z => [Math.sin(z * .11) * 2.2 + Math.sin(z * .04) * 1.2, Math.cos(z * .09) * .7];
  const rgb = c => {
    c = String(c || '#efebe2').trim(); let m;
    if ((m = c.match(/^rgba?\(([^)]+)\)/))) return m[1].split(',').slice(0, 3).map(Number);
    if (c[0] !== '#') return [239, 235, 226];
    if (c.length === 4) c = '#' + [...c.slice(1)].map(v => v + v).join('');
    const n = parseInt(c.slice(1, 7), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  const rgba = (c, a) => { const p = rgb(c); return `rgba(${p[0]},${p[1]},${p[2]},${Math.max(0, Math.min(1, a)).toFixed(3)})` };

  function RRTunnel() { this.z = 0; this.ports = []; this.r = null; this.idle = null }
  /* idle drift: the train never quite stops; the bass pushes it a little */
  RRTunnel.prototype.tick = function (dt, bz) { if (!this.r) this.z += dt * (.3 + (bz || 0) * 1.3); this.ports = this.ports.filter(p => p.z > this.z - 2) };
  /* the station you are in shows as a faint portal every 14 units ahead, so the tunnel always belongs somewhere */
  RRTunnel.prototype.home = function (c) { this.idle = c || null };
  RRTunnel.prototype.go = function (c, name) { this.r = { z0: this.z }; this.ports.push({ z: this.z + DIST + 2.2, c, name, main: 1 }) };
  RRTunnel.prototype.ride = function (u) { if (this.r) this.z = this.r.z0 + DIST * ease(Math.max(0, Math.min(1, u))) };
  RRTunnel.prototype.end = function () { if (this.r) { this.z = this.r.z0 + DIST; this.r = null } };

  RRTunnel.prototype.draw = function (x, o) {
    const w = o.w, h = o.h, fg = o.fg || '#efebe2', A = o.a == null ? 1 : o.a, bz = o.bz || 0;
    const vp = [o.cx == null ? w / 2 : o.cx, o.cy == null ? h / 2 : o.cy], f = Math.max(w, h) * .42, zc = this.z, cam = off(zc + 1.5);
    const pr = (z, ang, rad) => { const dz = z - zc; if (dz < .9) return null; const s = f / dz, p = off(z); return [vp[0] + ((p[0] - cam[0]) + Math.cos(ang) * rad) * s, vp[1] + ((p[1] - cam[1]) + Math.sin(ang) * rad) * s, s] };
    this.L = { vp, f, cam, zc };
    const rings = []; for (let z = Math.ceil(zc / STEP) * STEP; z < zc + FAR; z += STEP) rings.push(z);
    x.save(); x.lineCap = 'round';
    const gap = o.gap || (() => 0), skip = o.skip || (() => false), la = o.lines == null ? 1 : o.lines;
    /* the long lines: they break where a wall opens (gap) or the tunnel stops (skip) */
    for (let k = 0; k < 20; k++) {
      const ang = k / 20 * Math.PI * 2, d = Math.abs(Math.atan2(Math.sin(ang), Math.cos(ang))); x.beginPath(); let pen = false;
      rings.forEach(z => { const p = pr(z, ang, R0); const hide = !p || skip(z) || d < gap(z); if (hide) { pen = false; return } pen ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); pen = true });
      x.strokeStyle = rgba(fg, (.08 + bz * .05) * A * la); x.lineWidth = .6; x.stroke();
    }
    /* the rings: open on the platform side, absent where the tunnel stops */
    rings.forEach(z => {
      const dz = z - zc, c = pr(z, 0, 0); if (!c || skip(z)) return; const r = R0 * c[2]; if (o.hole && r < o.hole * .92) return;
      const a = Math.max(0, Math.min(.38, .42 - dz * .011)) * Math.min(1, (dz - .9) / 1.4), g = gap(z);
      x.beginPath(); x.arc(c[0], c[1], r, g, Math.PI * 2 - g); x.strokeStyle = rgba(fg, (a + bz * .1 * a / .38) * A); x.lineWidth = .7; x.stroke();
    });
    /* portals: the next station's three rings, its name above */
    const ports = this.ports.slice();
    if (this.idle && !this.r) { const e = 14, z1 = Math.ceil((zc + 3) / e) * e; for (let z = z1; z < zc + FAR; z += e) ports.push({ z, c: this.idle, soft: 1 }) }
    ports.filter(p => p.z > zc + .9 && p.z < zc + FAR).sort((a, b) => b.z - a.z).forEach(p => {
      const c = pr(p.z, 0, 0), dz = p.z - zc; if (!c) return;
      const fade = Math.min(1, (dz - .9) / 1.2) * Math.max(0, 1 - dz / 34) * (p.soft ? .45 : 1);
      for (let i = 0; i < 3; i++) { const r = (R0 - .04 * i) * c[2]; if (o.hole && r < o.hole * .92) continue; x.beginPath(); x.arc(c[0], c[1], r, 0, 7); x.strokeStyle = rgba(p.c || fg, fade * (.9 - .25 * i) * A); x.lineWidth = i ? .6 : 1.3; x.stroke() }
      if (p.name && dz < 20) {
        const lp = pr(p.z, -Math.PI / 2, R0 + .12), fs = Math.max(12, Math.min(30, (9 + 90 / dz) * f / 520));
        x.font = `200 ${fs}px ${o.font || 'system-ui, sans-serif'}`; x.textAlign = 'center'; x.textBaseline = 'middle';
        if ('letterSpacing' in x) x.letterSpacing = '-0.02em';
        x.fillStyle = rgba(p.c || fg, fade * A); x.fillText(p.name, lp[0], lp[1]);
      }
    });
    x.restore();
  };
  /* where a point of the tunnel axis is on screen (after the last draw): {x, y, r} for a ring at depth z */
  RRTunnel.prototype.at = function (z) { const L = this.L; if (!L) return null; const dz = Math.max(.05, z - L.zc), s = L.f / dz, p = off(z); return { x: L.vp[0] + (p[0] - L.cam[0]) * s, y: L.vp[1] + (p[1] - L.cam[1]) * s, r: R0 * s, dz } };
  /* a point beside the axis: X to the right, Y down, in tunnel radii, at depth z → screen [x, y, scale] or null behind the camera */
  RRTunnel.prototype.proj = function (z, X, Y) { const L = this.L; if (!L) return null; const dz = z - L.zc; if (dz < .3) return null; const s = L.f / dz, p = off(z); return [L.vp[0] + (p[0] - L.cam[0] + X) * s, L.vp[1] + (p[1] - L.cam[1] + Y) * s, s] };
  RRTunnel.R0 = R0;
  G.RRTunnel = RRTunnel;
})(typeof window !== 'undefined' ? window : this);
