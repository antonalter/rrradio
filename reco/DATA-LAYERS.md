# Data layers for the track pool and the recommender (27 Dec 2026)

Anton asked to connect all public sources (27 Dec). This branch adds them to `reco/` as layers next to what was there
(MusicBrainz + ListenBrainz in `sources.js`). Nothing here is live: the worker is a draft (`wrangler.toml`), the game does not call it yet.

## No fee to MetaBrainz (27 Dec, Anton: no $100 a month)

The recommender no longer calls the MusicBrainz or ListenBrainz API. It reads `data/open.json`, our own file, built offline from
free dumps (`open.js`, `tools/mb_cc0.py`, `tools/discogs_cc0.py`, `tools/build_open.py`). Cost: €0.

- MusicBrainz JSON dump (artist.tar.xz, about 2 GB, twice a week at data.metabrainz.org): only the CC0 part is kept (ids, country, city,
  since when, members, labels, links to Discogs and Wikidata). Its tags, genre tags, ratings and annotations are CC BY-NC-SA, non-commercial,
  and are dropped before anything is written. MetaBrainz asks commercial users of CC0 data for support "on a moral basis rather than a legal one".
- Discogs monthly dump: CC0 in full. Gives labels, credits, genres and styles (our tags now) and track titles (ordered by how many releases carry them).
- Wikidata, CC0: genres, labels, city, asked once per build.
- "Similar" is our own measure (`layers/neighbours.js`): shared credits, label, members, styles, city, years. ListenBrainz similarity is gone
  from the paid path: I couldn't find a licence for ListenBrainz data that allows commercial use, so it stays off until MetaBrainz confirms one.
- `LIVE_BRAINZ = "1"` in the worker switches back to the live MusicBrainz + ListenBrainz API, for tests and non-commercial use only.
- The Discogs API (lore beside the record) stays: it is free, under the rules in the table below. `GET /v1/record?discogs=<release id>`.

Build: `cd tools && python3 mb_cc0.py && python3 discogs_cc0.py && python3 build_open.py`, then deploy the worker again.

## Layers (the live table, kept for reference; MusicBrainz and ListenBrainz rows apply only with LIVE_BRAINZ=1)

| Layer | Source | What we take | Licence and rules | Limits, cost |
|---|---|---|---|---|
| Ids | MusicBrainz (`layers/brainz.js`) | artist and recording ids, country and city of the artist, first release, its label, ISRC, the links to Discogs and Wikidata | Core data CC0. Commercial users are asked to become MetaBrainz supporters | 1 request/s, User-Agent with contact. Stealth Start-Up or Non-profit tier $0, Bronze from $100/month once a public product earns money |
| Similarity | ListenBrainz (`sources.js`) | similar artists, artist tags, tag radio, top recordings | MetaBrainz data, same supporter rule | about 4 requests/s, backoff on 429 |
| Facts and credits | Discogs API (`layers/discogs.js`) | year, label and catalogue number, format, credits (producer, mixing, mastering), versions, track list | CC0 fields only. No images, user data or marketplace data. Nothing shown older than 6 h, cache at most 6 h. "Data provided by Discogs." next to each fact, linked to the release page, no nofollow. Notice in the terms: `NOTICE` in discogs.js. Not sold as such and the app must not charge for what is only Discogs data | 60/min with a personal token, 25/min without. Search needs the token |
| Own base of facts | Discogs monthly data dump (`tools/discogs_cc0.py`) | the same facts plus genres and styles, for every artist in the base, kept as long as we want | CC0 | free, about 10 GB a month to read, output a few MB |
| City and scene | Wikidata (`layers/wikidata.js`) | where an artist or band comes from, country, genres, labels, since when | CC0 | one query at a time, User-Agent with contact, free |

Not connected, and why:
- **Last.fm**: its API terms ask commercial users to write to partners@last.fm first. rrradio has a paid tier, so only after their written yes.
- **Spotify audio features**: closed to new apps since November 2024.
- **AcousticBrainz**: closed in 2022. Tempo and key can only come from our own analysis of audio we have the right to (the local library), not from YouTube.

## Who feeds what

- **Live** (the curated air of a place, the same for everybody): the place's canon on the radio server, grown with neighbours of the curator's seeds
  (`neighbours()` over credit, label, ListenBrainz similarity, tags, city, era). Baggage Claim is laid out by `parity()`: ten regions, ten per cent each, by the artist's country in MusicBrainz.
- **For You** (personal): the listener's likes go through `core.js` as before (ListenBrainz similar artists, tag radio); the candidates are then re-ranked by `neighbours()`, and the reason ("the same producer", "the same label, a year apart") can be shown.
- **Lore beside the record** (story.js in the game): `GET /v1/record?mbid=` gives lines like "Released in 2025 on Modern Love (LOVE 123)", "Mastering: Matt Colton", each with its Discogs credit link; `GET /v1/artist?mbid=` gives the city, the years and the scenes with links to MusicBrainz, Wikidata and Discogs.

## Worker endpoints added

`GET /v1/artist?mbid=`, `GET /v1/record?mbid=`, `POST /v1/neighbours {seed, cands, k}`, `POST /v1/parity {items}`. Discogs answers use a KV entry with a 6-hour expiry, everything else 60 days.

## Anton's steps (accounts are his)

1. Discogs token, optional, for 60 requests a minute and search: discogs.com → Settings → Developers → "Generate new token". Then `npx --yes wrangler@4 secret put DISCOGS_TOKEN --env test` in `reco/` (the token is typed at the prompt, never into a chat). Without it everything works slower and without search.
   Deploy of the test copy: `npx --yes wrangler@4 login`, then `npx --yes wrangler@4 deploy --env test` in `reco/`.
2. MetaBrainz: nothing needed, no account and no fee, since we use only the CC0 dumps. A donation when rrradio earns is a kind gesture, not a condition.
3. Terms page of the site and the app: add the Discogs notice (`NOTICE` in `layers/discogs.js`).
4. Last.fm only if wanted: a mail to partners@last.fm asking for commercial use.

## Tests

`cd reco && npm test` runs without the network: CC0 whitelist, the 6-hour rule, the credit link, joining MusicBrainz, Wikidata and Discogs, a failing source, closeness reasons, parity.
