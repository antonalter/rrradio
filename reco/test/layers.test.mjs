import test from 'node:test';
import assert from 'node:assert/strict';
import { mapStore } from '../sources.js';
import { dataLayers, neighbours, parity, regionOf } from '../layers/index.js';
import { keepRelease, lore, credit, SIX_HOURS } from '../layers/discogs.js';
import { closeness } from '../layers/neighbours.js';

const A = '11111111-2222-3333-4444-555555555555', R = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee', REL = 'rrrrrrrr-rrrr-rrrr-rrrr-rrrrrrrrrrrr';
const RELEASE = { id: 42, master_id: 7, title: 'Sky', year: 2025, country: 'UK', notes: 'Pressed on clear vinyl.',
  labels: [{ id: 3, name: 'Modern Love', catno: 'LOVE 123', resource_url: 'x' }], formats: [{ name: 'Vinyl', qty: '2', descriptions: ['LP', 'Album'] }],
  artists: [{ id: 9, name: 'Andy Stott' }], extraartists: [{ id: 5, name: 'Matt Colton', role: 'Mastered By' }, { id: 6, name: 'Andy Stott', role: 'Producer' }],
  tracklist: [{ position: 'A1', title: 'Intro', duration: '3:10' }], identifiers: [{ type: 'Barcode', value: '123' }],
  images: [{ uri: 'https://i.discogs.com/x.jpg' }], community: { have: 900, want: 1200, rating: { average: 4.5 } }, lowest_price: 30, num_for_sale: 12, genres: ['Electronic'], styles: ['Ambient'] };
function fakeFetch() {
  const calls = [];
  const f = async (url, init) => {
    calls.push({ url, init });
    if (url.includes('musicbrainz.org/ws/2/artist/')) return { name: 'Andy Stott', type: 'Person', country: 'GB', area: { name: 'United Kingdom' }, 'begin-area': { name: 'Manchester' }, 'life-span': { begin: '1981' },
      relations: [{ url: { resource: 'https://www.discogs.com/artist/9-Andy-Stott' } }, { url: { resource: 'https://www.wikidata.org/wiki/Q123' } }] };
    if (url.includes('musicbrainz.org/ws/2/recording/')) return { title: 'Intro', 'artist-credit': [{ name: 'Andy Stott', artist: { id: A } }], releases: [{ id: REL, date: '2025-04-01' }], isrcs: ['GB123'] };
    if (url.includes('musicbrainz.org/ws/2/release/')) return { 'label-info': [{ label: { name: 'Modern Love' } }], relations: [{ url: { resource: 'https://www.discogs.com/release/42-Andy-Stott-Sky' } }] };
    if (url.includes('query.wikidata.org')) return { results: { bindings: [{ a: { value: 'http://www.wikidata.org/entity/Q123' }, originLabel: { value: 'Manchester' }, genreLabel: { value: 'dub techno' }, labelLabel: { value: 'Modern Love' }, countryLabel: { value: 'United Kingdom' } }] } };
    if (url.includes('api.discogs.com/releases/42')) return RELEASE;
    throw 404;
  };
  f.calls = calls; return f;
}

test('Discogs: only CC0 fields survive', () => {
  const r = keepRelease(RELEASE), s = JSON.stringify(r);
  for (const bad of ['images', 'community', 'lowest_price', 'num_for_sale', 'genres', 'styles', 'i.discogs.com', 'resource_url', 'rating']) assert.ok(!s.includes(bad), bad);
  assert.equal(r.labels[0].catno, 'LOVE 123'); assert.equal(r.credits.length, 2); assert.equal(r.formats[0].name, 'Vinyl');
});

