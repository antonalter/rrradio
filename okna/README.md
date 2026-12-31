# Окна

A radio for one evening, on its own page. Every track is a window in a house. Plays through YouTube's own embedded player.

- `picks.txt`, `gold.txt`: tracks looked up in the project's track base. `direct.txt`: tracks with a hand-picked video id. Line: evening parts | genre | artist | title.
- `tracks.json`: the finished list. `f` = place in the test set, `r` = Russian-speaking, `o` = old gold, `e` = energy 1 to 9.
- `python3 build.py` puts `tracks.json` into `template.html` and writes `index.html`.
- Marks stay in the browser (`localStorage`, key `rrokna1`); "Скопировать оценки" copies them as text.

## Round 2 (31 December 2026)

- `tracks.json` is the source of truth now: edit it, then run `python3 okna/build.py`. `gold.txt` and `picks.txt` are only the first round's shopping list. `yh: 1` hides a year that is not certain.
- `marks.json`: the 32 marks Anton sent (0 no, 1 fine, 2 love) are built into the page, and `moved` maps old video ids to the release versions, so marks in his browser survive.
- Tracks in Russian are release audio ("Topic" uploads) where YouTube has it; Стук бамбука, Коллежский Асессор and Кино are studio uploads by listeners.
- The volume never goes to 0: YouTube takes that as "muted" and opens the next video silent.

## The yard

`yard.js` (put into the page by `build.py`): plain WebGL 2, no library. A round block with one window per track; the evening runs round the ring, nine floors a column. A click on a window plays it, a click on the fir makes it flash, drag turns, wheel or "Вид сверху" lifts the camera. YouTube gives the page no sound data, so the garlands follow the track's tempo and energy; "Ёлка по звуку" makes them follow real sound (tab capture in desktop Chrome, microphone elsewhere; nothing is recorded or sent).

The page is the yard on the full screen. At the bottom: YouTube's window (always visible, at least 200 by 200, never covered) and the player bar; everything else is in a drawer that comes up with "Ещё" or a swipe. The camera glides round the fir through the passes in `SH`; a hand takes over for ten seconds. A finger needs two touches on a window: name, then play. The page opens in "Вечер"; "Проба" plays about a minute of each track.
