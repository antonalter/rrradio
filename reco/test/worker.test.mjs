import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker.js';

const kv = () => { const m = new Map(); return { get: async (k, t) => (m.has(k) ? (t === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => { m.set(k, v); } }; };

test('worker: onboard, next, feedback, profile', async () => {
  const seen = [];
  globalThis.fetch = async (url, init) => {
    seen.push({ url: String(url), ua: init?.headers?.['user-agent'] });
    const u = String(url);
    const body = u.includes('musicbrainz.org/ws/2/artist') ? { artists: [{ id: 'mb-' + (u.match(/artist%3A%22([^%]+)/)?.[1] || 'x'), name: decodeURIComponent(u.match(/artist%3A%22(.+?)%22/)?.[1] || '').replace(/\+/g, ' '), score: 100 }] }
      : u.includes('similar-artists') ? [{ name: 'Stereolab', artist_mbid: 'mb-s', score: 100 }, { name: 'Pram', artist_mbid: 'mb-p', score: 90 }]
      : u.includes('metadata/artist') ? [{ tag: { artist: [{ tag: 'dream pop', count: 3 }] } }]
      : u.includes('lb-radio/artist') ? Object.fromEntries([[u.match(/artist\/([^?]+)/)[1], [{ recording_mbid: 'r1', total_listen_count: 1 }]]])
      : u.includes('metadata/recording') ? { r1: { recording: { name: 'A song' } } }
      : u.includes('lb-radio/tags') ? [{ artist_credit_name: 'Pram' }]
      : null;
    return { ok: body != null, status: body ? 200 : 404, json: async () => body };
  };
  const env = { PROFILES: kv(), CACHE: kv(), CONTACT: 'test', LIVE_BRAINZ: '1' };
  const call = async (path, body) => (await worker.fetch(new Request('https://x' + path, body ? { method: 'POST', body: JSON.stringify(body) } : {}), env)).json();
  const o = await call('/v1/onboard', { picks: { artists: ['Broadcast'] }, paste: 'Grouper - Heavy Water', layer: 1 });
  assert.match(o.pid, /^[a-f0-9]{32}$/);
  assert.deepEqual(o.summary.sources, ['picks', 'paste']);
  assert.equal(o.summary.tier, 'free');
  assert.ok(seen.every(s => s.ua?.startsWith('rrradio-reco/')), 'User-Agent on every call');
  const n = await call('/v1/next', { pid: o.pid, n: 3 });
  assert.ok(Array.isArray(n.tracks));
  const t = [...o.tracks, ...n.tracks][0];
  assert.ok(t, 'at least one track');
  const f = await call('/v1/feedback', { pid: o.pid, track: t, kind: 'like' });
  assert.ok(f.summary.topSeeds.includes(t.artist));
  const g = await call('/v1/profile?pid=' + o.pid);
  assert.equal(g.profile.plays.length, 1);
  assert.equal((await call('/v1/next', { pid: 'nope' })).error, 'no profile');
});
