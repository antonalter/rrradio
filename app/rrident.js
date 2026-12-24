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
      const soft = ctx.createDynamicsCompressor(); soft.threshold.value = -8; soft.ratio.value = 8; soft.knee.value = 6; soft.attack.value = .003; soft.release.value = .2; out.connect(soft); soft.connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => { });
  }
  function start(b, at, gain, cut, from = 0) {
    const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; g.gain.value = gain * level * volume; s.connect(g); g.connect(out); s.start(at, from);
    if (cut && cut < b.duration) { g.gain.setValueAtTime(gain * level * volume, at + cut - .03); g.gain.linearRampToValueAtTime(0, at + cut); s.stop(at + cut + .01) }
    const o = { s, g }; live.add(o); s.onended = () => live.delete(o); return o;
  }
  function hush(ms = 260) { run++; if (!ctx) return; const t = ctx.currentTime; for (const o of live) { o.g.gain.cancelScheduledValues(t); o.g.gain.setTargetAtTime(0, t, ms / 3000); try { o.s.stop(t + ms / 1000 * 2) } catch (e) { } } }
  const wait = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(no, ms))]);
  const been = new Set(), line = () => { try { return I.hint && I.hint() } catch (e) { return null } };
  const I = {
    SLOT, plan, unlock, hush,
    due(before, now) { const a = Math.floor(before / SLOT), b = Math.floor(now / SLOT); return level && before && b > a ? b : 0 },
    hint: null, told: null, been: st => been.has(st),
    async warm(st, slot) { if (!ctx || !level) return; try { const p = plan(await kitOf(), st, slot, 0, line()); p && await Promise.all(p.parts.map(x => load(st + '/' + x.id))) } catch (e) { } },
    async play(st, slot, size) {
      if (!ctx || !level || ctx.state !== 'running') return 0; const me = ++run;
      try {
        const p = plan(await wait(kitOf(), 2500), st, slot, size, line()); if (!p) return 0;
        const bs = await wait(Promise.all(p.parts.map(x => load(st + '/' + x.id))), 4000); if (me !== run) return 0;
        const t = ctx.currentTime + .06; p.parts.forEach((x, i) => start(bs[i], t + Math.max(0, x.at), x.gain, x.cut, Math.max(0, -x.at)));
        await new Promise(ok => { const iv = setInterval(() => { if (me !== run || ctx.currentTime >= t + p.dur) { clearInterval(iv); ok() } }, 60) }); const g = p.parts.find(x => x.id.startsWith('guide')); if (g && me === run && I.told) I.told(g.id.slice(6)); return me === run ? p.dur : 0;
      } catch (e) { return 0 }
    },
    async arrive(st) {
      if (!ctx || !level || ctx.state !== 'running' || been.has(st)) return 0; been.add(st); const me = run;
      try {
        const k = (await wait(kitOf(), 900))[st]; if (!k) return 0; const id = 'next-' + (Math.random() < .7 ? 0 : 1), b = await wait(load(st + '/' + id), 1200); if (me !== run) return 0;
        const t = ctx.currentTime + .35, d = Math.min(b.duration - 1.7, 3.6); start(b, t, 1);
        await new Promise(ok => { const iv = setInterval(() => { if (me !== run || ctx.currentTime >= t + d) { clearInterval(iv); ok() } }, 60) }); return me === run ? d : 0;
      } catch (e) { return 0 }
    },
    async move(k, delay = 0) { if (!ctx || !moves || !level) return; const me = run; try { const b = await load('move/' + k); if (me === run) start(b, ctx.currentTime + delay, .8) } catch (e) { } },
    get level() { return level }, set level(v) { level = v; put('level', v); if (!v) hush() }, get moves() { return moves }, set moves(v) { moves = v; put('moves', v) }, get volume() { return volume }, set volume(v) { volume = v }
  };
  G.RRIdent = I;
})(window);
