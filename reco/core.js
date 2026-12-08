/* rrreco core: one recommender for the extension, the web app and the Telegram app.
   Pure logic. It never fetches by itself: it asks a `src` object (see sources.js) for
   similar artists, tag artists, top tracks and tags. That keeps it runnable in a
   Chrome service worker, a browser page, a Cloudflare Worker or Node tests.

   Ported from the extension's rr.js 6.19.1 ("taste" station + taste model). Numbers
   that come straight from rr.js are marked [rr]. Numbers I chose are marked [guess]. */

export const VERSION = '0.1.0';

/* Scenes: groups of tags. Copied from rr.js 6.19.1. [rr] */
export const SCENES = {
  techno: ['techno', 'minimal techno', 'dub techno', 'industrial techno', 'hard techno', 'detroit techno', 'ambient techno', 'minimal'],
  house: ['house', 'deep house', 'chicago house', 'acid house', 'outsider house', 'lo-fi house', 'disco', 'italo disco', 'boogie', 'balearic', 'nu disco'],
  electro: ['electro', 'ebm', 'electroclash', 'new beat', 'dark electro', 'acid', 'synth-pop', 'synthpop'],
  bass: ['jungle', 'drum and bass', 'breakbeat', 'uk garage', 'footwork', 'bass music', 'dubstep', 'grime', 'juke', 'leftfield'],
  idm: ['idm', 'glitch', 'braindance', 'experimental electronic', 'electronica', 'vaporwave'],
  ambient: ['ambient', 'dark ambient', 'drone', 'new age', 'modern classical', 'field recordings', 'soundscape', 'fourth world', 'tribal ambient'],
  dub: ['dub', 'roots reggae', 'reggae', 'trip-hop', 'downtempo', 'chillout'],
  wave: ['post-punk', 'coldwave', 'darkwave', 'minimal wave', 'minimal synth', 'new wave', 'no wave', 'gothic rock'],
  noise: ['industrial', 'noise', 'power electronics', 'musique concrete', 'avant-garde', 'free improvisation', 'outsider', 'experimental'],
  kraut: ['krautrock', 'psychedelic', 'psychedelic rock', 'space rock', 'proto-punk', 'art rock'],
  indie: ['shoegaze', 'dream pop', 'slowcore', 'lo-fi', 'post-rock'],
  jazz: ['jazz', 'spiritual jazz', 'jazz-funk', 'free jazz', 'library music', 'fusion'],
  soul: ['soul', 'funk', 'r&b', 'rnb', 'boogaloo', 'gospel', 'neo-soul'],
  afro: ['afrobeat', 'afrobeats', 'highlife', 'ethio-jazz', 'african', 'soukous', 'kuduro', 'gnawa', 'desert blues'],
  latin: ['bossa nova', 'tropicalia', 'cumbia', 'samba', 'latin', 'mpb', 'brazilian'],
  east: ['cambodian rock', 'turkish psychedelic', 'anatolian rock', 'thai', 'indonesian', 'rai', 'world', 'arabic', 'bollywood'],
  hiphop: ['hip-hop', 'hip hop', 'abstract hip-hop', 'rap', 'instrumental hip-hop', 'cloud rap', 'trap', 'drill', 'boom bap', 'conscious hip-hop', 'phonk', 'lo-fi beats'],
  pop: ['pop', 'dance-pop', 'electropop', 'indie pop', 'art pop', 'k-pop', 'j-pop'],
  rock: ['rock', 'classic rock', 'hard rock', 'alternative rock', 'indie rock', 'grunge', 'garage rock', 'progressive rock', 'blues rock'],
  metal: ['metal', 'heavy metal', 'thrash metal', 'death metal', 'black metal', 'doom metal', 'nu metal', 'metalcore', 'progressive metal', 'power metal'],
  punk: ['punk', 'punk rock', 'hardcore', 'post-hardcore', 'emo', 'pop punk'],
  rave: ['trance', 'psytrance', 'edm', 'big room', 'progressive house', 'electro house', 'tech house', 'melodic techno', 'hardstyle', 'eurodance', 'future bass'],
  urbano: ['reggaeton', 'latin pop', 'latin trap', 'dembow', 'dancehall', 'salsa', 'bachata'],
  folk: ['folk', 'indie folk', 'singer-songwriter', 'country', 'americana', 'bluegrass', 'blues'],
  classical: ['classical', 'opera', 'baroque', 'piano', 'soundtrack', 'film score'],
};
export const TAG2S = {};
for (const k in SCENES) SCENES[k].forEach(t => { TAG2S[t] = k; });

