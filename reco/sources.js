/* Data sources for rrreco. All return plain arrays and never throw (empty on failure).

   Default source: MusicBrainz + ListenBrainz, the same endpoints the extension
   switched to in 6.15.0 after Last.fm refused its key (error 33, 19.11.2026).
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

export function brainzSource({ fetchJson, store = mapStore(), lbGap = 250, mbGap = 1100 } = {}) {
  const cache = memo(store), lbWait = throttle(lbGap), mbWait = throttle(mbGap);
  const lb = async u => { await lbWait(); return fetchJson(u).catch(() => null); };
  const mb = async p => { await mbWait(); return fetchJson(MB + p + (p.includes('?') ? '&' : '?') + 'fmt=json').catch(() => null); };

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
    return (Array.isArray(j) ? j : []).filter(x => x?.name && x.artist_mbid !== r.m).map(x => ({ name: x.name, mbid: x.artist_mbid, match: Math.min(1, (x.score || 0) / 200) }));
  })) || [];

  const artistTags = async a => (await cache('tg:' + n_(a), async () => {
    const r = await id(a); if (!r?.m) return [];
    const j = await lb(LB + 'metadata/artist/?artist_mbids=' + r.m + '&inc=tag');
    const A = Array.isArray(j) ? j[0] : j?.[r.m];
    return [...(A?.tag?.artist || [])].sort((x, y) => (y.count || 0) - (x.count || 0)).map(t => n_(t.tag));
  })) || [];

  const topTracks = async a => (await cache('top:' + n_(a), async () => {
    const r = await id(a); if (!r?.m) return [];
    const j = await lb(LB + 'lb-radio/artist/' + r.m + '?mode=easy&max_similar_artists=1&max_recordings_per_artist=40&pop_begin=0&pop_end=100');
    const R = (j?.[r.m] || []).slice().sort((x, y) => (y.total_listen_count || 0) - (x.total_listen_count || 0)).slice(0, 40);
    const ids = R.map(x => x.recording_mbid), meta = {};
    for (let i = 0; i < ids.length; i += 25) Object.assign(meta, await lb(LB + 'metadata/recording/?recording_mbids=' + ids.slice(i, i + 25).join(',')) || {});
    const seen = new Set(), v = [];
    for (const x of R) { const t = meta[x.recording_mbid]?.recording?.name; if (!t) continue; const b = n_(t).replace(/\s*[([].*$/, ''); if (seen.has(b)) continue; seen.add(b); v.push(t); }
    return v;
  })) || [];

  /* Tag -> artists, via ListenBrainz tag radio. pop range = page: deeper pages are less popular. [rr]-ish */
  const tagArtists = async (tag, page = 1) => (await cache('tag:' + n_(tag) + ':' + page, async () => {
    const hi = Math.max(10, 100 - (page - 1) * 25), lo = Math.max(0, hi - 40);
    const j = await lb(LB + 'lb-radio/tags?tag=' + encodeURIComponent(n_(tag)) + '&operator=and&pop_begin=' + lo + '&pop_end=' + hi + '&count=100');
    const R = Array.isArray(j) ? j : [], cnt = {};
    for (const x of R) for (const name of [x.artist_credit_name || x.artist_name].filter(Boolean)) cnt[name] = (cnt[name] || 0) + 1;
    return Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x]).map(name => ({ name }));
  })) || [];

  return { similar, artistTags, topTracks, tagArtists, id };
}
