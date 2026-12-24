/* The pictures: the product's own drawing code (rrscene, rrplaces, rrmove), with one beat under everything. */
(() => {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), LINE = ['fresh', 'tube', 'global', 'club', 'clock', 'cellar', 'taste'];
  const BPM = { fresh: 96, tube: 84, global: 104, club: 124, clock: 52, cellar: 66, taste: 90 }, ROOT = { fresh: 220, tube: 146.8, global: 196, club: 110, clock: 130.8, cellar: 73.4, taste: 164.8 };
  function Stage() { this.dance = 0; this.beat = 0; this.last = 0 }
  Stage.LINE = LINE; Stage.BPM = BPM;
  Stage.prototype.theme = function (T, name) {
    this.T = T; const col = k => T.st[k], P = this.P = new RRPlaces({ bg: T.bg, fg: T.ink, col, keep: 3 }); this.M = new RRMove(P); this.light = parseInt(T.bg.slice(1, 3), 16) + parseInt(T.bg.slice(3, 5), 16) + parseInt(T.bg.slice(5, 7), 16) > 380;
    this.S = new RRScene({ places: P, colour: true, bg: T.bg, fg: T.ink, name: k => this.names(k), col, num: () => 1, lv: () => '', nextName: k => this.names(LINE[(LINE.indexOf(k) + 1) % 7]), ticker: () => this.tick || ['rrradio', 'rrrad.io'] }); this.S.figs = () => {}; if (this.crowd) this.move(); this.cov = null; this.ads = null; void name;
  };
  /* the people (rrcast, rrfolk, rrcrowd): over a megabyte, so they come after the page, in the light set, and stay away where data is dear */
  Stage.prototype.people = function (url) { const n = navigator.connection; if (this.crowd || (n && n.saveData)) return; try { const c = this.crowd = new RRCrowd(url, { pack: 'far', fps: 24, size: 1024, max: 420 }); c.cast.ready.then(() => c.up && this.move(), () => { }) } catch { } };
  Stage.prototype.move = function () { const S = this.S; S.crowd = this.crowd; if (this.crowd.up) S.figs = (g, X, Y, h, kind, t, I) => { if (this.crowd.up) S.placeFig(g, X, Y, h, kind, t, I) } };
  Stage.prototype.time = function (k, t) { const S = this.S; S.now = performance.now(); if (this.crowd) this.crowd.track(BPM[k], S.now / 1000 - t) };
  Stage.prototype.names = k => window.WORDS.en.city.st[k][0];
  Stage.prototype.sig = function (k, t) {   /* a made-up signal: a kick, a tail, some life in the bands */
    const b = t * BPM[k] / 60, ph = b % 1, kick = Math.exp(-ph * 5), d = this.dance, spec = new Float32Array(32); for (let i = 0; i < 32; i++) spec[i] = clamp((.5 + .45 * d) * Math.exp(-i / 15) * (.45 + .55 * Math.sin(i * 1.7 + t * (1.1 + i * .11))) * (.6 + .6 * kick) + .05); return { spec, bz: (.18 + .7 * d) * kick + .1 };
  };
  const size = (cv, w, h) => { const cap = Math.sqrt(2.1e6 / Math.max(1, w * h)), d = Math.min(devicePixelRatio || 1, 2, Math.max(1, cap)), W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H } const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return x };
  /* out in the place, z metres from the platform */
  Stage.prototype.ride = function (cv, w, h, k, o) {
    if (w < 9 || h < 9) return; const x = size(cv, w, h), s = this.sig(k, o.t), hh = Math.max(h, w * .42); x.fillStyle = this.T.bg; x.fillRect(0, 0, w, h); this.time(k, o.t);
    this.M.draw(x, k, { fig: this.S.figs, cx: w / 2 + (o.x || 0), cy: h * .5 - (hh - h) * (o.low || .12), h: hh, W: w, H: h, z: o.z || 0, t: o.t + 3, spec: s.spec, bz: s.bz, branch: o.branch || 0, rings: o.rings || [14, 30, 48], speed: o.speed || 0, stops: o.stops || [], covers: [], vehicle: o.vehicle });
  };
  Stage.prototype.view = function (cv, w, h, k, o) { if (w < 9 || h < 9) return; const x = size(cv, w, h), s = this.sig(k, o.t), hh = Math.max(h, w * .36); x.fillStyle = this.T.bg; x.fillRect(0, 0, w, h); this.time(k, o.t); this.P.draw(x, k, { fig: this.S.figs, cx: w / 2, cy: h / 2 - (hh - h) * .2, h: hh, look: RRPlaces.PLACES[k].look * (w > h ? 1 : 1) + (o.look || 0), W: w, H: h, spec: s.spec, bz: s.bz, t: o.t }) };
  /* on the platform, the queue on the tunnel wall */
  Stage.prototype.platform = function (cv, w, h, k, o) {
    if (w < 9 || h < 9) return null; const x = size(cv, w, h), s = this.sig(k, o.t), gaze = w > h * 1.2 ? .24 : .16; x.fillStyle = this.T.bg; x.fillRect(0, 0, w, h); RRScene.track({ v: 0, b: 0 }); this.time(k, o.t);
    const cam = RRScene.step(RRScene.rest(0, gaze), 0, o.inside || 0), im = o.im || this.covers();
    this.S.draw(x, { vpx: w / 2, vpy: h / 2, f: Math.min(w * .55, h * .92) * (w > h * 1.2 ? 1 : 1.35), cam, gaze, bz: o.play === false ? 0 : s.bz, spec: o.play === false ? null : s.spec, acc: this.T.st[k], zs: [{ z: 0, k, a: -Infinity, b: Infinity, gate: 0 }], vel: 0, gain: 1, layers: { glow: .5, op: 0, dust: 1 }, tone: this.light ? 'light' : 'dark', people: !!(this.crowd && this.crowd.up), rows: [{ k, z: -8, pos: o.pos || 0, slots: Array.from({ length: 9 }, (_, i) => { const n = Math.floor(o.pos || 0) - 1 + i; return { i: n, im: im[((n % im.length) + im.length) % im.length], mix: 1, hot: o.hot === n ? 1 : 0 } }) }], inside: o.inside || 0, look: 0, front: 0, size: h * .9 });
    return this.S.hits;
  };
  /* sample covers in the version's own few colours */
  Stage.prototype.covers = function () {
    if (this.cov) return this.cov; const T = this.T, c = LINE.map(k => T.st[k]); return this.cov = [0, 1, 2, 3, 4, 5].map(i => { const e = document.createElement('canvas'); e.width = e.height = 400; const g = e.getContext('2d'), p = c[(i * 3) % 7], a = p === T.ink ? T.bg : p, b = i % 2 ? T.bg : T.ink; g.fillStyle = i % 2 && T.st.club !== T.ink ? T.ink : '#17181c'; g.fillRect(0, 0, 400, 400); g.fillStyle = a; g.strokeStyle = g.fillStyle; g.lineWidth = 10;
      if (i === 0) { g.beginPath(); g.arc(200, 250, 105, 0, 7); g.fill(); g.fillStyle = '#17181c'; for (let q = 0; q < 6; q++) g.fillRect(0, 250 + q * 20, 400, 3 + q * 2.6) } else if (i === 1) for (let q = 0; q < 7; q++) { g.beginPath(); g.arc(120, 280, 24 + q * 34, 0, 7); g.stroke() } else if (i === 2) { g.fillRect(190, 0, 90, 400) } else if (i === 3) for (let q = 0; q < 6; q++) g.fillRect(0, 40 + q * 62, 400, 8 + q * 8); else if (i === 4) { g.beginPath(); g.moveTo(0, 400); g.lineTo(400, 60); g.lineTo(400, 400); g.fill() } else { g.beginPath(); g.arc(200, 200, 110, 0, 7); g.fill(); g.fillStyle = b; g.beginPath(); g.arc(200, 200, 30, 0, 7); g.fill() } return e });
  };
  Stage.prototype.posters = function (L, fill) {
    const key = L.start.h; if (this.ads && this.ads.key === key) return this.ads; const T = this.T, mk = (big, small, inv) => { const e = document.createElement('canvas'); e.width = e.height = 640; const g = e.getContext('2d'); g.fillStyle = inv ? (T.st.club === T.ink ? T.bg : T.st.club) : T.ink; g.fillRect(0, 0, 640, 640); g.fillStyle = g.strokeStyle = inv ? (this.light && T.st.club !== T.ink ? '#fff' : '#0c0d10') : T.bg; g.lineWidth = 2; for (const r of [250, 160, 70]) { g.globalAlpha = .5; g.beginPath(); g.arc(610 - r, 560 - r * .2 - 60, r, 0, 7); g.stroke() } g.globalAlpha = 1; let px = 84; const fit = () => { g.font = `700 ${px}px "Roboto Flex",Geologica,sans-serif`; const cjk = /[\u3040-\u9fff]/.test(big), sp = cjk ? '' : ' ', W = big.split(sp), R = []; let l = ''; for (const w of W) { if (g.measureText(l + sp + w).width > 560 && l) { R.push(l); l = w } else l = l ? l + sp + w : w } R.push(l); return R }; let R = fit(); if (big.length < 7) { px = 230; R = fit() } while ((R.length > 4 || R.some(r => g.measureText(r).width > 570)) && px > 40) { px -= 6; R = fit() } R.forEach((r, i) => g.fillText(r, 38, 60 + px * (i + .8))); g.font = '400 36px Geologica,sans-serif'; g.fillText(small, 40, 592); return e };
    const A = [mk(L.start.h, 'rrrad.io'), mk(L.price.free[1], L.price.free[0] + ' · rrrad.io', 1), mk(L.city.h, 'rrrad.io'), mk(fill(L.price.paid[1]), 'Deepot', 1)]; A.key = key; return this.ads = A;
  };
  /* ---------- the sound: a small synthesiser, only when asked ---------- */
  Stage.prototype.sound = function (on) {
    this.on = on; if (!on) { if (this.ac) { this.out.gain.setTargetAtTime(0, this.ac.currentTime, .15); clearInterval(this.iv) } return }
    const A = this.ac || (this.ac = new (window.AudioContext || window.webkitAudioContext)()); A.resume(); if (!this.out) { this.out = A.createGain(); this.out.gain.value = 0; const c = A.createDynamicsCompressor(); this.out.connect(c); c.connect(A.destination); this.lp = A.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 500; this.lp.connect(this.out); this.pad = [1, 1.5, 2, 2.997].map((m, i) => { const o = A.createOscillator(), g = A.createGain(); o.type = i % 2 ? 'triangle' : 'sawtooth'; g.gain.value = .045 / (i + 1); o.connect(g); g.connect(this.lp); o.start(); o.m = m; return o }) }
    this.out.gain.setTargetAtTime(.5, A.currentTime, .5); this.nx = A.currentTime + .05; this.n = 0; clearInterval(this.iv); this.iv = setInterval(() => this.seq(), 60);
  };
  Stage.prototype.tune = function (k, depth) { this.k = k; if (!this.pad) return; const t = this.ac.currentTime; this.pad.forEach((o, i) => o.frequency.setTargetAtTime(ROOT[k] * o.m * (1 + i * .0015), t, .4)); this.lp.frequency.setTargetAtTime(420 + 500 * (depth || 0) + 900 * this.dance, t, .3) };
  Stage.prototype.seq = function () {
    const A = this.ac, k = this.k || 'tube', d = 30 / BPM[k]; if (this.nx < A.currentTime - .3) this.nx = A.currentTime + .02; while (this.nx < A.currentTime + .15) { const t = this.nx, soft = k === 'clock' || k === 'cellar', hit = (f0, f1, v, l, type) => { const o = A.createOscillator(), g = A.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + l * .4); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + l); o.connect(g); g.connect(this.out); o.start(t); o.stop(t + l + .02) };
      if (this.n % 2 === 0 && !soft) hit(130, 46, .55, .28); if (this.n % 2 && !soft) hit(5200, 4800, .025, .05, 'square'); if (this.n % (soft ? 5 : 3) === 0) hit(ROOT[k] * [2, 3, 4, 3.375, 2.25][this.n % 5], ROOT[k] * [2, 3, 4, 3.375, 2.25][this.n % 5] * .999, .09, soft ? 1.6 : .5, 'triangle'); this.n++; this.nx += d }
  };
  window.Stage = Stage;
})();
