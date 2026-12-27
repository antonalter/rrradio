import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { signToken, isrcFor } from '../worker.js';

const b64uDec = s => Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
async function newKey() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const der = Buffer.from(await crypto.subtle.exportKey('pkcs8', k.privateKey)).toString('base64');
  return { pem: `-----BEGIN PRIVATE KEY-----\n${der.match(/.{1,64}/g).join('\n')}\n-----END PRIVATE KEY-----`, pub: k.publicKey };
}

test('token: ES256, kid, iss, origin, at most six months, signature checks out', async () => {
  const { pem, pub } = await newKey();
  const { token, exp } = await signToken({ teamId: 'TEAM123456', keyId: 'KEY1234567', pem, origins: ['https://antonalter.github.io'], days: 400, now: 1000 });
  const [h, b, s] = token.split('.');
  assert.deepEqual(JSON.parse(b64uDec(h)), { alg: 'ES256', kid: 'KEY1234567' });
  const c = JSON.parse(b64uDec(b));
  assert.equal(c.iss, 'TEAM123456'); assert.equal(c.iat, 1000); assert.equal(c.exp, 1000 + 180 * 86400); assert.equal(exp, c.exp);
  assert.deepEqual(c.origin, ['https://antonalter.github.io']);
  assert.ok(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, b64uDec(s), new TextEncoder().encode(h + '.' + b)));
});

test('token: a key pasted on one line with \\n still works', async () => {
  const { pem } = await newKey();
  const one = pem.replace(/\n/g, '\\n');
  assert.ok((await signToken({ teamId: 'T', keyId: 'K', pem: one })).token.split('.').length === 3);
});

test('isrc: from the search answer, closest length first', async () => {
  const seen = [];
  const out = await isrcFor({ a: 'Josh Wink', t: 'Higher State of Consciousness', d: 446 }, async u => {
    seen.push(u);
    return { recordings: [
      { id: 'r-radio', score: 100, title: 'Higher State of Consciousness (radio edit)', length: 210000, 'artist-credit': [{ name: 'Josh Wink' }], isrcs: ['RADIO'] },
      { id: 'r-full', score: 100, title: 'Higher State of Consciousness', length: 447000, 'artist-credit': [{ name: 'Josh Wink' }], isrcs: ['USFULL'] },
      { id: 'r-cover', score: 95, title: 'Higher State of Consciousness', length: 446000, 'artist-credit': [{ name: 'Someone Else' }], isrcs: ['COVER'] }
    ] };
  });
  assert.deepEqual(out, { isrc: 'USFULL', mbid: 'r-full' });
  assert.equal(seen.length, 1);
  assert.match(decodeURIComponent(seen[0]), /artist:"Josh Wink" AND recording:"Higher State of Consciousness"/);
});

test('isrc: looks the best hit up when the search answer has none; none at all is an answer too', async () => {
  const out = await isrcFor({ a: 'Oscar Mulero', t: 'Footprints Behind Fear' }, async u =>
    u.includes('/recording/r1') ? { isrcs: ['ES1234'] } : { recordings: [{ id: 'r1', score: 100, title: 'Footprints Behind Fear', 'artist-credit': [{ name: 'Oscar Mulero' }] }] });
  assert.deepEqual(out, { isrc: 'ES1234', mbid: 'r1' });
  assert.deepEqual(await isrcFor({ a: 'Nobody', t: 'Nothing' }, async () => ({ recordings: [] })), { isrc: null, mbid: null });
});

test('worker: origins, token, isrc, not set up', async () => {
  const { pem } = await newKey();
  const env = { ORIGINS: 'https://antonalter.github.io', MUSICKIT_TEAM_ID: 'T', MUSICKIT_KEY_ID: 'K', MUSICKIT_PRIVATE_KEY: pem, CONTACT: 'test' };
  const call = (path, origin = 'https://antonalter.github.io', e = env) => worker.fetch(new Request('https://w' + path, { headers: origin ? { origin } : {} }), e);
  assert.equal((await call('/api/musickit-token', undefined, { ORIGINS: env.ORIGINS })).status, 503);   /* before any token is held */
  const ok = await call('/api/musickit-token');
  assert.equal(ok.status, 200); assert.equal(ok.headers.get('access-control-allow-origin'), 'https://antonalter.github.io');
  assert.equal((await ok.json()).token.split('.').length, 3);
  assert.equal((await call('/api/musickit-token', 'https://evil.example')).status, 403);
  const uas = [];
  globalThis.fetch = async (u, init) => { uas.push(init.headers['user-agent']); return { ok: true, json: async () => ({ recordings: [{ id: 'r9', score: 100, title: 'Labyrinth', 'artist-credit': [{ name: 'Planetary Assault Systems' }], isrcs: ['GB9'] }] }) } };
  const r = await call('/api/isrc?a=Planetary%20Assault%20Systems&t=Labyrinth&d=332');
  assert.deepEqual(await r.json(), { isrc: 'GB9', mbid: 'r9' });
  assert.match(uas[0], /^rrradio-musickit\/0\.1 \( test \)$/);
  assert.equal((await call('/nope')).status, 404);
});
