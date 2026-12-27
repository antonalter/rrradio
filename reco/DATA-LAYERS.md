# Data layers for the track pool and the recommender (27 Dec 2026)

Anton asked to connect all public sources (27 Dec). This branch adds them to `reco/` as layers next to what was there
(MusicBrainz + ListenBrainz in `sources.js`). Nothing here is live: the worker is a draft (`wrangler.toml`), the game does not call it yet.

## Layers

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
2. MetaBrainz account: metabrainz.org/supporters → sign up → Stealth Start-Up (or Non-profit if the project stays donation-only and open). Before the public paid launch, look at Bronze.
3. Terms page of the site and the app: add the Discogs notice (`NOTICE` in `layers/discogs.js`).
4. Last.fm only if wanted: a mail to partners@last.fm asking for commercial use.

## Tests

`cd reco && npm test` runs without the network: CC0 whitelist, the 6-hour rule, the credit link, joining MusicBrainz, Wikidata and Discogs, a failing source, closeness reasons, parity.
