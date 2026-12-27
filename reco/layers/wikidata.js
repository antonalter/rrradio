/* Wikidata: where an artist comes from, scenes, labels and the people in a band. All of it CC0.
   Query service: https://query.wikidata.org/ ; it asks for a User-Agent with a contact and for no more than one query at a time.
   An artist is found by its MusicBrainz id (property P434), so no name matching is needed. */
import { memo, throttle } from '../sources.js';
export const SPARQL = 'https://query.wikidata.org/sparql';

export const query = mbid => `SELECT ?a ?originLabel ?birthLabel ?countryLabel ?genreLabel ?labelLabel ?inception WHERE {
  ?a wdt:P434 "${String(mbid).replace(/[^0-9a-f-]/gi, '')}" .
  OPTIONAL { ?a wdt:P740 ?origin } OPTIONAL { ?a wdt:P19 ?birth } OPTIONAL { ?a wdt:P495 ?country } OPTIONAL { ?a wdt:P27 ?country }
  OPTIONAL { ?a wdt:P136 ?genre } OPTIONAL { ?a wdt:P264 ?label } OPTIONAL { ?a wdt:P571 ?inception }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en,ru". }
} LIMIT 80`;

export function wikidataSource({ fetchJson, store, ua = 'rrradio-reco/0.1', ttlDays = 30 } = {}) {
  const cache = memo(store, ttlDays), wait = throttle(1100);
  const artist = mbid => cache('wd:a:' + mbid, async () => {
    await wait();
    const j = await fetchJson(SPARQL + '?format=json&query=' + encodeURIComponent(query(mbid)), { headers: { 'user-agent': ua, accept: 'application/sparql-results+json' } });
    const B = j?.results?.bindings || []; if (!B.length) return null;
    const all = k => [...new Set(B.map(b => b[k]?.value).filter(v => v && !/^Q\d+$/.test(v)))];
    return { qid: (B[0].a?.value || '').split('/').pop(), origin: all('originLabel')[0] || all('birthLabel')[0] || null, country: all('countryLabel'),
      genres: all('genreLabel').slice(0, 8), labels: all('labelLabel').slice(0, 8), since: (all('inception')[0] || '').slice(0, 4) || null };
  });
  return { artist };
}
