import test from 'node:test';
import assert from 'node:assert/strict';
import { next, learn, summary, sceneOf, targets, nm } from '../core.js';
import { onboard, fromPaste, fromPicks } from '../onboard.js';
import { brainzSource, mapStore } from '../sources.js';
import { fakeSource, seeded } from './fake.js';

test('paste parser reads common list shapes', () => {
  const r = fromPaste(`1. Broadcast - Pendulum (3:21)
Stereolab — French Disko
Come On Let's Go by Broadcast
Grouper
Fennesz feat. Someone - Endless Summer
https://open.spotify.com/playlist/xyz`);
  const names = r.artists.map(a => a.name);
  assert.deepEqual(names.slice(0, 1), ['Broadcast']);
  assert.ok(names.includes('Stereolab') && names.includes('Grouper') && names.includes('Fennesz'));
  assert.ok(!names.some(n => n.startsWith('http')));
  assert.equal(r.artists[0].w, 2); /* Broadcast appears twice */
});

test('paste parser reads an Exportify CSV', () => {
  const r = fromPaste(`"Track URI","Track Name","Artist Name(s)","Album Name"
"spotify:track:1","Pendulum","Broadcast","Haha Sound"
"spotify:track:2","Cybele's Reverie","Stereolab,Laetitia Sadier","Emperor Tomato Ketchup"`);
  assert.deepEqual(r.artists.map(a => a.name).sort(), ['Broadcast', 'Laetitia Sadier', 'Stereolab']);
});

test('sceneOf weights early tags more', () => {
  assert.equal(sceneOf(['dub techno', 'ambient']), 'techno');
  assert.equal(sceneOf(['dub techno', 'dub', 'reggae']), 'dub'); /* two dub tags beat one early techno tag */
  assert.equal(sceneOf(['krautrock']), 'kraut');
});

test('onboarding from picks gives a first queue with new artists near the seeds', async () => {
  const p = onboard([fromPicks({ artists: ['Broadcast', 'Stereolab'], scenes: ['indie'] })], { layer: 2 });
  const { tracks } = await next(p, fakeSource(), { n: 5, rng: seeded(7) });
  assert.ok(tracks.length >= 3, 'got ' + tracks.length);
  assert.ok(tracks.filter(t => t.isNew).length >= 2);
  for (const t of tracks) {
    assert.equal(t.isNew, !['broadcast', 'stereolab'].includes(nm(t.artist)));
    assert.ok(t.title && t.why);
  }
  assert.equal(new Set(tracks.map(t => t.artist)).size, tracks.length, 'no repeated artist in one queue');
});

test('the novelty dial sets the share of new artists', async () => {
  const known = ['Broadcast', 'Stereolab', 'Pram', 'Grouper', 'The Focus Group', 'Cluster', 'Basic Channel', 'Tim Hecker'];
  const share = {};
  for (const layer of [0, 1, 3]) {
    let n = 0, fresh = 0; const rng = seeded(5);
    for (let s = 0; s < 10; s++) {
      const p = onboard([{ artists: known.map(name => ({ name, w: 1 })), known }], { layer, tier: 'paid' });
      for (let r = 0; r < 4; r++) {
        const { tracks } = await next(p, fakeSource(), { n: 4, rng });
        tracks.forEach(t => { n++; if (t.isNew) fresh++; assert.equal(t.isNew, !known.includes(t.artist)); learn(p, t, 'part'); });
        p.recent = p.recent.slice(-4); /* tiny fake graph */
      }
    }
    share[layer] = fresh / n;
  }
  assert.ok(share[0] < 0.3, 'Core mostly familiar: ' + share[0]);
  assert.ok(Math.abs(share[1] - 0.38) < 0.1, 'Orbit near 38% new: ' + share[1]);
  assert.ok(share[3] > 0.7, 'Void mostly new: ' + share[3]);
});

test('likes pull the scene up, bans remove the artist', async () => {
  const p = onboard([fromPicks({ artists: ['Broadcast'] })]);
  const before = targets(p).kraut;
  for (let i = 0; i < 4; i++) learn(p, { artist: 'Neu!', scene: 'kraut', tags: ['krautrock'] }, 'like');
  assert.ok(targets(p).kraut > before * 1.5, 'kraut share rises');
  assert.ok(p.seeds['Neu!'] > 0 && p.tags.krautrock > 0);
  learn(p, { artist: 'Neu!', scene: 'kraut', tags: ['krautrock'] }, 'ban');
  assert.ok(p.ban.includes('neu!') && !p.seeds['Neu!']);
  for (let s = 1; s < 5; s++) { const { tracks } = await next(p, fakeSource(), { n: 5, rng: seeded(s) }); assert.ok(!tracks.some(t => t.artist === 'Neu!')); }
});

test('fast skips push a scene down', () => {
  const p = onboard([fromPicks({ scenes: ['techno', 'ambient'] })]);
  const before = targets(p).techno;
  for (let i = 0; i < 5; i++) learn(p, { artist: 'X' + i, scene: 'techno', tags: ['dub techno'] }, 'fast');
  assert.ok(targets(p).techno < before / 2);
});

test('free tier is capped at Drift and short explanations', async () => {
  const p = onboard([fromPicks({ artists: ['Broadcast'] })], { tier: 'free', layer: 3 });
  await next(p, fakeSource(), { n: 3, rng: seeded(3) });
  assert.equal(p.layer, 2);
  const q = onboard([fromPicks({ artists: ['Broadcast'] })], { tier: 'paid', layer: 3 });
  await next(q, fakeSource(), { n: 3, rng: seeded(3) });
  assert.equal(q.layer, 3);
});

