/* tailor — cuts the bodies and clothes of new people beside the page (a worker), so that the picture never waits for them. v25
   The same rrmime.js runs here as in the page; only the points come back. If this file cannot be started, the page cuts by itself. */
'use strict';
const v = self.location.search; importScripts('rrcast.js' + v, 'rrmime.js' + v, 'rrfolk.js' + v);
let out = null; const kept = {}, gl = { ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, createBuffer: () => ({}), bindBuffer: (t, b) => { kept[t] = b }, bufferData: (t, d) => { kept[t].d = d.buffer || d } };
self.onmessage = e => {
  const { key, id, rest, k } = e.data; try {
    const me = Object.create(self.RRCast.prototype); me.gl = gl; me.flat1 = () => null; const L = self.RRFolk.look(id); out = me.mime(id, L, { rest }, k).map(q => ({ m: q.m, v: q.vb.d, i: q.ib.d, n: q.n_i })); self.postMessage({ key, out }, out.flatMap(q => [q.v, q.i]));
  } catch (er) { self.postMessage({ key, no: String(er && er.message || er) }) }
};
