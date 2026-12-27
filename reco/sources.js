/* Data sources for rrreco. All return plain arrays and never throw (empty on failure; failures are not cached).

   Default source: MusicBrainz + ListenBrainz, the same endpoints the extension
   switched to in 6.15.0. rrreco has no Last.fm code.
   MusicBrainz core data is CC0; ListenBrainz similar-artist data is MetaBrainz's.
   Commercial use: MetaBrainz asks commercial users to sign up as supporters (to confirm).

   `fetchJson(url)` is injected so the same code runs in the extension (through the
   service worker), in a Worker (with caching) and in tests (fixtures). */

const LB = 'https://api.listenbrainz.org/1/';
const LABS = 'https://labs.api.listenbrainz.org/';
const MB = 'https://musicbrainz.org/ws/2/';
const SIM_ALGO = 'session_based_days_7500_session_300_contribution_5_threshold_10_limit_100_filter_True_skip_30'; /* [rr] */
const n_ = s => (s || '').toLowerCase().trim();

/* Simple async memo + TTL cache. `store` is any {get(k), put(k, v)} (Map-like, KV, chrome.storage wrapper). */
export function memo(store, ttlDays = 14) {
  const pend = {};
  return (key, f) => pend[key] || (pend[key] = (async () => {
    const hit = await store.get(key);
    if (hit && Date.now() - hit.t < ttlDays * 864e5) return hit.v;
    const v = await f();
    if (v != null) await store.put(key, { v, t: Date.now() });
    return v;
  })().finally(() => { delete pend[key]; }));
}
export const mapStore = (m = new Map()) => ({ get: k => m.get(k), put: (k, v) => { m.set(k, v); } });

/* Spacing between requests. MusicBrainz asks for at most 1 request/s per client. */
export function throttle(ms) { let at = 0; return async () => { const n = Date.now(), w = Math.max(0, at - n); at = Math.max(n, at) + ms; if (w) await new Promise(r => setTimeout(r, w)); }; }

const sleep = ms => new Promise(r => setTimeout(r, ms));

