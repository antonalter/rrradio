#!/bin/zsh
# Telegram mini app: https://antonalter.github.io/rrradio/tg/
# Since 08.12.2026 site/tg/index.html is the new app: a copy of site/app/index.html with <base href="../app/">.
# The old Telegram player (built by tools/webplayer.py) lives in site/tg-player/ for rollback.
# After changing site/app/index.html, refresh this copy:
cd ${0:A:h}/../.. && sed 's#<meta charset="utf-8">#<meta charset="utf-8"><base href="../app/">#' site/app/index.html > site/tg/index.html && echo "site/tg/index.html refreshed; upload site/app and site/tg"
