/* MusicBrainz extras: the ids that join one record across YouTube, Discogs and Wikidata, and where an artist is from.
   MusicBrainz core data is CC0. Commercial users are asked to become MetaBrainz supporters (metabrainz.org/supporters):
   Stealth Start-Up and Non-profit at $0 for now, Bronze from $100 a month once a public product earns money. */
import { memo } from '../sources.js';
const discogsId = (rels, kind) => { for (const r of rels || []) { const m = /discogs\.com\/(?:[a-z]{2}\/)?(artist|release|master|label)\/(\d+)/.exec(r?.url?.resource || ''); if (m && m[1] === kind) return Number(m[2]); } return null; };
const wikidataId = rels => { for (const r of rels || []) { const m = /wikidata\.org\/wiki\/(Q\d+)/.exec(r?.url?.resource || ''); if (m) return m[1]; } return null; };

export function brainzExtra({ src, store, ttlDays = 30 }) {
  const cache = memo(store, ttlDays), mb = src.mb;
  const artist = mbid => cache('mbx:a:' + mbid, async () => {
    const a = await mb('artist/' + mbid + '?inc=url-rels');
    return { mbid, name: a.name, type: a.type || null, country: a.country || a.area?.['iso-3166-1-codes']?.[0] || null, area: a.area?.name || null, from: a['begin-area']?.name || null,
      since: a['life-span']?.begin || null, discogs: discogsId(a.relations, 'artist'), wikidata: wikidataId(a.relations) };
  });
  /* a recording: its first release, the release's label and the Discogs release it links to */
  const recording = mbid => cache('mbx:r:' + mbid, async () => {
    const r = await mb('recording/' + mbid + '?inc=releases+artist-credits+isrcs');
    const rel = (r.releases || []).slice().sort((x, y) => String(x.date || '9').localeCompare(String(y.date || '9')))[0];
    let label = null, discogs = null;
    if (rel) { const R = await mb('release/' + rel.id + '?inc=labels+url-rels'); label = R['label-info']?.[0]?.label?.name || null; discogs = discogsId(R.relations, 'release') || null; }
    return { mbid, title: r.title, artists: (r['artist-credit'] || []).map(c => ({ name: c.name, mbid: c.artist?.id })), year: rel?.date ? Number(String(rel.date).slice(0, 4)) : null,
      release: rel?.id || null, label, discogs, isrc: r.isrcs?.[0] || null };
  });
  return { artist, recording };
}