/* Tags too broad to steer by. [rr] */
export const GENERIC = new Set(['electronic', 'electronica', 'experimental', 'rock', 'pop', 'indie', 'alternative', 'ambient', 'dance', 'seen live', 'favorites', 'favourites', 'instrumental', 'american', 'british', 'female vocalists', 'male vocalists', '00s', '10s', '20s', '90s', '80s', '70s', '60s']);

/* Novelty dial. Share of "new to you" artists each layer aims for. [rr] */
export const LAYERS = [
  { id: 'core', name: 'Core', hint: 'familiar territory', newShare: 0.2 },
  { id: 'orbit', name: 'Orbit', hint: 'close neighbours', newShare: 0.38 },
  { id: 'drift', name: 'Drift', hint: 'two steps out', newShare: 0.7 },
  { id: 'void', name: 'Void', hint: 'far from your sound', newShare: 0.88 },
];

/* Feedback: [evidence for, evidence against]. [rr] */
export const REWARD = { like: [2, 0], full: [0.55, 0], part: [0.2, 0], skip: [0, 0.3], fast: [0, 0.8], far: [0, 1.6], ban: [0, 3] };

/* Free vs paid. What is gated here is my guess, starting from what rr.js 6.19.1 gates
   (LOCKED(): 150 vs 1000 history artists) but with Last.fm/Spotify import free, as proposed
   in the project's tiers plan. Depth (Void, more history, more profiles) is what you pay for. [guess] */
export const TIERS = {
  free: { historyArtists: 150, lovedTracks: true, layers: [0, 1, 2], profiles: 1, queue: 5, explain: 'short' },
  paid: { historyArtists: 1000, lovedTracks: true, layers: [0, 1, 2, 3], profiles: 8, queue: 20, explain: 'full' },
};

const DAY = 864e5, HALF = 21; /* taste half-life in days [rr] */
const WIN = 30, PCAP = 1.5;    /* [rr] */

export const nm = s => (s || '').toLowerCase().trim();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function sceneOf(tags) {
  const c = {};
  tags.forEach((t, i) => { const s = TAG2S[t]; if (s) c[s] = (c[s] || 0) + 1 / (1 + i * 0.35); });
  let best = null, v = 0;
  for (const k in c) if (c[k] > v) { v = c[k]; best = k; }
  return best;
}

/* ---- profile ------------------------------------------------------------
   Plain JSON, so the same object can live in chrome.storage, localStorage,
   Telegram CloudStorage or Workers KV. */
export function newProfile(tier = 'free') {
  return {
    v: 1, tier, layer: 1, created: Date.now(),
    seeds: {},        /* artist -> weight: where walks start */
    known: [],        /* normalised names the listener already knows: never served as "new" */
    tags: {},         /* tag -> weight in [-1.5, 2] */
    scenes: {},       /* scene -> {a, b, p, t}: decaying evidence for/against */
    ban: [],          /* normalised artist names never to play */
    plays: [],        /* last plays {s: scene, k: kind, a: artist, n: isNew, t} */
    recent: [],       /* last artists served, to avoid repeats */
    sources: [],      /* what onboarding used, e.g. ['lastfm:rj', 'paste'] */
  };
}

export function addSeed(p, artist, w = 1, { known = true } = {}) {
  if (!artist) return;
  p.seeds[artist] = (p.seeds[artist] || 0) + w;
  if (known && !p.known.includes(nm(artist))) p.known.push(nm(artist));
}
export function addTag(p, tag, w = 0.5) {
  const t = nm(tag); if (!t || GENERIC.has(t)) return;
  p.tags[t] = clamp((p.tags[t] || 0) + w, -1.5, 2);
}

function decay(c, now) {
  const k = Math.pow(0.5, (now - (c.t || now)) / DAY / HALF);
  c.a *= k; c.b *= k; c.p = (c.p || 0) * k; c.t = now; return c;
}
const sc = (p, k, now) => p.scenes[k] || (p.scenes[k] = { a: 0, b: 0, p: 0, t: now });
function affin(p, k, now) { const c = decay(sc(p, k, now), now), pp = Math.min(c.p || 0, PCAP) * 0.5; return { m: (c.a + pp + 1) / (c.a + pp + c.b + 2), n: c.a + pp + c.b }; }
const heard = p => Object.values(p.scenes).some(c => c.a > 0);

