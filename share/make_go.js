/* Makes /go/<station>-<place>/index.html: one small page for each of the 42 places, so that a link in a chat shows that place's name and
   picture, and a click opens the game there. Run from the repository's root after places change: node share/make_go.js
   GAME is the folder of the main build: change it here when the main build changes. */
const fs = require('fs'), path = require('path'), G = require('../app/rrgrow.js'), GAME = 'game-v37', SITE = 'https://antonalter.github.io/rrradio/', P = JSON.parse(fs.readFileSync(`${GAME}/places.json`, 'utf8'));
const NAME = { fresh: 'Arrivals', tube: 'Lakefield', global: 'Global Groove', club: 'Union Sq', clock: 'State Library', cellar: 'Haunted Powerhouse', taste: 'Deepot' }, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ids = process.argv.slice(2).length ? process.argv.slice(2) : JSON.parse(fs.readFileSync('share/places-42.json', 'utf8'));
for (const id of ids) { const st = id.split('/')[0], g = G.place(id), n = (g && g.name) || id.split('/')[1], tags = ((P[id] || {}).tags || []).slice(0, 4).join(', '), slug = id.replace('/', '-'), title = `${n}, ${NAME[st]} · rrradio`, text = `${tags ? tags[0].toUpperCase() + tags.slice(1) + '. ' : ''}A place in a city of radio. Free, no account.`, to = `../../${GAME}/?at=${id}`;
  fs.mkdirSync(path.join('go', slug), { recursive: true });
  fs.writeFileSync(path.join('go', slug, 'index.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${esc(text)}"><meta property="og:type" content="website"><meta property="og:site_name" content="rrradio"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(text)}"><meta property="og:url" content="${SITE}go/${slug}/"><meta property="og:image" content="${SITE}share/img/${st}.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${SITE}go/${slug}/"><meta http-equiv="refresh" content="0;url=${to}"><style>body{background:#070708;color:#efebe2;font:18px system-ui;padding:12vh 24px}a{color:inherit}</style></head>
<body><p><a href="${to}">${esc(n)}, ${NAME[st]}: open it</a></p></body></html>
`) }
console.log(ids.length + ' pages');
