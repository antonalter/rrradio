/* Fast setup: turn whatever the listener has into a starting profile in one step.
   Every importer returns {artists:[{name, w}], tags:[{name, w}], known:[names]}.
   onboard() merges any number of them into a profile from core.js.

   Order in the UI (fastest and most reliable first):
     1. Pick 3+ artists or scenes (no account; always works)
     2. Paste a playlist or a list of songs (text, any service)
     3. ListenBrainz or Last.fm username (public history, no login)
     4. Spotify login (only 5 test users until Spotify grants extended access; see README) */
import { newProfile, addSeed, addTag, SCENES, TAG2S, TIERS, nm } from './core.js';

/* 1. chips: artists typed or tapped, and scene ids from core.SCENES */
export function fromPicks({ artists = [], scenes = [] }) {
  return {
    artists: artists.map(name => ({ name, w: 3 })),
    tags: scenes.flatMap(k => (SCENES[k] || []).slice(0, 3).map(name => ({ name, w: 1 }))),
    known: artists,
  };
}

/* 2. pasted text. Accepts lines like "Artist - Title", "Artist — Title", "Title by Artist",
   numbered lists, CSV exports (Exportify: "Track Name","Artist Name(s)",...), or bare artist names. */
export function fromPaste(text) {
  const count = {};
  const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  let csvArtistCol = -1;
  const csv = l => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map(c => c.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"'));
  if (lines[0] && /artist name/i.test(lines[0]) && lines[0].includes(',')) csvArtistCol = csv(lines[0]).findIndex(h => /artist name/i.test(h));
  for (const [i, raw] of lines.entries()) {
    if (csvArtistCol >= 0) { if (i === 0) continue; const a = csv(raw)[csvArtistCol]; if (a) a.split(/[;,]/).forEach(x => x.trim() && (count[x.trim()] = (count[x.trim()] || 0) + 1)); continue; }
    if (/^https?:\/\//.test(raw)) continue; /* links: resolved server-side later (TODO) */
    let l = raw.replace(/^\s*\d+[.)]\s*/, '').replace(/\s*\(?\d{1,2}:\d{2}\)?\s*$/, '');
    let artist;
    const by = l.match(/^(.+?)\s+by\s+(.+)$/i);
    const dash = l.split(/\s+[-–—]\s+/);
    if (dash.length >= 2) artist = dash[0];
    else if (by) artist = by[2];
    else artist = l;
    artist = artist.replace(/\s+(feat\.?|ft\.?|featuring)\s+.*$/i, '').trim();
    if (artist && artist.length < 80) count[artist] = (count[artist] || 0) + 1;
  }
  const artists = Object.entries(count).sort((a, b) => b[1] - a[1]).map(([name, c]) => ({ name, w: 1 + Math.min(3, c - 1) }));
  return { artists, tags: [], known: artists.map(a => a.name) };
}

/* 3a. ListenBrainz username: public stats, no key needed. */
export async function fromListenBrainz(user, { fetchJson, tier = 'free' }) {
  const lim = TIERS[tier].historyArtists, u = encodeURIComponent(user);
  const [all, recent] = await Promise.all([
    fetchJson(`https://api.listenbrainz.org/1/stats/user/${u}/artists?range=all_time&count=${Math.min(lim, 1000)}`).catch(() => null),
    fetchJson(`https://api.listenbrainz.org/1/stats/user/${u}/artists?range=quarter&count=40`).catch(() => null),
  ]);
  const A = all?.payload?.artists || [], R = recent?.payload?.artists || [];
  return { artists: R.map(a => ({ name: a.artist_name, w: 2 })), tags: [], known: A.map(a => a.artist_name) };
}

/* 3b. Last.fm username. Must run on the server: the key stays in an env var, never in a client build.
   Last.fm's API terms are non-commercial unless you have an agreement with them (to confirm). */
export async function fromLastfm(user, { fetchJson, apiKey, tier = 'free' }) {
  if (!apiKey) return { artists: [], tags: [], known: [], error: 'no Last.fm key on the server' };
  const lim = TIERS[tier].historyArtists;
  const q = p => fetchJson('https://ws.audioscrobbler.com/2.0/?' + new URLSearchParams({ ...p, user, api_key: apiKey, format: 'json' })).catch(() => ({}));
  const [all, recent, tags, loved] = await Promise.all([
    q({ method: 'user.gettopartists', period: 'overall', limit: lim }),
    q({ method: 'user.gettopartists', period: '3month', limit: 40 }),
    q({ method: 'user.gettoptags', limit: 60 }),
    TIERS[tier].lovedTracks ? q({ method: 'user.getlovedtracks', limit: 100 }) : Promise.resolve({}),
  ]);
  if (all?.error) return { artists: [], tags: [], known: [], error: all.message || 'Last.fm error ' + all.error };
  return {
    artists: [...(recent.topartists?.artist || []).map(a => ({ name: a.name, w: 2 })), ...(loved.lovedtracks?.track || []).map(t => ({ name: t.artist.name, w: 1 }))],
    tags: (tags.toptags?.tag || []).map(t => ({ name: t.name, w: 0.5 })),
    known: (all.topartists?.artist || []).map(a => a.name),
  };
}

/* 4. Spotify: the client does the PKCE login (the extension already has it in bg.js) and passes
   the access token. Weights short/medium/long term 3/1/1 as the extension does. [rr] */
export async function fromSpotify(token, { fetchJson }) {
  const get = p => fetchJson('https://api.spotify.com/v1' + p, { headers: { Authorization: 'Bearer ' + token } }).catch(() => null);
  const out = { artists: [], tags: [], known: [] };
  for (const [range, w] of [['short_term', 3], ['medium_term', 1], ['long_term', 1]]) {
    const j = await get(`/me/top/artists?time_range=${range}&limit=50`);
    for (const a of j?.items || []) { out.artists.push({ name: a.name, w }); out.known.push(a.name); (a.genres || []).forEach(g => out.tags.push({ name: g, w: 0.3 })); }
  }
  const l = await get('/me/tracks?limit=50');
  for (const it of l?.items || []) for (const a of it.track?.artists || []) out.known.push(a.name);
  return out;
}

export function onboard(parts, { tier = 'free', layer = 1, sources = [] } = {}) {
  const p = newProfile(tier); p.layer = layer; p.sources = sources;
  for (const part of parts) {
    if (!part) continue;
    (part.known || []).forEach(a => { if (a && !p.known.includes(nm(a))) p.known.push(nm(a)); });
    (part.artists || []).forEach(a => addSeed(p, a.name, a.w ?? 1));
    (part.tags || []).forEach(t => addTag(p, t.name, t.w ?? 0.5));
  }
  /* Tags the listener brought count as a little evidence for their scene, so the first like
     doesn't swamp everything they chose (rr.js does the same for editor tags: +0.5, capped). */
  const boost = {};
  for (const [t, w] of Object.entries(p.tags)) { const k = TAG2S[t]; if (k && w > 0) boost[k] = (boost[k] || 0) + w; }
  for (const [k, b] of Object.entries(boost)) p.scenes[k] = { a: Math.min(2, b), b: 0, p: 0, t: Date.now() };
  if (p.known.length > TIERS[tier].historyArtists * 2) p.known = p.known.slice(0, TIERS[tier].historyArtists * 2);
  return p;
}
