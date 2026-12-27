import test from 'node:test';
import assert from 'node:assert/strict';
import { openSource } from '../open.js';
import { next } from '../core.js';
import { onboard, fromPicks } from '../onboard.js';
import worker from '../worker.js';

const G = { v: 1, built: 'test', artists: {
  'andy stott': { name: 'Andy Stott', mbid: 'a1', country: 'GB', city: 'Manchester', since: '2005', labels: ['Modern Love'], credits: ['Matt Colton'], members: [], styles: ['Dub Techno', 'Ambient'], tracks: ['Numb', 'Violence', 'Sleepless'] },
  'demdike stare': { name: 'Demdike Stare', mbid: 'a2', country: 'GB', city: 'Manchester', since: '2009', labels: ['Modern Love'], credits: ['Matt Colton'], members: ['Miles Whittaker'], styles: ['Dub Techno', 'Experimental'], tracks: ['Kommune'] },
  'grouper': { name: 'Grouper', mbid: 'a3', country: 'US', city: 'Portland', since: '2005', labels: ['Kranky'], credits: [], members: [], styles: ['Ambient', 'Drone'], tracks: ['Heavy Water'] },
} };

test('open source: neighbours from our own file, with reasons, no network', async () => {
  globalThis.fetch = () => { throw new Error('no network in open mode'); };
  const s = openSource(G);
  const sim = await s.similar('Andy Stott');
  assert.equal(sim[0].name, 'Demdike Stare');
  assert.ok(sim[0].why.some(w => w.k === 'label'));
  assert.deepEqual(await s.artistTags('andy stott'), ['dub techno', 'ambient']);
  assert.equal((await s.topTracks('Andy Stott'))[0], 'Numb');
  assert.ok((await s.tagArtists('ambient')).some(x => x.name === 'Grouper'));
  assert.equal((await s.id('Nobody')).m, null);
});

test('open source drives the recommender like the live one', async () => {
  const p = onboard([fromPicks({ artists: ['Andy Stott'] })], { layer: 1 });
  const r = await next(p, openSource(G), { n: 2, maxTries: 60 });
  assert.ok(Array.isArray(r.tracks));
  assert.ok(r.tracks.every(t => ['Andy Stott', 'Demdike Stare', 'Grouper'].includes(t.artist)), JSON.stringify(r.tracks));
});

test('worker in open mode calls no MetaBrainz API', async () => {
  const seen = [];
  globalThis.fetch = async url => { seen.push(String(url)); return { ok: false, status: 404, json: async () => null }; };
  const kv = () => { const m = new Map(); return { get: async (k, t) => (m.has(k) ? (t === 'json' ? JSON.parse(m.get(k)) : m.get(k)) : null), put: async (k, v) => { m.set(k, v); } }; };
  const env = { PROFILES: kv(), CACHE: kv(), CONTACT: 'test' };
  const res = await worker.fetch(new Request('https://x/v1/onboard', { method: 'POST', body: JSON.stringify({ picks: { artists: ['Broadcast'] } }) }), env);
  assert.equal(res.status, 200);
  assert.ok(!seen.some(u => /musicbrainz|listenbrainz/.test(u)), seen.join(' '));
  assert.equal((await (await worker.fetch(new Request('https://x/v1/record?discogs=x'), env)).json()).error, 'discogs release id');
});