test('Discogs: every lore line carries the credit link without nofollow', () => {
  const L = lore(keepRelease(RELEASE));
  assert.ok(L.length >= 3);
  for (const l of L) { assert.equal(l.text, 'Data provided by Discogs.'); assert.equal(l.href, 'https://www.discogs.com/release/42'); assert.ok(!/nofollow/.test(l.rel)); }
  assert.match(L[0].ru, /2025.*Modern Love \(LOVE 123\)/);
  assert.ok(L.some(l => /Мастеринг: Matt Colton/.test(l.ru)));
  assert.equal(credit('artist', 9).href, 'https://www.discogs.com/artist/9');
});

test('Discogs answers are kept six hours at most', async () => {
  const f = fakeFetch(), short = mapStore();
  const L = dataLayers({ fetchJson: f, store: mapStore(), shortStore: short, env: { DISCOGS_TOKEN: 't0k' } });
  await L.discogs.release(42); await L.discogs.release(42);
  assert.equal(f.calls.filter(c => c.url.includes('discogs')).length, 1, 'second read from cache');
  const hit = short.get('dg:r:42'); hit.t = Date.now() - (SIX_HOURS + 60) * 1000; short.put('dg:r:42', hit);
  await L.discogs.release(42);
  assert.equal(f.calls.filter(c => c.url.includes('discogs')).length, 2, 'older than six hours is fetched again');
  assert.equal(f.calls.find(c => c.url.includes('discogs')).init.headers.authorization, 'Discogs token=t0k');
});

test('artist and record join MusicBrainz, Wikidata and Discogs', async () => {
  const L = dataLayers({ fetchJson: fakeFetch(), store: mapStore() });
  const a = await L.artist(A);
  assert.equal(a.city, 'Manchester'); assert.equal(a.country, 'GB'); assert.equal(a.discogs, 9); assert.equal(a.wikidata, 'Q123');
  assert.deepEqual(a.scenes, ['dub techno']); assert.ok(a.sources.wikidata && a.sources.discogs);
  const r = await L.record(R);
  assert.equal(r.discogs, 42); assert.equal(r.year, 2025); assert.ok(r.labels.includes('Modern Love')); assert.ok(r.credits.includes('Matt Colton'));
  assert.ok(r.lore.length && r.discogsNotice.includes('not affiliated'));
});

test('a failing source never breaks the answer', async () => {
  const L = dataLayers({ fetchJson: async u => { if (u.includes('wikidata')) throw 503; return fakeFetch()(u); }, store: mapStore() });
  const a = await L.artist(A); assert.equal(a.city, 'Manchester'); assert.deepEqual(a.scenes, []);
});

test('closeness says why', () => {
  const a = { artist: 'Andy Stott', year: 2025, labels: ['Modern Love'], credits: ['Matt Colton'], tags: ['dub techno', 'ambient'], city: 'Manchester', sim: { 'Demdike Stare': .8 } };
  const b = { artist: 'Demdike Stare', year: 2024, labels: ['Modern Love'], credits: ['Matt Colton'], tags: ['ambient'], city: 'Manchester' };
  const c = closeness(a, b), k = c.why.map(w => w.k);
  for (const x of ['sim', 'credit', 'label', 'tag', 'city', 'era']) assert.ok(k.includes(x), x);
  const N = neighbours(a, [b, { artist: 'Andy Stott', labels: ['Modern Love'] }, { artist: 'Nobody' }]);
  assert.equal(N.length, 1); assert.equal(N[0].c.artist, 'Demdike Stare');
});

test('parity gives every region its turn', () => {
  const items = ['GB', 'GB', 'GB', 'RU', 'UA', 'TH', 'NG', 'BR', 'US', 'JP', 'IN', 'SE', 'EG', 'XX'].map((c, i) => ({ i, country: c }));
  const out = parity(items);
  assert.equal(out.length, 13, 'unknown country left out');
  const first = out.slice(0, 10).map(x => regionOf(x.country));
  assert.equal(new Set(first).size, 10, 'ten regions before any repeats');
  assert.equal(regionOf('ua'), 'east'); assert.equal(regionOf('TH'), 'southeast');
});
