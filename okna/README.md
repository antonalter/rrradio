# Окна

A radio for one evening, on its own page. Every track is a window in a house. Plays through YouTube's own embedded player.

- `picks.txt`, `gold.txt`: tracks looked up in the project's track base. `direct.txt`: tracks with a hand-picked video id. Line: evening parts | genre | artist | title.
- `tracks.json`: the finished list. `f` = place in the test set, `r` = Russian-speaking, `o` = old gold, `e` = energy 1 to 9.
- `python3 build.py` puts `tracks.json` into `template.html` and writes `index.html`.
- Marks stay in the browser (`localStorage`, key `rrokna1`); "Скопировать оценки" copies them as text.
