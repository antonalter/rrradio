/* The Apple Music matcher inside game/players.js and app/players.js, run in a bare page stand-in. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const load = file => {
  const store = new Map(), window = {};
  const ctx = { window, navigator: { userAgent: 'node', platform: 'node', maxTouchPoints: 0 }, document: { querySelector: () => null, addEventListener() { } },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) }, console, setTimeout, clearTimeout, setInterval, AbortSignal, URLSearchParams, fetch: async () => ({ ok: false }) };
  vm.runInNewContext(readFileSync(new URL('../../' + file, import.meta.url), 'utf8'), ctx);
  return window.RRPlay;
};
const song = (id, artistName, name, sec) => ({ id, attributes: { artistName, name, durationInMillis: sec * 1000 } });

for (const file of ['game/players.js', 'app/players.js']) {
  const P = load(file), M = P.match;
  test(file + ': Apple stays off until it is switched on', () => assert.equal(JSON.stringify(P.services()), '["yt"]'));
  test(file + ': by name, artist and title must agree, closest length wins', () => {
    const t = { a: 'Josh Wink, Lil Louis', t: 'Higher State of Consciousness', d: 446 };
    const list = [song('cover', 'DJ Someone', 'Higher State of Consciousness', 446), song('edit', 'Josh Wink', 'Higher State of Consciousness (Radio Edit)', 210),
      song('full', 'Josh Wink', 'Higher State of Consciousness', 447), song('other', 'Josh Wink', 'Don\'t Laugh', 446)];
    assert.equal(M.pick(list, t, false), 'full');
    assert.equal(M.pick([song('x', 'Josh Wink', 'Something Else', 446)], t, false), null);
    assert.equal(M.pick([], t, false), null);
  });
  test(file + ': by ISRC, the same artist first, else the same title, else none', () => {
    const t = { a: 'Oscar Mulero', t: 'Footprints Behind Fear' };
    assert.equal(M.pick([song('comp', 'Various Artists', 'Footprints Behind Fear', 188), song('own', 'Oscar Mulero', 'Footprints Behind Fear', 188)], t, true), 'own');
    assert.equal(M.pick([song('comp', 'Various Artists', 'Footprints Behind Fear', 188)], t, true), 'comp');
    assert.equal(M.pick([song('wrong', 'Various Artists', 'Another Track', 188)], t, true), null);
  });
}
