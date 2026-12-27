/* rrradio · musickit worker · 27.12.2026 (branch claude/apple-isrc, not deployed)

   Two small jobs for the Apple Music player in game/players.js and app/players.js:

     GET /api/musickit-token        -> { token, exp }
         The developer token MusicKit JS needs. It is signed here, so the private key never reaches a page.
         The token carries an "origin" claim: Apple only accepts it on the pages listed in ORIGINS.
     GET /api/isrc?a=&t=&d=         -> { isrc, mbid } or { isrc: null }
         The ISRC of a record (a = artist, t = title, d = length in seconds, optional), from MusicBrainz (CC0).
         Apple's catalog finds a song by ISRC far more surely than by its name. Cached for 30 days.

   Secrets (wrangler secret put ...): MUSICKIT_TEAM_ID, MUSICKIT_KEY_ID, MUSICKIT_PRIVATE_KEY (the whole .p8 file).
   Vars (wrangler.toml): ORIGINS (comma list of pages allowed to ask), CONTACT (for MusicBrainz's User-Agent).

   Apple's rules (Developer Program License Agreement 3.3.6 D) are kept by the player, not here: Apple Music is never
   behind a payment, the listener starts playback and has play, pause and skip. See musickit/README.md. */

const MB = 'https://musicbrainz.org/ws/2/';
const DAY = 86400;

/* ---------- names, the same rules as players.js ---------- */
export const nm = s => String(s || '').toLowerCase().replace(/[([].*?[)\]]/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export const first = a => String(a || '').split(/,\s|\s&\s|\sfeat\.?\s|\sx\s/i)[0];
const credit = r => (r['artist-credit'] || []).map(c => (c.name || c.artist?.name || '') + (c.joinphrase || '')).join('');
export const artistOk = (have, want) => { const h = nm(have), w = nm(first(want)); return !!w && (h === w || h.includes(w) || w.includes(h) && h.length > 2) };
export const titleOk = (have, want) => { const h = nm(have), w = nm(want); return !!w && (h === w || h.startsWith(w + ' ') || w.startsWith(h + ' ')) };

/* ---------- the developer token (ES256 JWT, signed with WebCrypto) ---------- */
const b64u = bytes => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64uText = s => b64u(new TextEncoder().encode(s));

export async function signToken({ teamId, keyId, pem, origins = [], days = 30, now = Math.floor(Date.now() / 1000) }) {
  if (!teamId || !keyId || !pem) throw new Error('musickit key not set');
  /* a secret pasted on one line may keep its line breaks as the two letters \n */
  const body64 = String(pem).replace(/\\n/g, '\n').replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(body64), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const claims = { iss: teamId, iat: now, exp: now + Math.min(days, 180) * DAY };   /* Apple takes at most six months */
  if (origins.length) claims.origin = origins;
  const input = b64uText(JSON.stringify({ alg: 'ES256', kid: keyId })) + '.' + b64uText(JSON.stringify(claims));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(input));
  return { token: input + '.' + b64u(sig), exp: claims.exp };
}

let held = null;   /* one token per worker instance, signed again a day before it runs out */
async function tokenFor(env) {
  const now = Math.floor(Date.now() / 1000);
  if (held && held.exp - now > DAY) return held;
  held = await signToken({ teamId: env.MUSICKIT_TEAM_ID, keyId: env.MUSICKIT_KEY_ID, pem: env.MUSICKIT_PRIVATE_KEY, origins: origins(env), now });
  return held;
}

/* ---------- ISRC from MusicBrainz ---------- */
/* MusicBrainz asks for at most one request a second and a contact in the User-Agent */
let gate = 0;
const wait = async () => { const n = Date.now(), w = Math.max(0, gate - n); gate = Math.max(n, gate) + 1100; if (w) await new Promise(r => setTimeout(r, w)) };