test('profile is plain JSON and survives a round trip', async () => {
  const p = onboard([fromPicks({ artists: ['Broadcast'], scenes: ['kraut'] })]);
  await next(p, fakeSource(), { n: 3, rng: seeded(2) });
  const q = JSON.parse(JSON.stringify(p));
  const { tracks } = await next(q, fakeSource(), { n: 3, rng: seeded(2) });
  assert.ok(Array.isArray(tracks));
  assert.ok(summary(q).scenes.length === 5);
});

test('brainz source parses ListenBrainz/MusicBrainz shapes and caches', async () => {
  const urls = [];
  const fetchJson = async u => {
    urls.push(u);
    if (u.includes('musicbrainz.org/ws/2/artist')) return { artists: [{ id: 'mb-broadcast', name: 'Broadcast', score: 100 }] };
    if (u.includes('similar-artists')) return [{ name: 'Stereolab', artist_mbid: 'mb-stereolab', score: 150 }, { name: 'Broadcast', artist_mbid: 'mb-broadcast' }];
    if (u.includes('metadata/artist')) return [{ tag: { artist: [{ tag: 'Dream Pop', count: 5 }, { tag: 'electronic', count: 9 }] } }];
    if (u.includes('lb-radio/artist')) return { 'mb-broadcast': [{ recording_mbid: 'r1', total_listen_count: 10 }, { recording_mbid: 'r2', total_listen_count: 50 }] };
    if (u.includes('metadata/recording')) return { r1: { recording: { name: 'Pendulum' } }, r2: { recording: { name: 'Come On Let\'s Go (Remastered)' } } };
    return null;
  };
  const s = brainzSource({ fetchJson, store: mapStore(), lbGap: 0, mbGap: 0 });
  const sim = await s.similar('Broadcast');
  assert.deepEqual(sim.map(x => x.name), ['Stereolab']);
  assert.equal(sim[0].match, 0.75);
  assert.deepEqual(await s.artistTags('Broadcast'), ['electronic', 'dream pop']);
  assert.deepEqual(await s.topTracks('Broadcast'), ["Come On Let's Go (Remastered)", 'Pendulum']);
  const n = urls.length; await s.similar('broadcast'); assert.equal(urls.length, n, 'second call is cached');
});

test('simulated listener: the radio tunes itself toward what they keep', async () => {
  const p = onboard([fromPicks({ artists: ['Broadcast', 'Basic Channel'], scenes: ['techno', 'kraut', 'ambient'] })], { layer: 1 });
  const src = fakeSource(), rng = seeded(11), count = run => run.filter(t => t.scene === 'kraut').length;
  const served = [];
  for (let round = 0; round < 12; round++) {
    const { tracks } = await next(p, src, { n: 5, rng });
    for (const t of tracks) { served.push(t); learn(p, t, t.scene === 'kraut' ? 'like' : t.scene === 'techno' ? 'fast' : 'part'); }
    p.recent = p.recent.slice(-6); /* the tiny fake graph runs out of artists otherwise */
  }
  const first = served.slice(0, 15), last = served.slice(-15);
  assert.ok(count(last) > count(first), `kraut ${count(first)} -> ${count(last)}`);
  assert.ok(last.filter(t => t.scene === 'techno').length <= first.filter(t => t.scene === 'techno').length);
});

test('brainz source retries busy answers, does not cache failures, reuses MBIDs from similar', async () => {
  let mbCalls = 0, busy = 1, down = true;
  const fetchJson = async u => {
    if (u.includes('musicbrainz.org/ws/2/artist')) { mbCalls++; if (busy-- > 0) throw 503; return { artists: [{ id: 'mb-a', name: 'A', score: 100 }] }; }
    if (u.includes('similar-artists')) return u.includes('mb-a') ? [{ name: 'B', artist_mbid: 'mb-b', score: 100 }] : [];
    if (u.includes('metadata/artist')) { if (down) throw 500; return [{ tag: { artist: [{ tag: 'techno', count: 1 }] } }]; }
    return null;
  };
  const s = brainzSource({ fetchJson, store: mapStore(), lbGap: 0, mbGap: 0, backoff: [1, 1] });
  assert.deepEqual((await s.similar('A')).map(x => x.name), ['B'], 'a 503 is retried');
  assert.equal(mbCalls, 2);
  assert.deepEqual(await s.artistTags('A'), [], 'a hard failure gives an empty answer');
  down = false;
  assert.deepEqual(await s.artistTags('A'), ['techno'], 'and is not cached');
  await s.similar('B');
  assert.equal(mbCalls, 2, 'B was resolved from the similar answer, no MusicBrainz search');
});

test('tag artists come from recording metadata, as the live API returns recordings only', async () => {
  const fetchJson = async u => {
    if (u.includes('lb-radio/tags')) return [{ recording_mbid: 'r1', tag_count: 3 }, { recording_mbid: 'r2' }, { recording_mbid: 'r3' }];
    if (u.includes('metadata/recording')) return { r1: { artist: { name: 'X', artists: [{ artist_mbid: 'mb-x' }] } }, r2: { artist: { name: 'Y', artists: [] } }, r3: { artist: { name: 'X', artists: [{ artist_mbid: 'mb-x' }] } } };
    if (u.includes('similar-artists')) return u.includes('mb-x') ? [{ name: 'Z', artist_mbid: 'mb-z' }] : [];
    throw 404;
  };
  const s = brainzSource({ fetchJson, store: mapStore(), lbGap: 0, mbGap: 0 });
  assert.deepEqual((await s.tagArtists('coldwave', 1)).map(a => a.name), ['X', 'Y']);
  assert.deepEqual((await s.similar('X')).map(a => a.name), ['Z'], 'X was resolved from tag metadata, no MusicBrainz search');
});