export function brainzSource({ fetchJson, store = mapStore(), lbGap = 250, mbGap = 1100, retries = 2, backoff = [2500, 6000] } = {}) {
  const cache = memo(store), lbWait = throttle(lbGap), mbWait = throttle(mbGap);
  /* Live test 9 Dec: MusicBrainz answered 503 to many lookups even at 1.1 s spacing, and ListenBrainz
     answered 429 after ~100 calls. So: retry busy answers with backoff, and never cache a failure
     (a thrown error skips memo's store, so the next call tries again). */
  const BUSY = new Set([429, 502, 503, 504]);
  const req = async (u, wait) => {
    for (let i = 0; ; i++) {
      await wait();
      try { return await fetchJson(u); }
      catch (e) { if (!BUSY.has(e) || i >= retries) throw new Error('fetch failed ' + e); await sleep(backoff[i] ?? 8000); }
    }
  };
  const lb = u => req(u, lbWait);
  const mb = p => req(MB + p + (p.includes('?') ? '&' : '?') + 'fmt=json', mbWait);
  /* Similar-artist answers carry MBIDs: remember them so walking the graph needs no MusicBrainz search. */
  const keepId = (name, m) => { if (name && m) store.put('id:' + n_(name), { v: { m, n: name }, t: Date.now() }); };

  const id = a => cache('id:' + n_(a), async () => {
    const k = n_(a); if (!k) return null;
    const j = await mb('artist?query=' + encodeURIComponent('artist:"' + a.replace(/"/g, '') + '"') + '&limit=5');
    const xs = j?.artists || [];
    const h = xs.find(x => n_(x.name) === k) || xs.find(x => (x.aliases || []).some(z => n_(z.name) === k)) || xs.find(x => x.score >= 95);
    return h ? { m: h.id, n: h.name } : { m: null };
  });

  const similar = async a => (await cache('sim:' + n_(a), async () => {
    const r = await id(a); if (!r?.m) return [];
    const j = await lb(LABS + 'similar-artists/json?artist_mbids=' + r.m + '&algorithm=' + SIM_ALGO);
    const v = (Array.isArray(j) ? j : []).filter(x => x?.name && x.artist_mbid !== r.m).map(x => ({ name: x.name, mbid: x.artist_mbid, match: Math.min(1, (x.score || 0) / 200) }));
    for (const x of v) await keepId(x.name, x.mbid);
    return v;
  }).catch(() => null)) || [];

  const artistTags = async a => (await cache('tg:' + n_(a), async () => {
    const r = await id(a); if (!r?.m) return [];
    const j = await lb(LB + 'metadata/artist/?artist_mbids=' + r.m + '&inc=tag');
    const A = Array.isArray(j) ? j[0] : j?.[r.m];
    return [...(A?.tag?.artist || [])].sort((x, y) => (y.count || 0) - (x.count || 0)).map(t => n_(t.tag));
  }).catch(() => null)) || [];

  const topTracks = async a => (await cache('top:' + n_(a), async () => {
    const r = await id(a); if (!r?.m) return [];
    const j = await lb(LB + 'lb-radio/artist/' + r.m + '?mode=easy&max_similar_artists=1&max_recordings_per_artist=40&pop_begin=0&pop_end=100');
    const R = (j?.[r.m] || []).slice().sort((x, y) => (y.total_listen_count || 0) - (x.total_listen_count || 0)).slice(0, 40);
    const ids = R.map(x => x.recording_mbid), meta = {};
    for (let i = 0; i < ids.length; i += 25) Object.assign(meta, await lb(LB + 'metadata/recording/?recording_mbids=' + ids.slice(i, i + 25).join(',')).catch(() => ({})) || {});
    const seen = new Set(), v = [];
    for (const x of R) { const t = meta[x.recording_mbid]?.recording?.name; if (!t) continue; const b = n_(t).replace(/\s*[([].*$/, ''); if (seen.has(b)) continue; seen.add(b); v.push(t); }
    return v;
  }).catch(() => null)) || [];

  /* Tag -> artists, via ListenBrainz tag radio. pop range = page: deeper pages are less popular. [rr]-ish */
  const tagArtists = async (tag, page = 1) => (await cache('tag:' + n_(tag) + ':' + page, async () => {
    const hi = Math.max(10, 100 - (page - 1) * 25), lo = Math.max(0, hi - 40);
    const j = await lb(LB + 'lb-radio/tags?tag=' + encodeURIComponent(n_(tag)) + '&operator=and&pop_begin=' + lo + '&pop_end=' + hi + '&count=100');
    /* Tag radio returns recordings only (recording_mbid, tag_count, percent), not artists, so look the
       artists up in recording metadata, as rr.js does. Live run 9 Dec: the old parsing found none. */
    const R = (Array.isArray(j) ? j : []).slice(0, 100), cnt = {}, meta = {};
    const ids = R.map(x => x.recording_mbid).filter(Boolean);
    for (let i = 0; i < ids.length; i += 25) Object.assign(meta, await lb(LB + 'metadata/recording/?recording_mbids=' + ids.slice(i, i + 25).join(',') + '&inc=artist').catch(() => ({})) || {});
    for (const id of ids) {
      const ar = meta[id]?.artist, name = ar?.name; if (!name) continue;
      cnt[name] = (cnt[name] || 0) + 1;
      const one = ar.artists?.length === 1 && ar.artists[0]; if (one?.artist_mbid) await keepId(name, one.artist_mbid);
    }
    return Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x]).map(name => ({ name }));
  }).catch(() => null)) || [];

  /* raw clients, shared so every layer keeps to the same MusicBrainz and ListenBrainz spacing (layers/) */
  return { similar, artistTags, topTracks, tagArtists, id, mb, lb };
}