/* Scenes the listener has tags for get a head start, so a new profile isn't flat. [guess] */
function prior(p, k) {
  let s = 0; for (const t of SCENES[k]) s += Math.max(0, p.tags[t] || 0);
  return s;
}
export function targets(p, now = Date.now()) {
  const out = {}, h = heard(p); let sum = 0;
  for (const k in SCENES) {
    const { m, n } = affin(p, k, now), pr = prior(p, k);
    const w = Math.exp(8 * (m - 0.5)) * (n > 0 ? 1 : h ? 0.15 : 0.45) * (1 + pr); /* [rr] + prior [guess] */
    out[k] = w; sum += w;
  }
  for (const k in out) out[k] /= sum || 1;
  return out;
}
function shareOf(p, k) { const s = p.plays.slice(-WIN).map(z => z.s); return s.filter(z => z === k).length / (s.length + 5); }
const limitFor = (p, k, T, now) => Math.min(0.34 + 0.36 * clamp(decay(sc(p, k, now), now).a / 10, 0, 1), T[k] * 1.4 + 0.02); /* [rr] */
function pickWeighted(pairs, rng) {
  let s = pairs.reduce((a, z) => a + z[1], 0) * rng();
  for (const [k, w] of pairs) { s -= w; if (s <= 0) return k; }
  return pairs[0]?.[0];
}
function deficitScene(p, rng, now) {
  const T = targets(p, now), a = [];
  for (const k in T) if (T[k]) a.push([k, Math.max(0.002, T[k] - shareOf(p, k))]);
  return pickWeighted(a, rng);
}
function seedPick(p, rng) {
  const e = Object.entries(p.seeds).filter(([a, w]) => w > 0 && !p.ban.includes(nm(a)));
  return e.length ? pickWeighted(e, rng) : null;
}
const rnd = (a, rng) => a.length ? a[Math.floor(rng() * a.length)] : undefined;

/* ---- one candidate ------------------------------------------------------ */
async function candidate(p, src, rng, now, wantNew = true) {
  const L = p.layer;
  const T = targets(p, now);
  const ok = a => a && !p.ban.includes(nm(a)) && !p.recent.includes(nm(a));
  const seeds = Object.keys(p.seeds).length;
  let artist, base, why, route;
  /* tag route when the profile is thin or a scene is under-served [rr] */
  if (!seeds || rng() < 0.4 + Math.max(...Object.values(T)) * 0.5 - (L >= 2 ? 0.15 : 0)) {
    const k = deficitScene(p, rng, now); if (!k) return null;
    const liked = Object.keys(p.tags).filter(t => p.tags[t] >= 1 && TAG2S[t] === k);
    const tag = rnd(liked.length ? liked : SCENES[k].filter(t => (p.tags[t] || 0) > -1), rng);
    if (!tag) return null;
    const page = 1 + Math.floor(rng() * (2 + L * 3)); /* deeper pages = less obvious artists [rr] */
    const list = await src.tagArtists(tag, page);
    artist = rnd(list, rng)?.name; base = tag; why = `${tag}`; route = 'tag';
  } else {
    base = seedPick(p, rng); if (!base) return null;
    /* walk the similar-artist graph: one hop for Core/Orbit, more for Drift/Void [rr] */
    let a = base; const hops = Math.max(1, L);
    for (let i = 0; i < hops; i++) {
      const sim = await src.similar(a); if (!sim.length) return null;
      a = rnd(sim.slice(0, i ? 30 : 18), rng).name;
    }
    artist = a; why = hops > 1 ? `${hops} steps from ${base}` : `Near ${base}`; route = 'walk';
  }
  if (!ok(artist)) return null;
  const isNew = !p.known.includes(nm(artist));
  if (wantNew && !isNew) return null;
  const tracks = await src.topTracks(artist); if (!tracks.length) return null;
  const title = rnd(tracks.slice(0, 8), rng);
  const tags = (await src.artistTags(artist)).slice(0, 10);
  const scene = sceneOf(tags);
  return { artist, title, base, why, route, tags: tags.slice(0, 4), scene, isNew };
}

/* A familiar slot: an artist the listener already knows, from their seeds. */
async function familiar(p, src, rng) {
  const ok = a => a && !p.ban.includes(nm(a)) && !p.recent.includes(nm(a));
  for (let i = 0; i < 4; i++) {
    const artist = seedPick(p, rng); if (!ok(artist)) continue;
    const tracks = await src.topTracks(artist); if (!tracks.length) continue;
    const tags = (await src.artistTags(artist)).slice(0, 10);
    return { artist, title: rnd(tracks.slice(0, 8), rng), base: artist, why: 'From your taste', route: 'seed', tags: tags.slice(0, 4), scene: sceneOf(tags), isNew: !p.known.includes(nm(artist)) };
  }
  return null;
}

/* Checks the extension does after a candidate is drawn (pick() in rr.js). [rr] */
function admit(p, c, T, now, relax, picked) {
  if (c.tags.some(t => (p.tags[t] || 0) <= -1.5)) return 'tag off';
  const tw = c.tags.reduce((s, t) => s + (GENERIC.has(t) ? 0 : (p.tags[t] || 0)), 0);
  if (tw <= -2.5) return 'tag weights';
  if (c.scene && !relax) {
    const tmp = { ...p, plays: [...p.plays, ...picked.map(x => ({ s: x.scene }))] };
    if (shareOf(tmp, c.scene) > limitFor(p, c.scene, T, now)) return 'scene full';
  }
  return null;
}

