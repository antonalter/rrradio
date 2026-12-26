#!/bin/zsh
# The older Telegram mini app (kept for rollback since 26.12.2026; /tg/ is now the game, game/tg.html): https://antonalter.github.io/rrradio/tg-app/
# Since 08.12.2026 site/tg-app/index.html is the new app: a copy of site/app/index.html with <base href="../app/">.
# The old Telegram player (built by tools/webplayer.py) lives in site/tg-player/ for rollback.
# After changing site/app/index.html, refresh this copy:
cd ${0:A:h}/../.. && sed 's#<meta charset="utf-8">#<meta charset="utf-8"><base href="../app/">#' site/app/index.html > site/tg-app/index.html && echo "site/tg-app/index.html refreshed; upload site/app and site/tg"
