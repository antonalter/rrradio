/* rrreco Worker: the shared service. One API for the extension, the web app and the Telegram app.
   Deploy as a Cloudflare Worker (wrangler.toml in this folder) next to the existing radio worker.

   Why a server at all, when core.js also runs in the client:
   - one cache of MusicBrainz/ListenBrainz answers for every listener (fewer calls, faster first track)
   - API keys (Spotify client secret, license checks) stay in env vars, out of client builds
   - one profile follows the listener from Telegram to Chrome to the web
   Clients may still run core.js locally (the extension does today) and sync the profile here.

   POST /v1/onboard   {picks?:{artists,scenes}, paste?, listenbrainz?, spotifyToken?, layer?, license?}
                      -> {pid, summary, tracks}
   POST /v1/next      {pid, n?, layer?}            -> {tracks}
   POST /v1/feedback  {pid, track, kind}           -> {summary}
   GET  /v1/profile?pid=...                        -> {summary, profile}
   GET  /v1/artist?name=...                        -> where from, since, labels, styles, members, from our open file
   GET  /v1/record?discogs=<release id>            -> year, label, credits and lore lines, with the "Data provided by Discogs." link
        (with LIVE_BRAINZ=1 both take ?mbid= and ask MusicBrainz live, as before)
   POST /v1/neighbours {seed, cands, k?}           -> the closest candidates and why (layers/neighbours.js)
   POST /v1/parity {items}                         -> items laid out one region at a time (Baggage Claim)
   Data layers and their licences: DATA-LAYERS.md. Secret DISCOGS_TOKEN (optional, Anton's personal token) lifts the Discogs limit.

   Bindings: PROFILES (KV), CACHE (KV). Secrets: LEMON_STORE_ID, CONTACT (for the User-Agent). */
import { next, learn, summary, LAYERS } from './core.js';
import { brainzSource } from './sources.js';
import { openSource } from './open.js';
import OPEN from './data/open.json' with { type: 'json' };
import { onboard, fromPicks, fromPaste, fromListenBrainz, fromSpotify } from './onboard.js';
import { dataLayers, neighbours, parity, DISCOGS_NOTICE } from './layers/index.js';
import { lore } from './layers/discogs.js';

const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' } });
const kvStore = (kv, ttl = 60 * 864e2) => ({ get: k => kv.get(k, 'json'), put: (k, v) => kv.put(k, JSON.stringify(v), { expirationTtl: ttl }) });
const MBID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function fetcher(env) {
  const ua = `rrradio-reco/0.1 ( ${env.CONTACT || 'https://rrrad.io'} )`; /* MusicBrainz asks for a contact in the User-Agent */
  return (url, init = {}) => fetch(url, { ...init, headers: { 'user-agent': ua, ...(init.headers || {}) } }).then(r => r.ok ? r.json() : Promise.reject(r.status));
}

/* Paid tier: a license key checked here, never trusted from the client. Same check as bg.js today.
   Lemon Squeezy closes to new sign-ups (shuts down 31 Mar 2027): swap this for Polar's license API
   (or Telegram Stars in the mini app) when the payments decision lands. Only this function changes. */
