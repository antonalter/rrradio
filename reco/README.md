# rrreco: one recommender for the extension, the web app and Telegram

First version (0.1.0, 9 Dec 2026). Prototype: tested against a built-in fake music graph and mocked
API answers, **not yet against the live MusicBrainz/ListenBrainz APIs** (the build machine had no
network access to them). Things I chose without evidence are marked `[guess]` in the code;
things copied from the extension are marked `[rr]`.

## What it is

The extension (rr.js 6.19.1) already holds the best recommendation logic in the project, but it is
locked inside a 1.6 MB minified content script and works only on YouTube. The web app and the
Telegram app have none: they play a curated server feed. `reco/` pulls that logic out into small
plain-JS modules that run anywhere:

| File | What it does | Runs in |
|---|---|---|
| `core.js` | Taste model, novelty dial, candidate generation, feedback learning. No network. | everywhere |
| `sources.js` | MusicBrainz + ListenBrainz adapter with caching and rate limits | everywhere |
| `onboard.js` | Fast setup: picks, pasted playlist, ListenBrainz/Last.fm username, Spotify | everywhere (Last.fm: server only) |
| `worker.js` | Shared service: `/v1/onboard`, `/v1/next`, `/v1/feedback`, `/v1/profile` | Cloudflare Worker |
| `setup.html` | The 30-second setup screen plus a rate-and-retune queue | browser, Telegram webview |
| `test/` | 12 tests, `npm test` (Node 20+) | Node |

```
 Chrome extension ─┐                      ┌─ MusicBrainz (artist ids, CC0)
 Web app ──────────┼─> rrreco Worker ─────┼─ ListenBrainz (similar artists, tags, top tracks)
 Telegram app ─────┘   core.js + KV cache └─ Last.fm / Spotify (import only, keys stay on server)
```

Clients can also run `core.js` locally and only sync the profile (the extension works this way
today). The profile is plain JSON, so it fits chrome.storage, Telegram CloudStorage or Workers KV.

## How it recommends (ported from rr.js)

1. **Profile**: seed artists (weighted), artists you already know, tag weights, and per-scene
   evidence counters (for/against) with a 21-day half-life. 25 scenes, same as the extension.
2. **Each slot** first decides: new or familiar? It keeps the mix at the novelty dial's target
   (Core 20% new, Orbit 38%, Drift 70%, Void 88%). The extension rejected candidates after drawing
   them; this version decides first, which removed a stall I hit in testing.
3. **New slot**: either walk the similar-artist graph from a seed (1 hop for Core/Orbit, 2-3 for
   Drift/Void) or take an under-served scene and pull an artist from one of its tags, deeper
   popularity pages for higher layers. Known artists are dropped.
4. **Checks**: banned artists and tags, recent repeats, scene caps so no scene takes over.
5. **Learning**: love +2, finished +0.55 (saturating), skip, fast skip, "never". Loves add seeds
   and lift the track's tags; fast skips halve a seed.

Simulated check (fake graph, 40 tracks per layer): new share Core 0.19, Orbit 0.38, Drift 0.59,
Void 0.81. A listener who loves kraut and fast-skips techno sees kraut go from about 1 in 15 to
most of the queue within 60 tracks.

## Fast setup, in the order the screen offers it

1. **Pick** 1+ artists and/or scenes. No account, always works.
2. **Paste a playlist**: "Artist - Title" lines, "Title by Artist", numbered lists, Exportify CSV.
   Playlist links (Spotify/Apple/YouTube) are skipped for now: TODO, resolve them on the server.
3. **Username**: ListenBrainz (public, free) or Last.fm (server key).
4. **Spotify login**: kept, but see the flag below.

## Flags: please read

- **Last.fm key**: the extension still ships one, XOR-obfuscated in `cfg.js` and decoded in `bg.js`.
  Anyone can recover it. rr.js notes Last.fm has refused that key since 19.11.2026 (error 33), so it
  should be revoked and replaced. In rrreco the key lives only in the Worker's `LASTFM_KEY` secret.
  Last.fm's API terms only allow non-commercial use without a separate deal with them (I couldn't
  load the terms page to quote it, so confirm before the paid tier uses Last.fm data).
- **The brief said "Last.fm similar artists", but since 6.15.0 the extension takes similar
  artists, tags and top tracks from ListenBrainz/MusicBrainz.** rrreco does the same. MusicBrainz
  core data is CC0. MetaBrainz asks commercial users to contact them; plan on a supporter agreement
  before charging.
- **Spotify login** is limited to 5 users per app in development mode and needs Premium (Spotify,
  Feb 2026). It can't be the main onboarding path for a public product until Spotify grants extended
  access, which is why paste and picks come first.
- **Extension source**: the repo only has a minified zip (v6.2.0; the v6.19.1 builds are in the
  project files). rr.js is readable enough to port from, but the real source appears to live outside
  this repo (`~/claude_process/irradiation` on the owner's Mac, per `rr.py`). Moving it into the
  repo would let the extension import `reco/core.js` instead of keeping a second copy.
- **Tier split** (`TIERS` in core.js) is a guess: free = Core/Orbit/Drift, 150 history artists,
  imports (Last.fm, Spotify, loved tracks), 1 profile, short "why"; paid = Void, 1000 history
  artists, 8 profiles, full explanations. The paid check still uses Lemon Squeezy like bg.js; it is
  one function (`tierFor` in worker.js) to swap for Polar or Telegram Stars.

## Try it

- `npm test` in `reco/`.
- Serve the repo root (`python3 -m http.server`) and open `/reco/setup.html` (demo graph),
  `/reco/setup.html?live` (real data straight from the browser; CORS on labs.api.listenbrainz.org
  is unverified), or `?api=https://<worker>` once the Worker is deployed. `&tier=paid` unlocks Void.

## Not done yet

- Not tested against live APIs; not deployed (`wrangler.toml` has TODO KV ids).
- Only the "taste" station is ported. Deep threads, Clock, Fresh/arrivals, moods and the club/tube
  rooms stay in the extension for now.
- Picked artists don't yet push their own scene up (only picked scenes and imported tags do).
- Playlist links, Apple Music import, profile sign-in (Telegram id / extension id) and rate limits
  per listener on the Worker.
