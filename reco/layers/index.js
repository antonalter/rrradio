/* All public layers in one object. Who feeds what:
     Live (the curated air, the same for everybody): the place's canon + neighbours by credit, label and ListenBrainz similarity
       of the curator's seeds; Baggage Claim laid out by parity().
     For You (personal): the listener's likes -> ListenBrainz similar artists (core.js) -> re-ranked by neighbours() from the layers.
     Lore beside the record: Discogs (year, label, format, credits, with its credit line) + Wikidata (city, since) + MusicBrainz ids.
   Not connected: Last.fm (commercial use needs a written yes from partners@last.fm), Spotify audio features (closed to new
   apps in 2024), AcousticBrainz (closed in 2022). Tempo and key would need our own analysis of audio we have the right to. */
import { brainzSource } from '../sources.js';
import { brainzExtra } from './brainz.js';
import { discogsSource, lore, credit, NOTICE } from './discogs.js';
import { wikidataSource } from './wikidata.js';
export { closeness, neighbours, parity, regionOf, REGIONS } from './neighbours.js';
export { NOTICE as DISCOGS_NOTICE } from './discogs.js';

export function dataLayers({ fetchJson, store, shortStore = store, env = {}, src } = {}) {
  const ua = `rrradio-reco/0.1 ( ${env.CONTACT || 'https://antonalter.github.io/rrradio/'} )`;
  src = src || brainzSource({ fetchJson, store });
  const mbx = brainzExtra({ src, store }), dg = discogsSource({ fetchJson, store: shortStore, token: env.DISCOGS_TOKEN || '', ua }), wd = wikidataSource({ fetchJson, store, ua });
  /* everything known about an artist, each fact with its source */
  async function artist(mbid) {
    const a = await mbx.artist(mbid).catch(() => null); if (!a) return null;
    const w = await wd.artist(mbid).catch(() => null);
    return { ...a, city: w?.origin || a.from || a.area, scenes: w?.genres || [], labels: w?.labels || [], since: a.since || w?.since || null,
      sources: { musicbrainz: 'https://musicbrainz.org/artist/' + mbid, ...(w?.qid ? { wikidata: 'https://www.wikidata.org/wiki/' + w.qid } : {}), ...(a.discogs ? { discogs: credit('artist', a.discogs).href } : {}) } };
  }
  /* the lines beside a record: from its MusicBrainz id, through the Discogs release that MusicBrainz links to */
  async function record(mbid) {
    const r = await mbx.recording(mbid).catch(() => null); if (!r) return null;
    const d = r.discogs ? await dg.release(r.discogs).catch(() => null) : null;
    return { ...r, labels: [r.label, ...(d?.labels || []).map(l => l.name)].filter(Boolean), credits: (d?.credits || []).map(c => c.name), lore: lore(d), discogsNotice: d ? NOTICE : null };
  }
  return { artist, record, discogs: dg, wikidata: wd, brainz: mbx };
}
