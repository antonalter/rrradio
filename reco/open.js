/* The open source for rrreco: our own small file of facts, built offline from free dumps, so the service calls no
   MetaBrainz API at all and owes nobody a fee. Same interface as brainzSource (sources.js): similar, artistTags,
   topTracks, tagArtists, id. Built by tools/build_open.py into data/open.json from:
     MusicBrainz JSON dumps, CC0 fields only (ids, where from, since, members, url links). Tags, genres and ratings in
       MusicBrainz are CC BY-NC-SA, non-commercial, so they are dropped at build time and never reach this file.
     Discogs monthly data dump, CC0 in full: labels, credits, genres, styles, track titles.
     Wikidata, CC0: genres, labels, city of origin.
   "Similar" here is our own measure (layers/neighbours.js): the same people in the credits, the same label, members of
   each other's bands, shared styles, the same city, the same years. Each answer says why.
   File shape: { v, built, artists: { "<norm name>": { name, mbid, country, city, since, labels[], credits[], members[],
   styles[], tracks[] } } }. tracks: titles ordered by how many releases carry them (a reissue and a compilation count). */
import { closeness, W } from './layers/neighbours.js';
const n_ = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/^the\s+/, '').replace(/[^a-z0-9]+/g, ' ').trim();

export function openSource(graph = { artists: {} }) {
  const A = graph.artists || {}, keys = Object.keys(A);
  const item = k => { const a = A[k]; return { artist: k, labels: a.labels, credits: [...(a.credits || []), ...(a.members || [])], tags: a.styles, city: a.city, year: a.since ? Number(String(a.since).slice(0, 4)) : null }; };
  const items = keys.map(item), byTag = {}, simMemo = new Map();
  for (const k of keys) for (const t of A[k].styles || []) (byTag[n_(t)] ??= []).push(k);
  const get = a => A[n_(a)] || null;
  const max = W.credit + W.label + W.tag + W.city + W.era;
  const similar = async a => {
    const k = n_(a); if (!A[k]) return [];
    if (!simMemo.has(k)) {
      const seed = item(k), out = [];
      for (const c of items) if (c.artist !== k) { const r = closeness(seed, c); if (r.score > 0) out.push({ name: A[c.artist].name, mbid: A[c.artist].mbid || null, match: Math.min(1, r.score / max), why: r.why }); }
      simMemo.set(k, out.sort((x, y) => y.match - x.match).slice(0, 100));
    }
    return simMemo.get(k);
  };
  const artistTags = async a => (get(a)?.styles || []).map(n_);
  const topTracks = async a => (get(a)?.tracks || []).slice(0, 40);
  /* page 1 = artists with the most releases in that style; deeper pages = less known, as in tag radio */
  const tagArtists = async (tag, page = 1) => {
    const ks = (byTag[n_(tag)] || []).slice().sort((x, y) => (A[y].tracks?.length || 0) - (A[x].tracks?.length || 0));
    return ks.slice((page - 1) * 25, page * 25 + 25).map(k => ({ name: A[k].name }));
  };
  const id = async a => { const x = get(a); return x ? { m: x.mbid || null, n: x.name } : { m: null }; };
  const facts = a => get(a);
  return { similar, artistTags, topTracks, tagArtists, id, facts, open: true };
}
