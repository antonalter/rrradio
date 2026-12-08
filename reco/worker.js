/* rrreco Worker: the shared service. One API for the extension, the web app and the Telegram app.
   Deploy as a Cloudflare Worker (wrangler.toml in this folder) next to the existing radio worker.

   Why a server at all, when core.js also runs in the client:
   - one cache of MusicBrainz/ListenBrainz answers for every listener (fewer calls, faster first track)
   - API keys (Last.fm, Spotify client secret, Lemon Squeezy) stay in env vars, out of client builds
   - one profile follows the listener from Telegram to Chrome to the web
   Clients may still run core.js locally (the extension does today) and sync the profile here.

   POST /v1/onboard   {picks?:{artists,scenes}, paste?, listenbrainz?, lastfm?, spotifyToken?, layer?, license?}
                      -> {pid, summary, tracks}
   POST /v1/next      {pid, n?, layer?}            -> {tracks}
   POST /v1/feedback  {pid, track, kind}           -> {summary}
   GET  /v1/profile?pid=...                        -> {summary, profile}

   Bindings: PROFILES (KV), CACHE (KV). Secrets: LASTFM_KEY, LEMON_STORE_ID, CONTACT (for the User-Agent). */
import { next, learn, summary, LAYERS } from './core.js';
import { brainzSource } from './sources.js';
import { onboard, fromPicks, fromPaste, fromListenBrainz, fromLastfm, fromSpotify } from './onboard.js';

const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' } });
const kvStore = kv => ({ get: k => kv.get(k, 'json'), put: (k, v) => kv.put(k, JSON.stringify(v), { expirationTtl: 60 * 864e2 }) });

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
    const src = brainzSource({ fetchJson, store: kvStore(env.CACHE) });
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    const load = async pid => pid && /^[a-z0-9]{16,40}$/.test(pid) ? env.PROFILES.get('p:' + pid, 'json') : null;
    const save = (pid, p) => env.PROFILES.put('p:' + pid, JSON.stringify(p));

    if (url.pathname === '/v1/onboard') {
      const tier = await tierFor(body.license, env), parts = [], used = [];
      if (body.picks) { parts.push(fromPicks(body.picks)); used.push('picks'); }
      if (body.paste) { parts.push(fromPaste(body.paste)); used.push('paste'); }
      if (body.listenbrainz) { parts.push(await fromListenBrainz(body.listenbrainz, { fetchJson, tier })); used.push('listenbrainz'); }
      if (body.lastfm) { parts.push(await fromLastfm(body.lastfm, { fetchJson, apiKey: env.LASTFM_KEY, tier })); used.push('lastfm'); }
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
    if (url.pathname === '/v1/profile') {
      const pid = url.searchParams.get('pid'), p = await load(pid); if (!p) return J({ error: 'no profile' }, 404);
      return J({ summary: summary(p), profile: p });
    }
    return J({ error: 'not found' }, 404);
  },
};