/* Should the next slot be new or familiar? Keeps the mix near the layer's target, like rr.js's
   "enough new / enough familiar" check, but decides before drawing instead of rejecting after. */
function wantNewNow(p, picked, rng) {
  const tgt = LAYERS[p.layer].newShare;
  const W = [...p.plays.slice(-12).map(z => z.n), ...picked.map(x => x.isNew)].filter(x => x != null);
  if (W.length < 3) return rng() < tgt;
  return W.filter(Boolean).length / W.length < tgt;
}

/* ---- public API --------------------------------------------------------- */
/* next(): fill a queue of n tracks. Tries several candidates in parallel, like findFirst() in rr.js. */
export async function next(p, src, { n = 5, rng = Math.random, now = Date.now(), maxTries } = {}) {
  const lim = TIERS[p.tier] || TIERS.free;
  if (!lim.layers.includes(p.layer)) p.layer = lim.layers.at(-1);
  n = Math.min(n, lim.queue);
  const out = [], T = targets(p, now), rejects = {};
  const tries = maxTries || n * 12;
  for (let i = 0; i < tries && out.length < n; i++) {
    const relax = i > tries * 0.6;
    const wantNew = wantNewNow(p, out, rng) || !Object.keys(p.seeds).length;
    let c = await (wantNew ? candidate(p, src, rng, now, true) : familiar(p, src, rng)).catch(() => null);
    if (!c && relax) c = await candidate(p, src, rng, now, false).catch(() => null); /* thin profile: take what comes */
    if (!c) { rejects.none = (rejects.none || 0) + 1; continue; }
    if (out.some(x => nm(x.artist) === nm(c.artist))) continue;
    const r = admit(p, c, T, now, relax, out);
    if (r) { rejects[r] = (rejects[r] || 0) + 1; continue; }
    if (lim.explain === 'short') c.why = c.why.split(' · ')[0];
    out.push(c);
  }
  for (const c of out) { p.recent.push(nm(c.artist)); }
  p.recent = p.recent.slice(-60);
  return { tracks: out, rejects };
}

/* learn(): the listener's verdict on a track. kind is one of REWARD's keys.
   Also adjusts tag weights (tune() in rr.js) and seeds. */
export function learn(p, track, kind, { now = Date.now() } = {}) {
  const R = REWARD[kind]; if (!R) throw new Error('unknown feedback: ' + kind);
  const k = track.scene;
  if (k) {
    const s = decay(sc(p, k, now), now);
    let gain = 1;
    if (kind === 'full' || kind === 'part') { gain = 1 / (1 + shareOf(p, k) * 8); s.p = (s.p || 0) + R[0] * gain; } /* passive listening saturates [rr] */
    else s.a += R[0] * gain;
    s.b += R[1] * gain;
  }
  const d = kind === 'like' ? 1 : kind === 'full' ? 0.25 : kind === 'ban' || kind === 'far' ? -1 : kind === 'fast' ? -0.5 : 0;
  if (d) (track.tags || []).filter(t => !GENERIC.has(t)).slice(0, 3).forEach(t => { p.tags[t] = clamp((p.tags[t] || 0) + d * 0.5, -1.5, 2); });
  if (kind === 'like') addSeed(p, track.artist, 2, { known: false }); /* a liked discovery stays "new" for the mix, like rr.js */
  else if (kind === 'full') addSeed(p, track.artist, 0.5, { known: false });
  if ((kind === 'fast' || kind === 'far') && p.seeds[track.artist]) p.seeds[track.artist] *= 0.5; /* [guess] */
  if (kind === 'ban') { p.ban.push(nm(track.artist)); delete p.seeds[track.artist]; }
  p.plays.push({ s: k || null, k: kind, a: track.artist, n: !!track.isNew, t: now });
  if (p.plays.length > 120) p.plays.shift();
  return p;
}

/* Explain the profile in words: drives the "your radio" screen in every client. */
export function summary(p, now = Date.now()) {
  const T = targets(p, now);
  const scenes = Object.entries(T).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, w]) => ({ scene: k, share: Math.round(w * 100) }));
  const topSeeds = Object.entries(p.seeds).sort((a, b) => b[1] - a[1]).slice(0, 8).map(z => z[0]);
  return { tier: p.tier, layer: LAYERS[p.layer], scenes, topSeeds, known: p.known.length, sources: p.sources };
}
