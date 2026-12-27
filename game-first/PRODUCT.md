# rrradio: the product, as of v30 (26 Dec 2026)

This file is for whoever continues the work, person or AI. It describes what rrradio is, how it is built, what is done and what is
planned. The version notes (V26.md … V30.md, in this folder) say what changed in each version. Where this file and the code differ,
the code is right and this file should be fixed.

Owner: Anton Alter. Everything that changes the live site, takes money, or speaks for the project waits for his yes.

---

## 1. What rrradio is

A radio for everybody that is also a small city you travel through. The music is records on YouTube (with YouTube's own ads; YouTube
Premium plays without them). The same idea runs in three places that share code and taste:

- **The game**, at `/game/` (this folder): a metro city of 7 stations and 42 places. The camera rides through each place by itself; you can
  look round, walk, stay.
- **The app and the small stations**, at `/app/` and `/radio/`: the same air as a plain player and 149 small one-sound stations.
- **The browser extension**, `rrradio-extension.zip` (source in `antonalter/rrradio-src`): the radio in a side panel, with the same keys.
- **The curator**, at `/curator/`: Anton's admin for the air. It asks for the owner key. Do not change it from game work.

Two kinds of listening, everywhere:
- **Live**: the curated air of a station or place, the same for everybody at the same moment, ordered by the clock (`air.js`).
- **For you**: your own ride, tuned track by track by what you do (`me.js`): love, never, not the vibe, focus, depth (Core, Orbit, Drift, Void).

## 2. Rules that hold everywhere

- **YouTube:** never block or hide YouTube ads; nothing is ever drawn over the player (no overlay, no opacity); the player is at least
  200 x 200 and stays visible and playable. When the player sits "in" a screen of a room it is still a plain iframe, square to the viewer.
- **No data collected:** a browser is recognised by a random id in localStorage (`rr-id`, `trial.js`), never by fingerprinting.
  Weather uses one outside service (Open-Meteo) with the coordinates of the time zone's city, never the listener's own location.
  Nothing is stored about the listener on any server by the game.
- **Nobody is blocked yet.** `trial.js` has `GATE = false`. Payments are a separate contract (`window.RRPass`, features
  `stations`, `depot`, `drill`, `tune`), not live. Planned price: free week, then 1 EUR the first month, then 3 EUR a month; anonymous
  donations. Nothing here takes money.
- **Workflow:** every change goes first to a test copy (`/game-v30/` now), built from branch `claude/game-v30`. `/game/` is replaced only
  after Anton says yes in his main chat. Each live version is kept on a branch (`claude/game-v27-live`, `claude/game-v28`, `claude/game-v29`)
  so it can be rolled back. Commits carry the Co-Authored-By trailer of the model that made them.

## 3. The city: 7 stations, 42 places

Each station is a sound and a building; each has six places (rooms). Station keys are used in code (`club/mirror` is a place of `club`).

