/* pulse — what the places move to. A page cannot hear YouTube's player, so the sound is drawn from what is known about the record:
   tempo, energy and how much it wants to be danced to (measured figures of AcousticBrainz, CC0, where there are any) and the time the player
   shows. The beat has the right speed; it is not laid on the very drum stroke.
     RRPulse.track({ bpm, e, dn }); RRPulse.step(dt, seconds, playing, speed)   → spec (32), bass, breath, wind, flow, front, ring, swell */
(function (G) {
  'use strict';
  const S = Math.sin, TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const P = { bpm: 90, e: .4, dn: .4, on: 0, spec: new Float32Array(32), bass: 0, breath: 0, wind: 0, flow: 0, front: 0, ring: 0, swell: 0, kick: 0, gust: 0 }, noise = (x, k) => S(x * 1.7 + k * 2.1) * S(x * .61 + k * 5.3) * .5 + .5;
  P.track = t => { let b = t.bpm || 90; while (b > 150) b /= 2; while (b < 55) b *= 2; P.goal = [b, t.e == null ? .4 : t.e, t.dn == null ? .4 : t.dn] };
  P.step = (dt, sec, playing, speed) => {
    const g = P.goal || [90, .4, .4]; P.bpm = g[0]; P.e = mix(P.e, g[1], dt); P.dn = mix(P.dn, g[2], dt); P.on = mix(P.on, playing ? 1 : 0, 1 - Math.exp(-dt * 2));
    const beat = sec * P.bpm / 60, ph = beat - Math.floor(beat), half = (beat * 2) % 1, bar = beat / 4, on = P.on, E = .35 + .65 * P.e, D = .3 + .7 * P.dn, phrase = .72 + .28 * S(bar / 8 * TAU - 1.2);
    P.kick = Math.exp(-ph * 5.5) * E * D * on; const hat = Math.exp(-half * 9) * E * on;
    for (let i = 0; i < 32; i++) { const u = i / 31, low = Math.exp(-u * 7) * (.25 + .85 * P.kick / Math.max(.01, D)), body = .5 * noise(beat * .5 + i * .21, i * .37) * Math.exp(-Math.pow((u - .35) / .3, 2)), top = hat * .5 * noise(beat * 2, i) * cl(u * 1.6 - .4), v = cl((low + body * (.5 + .5 * E) + top) * phrase * E * 1.15) * on; P.spec[i] += (v - P.spec[i]) * (1 - Math.exp(-dt * (v > P.spec[i] ? 26 : 7))) }
    P.bass = mix(P.bass, P.kick, 1 - Math.exp(-dt * 22)); P.gust = noise(sec * .13, 3) * noise(sec * .31, 8);
    P.breath = on * (.35 + .4 * S(bar / 2 * TAU) * .5 + .55 * P.bass) * E; P.wind = on * E * (.4 + 1.3 * P.gust) + (speed || 0) * .8; P.flow += dt * (.35 + on * P.bpm / 100 * (.5 + .8 * E) + (speed || 0) * 1.5);
    P.front = ph * 30 + 1; P.ring = .55 * E * D * on * (1 - ph) + .04; P.swell = on * .28 * E * phrase;
  };
  G.RRPulse = P;
})(window);
