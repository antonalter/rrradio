# rrradio · musickit worker

A small Cloudflare Worker for the Apple Music player (`game/players.js`, `app/players.js`). Branch `claude/apple-isrc`, 27.12.2026. Not deployed, and Apple Music stays off (`CFG.apple: false`) until the key is in place.

- `GET /api/musickit-token` → `{ token, exp }`: the MusicKit developer token, ES256, signed here with the private key, 30 days, with an `origin` claim so Apple accepts it only on the pages in `ORIGINS`.
- `GET /api/isrc?a=&t=&d=` → `{ isrc, mbid }`: the record's ISRC from MusicBrainz (CC0), cached 30 days. The player then asks Apple's catalog `songs?filter[isrc]=…` and falls back to a name search where the artist and title must agree and the closest length wins.

## Anton's steps (needs his Apple and Cloudflare accounts)

1. Join the Apple Developer Program (developer.apple.com, $99 a year).
2. Certificates, Identifiers & Profiles → Identifiers → + → **Media IDs** → description `rrradio`, identifier e.g. `media.io.github.antonalter.rrradio`, tick **MusicKit**.
3. Keys → + → name `rrradio MusicKit`, tick **Media Services (MusicKit, ShazamKit, Apple Music Feed)** → Configure → pick the Media ID → Register → **Download** the `.p8` file (Apple gives it once). Note the **Key ID**; the **Team ID** is under Membership details.
4. In a terminal, in this folder:
   ```
   npx wrangler login
   npx wrangler deploy
   npx wrangler secret put MUSICKIT_TEAM_ID
   npx wrangler secret put MUSICKIT_KEY_ID
   npx wrangler secret put MUSICKIT_PRIVATE_KEY < ~/Downloads/AuthKey_XXXXXXXXXX.p8
   ```
   The worker is then at `https://rrradio-musickit.<your workers subdomain>.workers.dev` (the player expects `rrradio-musickit.rrradio.workers.dev`; set `appleApi` in `CFG` if it differs). Opening `/api/musickit-token` there should show a token.
5. Then `CFG.apple = true` in a test copy, sign in with an Apple Music subscription and play.

Never commit the `.p8` file or paste it into a chat.

## Apple's rules that the player keeps (Developer Program License Agreement 3.3.6 D)

- No payment for, or indirect monetising of, access to Apple Music: never behind Deepot or a paid plan.
- Full songs, the listener starts playback and has play, pause and skip (so not in the live city).
- No downloading or changing the music, no sync with other content (ask Apple about the tunnel rides), MusicKit JS loaded from Apple, not re-hosted.

Tests: `npm test` in this folder (no network).