| Key | Station | Sound | Places |
|---|---|---|---|
| `fresh` | Arrivals | new releases, techno, pop, dub, hip-hop, noise | Night Flight, Duty Free, Layover, Moving Walkway, Turbulence, Long Haul |
| `tube` | Lakefield | post-punk, psychedelic, folk, shoegaze, noise rock | North Pier, Acid Lido, Boathouse, Fog Signal, The Weir, Croft Landing |
| `global` | Global Groove | cumbia, afrobeat, MPB, calypso, tarab, city pop | Cumbia Crossing, Lagos Arcade, Tropic Passage, Calypso Yard, Cairo Roof, Kissa |
| `club` | Union Sq | disco, house, minimal, EBM, soul | Mirror Hall, Third-Floor Flat, Jack's, Silvercity, Dungeon, Launderette |
| `clock` | State Library | ambient, neoclassical, library music, space ambient | Reading Room, Planetarium, Chamber Hall, Film Room, Archive, Silent Cell |
| `cellar` | Haunted Powerhouse | industrial, drone, dark ambient, modular, musique concrète | Long Cable, Patch Bay, Relay Room, Cooling Tower, Tape Room, Turbine Hall |
| `taste` | Deepot (7th, the supporters' station) | soul, hip-hop, r&b, dub, trip-hop, synthwave | Soul Shed, Beat Depot, Velvet Car, Dub Siding, Smoke Carriage, Midnight Coupé |

Texts of each place (tags, what plays, its story, in Russian and English) are in `places.json`; Anton's edits on the review board win.
The 149 small stations of `/radio/` are rooms too (`app/rrsites_*.js`); some of them are reachable from the game.

Planned (research in the city artifact, see section 9): Union Sq in the middle with three rings round it; one transport per branch
(retro tram, cable car over the Global quarters, paternoster in the library, ferry at Lakefield, conveyor in the Powerhouse, people
flying at Arrivals, turntable depot at Deepot); new Global quarters. Open question to Anton: Deepot as a taste lab with the six cars
as listening rooms inside it.

- **Design (Anton, 26 Dec, 23:33):**
  1. One tunnel. The tunnel drawn behind the Player (level 1) and the tunnel of the Ride (level 2) are the same drawing: the same ribs,
     in the same places, from the same eye. Going from one to the other is one tunnel changing, never a cut.
  2. The map is made the same way. It is not flat: it lies on the ribs of the tunnel, as their minimal reading. No stars; only the
     thin ribs.
  3. Everything moves like film: every move from one place or state to another flows smoothly, so that it looks wonderful. No jumps.
- **Controls (Anton, 26 Dec, 23:30):** the buttons stand round Play like a clock face: Focus at 12, info at 1:30, Next at 3, the X
  (never) at 4:30, Not the vibe at 6, the heart at 7:30, Previous at 9, the flag at 10:30. The four depths (Core, Orbit, Drift, Void)
  fold into one button that slides them out (depth.js), to save room on small screens.



### The record (Anton, 26 Dec, 22:30)
- In the Player and the Ride the cover is always there, round, as the label of a record: it fills the innermost ring, the ring of Union Sq, exactly, with a small hole in the middle. The station ribs round it are the grooves. Many releases are photographed as a record, so the picture reads naturally.
- A tap on the label or a swipe up opens the record as a page of its own over everything: the cover big, and under it what is known of the record and its artist, scrolled as one page on every device. A tap anywhere on it (not on a link) or Esc puts the record back.
- For the curious, quietly under the record's name and on the record's page: the digital release on Bandcamp and the release on Discogs (vinyl, other pressings), only the exact pages MusicBrainz' open data names; the artist's or label's page when that is all there is. No prices, no store (Anton, 27 Dec, 00:52).
- The round cover is the Player's alone. In Ride the records are only at the side, in the tunnel's queue; in the City there is no cover at all (Anton, 27 Dec, 01:11).
- Dreamachine (Anton, 27 Dec, 01:58 and 02:01), at the six places of Lakefield only: a slotted cylinder on the turntable and a warm light that rises and falls 8 to 13 times a second, for closed eyes. Never by itself: its button, then the epilepsy warning confirmed every time. Soft sine, brightness changing by under 9% of the screen's range (under WCAG's flash), warm amber, low to start; Stop always on screen, any key or tap stops, 12 minutes at most, none with reduce motion; YouTube's player stays above it.
- The tonearm (Anton, 27 Dec, 02:03): J or a double tap folds every station from its ring into one diagonal line, Deepot at the pivot, Arrivals at the needle on the record, the names stepping down its right side; again, and they go back to their rings.
- Every ring is audio-reactive, except the one that shows its six places. At rest they make one turning record together: the cover label turns at 33⅓ rpm while the record plays (a GPU transform, stopped when the record stops, in the small window and when the page is hidden) (Anton, 27 Dec, 01:56).
- The six places fill their station's half-ring evenly, so the two stations of a ring make one mirrored figure of twelve; names outside their ring, larger; a half-ring lights while pointed at and while the buttons are out; Union Sq's ring lights whole (Anton, 27 Dec, 01:51).
- Union Sq's six places sit on the rib just outside the label, all round it, their names outside, never under the cover.
- In the Ride only the station you are at stays on the map, its rib and its six places.
- In the Player and the Ride, when nobody touches anything, the map goes after two seconds and the label five seconds later; any touch, move or key brings them back. The sleeve in front goes back at the next touch anywhere.
- Nothing of the City in the Player: no pictures of places floating by when idle, no card of the place, no Stay here, no shelves, no camera buttons. Only the ribs, the map on them, the label and the controls.
- The map uses the line's own manner: thin ribs in each station's colour, dots dark and ringed in that colour (filled where you are), names in the page's typeface and the station's colour.

