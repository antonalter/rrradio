/* Neighbours: how close two records are, and why, from all the layers at once. Pure, no network.
   An item: { artist, year, labels:[], credits:[] (people), tags:[], city, country, sim:{artist: 0..1} (ListenBrainz) }.
   The answer carries the reasons, so the game can say "the same producer" or "the same label, the same year". */
export const W = { sim: .5, credit: .4, label: .35, tag: .25, city: .15, era: .15 }; /* [guess], tune on Anton's likes */
const n = s => String(s || '').toLowerCase().trim();
const overlap = (a = [], b = []) => { const A = new Set(a.map(n)); return b.map(n).filter(x => x && A.has(x)); };

export function closeness(a, b) {
  const why = []; let s = 0;
  const sim = Math.max(a.sim?.[b.artist] || 0, b.sim?.[a.artist] || 0); if (sim) { s += W.sim * sim; why.push({ k: 'sim', v: Math.round(sim * 100) / 100 }); }
  const c = overlap(a.credits, b.credits).filter(x => x !== n(a.artist) && x !== n(b.artist)); if (c.length) { s += W.credit; why.push({ k: 'credit', v: c[0] }); }
  const l = overlap(a.labels, b.labels); if (l.length) { s += W.label; why.push({ k: 'label', v: l[0] }); }
  const t = overlap(a.tags, b.tags); if (t.length) { s += W.tag * Math.min(1, t.length / 3); why.push({ k: 'tag', v: t.slice(0, 3) }); }
  if (a.city && n(a.city) === n(b.city)) { s += W.city; why.push({ k: 'city', v: a.city }); }
  if (a.year && b.year && Math.abs(a.year - b.year) <= 3) { s += W.era * (1 - Math.abs(a.year - b.year) / 4); why.push({ k: 'era', v: Math.abs(a.year - b.year) }); }
  return { score: Math.round(s * 1000) / 1000, why };
}
/* the best neighbours of a seed among candidates, never the seed's own artist twice in a row */
export function neighbours(seed, cands, k = 10) {
  return cands.filter(c => n(c.artist) !== n(seed.artist)).map(c => ({ c, ...closeness(seed, c) })).filter(x => x.score > 0).sort((x, y) => y.score - x.score).slice(0, k);
}

/* World parity for Baggage Claim (Anton, 26 Dec): ten regions, ten per cent each, by the artist's country (MusicBrainz). */
export const REGIONS = {
  west: 'GB IE FR DE NL BE LU AT CH IT ES PT MT AD MC SM LI',
  east: 'RU UA BY PL CZ SK HU RO BG RS HR SI BA ME MK AL MD XK',
  north: 'SE NO DK FI IS EE LV LT FO GL',
  mena: 'EG MA DZ TN LY SD IL PS LB SY JO IQ IR SA AE KW QA BH OM YE TR',
  africa: 'NG GH SN ML BF NE CI GN SL LR TG BJ CM GA CG CD AO ZM ZW MZ MW TZ KE UG RW BI ET ER SO DJ ZA NA BW LS SZ MG MU CV ST GQ TD CF SS GM GW MR',
  south: 'IN PK BD LK NP BT MV AF',
  southeast: 'TH VN KH LA MM MY SG ID PH BN TL',
  east_asia: 'CN JP KR KP TW HK MO MN',
  latam: 'MX GT BZ HN SV NI CR PA CU JM HT DO PR TT BB BS CO VE EC PE BO BR PY UY AR CL GY SR',
  north_am: 'US CA AU NZ FJ PG WS TO',
};
const BY = {}; for (const [r, cs] of Object.entries(REGIONS)) for (const c of cs.split(' ')) BY[c] = r;
export const regionOf = cc => BY[String(cc || '').toUpperCase()] || null;
/* lays the items out so that each region gets its turn: one from every region, then the next round */
export function parity(items, { country = x => x.country, maxRun = 1 } = {}) {
  const q = {}, order = Object.keys(REGIONS), out = [];
  for (const x of items) { const r = regionOf(country(x)); if (r) (q[r] ??= []).push(x); }
  while (order.some(r => q[r]?.length)) for (const r of order) for (let i = 0; i < maxRun && q[r]?.length; i++) out.push(q[r].shift());
  return out;
}
