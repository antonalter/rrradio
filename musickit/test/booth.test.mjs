/* The listening booth's matcher (booth/booth.js), run in a bare page stand-in. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const window = {};
const ctx = { window, navigator: { languages: ['ru-IL'], language: 'ru-IL' }, location: { hash: '' }, history: {}, URL, URLSearchParams, console, setTimeout, clearTimeout,
  localStorage: { getItem: () => null, setItem() { } }, Audio: function () { this.addEventListener = () => { } },
  document: { querySelector: () => null, createElement: () => ({}) }, fetch: () => new Promise(() => { }) };
vm.runInNewContext(readFileSync(new URL('../../booth/booth.js', import.meta.url), 'utf8'), ctx);
const B = window.RRBooth;
const s = (artistName, trackName, sec, extra = {}) => ({ artistName, trackName, trackTimeMillis: sec * 1000, previewUrl: 'p', trackViewUrl: 'v', ...extra });

test('booth: artist and title agree, a preview is there, closest length wins', () => {
  const t = { a: 'Jeff Mills', t: 'Twenty-Five Light Years Away', d: 309 };
  const full = s('Jeff Mills', 'Twenty-Five Light Years Away', 310), edit = s('Jeff Mills', 'Twenty-Five Light Years Away (Edit)', 200);
  assert.equal(B.pick([s('Somebody', 'Twenty-Five Light Years Away', 309), edit, full], t), full);
  assert.equal(B.pick([s('Jeff Mills', 'Twenty-Five Light Years Away', 309, { previewUrl: '' })], t), null);
  assert.equal(B.pick([s('Jeff Mills', 'The Bells', 309)], t), null);
  assert.equal(B.pick(undefined, t), null);
});
