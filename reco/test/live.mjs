/* Live check against MusicBrainz + ListenBrainz. Not part of `npm test` (needs the network).
   Run: node test/live.mjs "Broadcast" "Boy Harsher"   (artists optional) */
import { next, learn, summary, LAYERS } from '../core.js';
import { brainzSource } from '../sources.js';
import { onboard, fromPicks, fromListenBrainz } from '../onboard.js';

const UA = 'rrradio-reco-live-check/0.1 ( https://rrrad.io )';
const calls = { n: 0, fail: 0, ms: 0 };
const fetchJson = async (u, init = {}) => {
  const t = Date.now(); calls.n++;
  try { const r = await fetch(u, { ...init, headers: { 'user-agent': UA, ...(init.headers || {}) } }); calls.ms += Date.now() - t;
    if (!r.ok) { calls.fail++; console.log('  HTTP', r.status, u.slice(0, 110)); throw r.status; } return r.json(); }
  catch (e) { if (typeof e !== 'number') { calls.fail++; console.log('  ERR', String(e).slice(0, 80), u.slice(0, 110)); } throw e; }
};
const artists = process.argv.slice(2).length ? process.argv.slice(2) : ['Broadcast', 'Boy Harsher', 'Basic Channel'];
const src = brainzSource({ fetchJson });

console.log('1. Source checks for', artists[0]);
const sim = await src.similar(artists[0]); console.log('  similar:', sim.slice(0, 8).map(x => x.name).join(', ') || 'NONE');
const tags = await src.artistTags(artists[0]); console.log('  tags:', tags.slice(0, 8).join(', ') || 'NONE');
const top = await src.topTracks(artists[0]); console.log('  top tracks:', top.slice(0, 5).join(' | ') || 'NONE');
const ta = await src.tagArtists(tags.find(t => t !== 'electronic') || 'dream pop', 1); console.log('  tag artists:', ta.slice(0, 8).map(x => x.name).join(', ') || 'NONE');

for (const layer of [0, 1, 2]) {
  const p = onboard([fromPicks({ artists, scenes: [] })], { layer });
  const t0 = Date.now(); const { tracks, rejects } = await next(p, src, { n: 5 });
  console.log(`\n2. ${LAYERS[layer].name}: ${tracks.length} tracks in ${((Date.now() - t0) / 1000).toFixed(1)}s, rejects ${JSON.stringify(rejects)}`);
  tracks.forEach(t => console.log(`  ${t.isNew ? 'NEW ' : '    '}${t.artist} — ${t.title}  [${t.why}${t.scene ? ' · ' + t.scene : ''}]`));
  if (layer === 1 && tracks[0]) { learn(p, tracks[0], 'like'); console.log('  after one like:', JSON.stringify(summary(p).scenes)); }
}
const lb = process.env.LB_USER;
if (lb) { const part = await fromListenBrainz(lb, { fetchJson }); console.log(`\n3. ListenBrainz ${lb}: ${part.artists.length} recent, ${part.known.length} known`); }
console.log(`\nCalls ${calls.n}, failed ${calls.fail}, avg ${(calls.ms / Math.max(1, calls.n)).toFixed(0)} ms`);
