/* A small fake music graph so the recommender can be tested without the network. */
const G = {
  'Broadcast': { sim: ['Stereolab', 'Pram', 'The Focus Group', 'Trembling Blue Stars', 'Grouper'], tags: ['dream pop', 'electronic', 'psychedelic'] },
  'Stereolab': { sim: ['Broadcast', 'Pram', 'Laetitia Sadier', 'Neu!', 'Cluster'], tags: ['krautrock', 'indie pop'] },
  'Pram': { sim: ['Broadcast', 'Stereolab', 'Plone', 'Seefeel'], tags: ['dream pop', 'experimental'] },
  'The Focus Group': { sim: ['Belbury Poly', 'Broadcast', 'Pye Corner Audio'], tags: ['library music', 'experimental'] },
  'Belbury Poly': { sim: ['The Focus Group', 'Pye Corner Audio', 'Moon Wiring Club'], tags: ['library music', 'electronic'] },
  'Pye Corner Audio': { sim: ['Belbury Poly', 'Moon Wiring Club', 'Boards of Canada'], tags: ['ambient', 'minimal synth'] },
  'Moon Wiring Club': { sim: ['Belbury Poly', 'Pye Corner Audio'], tags: ['library music'] },
  'Grouper': { sim: ['Liz Harris', 'Tim Hecker', 'Julianna Barwick', 'Broadcast'], tags: ['ambient', 'drone', 'dream pop'] },
  'Tim Hecker': { sim: ['Grouper', 'Fennesz', 'Ben Frost'], tags: ['ambient', 'drone'] },
  'Fennesz': { sim: ['Tim Hecker', 'Jan Jelinek', 'Oval'], tags: ['glitch', 'ambient'] },
  'Neu!': { sim: ['Cluster', 'Harmonia', 'La Düsseldorf'], tags: ['krautrock'] },
  'Cluster': { sim: ['Harmonia', 'Neu!', 'Moebius'], tags: ['krautrock', 'ambient'] },
  'Harmonia': { sim: ['Cluster', 'Neu!'], tags: ['krautrock'] },
  'Seefeel': { sim: ['Pram', 'Insides', 'Main'], tags: ['shoegaze', 'idm'] },
  'Plone': { sim: ['Pram', 'Broadcast'], tags: ['idm', 'electronica'] },
  'Laetitia Sadier': { sim: ['Stereolab'], tags: ['indie pop'] },
  'Boards of Canada': { sim: ['Pye Corner Audio', 'Plaid'], tags: ['idm'] },
  'Basic Channel': { sim: ['Rhythm & Sound', 'Deepchord'], tags: ['dub techno'] },
  'Deepchord': { sim: ['Basic Channel', 'Rhythm & Sound'], tags: ['dub techno'] },
  'Rhythm & Sound': { sim: ['Basic Channel'], tags: ['dub techno', 'dub'] },
};
const TAGS = {};
for (const [a, x] of Object.entries(G)) x.tags.forEach(t => (TAGS[t] = TAGS[t] || []).push(a));

export function fakeSource() {
  const calls = { similar: 0, tag: 0, top: 0, tags: 0 };
  return {
    calls,
    similar: async a => { calls.similar++; return (G[a]?.sim || []).map(name => ({ name })); },
    artistTags: async a => { calls.tags++; return G[a]?.tags || []; },
    topTracks: async a => { calls.top++; return G[a] ? [1, 2, 3].map(i => `${a} song ${i}`) : []; },
    tagArtists: async t => { calls.tag++; return (TAGS[t] || []).map(name => ({ name })); },
  };
}
export function seeded(seed = 1) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