export async function isrcFor({ a, t, d }, getJson) {
  if (!nm(first(a)) || !nm(t)) return { isrc: null };
  const q = s => '"' + String(s).replace(/["\\]/g, '\\$&') + '"';
  const j = await getJson(MB + 'recording?query=' + encodeURIComponent(`artist:${q(first(a))} AND recording:${q(t)}`) + '&limit=10&fmt=json');
  let hits = (j && j.recordings || []).filter(r => (r.score ?? 100) >= 80 && artistOk(credit(r), a) && titleOk(r.title, t));
  /* the same song often has several recordings: with a length, the closest one first (MusicBrainz counts in ms) */
  if (d > 0) hits = hits.filter(r => !r.length || Math.abs(r.length / 1000 - d) < Math.max(20, d * .1)).sort((x, y) => Math.abs((x.length || 0) / 1000 - d) - Math.abs((y.length || 0) / 1000 - d));
  const withIsrc = hits.find(r => r.isrcs && r.isrcs.length);
  if (withIsrc) return { isrc: withIsrc.isrcs[0], mbid: withIsrc.id };
  /* search answers do not always carry the ISRCs: ask for the best hit itself */
  for (const r of hits.slice(0, 2)) {
    const x = await getJson(MB + 'recording/' + r.id + '?inc=isrcs&fmt=json');
    if (x && x.isrcs && x.isrcs.length) return { isrc: x.isrcs[0], mbid: r.id };
  }
  return { isrc: null, mbid: hits[0] ? hits[0].id : null };
}

/* ---------- the worker ---------- */
const origins = env => String(env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
const head = (env, req) => {
  const o = req.headers.get('origin'), ok = o && origins(env).includes(o);
  return { 'content-type': 'application/json', 'vary': 'origin', ...(ok ? { 'access-control-allow-origin': o } : {}) };
};
const J = (o, s, h) => new Response(JSON.stringify(o), { status: s, headers: h });

export default {
  async fetch(req, env, ctx) {
    const u = new URL(req.url), h = head(env, req);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { ...h, 'access-control-allow-methods': 'GET', 'access-control-max-age': '86400' } });
    if (req.method !== 'GET') return J({ error: 'method' }, 405, h);
    /* only the listed pages: a token signed for rrradio stays with rrradio */
    const from = req.headers.get('origin');
    if (from && !origins(env).includes(from)) return J({ error: 'origin' }, 403, h);

    if (u.pathname === '/api/musickit-token') {
      try { const t = await tokenFor(env); return J(t, 200, { ...h, 'cache-control': 'no-store' }) }
      catch (e) { return J({ error: 'not set up' }, 503, h) }
    }

    if (u.pathname === '/api/isrc') {
      const a = (u.searchParams.get('a') || '').slice(0, 200), t = (u.searchParams.get('t') || '').slice(0, 200), d = Math.round(+u.searchParams.get('d') || 0);
      const cache = globalThis.caches && caches.default;
      const key = new Request('https://isrc.cache/' + encodeURIComponent(nm(first(a)) + '|' + nm(t) + '|' + Math.round(d / 10)));
      const hit = cache && await cache.match(key);
      if (hit) return J(await hit.json(), 200, h);
      const ua = `rrradio-musickit/0.1 ( ${env.CONTACT || 'https://antonalter.github.io/rrradio/'} )`;
      const getJson = async url => { await wait(); const r = await fetch(url, { headers: { 'user-agent': ua, accept: 'application/json' } }); if (!r.ok) throw new Error('mb ' + r.status); return r.json() };
      try {
        const out = await isrcFor({ a, t, d }, getJson);
        /* an answer, found or not, is kept 30 days; a failure is not kept, so the next listener tries again */
        if (cache) { const put = cache.put(key, new Response(JSON.stringify(out), { headers: { 'cache-control': 'max-age=' + 30 * DAY } })); ctx && ctx.waitUntil ? ctx.waitUntil(put) : await put }
        return J(out, 200, h);
      } catch (e) { return J({ error: 'busy' }, 502, h) }
    }

    return J({ error: 'not found' }, 404, h);
  }
};