async function tierFor(license, env) {
  if (!license || !env.LEMON_STORE_ID) return 'free';
  const j = await fetch('https://api.lemonsqueezy.com/v1/licenses/validate', { method: 'POST', headers: { accept: 'application/json', 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ license_key: license }) }).then(r => r.json()).catch(() => ({}));
  const ok = j.valid && String(j.meta?.store_id) === String(env.LEMON_STORE_ID) && !['disabled', 'expired'].includes(j.license_key?.status);
  return ok ? 'paid' : 'free';
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return J({});
    const url = new URL(req.url), fetchJson = fetcher(env);
    /* Default: our own file built from free dumps (open.js), no MetaBrainz API calls, no fee.
       LIVE_BRAINZ = "1" switches back to the live MusicBrainz + ListenBrainz API: tests and non-commercial use only. */
    const live = env.LIVE_BRAINZ === '1';
    const src = live ? brainzSource({ fetchJson, store: kvStore(env.CACHE) }) : (globalThis.__rrOpen ??= openSource(OPEN));
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    const load = async pid => pid && /^[a-z0-9]{16,40}$/.test(pid) ? env.PROFILES.get('p:' + pid, 'json') : null;
    const save = (pid, p) => env.PROFILES.put('p:' + pid, JSON.stringify(p));

    if (url.pathname === '/v1/onboard') {
      const tier = await tierFor(body.license, env), parts = [], used = [];
      if (body.picks) { parts.push(fromPicks(body.picks)); used.push('picks'); }
      if (body.paste) { parts.push(fromPaste(body.paste)); used.push('paste'); }
      if (body.listenbrainz) { parts.push(await fromListenBrainz(body.listenbrainz, { fetchJson, tier })); used.push('listenbrainz'); }
      if (body.spotifyToken) { parts.push(await fromSpotify(body.spotifyToken, { fetchJson })); used.push('spotify'); }
      const p = onboard(parts, { tier, layer: body.layer ?? 1, sources: used });
      const pid = crypto.randomUUID().replace(/-/g, '');
      const { tracks } = await next(p, src, { n: 3 });
      await save(pid, p);
      return J({ pid, summary: summary(p), tracks, errors: parts.map(x => x.error).filter(Boolean) });
    }
    if (url.pathname === '/v1/next') {
      const p = await load(body.pid); if (!p) return J({ error: 'no profile' }, 404);
      if (body.layer != null && LAYERS[body.layer]) p.layer = body.layer;
      const r = await next(p, src, { n: body.n || 5 });
      await save(body.pid, p);
      return J(r);
    }
    if (url.pathname === '/v1/feedback') {
      const p = await load(body.pid); if (!p) return J({ error: 'no profile' }, 404);
      try { learn(p, body.track || {}, body.kind); } catch (e) { return J({ error: String(e.message) }, 400); }
      await save(body.pid, p);
      return J({ summary: summary(p) });
    }
    if (!live && url.pathname === '/v1/artist') {
      const a = src.facts(url.searchParams.get('name') || ''); if (!a) return J({ error: 'not found' }, 404);
      return J({ ...a, sources: { built: OPEN.built, data: 'MusicBrainz (CC0 part), Discogs data dump (CC0), Wikidata (CC0)' } });
    }
    if (!live && url.pathname === '/v1/record') {
      /* Discogs' own API is free; its answers live six hours and carry the "Data provided by Discogs." link (layers/discogs.js) */
      const id = Number(url.searchParams.get('discogs')); if (!(id > 0)) return J({ error: 'discogs release id' }, 400);
      const L = dataLayers({ fetchJson, store: kvStore(env.CACHE), shortStore: kvStore(env.CACHE, 6 * 3600), env, src: { mb: () => Promise.reject('off') } });
      const d = await L.discogs.release(id).catch(() => null);
      return d ? J({ ...d, lore: lore(d), notice: DISCOGS_NOTICE }) : J({ error: 'not found' }, 404);
    }
    if (url.pathname === '/v1/artist' || url.pathname === '/v1/record') {
      const mbid = url.searchParams.get('mbid') || ''; if (!MBID.test(mbid)) return J({ error: 'mbid' }, 400);
      /* Discogs answers live at most six hours (its terms); everything else 60 days */
      const L = dataLayers({ fetchJson, store: kvStore(env.CACHE), shortStore: kvStore(env.CACHE, 6 * 3600), env, src });
      const v = url.pathname === '/v1/artist' ? await L.artist(mbid) : await L.record(mbid);
      return v ? J({ ...v, notice: DISCOGS_NOTICE }) : J({ error: 'not found' }, 404);
    }
    if (url.pathname === '/v1/neighbours') return J({ list: neighbours(body.seed || {}, (body.cands || []).slice(0, 500), Math.min(50, body.k || 10)) });
    if (url.pathname === '/v1/parity') return J({ items: parity((body.items || []).slice(0, 1000)) });
    if (url.pathname === '/v1/profile') {
      const pid = url.searchParams.get('pid'), p = await load(pid); if (!p) return J({ error: 'no profile' }, 404);
      return J({ summary: summary(p), profile: p });
    }
    return J({ error: 'not found' }, 404);
  },
};
