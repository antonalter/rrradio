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
