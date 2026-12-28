/* near.js, v38 · 28.12.2026 (Anton, 25 Dec: people answer when you come close: wink, say something, get scared, pretend not to see you, look you
   up and down, shout, ask for money; all of it half slowed, as in a film).
     RRNear.of(m, cam, t, k)          asked for everybody in the room, every frame: what this one does about you now, or null
     RRNear.pose(R, o, act, t)        puts it into the pose: the thing they were doing waits, and goes on from the same moment afterwards
     RRNear.show(R, x, y)             the words, over the head, in screen pixels
   One at a time, a few seconds apart, and nobody twice in a minute, so it stays an encounter and never a parade. The words are never over
   YouTube's player: where there is no room for them they are not shown. Nothing here makes a sound of its own over a record */
(function (G) {
  'use strict';
  const S = Math.sin, B = G.RRBand; if (!B) return; const sm = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v) }, near = a => Math.atan2(Math.sin(a), Math.cos(a));
  /* eight ways to answer. head: down is plus; hands: L and R, in the measures of rrcast */
  const DO = {
    nearwink: { clip: 'swaywait', head: .1 },
    nearsay: { clip: 'talk', head: 0 },
    nearscare: { clip: 'lookround', head: -.22, hands: t => { const q = .008 * S(t * 9); return { L: [.09, .22 + q, .17], R: [-.09, .22 - q, .17] } } },
    nearignore: { clip: 'strongwait', head: -.24 },
    nearjudge: { clip: 'strongwait', headf: t => .16 + .3 * S(t * 1.15 - .6) },
    nearshout: { clip: 'strongwait', head: -.2, hands: t => ({ L: [.075, .33 + .005 * S(t * 7), .16], R: [-.075, .33, .16] }) },
    nearbeg: { clip: 'swaywait', head: .16, hands: t => ({ R: [-.05, .03 + .012 * S(t * 2.2), .34] }) },
    nearnod: { clip: 'shift', headf: t => .16 * Math.max(0, S(t * 2.6)) }
  }; for (const k in DO) { DO[k].pin = 1; B.DO[k] = DO[k] }
  const KIND = {   /* gaze: 1 looks at you, -1 looks away; turn: how much of the body turns; back: steps back, metres; sec: how long it is held */
    wink: { gaze: 1, turn: .55, sec: 2.6 }, say: { gaze: 1, turn: .8, sec: 3.4, words: 1, voice: 'psst' }, scare: { gaze: 1, turn: .5, back: .38, sec: 2.4, words: .7, voice: 'careful' }, ignore: { gaze: -1, turn: -.45, sec: 3.6 },
    judge: { gaze: 1, turn: .75, sec: 3.6, words: .75 }, shout: { gaze: 1, turn: .9, sec: 2.8, words: 1, voice: 'hey' }, beg: { gaze: 1, turn: .85, sec: 3.8, words: 1, voice: 'spare' }, nod: { gaze: 1, turn: .4, sec: 2.2 }
  };
  const ODDS = {
    fresh: { say: 3, beg: 2, judge: 2, ignore: 2, scare: 1, shout: 1, wink: 1.5, nod: 1 }, tube: { say: 2, nod: 2.5, ignore: 2, wink: 1.5, scare: 1, judge: 1, shout: .6, beg: .6 },
    global: { wink: 2.5, say: 3, shout: 2, nod: 2, beg: 1, judge: 1, ignore: .7, scare: .4 }, club: { wink: 3, judge: 3, ignore: 2, say: 1.6, shout: 1.4, nod: 1, beg: .6, scare: .4 },
    clock: { ignore: 3, scare: 2, judge: 2, say: 2, nod: 1.5, wink: 1, beg: .3, shout: .15 }, cellar: { scare: 3, say: 2, shout: 1.4, ignore: 2, beg: 1.6, judge: 1, wink: .6, nod: .6 }, taste: { nod: 2.5, wink: 2, say: 2.4, judge: 1.6, ignore: 1.4, beg: .8, scare: .6, shout: .6 }
  };
  const SAY = {
    say: { any: ['You again.', 'Stand here. It sounds better here.', 'I only came for one song.', 'Is it still today?', 'This part. Listen.', 'You walk like you are being filmed.', 'My stop was an hour ago.'],
      fresh: ['My flight left in April.', 'They called my name, I think.', 'New here? Everything is.'], tube: ['The train is late. Good.', 'The water hums in B flat.'], global: ['Nobody here is from here.', 'Dance now, ask later.'], club: ['I have been leaving since three.', 'The good room is behind you.'], clock: ['Page forty. Then we talk.', 'Whisper, please.'], cellar: ['Do not touch the green one.', 'It was already on when I came.'], taste: ['Side B. Trust me.', 'I found it for one coin.'] },
    scare: { any: ['Oh! It is only you.', 'Do not do that.', 'Where did you come from?', 'I did not take anything.'], cellar: ['I thought you were the meter reader.', 'You are not the ghost? Good.'], clock: ['Shh! You frightened the book.'] },
    judge: { any: ['Interesting shoes.', 'Brave choice.', 'I would lose the left sleeve.', 'Seven out of ten. Fine, eight.', 'Did you dress in the dark? I like it.'], club: ['You are on the list. Under maybe.', 'That jacket has a story.'], clock: ['Overdue, by the look of you.'], fresh: ['Hand luggage only, I see.'] },
    shout: { any: ['HEY! OVER HERE!', 'LOUDER! I CAN STILL THINK!', 'WHAT IS THIS SONG?', 'NOT YOU! WELL, YES, YOU!'], fresh: ['LAST CALL! PROBABLY!'], global: ['COME ON! ONE DANCE!'], clock: ['Quiet! Sorry. Quiet.'] },
    beg: { any: ['Spare a coin? The jukebox is hungry.', 'Two coins. I owe the DJ.', 'Any change? I take buttons too.', 'Coin for a poet? Half a poet?'], fresh: ['One coin and I am almost in Lisbon.'], cellar: ['A coin for the meter. It is watching me.'] }
  };
  const said = new Map(), pick = (kind, st) => { const Q = SAY[kind]; if (!Q) return ''; const L = [...(Q[st] || []), ...(Q[st] || []), ...Q.any], old = said.get(kind) || [], N = L.filter(q => !old.includes(q)), w = (N.length ? N : L)[Math.floor(Math.random() * (N.length || L.length))]; said.set(kind, [...(N.length ? old : []), w].slice(-9)); return w };
  const on = new Map(), rest = new Map(); let next = 0, room = '', T0 = 0;
  const FACE = 1.05;   /* seconds of the scene to go into it and out of it */
  const RRNear = {
    /* t and dt: the clock of the scene, which runs slower than yours */
    of(m, cam, t, k, dt) {
      if (room !== m.r.id) { room = m.r.id; on.clear(); rest.clear(); next = t + 2 } if (t < T0 - 1) next = t; T0 = t;
      const id = m.key + m.who, dx = cam.x - m.X, dz = cam.z - m.Z, far = Math.hypot(dx, dz); let R = on.get(id);
      if (!R) {
        const L = rest.get(id);
        if (t > next && far < 3.1 && far > .7 && !(L && t < L.till) && m.key !== 'guest') { const a = near(Math.atan2(-dx, -dz) - cam.yaw); if (Math.abs(a) < .5) {
          const W = Object.assign({}, ODDS[k] || ODDS.taste); if (far > 2.2) W.scare = 0; else W.shout = 0; let x = Math.random() * Object.values(W).reduce((p, q) => p + q, 0), kind = 'nod'; for (const q in W) if ((x -= W[q]) < 0) { kind = q; break }
          if (RRNear.only) kind = RRNear.only; const K = KIND[kind]; R = { id, kind, K, act: 'near' + kind, t: 0, w: 0, lag: L ? L.lag : 0, out: false, text: K.words && Math.random() < K.words ? pick(kind, k) : '', st: k, side: Math.random() < .5 ? -1 : 1 }; on.set(id, R); next = t + 5.5 + Math.random() * 3 } }
        if (!R) return L && L.lag ? { lag: L.lag, w: 0 } : null;
      }
      R.x = m.X; R.z = m.Z; R.t += dt; if (R.stuck) return R; R.lag += dt; R.w = Math.max(0, Math.min(1, R.w + (R.out ? -1 : 1) * dt / FACE)); if (R.t > FACE + R.K.sec) R.out = true;
      if (R.out && R.w <= 0) { on.delete(id); rest.set(id, { lag: R.lag, till: t + 40 }); if (rest.size > 400) rest.clear(); return { lag: R.lag, w: 0 } }
      const e = sm(R.w), still = !(m.n && (m.n.path || m.n.pin === 'seat' || m.n.kind)); let d = near(Math.atan2(dx, dz) - m.face); if (Math.abs(d) > 2.9) d = Math.abs(d) * R.side;
      R.d = d; R.body = still; if (still) { const v = R.K.turn; m.face += (v > 0 ? Math.max(-2.7, Math.min(2.7, d)) * v : (d >= 0 ? -1 : 1) * -v) * e; if (R.K.back && far > .1) { m.X -= dx / far * R.K.back * e; m.Z -= dz / far * R.K.back * e } }
      return R;
    },
    pose(R, o, act) {
      if (R.t < .2 && o.u < 1 && o.from) { R.stuck = true; R.t = 0; return o } if (R.stuck) { if (o.u < 1 && o.from) { R.t = 0; return o } R.stuck = false }   /* in the middle of a change of what they do: that first */
      R.eye = R.kind === 'wink' && R.t > 1.5 && R.t < 2.05; if (!R.body || o.lie || o.with || o.seat || R.w <= 0) { if (R.eye) o.wink = 1; return o }
      const r = act(R.act, R.t), e = sm(R.w), a = r.nod || [0], b = o.nod || [0]; let q;
      if (R.out) q = Object.assign({}, o, { from: r.clip, t0: r.t, u: 1 - R.w, h0: r.hands }); else q = Object.assign({}, o, r, { from: o.clip, t0: o.t, u: R.w, h0: o.hands, hands: r.hands });
      q.nod = [a[0] * e + b[0] * (1 - e)]; if (R.eye) q.wink = 1; return q;
    },
    gaze(R) { return R && R.K && R.w > 0 ? [R.K.gaze > 0 ? 1 : -1, sm(R.w)] : null },
    show(R, x, y, W, H) { cur = R.text && !R.stuck && R.w > .35 && !R.out ? { R, x, y, W, H, n: 0 } : cur && cur.R === R ? null : cur },
    only: '', get now() { return [...on.values()].map(R => [R.kind, +R.w.toFixed(2), R.text, R.x, R.z]) }, KIND, SAY
  };
  G.RRNear = RRNear;
  /* ---------- the words ---------- */
  let cur = null; if (typeof document === 'undefined') return;
  const box = document.createElement('p'); box.id = 'nearsay'; box.setAttribute('aria-hidden', 'true');
  const css = document.createElement('style'); css.textContent = `#nearsay{position:fixed;left:0;top:0;margin:0;max-width:min(230px,56vw);padding:7px 12px 8px;border-radius:14px;background:#0b0b0de0;color:#f3eee5;font-size:15px;line-height:1.3;pointer-events:none;opacity:0;transition:opacity .5s;z-index:4;box-shadow:0 0 0 1px #ffffff1f}#nearsay.on{opacity:1}#nearsay.shout{font-weight:700;letter-spacing:.02em}body:not(.lv3) #nearsay{display:none}`;
  const up = () => { document.head.append(css); document.body.append(box); loop() };
  const clash = (x, y, w, h) => { for (const q of ['#player:not([hidden])', '#ad:not([hidden])', '#place:not([hidden])', '#hello', '#info:not([hidden])', '#sheet:not([hidden])', 'footer', 'header', '#line', '#tools', '#lv', '#hint.on', '#rrvisb.on', '#sleeve']) { const e = document.querySelector(q); if (!e) continue; const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || s.opacity === '0') continue; const b = e.getBoundingClientRect(); if (b.width && x < b.right + 6 && x + w > b.left - 6 && y < b.bottom + 6 && y + h > b.top - 6) return true } return false };
  let last = null, seat = 0; function loop() {
    requestAnimationFrame(loop); const C = cur && cur.n++ < 12 ? cur : null; if (!C) { if (last) { box.classList.remove('on'); last = null } return }
    if (last !== C.R) { box.textContent = C.R.text; box.classList.toggle('shout', C.R.kind === 'shout'); last = C.R; seat = -1; const ID = G.RRIdent, L = G.RRLook; if (ID && ID.who && C.R.K.voice && !(G.RRFx && !G.RRFx.on)) try { ID.who(C.R.st, C.R.K.voice, Math.max(-1, Math.min(1, C.x / C.W * 2 - 1))) } catch (e) { } }
    if (C.y > C.H * .8 || C.x < 0 || C.x > C.W) { box.classList.remove('on'); return }   /* a head that is out of the picture says nothing */
    const w = box.offsetWidth, h = box.offsetHeight, H = C.H, y0 = Math.max(8, C.y - h - 8), P = [[C.x - w / 2, y0], [C.x + 46, y0 + 26], [C.x - w - 46, y0 + 26], [C.x + 60, y0 + 90], [C.x - w - 60, y0 + 90]], ok = i => { const [x, y] = P[i]; return x > 6 && x + w < C.W - 6 && y + h < H && !clash(x, y, w, h) };
    if (seat < 0 || !ok(seat)) seat = P.findIndex((_, i) => ok(i)); if (seat < 0) { box.classList.remove('on'); return } box.style.transform = `translate(${P[seat][0].toFixed(1)}px,${P[seat][1].toFixed(1)}px)`; box.classList.add('on');
  }
  document.body ? up() : addEventListener('DOMContentLoaded', up);
})(typeof window !== 'undefined' ? window : this);