### Keys on a computer (v32, Anton 26 Dec: tracks change from the keyboard by themselves)
- Space or K: play or pause. The play key of the keyboard does the same.
- → and ←, or N and H, or the next and back media keys: the next record, the one before.
- Shift with → and ←, or comma and dot: ten seconds on or back. Home: from the start. ↑ ↓: volume. U: sound off and on.
- L: love it. X or B: not here. F: Focus. M: not the vibe. G: I know this. [ and ]: the depth of search.
- Shift with 1, 2, 3: Player, Ride, City. 1 to 7: the stations. C: the map. O: all places. Y: your Deepot. T: your ticket.
- In the Player and the Ride a tap in the middle (Union Sq) or a swipe up brings the cover forward over Union Sq; a tap on it, a swipe down or Esc puts it back.
- I and Q: about the record, the queue. R: about this place. S: settings. ?: this list. P: platform. W, A, D, + and −: walk and turn. Esc: close.

## 4. The four levels of the interface (target design, 26 Dec; being built in v30 and later)

One engine, four levels; each grows out of the one before. Minimal everywhere; every control hides when you do nothing, on every
level and device, and comes back on a touch, a move of the mouse or a key.

1. **L1 Player.** Cover, title, artist, queue and every player function. Behind it the tunnel rings, and over them a thin transit map
   drawn as a constellation: the six main stations always shown, the places floating in when you point at a station (per radius).
   The queue moves with buttons.
2. **L2 Metro ride.** The same map becomes the 3D tunnel; a strip along the track is the queue, and a swipe along it moves through it,
   as in the extension.
3. **L3 The game.** The city as it is now, with everything built in (people, props, screens, posters, weather, sky).
4. **L4 Diggers' lab (paid supporters, later).** Your own room, your tag, tuning by faders, your own DNA of taste. Uses the RRPass
   contract; it must not block anyone until Anton turns payments on.

**First visit:** every new browser (no `rr-first` yet) lands in the Arrivals hall and learns, playfully and lightly, only how to steer:
as if you just landed. It runs once by force; later visits can skip it. No data is collected for this.

**Control layout (target, all levels):**
- play/pause in the middle; **Focus** above it; **Not the vibe** below it
- back and forward on either side, where they are now
- **Love** on one side, **Never this track** (a cross) on the other
- small **flag** (wrong station or report) and **info** buttons hidden at the bottom; info also opens with a swipe up

**Keys (game, same as the extension):** Space or K play and pause; N, H next and back; ← → ten seconds; Home from the start; ↑ ↓ volume;
U sound off; L love; B not here (this artist no longer plays in this place); M not the vibe; F focus; G I know this; Y your Deepot;
O all places; 1 to 7 stations; [ ] depth; I, Q about the record, queue; R about this place; C map of the city; S, ? settings, keys;
P platform; T your ticket; W, + and − walk; A, D turn the camera; Esc close.

## 5. Graphics

- **Rooms** are WebGL meshes made of a few lines of geometry each (`app/rrsites_*.js`, plus `rooms.js` here) with a small kit in
  `rrsites.js`: `box`, `rod`, `disc`, `lathe`, `quad`, `surf`, `glow`, `lamp`, `word`, `pane`, and `at(x, y, z, yaw, fn)` to place.
  Vertices are 14 floats (position, normal, ink, light, glow, sound band, motion). Inks are per room (T, K, X), the station colour (C)
  and the page ink (F). Sound moves light and a few things in the shader; walls stand still.
- **The ride** (`cruise.js`, `lobe()`): in down the middle from the door to the deep point, a stop there when the place has a screen,
  a turn round a circle beside the path, back to a third, out through the ring to the next place. `spec()` gives r, z0, deep.
