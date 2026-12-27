/* Discogs layer: label, year, format, catalogue number and credits (who produced, mixed, mastered) of a release.
   Terms: https://support.discogs.com/hc/en-us/articles/360009334593-API-Terms-of-Use (read 27 Dec 2026)
   - Only CC0 data is used: titles, notes, dates, formats, track lists, identifiers, credits, versions, artist and
     label names. Never images, user data (collections, wantlists, ratings, have/want) or marketplace data (prices,
     for sale): KEEP below is a whitelist, everything else is dropped as soon as it arrives.
   - Nothing older than six hours is shown: the cache keeps an answer at most SIX_HOURS (worker: KV expirationTtl).
     For a lasting base of our own use the monthly CC0 data dump instead (tools/discogs_cc0.py).
   - Next to every fact the page shows "Data provided by Discogs." linked to the release page (credit()), without nofollow,
     and the notice NOTICE in the terms of the app.
   - Rate limit: 60 requests a minute with a personal token (env DISCOGS_TOKEN), 25 without. Search needs the token;
     without it we reach releases through the Discogs links that MusicBrainz already holds (layers/brainz.js). */
import { memo, throttle } from '../sources.js';

export const API = 'https://api.discogs.com/';
export const SIX_HOURS = 6 * 3600;
export const NOTICE = "This application uses Discogs' API but is not affiliated with, sponsored or endorsed by Discogs. 'Discogs' is a trademark of Zink Media, LLC.";
export const credit = (kind, id) => ({ text: 'Data provided by Discogs.', href: `https://www.discogs.com/${kind}/${id}`, rel: '' });

const pick = (o, keys) => Object.fromEntries(keys.filter(k => o?.[k] != null).map(k => [k, o[k]]));
/* CC0 fields only (see the terms). Genres and styles are not on the CC0 list of the API terms, so they come from the dump only. */
export function keepRelease(r) {
  if (!r || !r.id) return null;
  return {
    id: r.id, master: r.master_id || null, title: r.title || '', year: r.year || null, released: r.released || null, country: r.country || null,
    notes: typeof r.notes === 'string' ? r.notes.slice(0, 600) : null,
    labels: (r.labels || []).map(l => pick(l, ['id', 'name', 'catno'])),
    formats: (r.formats || []).map(f => pick(f, ['name', 'qty', 'descriptions'])),
    artists: (r.artists || []).map(a => pick(a, ['id', 'name'])),
    credits: (r.extraartists || []).map(a => pick(a, ['id', 'name', 'role'])),
    tracks: (r.tracklist || []).map(t => pick(t, ['position', 'title', 'duration'])),
    ids: (r.identifiers || []).filter(i => /barcode|matrix|isrc/i.test(i.type || '')).map(i => pick(i, ['type', 'value'])),
  };
}
const keepList = x => pick(x, ['id', 'type', 'title', 'year', 'role', 'main_release', 'artist', 'label', 'catno', 'format']);

export function discogsSource({ fetchJson, store, token = '', ua = 'rrradio-reco/0.1' } = {}) {
  const cache = memo(store, SIX_HOURS / 86400), wait = throttle(token ? 1050 : 2450);
  const get = async p => { await wait(); return fetchJson(API + p, { headers: { 'user-agent': ua, ...(token ? { authorization: 'Discogs token=' + token } : {}) } }); };
  const release = id => cache('dg:r:' + id, async () => keepRelease(await get('releases/' + Number(id))));
  const master = id => cache('dg:m:' + id, async () => pick(await get('masters/' + Number(id)), ['id', 'title', 'year', 'main_release']));
  const artistReleases = (id, page = 1) => cache('dg:ar:' + id + ':' + page, async () => ((await get(`artists/${Number(id)}/releases?sort=year&sort_order=desc&per_page=50&page=${page}`))?.releases || []).map(keepList));
  const labelReleases = (id, page = 1) => cache('dg:lr:' + id + ':' + page, async () => ((await get(`labels/${Number(id)}/releases?per_page=50&page=${page}`))?.releases || []).map(keepList));
  /* search needs a token; returns release ids only */
  const find = (artist, title) => token ? cache('dg:s:' + artist + '|' + title, async () => ((await get('database/search?type=release&per_page=5&artist=' + encodeURIComponent(artist) + '&release_title=' + encodeURIComponent(title)))?.results || []).map(x => x.id)) : Promise.resolve([]);
  return { release, master, artistReleases, labelReleases, find };
}

/* A few plain lines a listener reads beside the record, each with its source link. */
const ROLE = [[/produc/i, 'продюсер'], [/mix/i, 'сведение'], [/master/i, 'мастеринг'], [/engineer|recorded/i, 'запись']];
export function lore(r) {
  if (!r) return [];
  const out = [], l = r.labels?.[0], f = r.formats?.[0], c = credit('release', r.id);
  if (r.year || l) out.push({ ru: [r.year && `Вышел в ${r.year}`, l && `на ${l.name}${l.catno && l.catno !== 'none' ? ' (' + l.catno + ')' : ''}`].filter(Boolean).join(' '), ...c });
  if (f) out.push({ ru: `Формат: ${[f.qty > 1 ? f.qty + '×' : '', f.name, ...(f.descriptions || [])].join(' ').trim()}`, ...c });
  for (const [re, ru] of ROLE) { const p = (r.credits || []).filter(x => re.test(x.role || '')).map(x => x.name); if (p.length) out.push({ ru: `${ru[0].toUpperCase() + ru.slice(1)}: ${[...new Set(p)].slice(0, 3).join(', ')}`, ...c }); }
  return out;
}
