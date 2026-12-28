/* rrident.js · 24.12.2026 · the voice of the radio
   Every 25 minutes, between two records, the station says its name. The ident is put together on the spot from small parts
   (ident/<station>/*.mp3, made by tools/jingles/kit.py) that share one grid, so any order fits. What is heard depends only on
   the station and the 25-minute slot: everybody on the air hears the same one, and lines come round before they repeat.
   It never sounds over YouTube: the page pauses the player first, and move() fades as soon as a record starts.
     RRIdent.unlock()                      inside a tap: phones allow sound only then
     RRIdent.due(before, now)              slot number when an ident belongs between these two starts (seconds), else 0
     RRIdent.warm(station, slot)           loads the parts ahead
     RRIdent.play(station, slot[, size])   -> promise of the seconds it took; 0 if there was nothing to play
     RRIdent.arrive(station)               "Next stop. State Library": the first time a listener rides there, before the record starts
     RRIdent.hint = () => 'keep'           which line of help fits this listener now (guide-*); RRIdent.told = id => {}  it was heard
     RRIdent.move('train'|'walk'|'arrive'|'door'|'creak')   sounds of travel;  RRIdent.hush() fades everything
     RRIdent.effects = true|false          every effect at once; RRIdent.fx = { space, echo, swirl }  one by one
     The place around the listener (ident/scene/, made by tools/jingles/scene.py):
     RRIdent.record = true|false           a record plays in YouTube's player: loops fall silent then, single sounds are very quiet
     RRIdent.crowd(station, 0..1)          the crowd of a station, a loop; RRIdent.crowd(null) fades it out;  RRIdent.ride('train'|'tunnel'|null)
     RRIdent.step(station, pan)  RRIdent.pass(station, pan)  RRIdent.who(station, 'psst'|'sorry'|'careful'|'spare'|'hey'|'shh', pan)
     RRIdent.level = 0 off | .5 quiet | 1 normal;  RRIdent.moves = true|false;  RRIdent.volume = 0..1 */