- **Things in rooms** (`props.js`, v30): placed per shot of that ride, not along walls. The arrival at the end of the way in (DJ booth,
  cinema screen with projector, slab, TV with sofa, departures monitor, wall of old TVs), one thing passed at the edge of the frame,
  floor lights leading in, corners where the camera looks during the turn. Each is placed only where it is free, on the floor or stage
  under it, and (for the arrival) seen whole from where the camera stops. Rooms with their own screen (Film Room, terminal) keep it.
- **The screen of a place:** `RRSites.screens[place]`; `cruise.js wallFit()` sets the YouTube player into it while it faces the camera
  and is at least 358 x 202 on the page, else the player goes back to its corner.
- **People** (`rrfolk.js`, `rrcast.js`, `moves.js`, `rrcrowd.js`): bodies with layered clothes and printed T-shirts, one base of
  movement for all, behaviour and crowd size per station.
- **Around you:** `around.js` (what is behind you), `sky.js` (sun, moon with phase, light of the hour, weather), `ticket.js`
  (our feature posters in the logo's drawing), `travel.js`, `atlas.js` (the map).
- **Known glitches to fix (stage 3):** hard red cast in Silvercity; some geometry and shader artefacts Anton listed on the board.
- **Checking shots without a GPU:** the cloud browser used by Claude has no WebGL, so rooms fall back to 2D there. A software renderer
  (`render.js`, kept outside the repo in the project files, folder `rrradio-v30`) builds each room with this same code in Node and draws
  stills of the ride (push, dwell, orbit). In a real browser `#still=<place>&s=push&u=0.5` (still.js) shows the same.

## 6. Code map (this folder)

| File | What it is |
|---|---|
| `index.html` | the page; loads `../app/*` with `<base href="../app/">`, game files as `../game-first/*.js?v=` |
| `cruise.js` | the director: state, the ride, the player, the line, panels, keys, settings |
| `rrstage.js` | the picture between places: platform, doors, the way in |
| `rrsites.js` | WebGL room engine and the kit; `RRLook` (camera) is read from here |
| `rooms.js`, `around.js`, `props.js` | extra rooms, what is behind you, things in rooms |
| `air.js` | Live: the curated air of every station and place by the clock |
| `me.js`, `tailor.js` | For you: the personal ride and its tuning |
| `rrfolk.js`, `rrcast.js`, `rrmime.js`, `moves.js`, `rrcrowd.js`, `rrturns.js` | people |
| `sky.js`, `ticket.js`, `travel.js`, `atlas.js`, `story.js`, `notes.js`, `duty.js`, `pulse.js` | sky and weather, posters, travel, map, stories, place card, duty, the beat |
| `trial.js` | random browser id, free week, the RRPass contract |
| `still.js` | a tool to look at shots (only with `#still=`) |
| `places.json`, `tracks.json`, `more.json` | texts of places, the record pool |

## 7. How to work on it

1. Branch from the newest version branch (`claude/game-v30` now); edit `game/`.
2. Build the test copy: copy `game/` to `game-vNN/` on `main`, rewrite `../game-first/` to `../game-vNN/`, bump `?v=`, push `main`;
   GitHub Pages serves it in about a minute at `https://antonalter.github.io/rrradio/game-vNN/`.
3. Check it, write `VNN.md`, show Anton. Only on his yes: replace `game/` on `main`, keep the old one on a branch, remove the test copy,
   mirror the source to `antonalter/rrradio-src`.

## 8. State of v30 (test copy, not live)

Done: weather and sky by local time; feature posters; things and screens placed per shot and checked with stills (21 rooms have an
arrival); the control cross and idle hiding; Silvercity without the red; the four levels, first cut (`levels.js`: Player with the
constellation map, Ride with the swipe strip, City, Lab opening Your Deepot); the first visit in Arrivals. Next: the minimal landing,
the Diggers' lab itself, other glitches from the board.

## 9. Elsewhere

- Review board of all stations and places, with a review block for each (Anton's decisions win over this file):
  https://claude.ai/artifact/Eb6DedC1v7Nkdo4iEaLqsg
- City research: audit of the 42 places, mind map, city map, quarters, the map on four levels:
  https://claude.ai/artifact/QvwEyEstXVJEfCh97jDdKK
- Versions: `V26.md` … `V30.md` in this folder.