(function (G) {
  const SRC = (document.currentScript || {}).src || '', BASE = SRC.replace(/[^/]*$/, '') + 'ident/', V = (SRC.match(/\?.*$/) || [''])[0], SLOT = 1500;
  const get = (k, d) => { try { const v = localStorage.getItem('rr-ident-' + k); return v == null ? d : JSON.parse(v) } catch (e) { return d } }, put = (k, v) => { try { localStorage.setItem('rr-ident-' + k, JSON.stringify(v)) } catch (e) { } };
  let ctx = null, out = null, kit = null, level = get('level', 1), moves = get('moves', true), volume = 1, run = 0; const buf = {}, live = new Set();
  const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 };
  function shuffled(a, seed) { const r = seeded(seed), b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0;[b[i], b[j]] = [b[j], b[i]] } return b }
  /* eight formats, a round of twelve slots = five hours. here: the station is announced; guide: what to do now, chosen for this
     listener by the page (hint). extended is not in the round: it is longer than the pause on the air */
  const SIZES = ['here', 'medium', 'guide', 'short', 'long', 'sting', 'here', 'motto', 'guide', 'short', 'medium', 'long'], ALWAYS = ['guide-stay', 'guide-phones'];
  /* the order of parts: [{ id, at, gain }], seconds */
  function plan(k, st, slot, size, line) {
    const K = k[st]; if (!K) return null;
    const ids = Object.keys(K.parts).sort(), of = t => ids.filter(i => i.startsWith(t)), r = seeded(hash(st) ^ Math.imul(slot, 2654435761)), one = a => a[r() * a.length | 0];
    /* inside a kind the lines go through a shuffled list, so none comes back before the others were heard; on the air a round takes four lines and three greetings */
    const air = !size, at = slot % 12, round = slot / 12 | 0; const turn = round / 7 | 0; size = size || SIZES[at]; const say = shuffled(of('say'), hash(st)), hi = shuffled(of('hello'), hash(st) + 1), nth = (a, n) => a[n % a.length];
    const nS = air ? round * 4 + turn + ({ 4: 1, 10: 2, 11: 3 }[at] || 0) : slot, nH = air ? round * 3 + turn + ({ 4: 1, 11: 2 }[at] || 0) : slot, nP = air ? round * 2 + (at ? 1 : 0) : slot;
    const L = []; let bar = 0;
    const put = (id, gain = 1, over) => { L.push({ id, at: bar * K.bar, gain }); if (!over) bar += K.parts[id] };
    const talk = (id, bed = one(of('bed'))) => { const n = K.parts[id]; for (let b = 0; b < n; b += K.parts[bed]) L.push({ id: bed, at: (bar + b) * K.bar, gain: .7, cut: Math.min(K.parts[bed], n - b) * K.bar }); put(id) };
    const names = of('name'), name = nth(names, slot + (slot >> 3));
    /* the name falls on the middle of its part; the beat runs up to it and stops for the roll: rrr... */
    const say_ = () => { const n = K.parts[name] / 2, bed = one(of('bed')), end = n * K.bar - .6; for (let b = 0; b * K.bar < end; b += K.parts[bed]) L.push({ id: bed, at: (bar + b) * K.bar, gain: .8, cut: Math.min(K.parts[bed] * K.bar, end - b * K.bar) }); put(name) };
    if (size === 'short') { if (r() < .5) { put(one(of('open'))); say_() } else { say_(); put(one(of('close'))) } }
    else if (size === 'sting') { L.push({ id: name, at: -K.parts[name] / 2 * K.bar + .9, gain: 1 }); bar = K.parts[name] / 2 + .9 / K.bar }      /* the bare name */
    else if (size === 'motto') { put(one(of('open'))); if (r() < .3) talk(of('depth')[0]); else { talk(nth(say, nS)); put(one(of('close'))) } }                                          /* a line and no name */
    else if (size === 'extended') { put(one(of('open'))); talk(nth(hi, slot)); talk(nth(say, slot)); if (K.bar < 1.6) talk(nth(say, slot + 3)); talk(of('depth')[0]); put(one(of('close'))); say_() }
    else if (size === 'medium') { put(one(of('open'))); talk((air ? at < 6 : r() < .5) ? nth(hi, nH) : nth(say, nS)); say_() }
    else if (size === 'here') { put(nth(of('here'), nP)); if (r() < .75) say_(); else put(one(of('close'))) }
    else if (size === 'guide') { const g = 'guide-' + line; if (r() < .6) put(one(of('open'))); talk(K.parts[g] ? g : nth(ALWAYS, air ? nP : slot), 'bed-2'); if (r() < .7) say_(); else put(one(of('close'))) }
    else {
      const h = nth(hi, nH), y = nth(say, nS), deep = r() < .35; put(one(of('open')));
      if (K.bar > 1.6) deep ? talk(of('depth')[0]) : (talk(h), talk(y));                 /* slow stations: fewer words, not a longer wait */
      else { talk(h); talk(y); if (deep) talk(of('depth')[0]); put(one(of('close'))) }
      say_();
    }
    if (air && bar * K.bar > 16) return plan(k, st, slot, 'short');      /* the pause on the air is 17 s */
    return { size, parts: L, dur: bar * K.bar };
  }
  async function kitOf() { if (kit) return kit; const r = await fetch(BASE + 'kit.json' + V); if (!r.ok) throw 0; return kit = await r.json() }
  const load = f => buf[f] || (buf[f] = fetch(BASE + f + '.mp3' + V).then(r => { if (!r.ok) throw 0; return r.arrayBuffer() }).then(b => new Promise((ok, no) => ctx.decodeAudioData(b, ok, no))).catch(e => { delete buf[f]; throw e }));
  function unlock() {
    if (!ctx) {
      const C = G.AudioContext || G.webkitAudioContext; if (!C) return; ctx = new C(); out = ctx.createGain();
      const soft = ctx.createDynamicsCompressor(); soft.threshold.value = -8; soft.ratio.value = 8; soft.knee.value = 6; soft.attack.value = .003; soft.release.value = .2; out.connect(soft); soft.connect(ctx.destination); if (wish) setTimeout(() => wish && I.crowd(...wish), 0);      /* asked for before the first tap */
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => { });
  }
  /* ---------- effects, live, so that they can be switched off: a room, an echo that walks from ear to ear, a slow drift ---------- */
  const AIR = { fresh: [3.4, 3800, .55, .45, .15], tube: [2.8, 2200, .55, .705, .28], global: [1.9, 4200, .36, .474, .24], club: [1.7, 3600, .30, .375, .32], clock: [2.6, 3000, .42, .5625, .16], cellar: [4.4, 1700, .55, .57, .24] };   /* seconds, Hz, how much; echo time, how much */
  const FX = Object.assign({ space: true, echo: true, swirl: true }, get('fx', {})), chains = new Set(), rooms = new WeakMap();
  function roomOf(c, st) {
    let m = rooms.get(c); if (!m) rooms.set(c, m = {}); if (m[st]) return m[st];
    const [d, hz] = AIR[st], R = c.sampleRate, n = d * R | 0, b = c.createBuffer(2, n, R), r = seeded(hash(st)); for (let ch = 0; ch < 2; ch++) { const a = b.getChannelData(ch); let y = 0; for (let i = R * .018 | 0; i < n; i++) { const q = i / n, k = 1 - Math.exp(-6.283 * hz * Math.pow(1 - q, 1.4) / R); y += k * ((r() * 2 - 1) - y); a[i] = y * Math.exp(-6.2 * q) } }
    return m[st] = b;
  }
  /* where the sounds of a station go in; out(ms) fades the tail */
  function chain(c, st, to) {
    const [, , wet, time, rep] = AIR[st] || AIR.club, k = AIR[st] ? st : 'club', input = c.createGain(), all = c.createGain(), g = {}; input.connect(all); all.connect(to);
    const cv = c.createConvolver(); cv.buffer = roomOf(c, k); g.space = c.createGain(); input.connect(cv); cv.connect(g.space); g.space.connect(all);
    const hp = c.createBiquadFilter(), lp = c.createBiquadFilter(), L = c.createDelay(2), R = c.createDelay(2), fb = c.createGain(), fb2 = c.createGain(), mg = c.createChannelMerger(2), mono = c.createGain(); hp.type = 'highpass'; hp.frequency.value = 420; lp.type = 'lowpass'; lp.frequency.value = 2300; mono.channelCount = 1; mono.channelCountMode = 'explicit'; L.delayTime.value = R.delayTime.value = time; fb.gain.value = fb2.gain.value = .56;
    g.echo = c.createGain(); input.connect(g.echo); g.echo.connect(mono); mono.connect(hp); hp.connect(lp); lp.connect(L); L.connect(fb); fb.connect(R); R.connect(fb2); fb2.connect(L); L.connect(mg, 0, 0); R.connect(mg, 0, 1); mg.connect(all);
    const sw = c.createDelay(.1), o1 = c.createOscillator(), d1 = c.createGain(); sw.delayTime.value = .016; o1.frequency.value = .31; d1.gain.value = .0045; o1.connect(d1); d1.connect(sw.delayTime); g.swirl = c.createGain(); input.connect(sw); let tail = sw, o2 = null;
    if (c.createStereoPanner) { const pn = c.createStereoPanner(), d2 = c.createGain(); o2 = c.createOscillator(); o2.frequency.value = .13; d2.gain.value = .9; o2.connect(d2); d2.connect(pn.pan); sw.connect(pn); tail = pn; o2.start() } tail.connect(g.swirl); g.swirl.connect(all); o1.start();
    const much = { space: wet, echo: rep * 1.6, swirl: .42 }, me = { input, all, set(t = .08) { for (const q in much) g[q].gain.setTargetAtTime(FX[q] ? much[q] : 0, c.currentTime, t) }, out(ms = 260) { chains.delete(me); all.gain.setTargetAtTime(0, c.currentTime, ms / 3000); if (c === ctx) setTimeout(() => { try { all.disconnect(); o1.stop(); o2 && o2.stop() } catch (e) { } }, ms * 2 + 100) } };
    for (const q in much) g[q].gain.value = FX[q] ? much[q] : 0; if (c === ctx) chains.add(me); return me;
  }
  let said = null, place = {};                              /* the ident's own chain, thrown away with it; the place around you keeps one per station */
  const around = st => place[st] || (place[st] = chain(ctx, st, out)), near = p => { if (!ctx.createStereoPanner) return null; const n = ctx.createStereoPanner(); n.pan.value = Math.max(-1, Math.min(1, p || 0)); return n };
  const ready = () => ctx && ctx.state === 'running' && level && moves && volume;
  async function once(st, file, pan, gain, to) {            /* one small sound at a point; to = where it goes while it sounds */
    if (!ready()) return false; try {
      const b = await load('scene/' + st + '/' + file); if (!ready()) return false; const s = ctx.createBufferSource(), g = ctx.createGain(), n = near(pan), t = ctx.currentTime + .01; s.buffer = b; s.playbackRate.value = .94 + Math.random() * .12; g.gain.value = gain * level * volume * (record ? .3 : 1); s.connect(g);
      if (n) { g.connect(n); n.connect(around(st).input); if (to != null) { n.pan.setValueAtTime(n.pan.value, t); n.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, to)), t + b.duration) } } else g.connect(around(st).input); s.start(t); s.onended = () => { g.disconnect(); n && n.disconnect() }; return true;
    } catch (e) { return false }
  }
  /* a loop with no seam: every round begins under the end of the last one */
  let record = false; const LAP = 1.6;
  function looper(file, st, base) {
    const g = ctx.createGain(); g.gain.value = 0; g.connect(around(st).input); let next = 0, on = true, amount = 0; const src = new Set();
    const me = { set(a) { amount = a; me.tune() }, tune(s = .7) { g.gain.setTargetAtTime(record || !moves ? 0 : amount * base * level * volume, ctx.currentTime, s) }, end() { on = false; clearInterval(iv); g.gain.setTargetAtTime(0, ctx.currentTime, .5); setTimeout(() => { for (const s of src) try { s.stop() } catch (e) { } g.disconnect() }, 2600) } };
    const lay = b => { if (!on || ctx.state !== 'running') return; const t = ctx.currentTime; if (!next || next < t) next = t + .05; while (next < t + 3) { const s = ctx.createBufferSource(), e = ctx.createGain(), d = b.duration; s.buffer = b; s.connect(e); e.connect(g); e.gain.setValueAtTime(0, next); e.gain.linearRampToValueAtTime(1, next + LAP); e.gain.setValueAtTime(1, next + d - LAP); e.gain.linearRampToValueAtTime(0, next + d); s.start(next); src.add(s); s.onended = () => { src.delete(s); e.disconnect() }; next += d - LAP } };
    let iv = 0; load(file).then(b => { if (!on) return; lay(b); iv = setInterval(() => lay(b), 900) }).catch(() => { }); return me;
  }
  let wish = null, crowd = null, crowdAt = '', ride = null, rideAt = ''; const loops = () => [crowd, ride].filter(Boolean), retune = () => { if (ctx) loops().forEach(l => l.tune(.25)) };
  function start(b, at, gain, cut, from = 0, to = out) {
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = gain * level * volume; s.connect(g); g.connect(to); s.start(at, from);
    if (cut && cut < b.duration) { g.gain.setValueAtTime(gain * level * volume, at + cut - .03); g.gain.linearRampToValueAtTime(0, at + cut); s.stop(at + cut + .01) }
    const o = { s, g }; live.add(o); s.onended = () => live.delete(o); return o;
  }
  function hush(ms = 260) { run++; if (!ctx) return; if (said) { said.out(ms); said = null } const t = ctx.currentTime; for (const o of live) { o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, ms / 3000); try { o.s.stop(t + ms / 1000 * 2) } catch (e) { } } }
  const wait = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms))]);
  const been = new Set(), line = () => { try { return I.hint && I.hint() } catch (e) { return null } };
  const I = {
    SLOT, plan, unlock, hush, chain,
    due(before, now) { const a = Math.floor(before / SLOT), b = Math.floor(now / SLOT); return level && before && b > a ? b : 0 },
    hint: null, told: null, been: st => been.has(st),
    async warm(st, slot) { if (!ctx || !level) return; try { const p = plan(await kitOf(), st, slot, 0, line()); p && await Promise.all(p.parts.map(x => load(st + '/' + x.id))) } catch (e) { } },
    async play(st, slot, size) {
      if (!ctx || !level || ctx.state !== 'running') return 0; const me = ++run;
      try {
        const p = plan(await wait(kitOf(), 2500), st, slot, size, line()); if (!p) return 0;
        const bs = await wait(Promise.all(p.parts.map(x => load(st + '/' + x.id))), 4000); if (me !== run) return 0;
        if (said) said.out(); const c = said = chain(ctx, st, out), t = ctx.currentTime + .06; p.parts.forEach((x, i) => start(bs[i], t + Math.max(0, x.at), x.gain, x.cut, Math.max(0, -x.at), c.input));
        await new Promise(ok => { const iv = setInterval(() => { if (me !== run || ctx.currentTime >= t + p.dur) { clearInterval(iv); ok() } }, 60) }); const g = p.parts.find(x => x.id.startsWith('guide')); if (g && me === run && I.told) I.told(g.id.slice(6)); return me === run ? p.dur : 0;
      } catch (e) { return 0 }
    },
    async arrive(st) {
      if (!ctx || !level || ctx.state !== 'running' || been.has(st)) return 0; been.add(st); const me = run;
      try {
        const k = (await wait(kitOf(), 900))[st]; if (!k) return 0; const id = 'next-' + (Math.random() < .7 ? 0 : 1), b = await wait(load(st + '/' + id), 1200); if (me !== run) return 0;
        const t = ctx.currentTime + .35, d = Math.min(b.duration - 1.7, 3.6); if (said) said.out(); said = chain(ctx, st, out); start(b, t, 1, 0, 0, said.input);
        await new Promise(ok => { const iv = setInterval(() => { if (me !== run || ctx.currentTime >= t + d) { clearInterval(iv); ok() } }, 60) }); return me === run ? d : 0;
      } catch (e) { return 0 }
    },
    async move(k, delay = 0) { if (!ctx || !moves || !level) return; const me = run; try { const b = await load('move/' + k); if (me === run) start(b, ctx.currentTime + delay, record ? .3 : .9, 0, 0, around('fresh').input) } catch (e) { } },
    step: (st, pan = 0) => once(st, 'step-' + (Math.random() * 4 | 0), pan, .8),
    pass: (st, pan = -.8) => once(st, 'pass-' + (Math.random() * 3 | 0), pan, .9, -pan),
    who: (st, k, pan = 0) => once(st, 'who-' + k, pan, .9),
    crowd(st, amount = 1) {
      wish = st && amount ? [st, amount] : null; if (!st || !amount) { if (crowd) crowd.end(); crowd = null; crowdAt = ''; return } if (!ctx || !AIR[st]) return;
      if (crowdAt !== st) { if (crowd) crowd.end(); crowd = looper('scene/' + st + '/crowd', st, .8); crowdAt = st } crowd.set(Math.min(1, amount));
    },
    ride(k) {
      if (!k) { if (ride) ride.end(); ride = null; rideAt = ''; return } if (!ctx || k !== 'train' && k !== 'tunnel') return;
      if (rideAt !== k) { if (ride) ride.end(); ride = looper('scene/' + k, k === 'tunnel' ? 'cellar' : 'fresh', .9); rideAt = k } ride.set(1);
    },
    get record() { return record }, set record(v) { v = !!v; if (v === record) return; record = v; retune() },
    fx: Object.defineProperties({}, Object.fromEntries(['space', 'echo', 'swirl'].map(k => [k, { enumerable: true, get: () => FX[k], set(v) { FX[k] = !!v; put('fx', FX); chains.forEach(c => c.set()) } }]))),
    get effects() { return FX.space || FX.echo || FX.swirl }, set effects(v) { for (const k in FX) FX[k] = !!v; put('fx', FX); chains.forEach(c => c.set()) },
    get level() { return level }, set level(v) { level = v; put('level', v); if (!v) hush(); retune() }, get moves() { return moves }, set moves(v) { moves = v; put('moves', v); retune() }, get volume() { return volume }, set volume(v) { if (v === volume) return; volume = v; retune() }
  };
  G.RRIdent = I;
})(window);
