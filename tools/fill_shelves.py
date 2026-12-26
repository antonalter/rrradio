#!/usr/bin/env python3
"""rrradio: fills the thin shelves of the game up to 150 records a place (Anton, 26 Dec 2026).

Run it on your Mac, in Terminal:   python3 fill_shelves.py
It needs Python 3 (already on the Mac) and yt-dlp (the radio server uses it too; if it is missing: brew install yt-dlp).

What it does, and nothing more:
  1. reads the shelves the game has now (tracks.json, more.json, dig.json of the test copy, from GitHub);
  2. for each thin place, finds records in MusicBrainz by the place's genres and its artists, the last two years for Arrivals;
  3. finds each record's video on YouTube with a yt-dlp search (it downloads nothing), keeping the official upload
     (the artist's own channel, its "- Topic" channel or VEVO) and leaving out live videos, covers, reactions, mixes;
  4. writes fill.json next to this file. Send that file to Claude in the chat; it goes into the test copy first.
It can stop and go on: what it found is kept in fill-cache.json, so running it again starts where it stopped.
Nothing is sent anywhere but the searches to MusicBrainz and YouTube. About 30 to 60 minutes for all six places.
"""
import json, os, re, shutil, subprocess, sys, time, unicodedata, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = 'https://raw.githubusercontent.com/antonalter/rrradio/claude/game-v30/game/'
UA = 'rrradio-shelves/1.0 ( https://antonalter.github.io/rrradio/ )'
WANT = 150
NOW = time.localtime().tm_year
FRESH = (NOW - 1, NOW)              # Arrivals: only the last two years, the last one first

# The places, after Anton's notes on the board. tags: MusicBrainz tags; seeds: artists to start from; avoid: never these.
PLACES = {
  'fresh/walkway': dict(name='Moving Walkway', years=FRESH,
    tags=['abstract hip hop', 'experimental hip hop', 'underground hip hop', 'jazz rap', 'conscious hip hop', 'alternative r&b', 'neo soul', 'industrial hip hop'],
    seeds=['MIKE', 'Earl Sweatshirt', 'billy woods', 'Armand Hammer', 'Navy Blue', 'Mavi', 'Pink Siifu', 'Liv.e', 'Westside Gunn', 'Homeboy Sandman', 'Boldy James',
           'Ka', 'Mach-Hommy', 'Danny Brown', 'JPEGMAFIA', 'clipping.', 'Dälek', 'Moor Mother', 'McKinley Dixon', 'Little Simz', 'Yaya Bey', 'Sampha', 'Moses Sumney',
           'Mereba', 'Erika de Casier', 'Dijon', 'Akai Solo', 'Quelle Chris', 'Open Mike Eagle', 'Saba', 'Noname', 'Fly Anakin', 'Redveil', 'Jay Electronica', 'Kenny Mason'],
    avoid=['Drake', 'J. Cole', 'Travis Scott', 'Future', 'Lil Baby', 'Post Malone', 'Kanye West', 'Ye', 'Nicki Minaj', 'Cardi B', 'DaBaby', 'Lil Wayne', 'Eminem']),
  'fresh/gate-d': dict(name='Baggage Claim', years=FRESH, world=True,
    countries=['RU', 'UA', 'TH', 'NG', 'GH', 'ZA', 'KE', 'SN', 'ML', 'ET', 'BR', 'AR', 'CO', 'MX', 'CL', 'PE', 'CU', 'JM', 'US', 'CA', 'JP', 'KR', 'IN', 'ID', 'VN', 'PH',
               'TR', 'EG', 'MA', 'LB', 'IL', 'GE', 'AM', 'KZ', 'FR', 'DE', 'IT', 'ES', 'PT', 'PL', 'CZ', 'HU', 'RS', 'GR', 'FI', 'SE', 'NO', 'IS', 'IE', 'GB', 'NL', 'BE', 'AU', 'NZ'],
    tags=['world', 'afrobeat', 'cumbia', 'folk', 'psychedelic', 'jazz', 'electronic', 'indie', 'soul', 'funk'],
    seeds=['Ebo Taylor', 'Ezra Collective', 'Ibibio Sound Machine', 'Frente Cumbiero', 'Khruangbin', 'Altın Gün', 'Mdou Moctar', 'Bombino', 'Tinariwen', 'Fatoumata Diawara',
           'Kokoroko', 'Ana Frango Elétrico', 'Bala Desejo', 'Arooj Aftab', 'Kalush', 'DakhaBrakha', 'Go_A', 'Shortparis', 'IC3PEAK', 'Pornofilmy', 'Khun Narin',
           'Paradise Bangkok Molam International Band', 'Elephant Gym', 'Yin Yin', 'Lucrecia Dalt', 'Meridian Brothers', 'La Perla', 'Bab L\'Bluz', 'Alogte Oho', 'Gaye Su Akyol'],
    avoid=[]),
  'fresh/dutyfree': dict(name='Duty Free', years=FRESH,
    tags=['indie pop', 'art pop', 'dream pop', 'synth-pop', 'chamber pop', 'bedroom pop', 'indietronica', 'alt-pop'],
    seeds=['Lykke Li', 'Ladytron', 'Robyn', 'Grace Ives', 'Rachel Chinouriri', 'Froukje', 'Susannah Joffe', 'Sofia Isella', 'Caroline Polachek', 'Magdalena Bay', 'Jessica Pratt',
           'Tirzah', 'Erika de Casier', 'Fever Ray', 'Kate NV', 'Nilüfer Yanya', 'Japanese Breakfast', 'Weyes Blood', 'Ethel Cain', 'Snail Mail', 'Alvvays', 'Men I Trust',
           'Sudan Archives', 'yeule', 'Kelly Lee Owens', 'Jockstrap', 'Wet Leg', 'Beach House', 'The Japanese House', 'Hope Tala'],
    avoid=['Taylor Swift', 'Sabrina Carpenter', 'Billie Eilish', 'Dua Lipa', 'Olivia Rodrigo', 'Ariana Grande', 'Ed Sheeran', 'Harry Styles', 'Melanie Martinez', 'Lady Gaga']),
  'fresh/layover': dict(name='Waiting Hall', years=FRESH, long=True,
    tags=['ambient', 'spiritual jazz', 'ambient jazz', 'modern classical', 'drone', 'new age', 'chamber jazz', 'fourth world'],
    seeds=['megiapa', 'Josh Johnson', 'Caterina Barbieri', 'Bendik Giske', 'Nala Sinephro', 'Shabaka', 'Alabaster DePlume', 'Jeff Parker', 'Makaya McCraven', 'Carlos Niño',
           'Laraaji', 'Kali Malone', 'Sarah Davachi', 'Ana Roxanne', 'Floating Points', 'Emily A. Sprague', 'Brian Eno', 'Nils Frahm', 'Hiroshi Yoshimura', 'Mary Lattimore',
           'Sam Gendel', 'Kassa Overall', 'Immanuel Wilkins', 'Mabe Fratti', 'Clarice Jensen', 'Green-House', 'KMRU', 'Loraine James', 'Joseph Shabason'],
    avoid=[]),
  'cellar/cable': dict(name='Long Cable', years=None, long=True,
    tags=['drone', 'drone metal', 'minimalism', 'minimal', 'dark ambient'],
    seeds=['Sunn O)))', 'Sarah Davachi', 'Eleh', 'Earth', 'Stars of the Lid', 'Kali Malone', 'Ellen Arkbro', 'Catherine Christer Hennix', 'Tony Conrad', 'La Monte Young',
           'Phill Niblock', 'Éliane Radigue', 'Pauline Oliveros', 'Charlemagne Palestine', 'Kevin Drumm', 'Nadja', 'Growing', 'Organum', 'Andrew Chalk', 'Duane Pitre',
           'Lawrence English', 'Thomas Köner', 'Kyle Bobby Dunn', 'Tim Hecker', 'William Basinski', 'Oren Ambarchi', 'Jim O\'Rourke', 'Boris', 'Lustmord', 'Celer'],
    avoid=[]),
  'cellar/patch': dict(name='Patch Bay', years=None,
    tags=['modular synth', 'modular synthesis', 'early electronic', 'kosmische musik', 'berlin school', 'synth'],
    seeds=['Mother Mallard\'s Portable Masterpiece Company', 'Steve Hauschildt', 'Hainbach', 'Lisa Bella Donna', 'Bana Haffar', 'Surachai', 'Lichens', 'Todd Barton', 'Suzanne Ciani',
           'Kaitlyn Aurelia Smith', 'Morton Subotnick', 'Laurie Spiegel', 'Klaus Schulze', 'Tangerine Dream', 'Cluster', 'Harmonia', 'Emeralds', 'Caterina Barbieri', 'Alessandro Cortini',
           'Keith Fullerton Whitman', 'Benge', 'Bernard Szajner', 'Allen Ravenstine', 'Pye Corner Audio', 'Ana Roxanne', 'Colin Benders', 'Richard Devine', 'Daphne Oram', 'Delia Derbyshire'],
    avoid=[]),
}
BAD = re.compile(r'\b(live|cover|reaction|karaoke|tutorial|lesson|review|full album|mix(?:tape)? set|dj set|boiler room|instrumental cover|slowed|sped up|8d|nightcore|1 hour|10 hours|loop)\b', re.I)

def norm(s):
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', ' ', re.sub(r'\(.*?\)|\[.*?\]', ' ', s)).strip()

def get(url, tries=4):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': 'application/json'}), timeout=30) as r:
                return json.load(r)
        except Exception as e:
            if i == tries - 1: print('   could not read', url[:90], e); return None
            time.sleep(3 * (i + 1))

_last = [0.0]
def mb(path, **q):
    """MusicBrainz asks for one request a second at most."""
    wait = 1.1 - (time.time() - _last[0])
    if wait > 0: time.sleep(wait)
    _last[0] = time.time()
    q['fmt'] = 'json'
    return get('https://musicbrainz.org/ws/2/' + path + '?' + urllib.parse.urlencode(q)) or {}

def ytdlp():
    for p in [shutil.which('yt-dlp'), '/opt/homebrew/bin/yt-dlp', '/usr/local/bin/yt-dlp', os.path.expanduser('~/.local/bin/yt-dlp'), os.path.expanduser('~/Library/Python/3.9/bin/yt-dlp')]:
        if p and os.path.exists(p): return p
    return None

def youtube(y, artist, title):
    """The official video of artist – title, or None. Only a search; nothing is downloaded."""
    try:
        out = subprocess.run([y, '--flat-playlist', '--dump-json', '--no-warnings', '--quiet', f'ytsearch5:{artist} {title}'], capture_output=True, text=True, timeout=60).stdout
    except Exception:
        return None
    na, nt = norm(artist), norm(title)
    for line in out.splitlines():
        try: v = json.loads(line)
        except Exception: continue
        vt, ch, d = v.get('title') or '', v.get('channel') or v.get('uploader') or '', v.get('duration') or 0
        if not v.get('id') or not nt or nt not in norm(vt): continue
        if BAD.search(vt) and not BAD.search(title): continue
        if d and not 60 <= d <= 1500: continue
        nch = norm(ch.replace(' - Topic', ''))
        own = nch == na or (na and (na in nch or nch in na) and len(nch) > 2) or ch.endswith(' - Topic') and nch == na or 'vevo' in ch.lower()
        if not own: continue
        return {'yt': v['id'], 'd': int(d or 0)}
    return None

def year(r):
    m = re.match(r'(\d{4})', r.get('first-release-date') or '')
    return int(m.group(1)) if m else None

def credit(r):
    return ''.join(c.get('name', '') + c.get('joinphrase', '') for c in r.get('artist-credit') or []).strip()

def candidates(cfg):
    """Recordings for a place: by its artists first, then by its tags; for Baggage Claim country by country, so the world comes in turns."""
    yrs = cfg.get('years'); span = f' AND firstreleasedate:[{yrs[0]} TO {yrs[1]}]' if yrs else ''
    seen = set()
    def take(res):
        for r in res.get('recordings') or []:
            a, t, y = credit(r), r.get('title') or '', year(r)
            if not a or not t: continue
            if yrs and (not y or not yrs[0] <= y <= yrs[1]): continue
            key = (norm(a), norm(t))
            if key in seen or any(norm(x) == norm(a) for x in cfg['avoid']): continue
            seen.add(key); yield {'a': a, 't': t, 'y': y}
    if cfg.get('world'):
        for c in cfg['countries']:
            yield from list(take(mb('recording', query=f'country:{c} AND status:official AND (primarytype:album OR primarytype:ep OR primarytype:single){span}', limit=8)))
            yield 'turn'
        yield 'free'
    for s in cfg['seeds']:
        yield from take(mb('recording', query=f'artist:"{s}" AND status:official{span}', limit=12))
    for tg in cfg['tags']:
        for off in (0, 100):
            yield from take(mb('recording', query=f'tag:"{tg}" AND status:official{span}', limit=100, offset=off))

def main():
    y = ytdlp()
    if not y: sys.exit('yt-dlp is not on this Mac. Install it with:  brew install yt-dlp   and run this again.')
    print('Reading the shelves the game has now …')
    have = {}
    for f in ('tracks.json', 'more.json', 'dig.json'):
        j = get(SRC + f) or {}
        for k, v in j.items():
            if isinstance(v, list): have.setdefault(k, set()).update(q.get('yt') for q in v if isinstance(q, dict))
    cache_p, out_p = os.path.join(HERE, 'fill-cache.json'), os.path.join(HERE, 'fill.json')
    cache = json.load(open(cache_p)) if os.path.exists(cache_p) else {'yt': {}, 'out': {}}
    for pid, cfg in PLACES.items():
        rows = cache['out'].setdefault(pid, []); ids = have.get(pid, set()) | {r['yt'] for r in rows}
        need = WANT - len(have.get(pid, set()))
        print(f'\n{cfg["name"]} ({pid}): {len(have.get(pid, set()))} now, {len(rows)} found before, looking for {max(0, need - len(rows))} more')
        per_artist, per_country, quota = {}, 0, bool(cfg.get('world'))
        for c in candidates(cfg):
            if len(rows) >= need: break
            if c == 'turn': per_country = 0; continue
            if c == 'free': quota = False; continue
            if quota and per_country >= 3: continue          # three records a country, then the next
            if per_artist.get(norm(c['a']), 0) >= 4: continue          # no artist takes over a shelf
            key = c['a'] + ' — ' + c['t']
            hit = cache['yt'][key] if key in cache['yt'] else youtube(y, c['a'], c['t'])
            cache['yt'][key] = hit
            if not hit or hit['yt'] in ids: continue
            if cfg.get('long') is None and hit['d'] > 900: continue
            row = {'a': c['a'], 't': c['t'], 'yt': hit['yt'], 'd': hit['d'], 'y': c['y'], 'f': 5}
            rows.append(row); ids.add(hit['yt']); per_artist[norm(c['a'])] = per_artist.get(norm(c['a']), 0) + 1; per_country += 1
            print(f'  + {c["a"]} — {c["t"]} ({c["y"]})')
            if len(rows) % 5 == 0: json.dump(cache, open(cache_p, 'w'), ensure_ascii=False)
        json.dump(cache, open(cache_p, 'w'), ensure_ascii=False)
        print(f'  {cfg["name"]}: {len(have.get(pid, set())) + len(rows)} on the shelf now')
    # the newest first on the Arrivals shelves
    out = {'_note': f'fill_shelves.py, {time.strftime("%Y-%m-%d")}: records for the thin shelves, official uploads only.'}
    for pid, rows in cache['out'].items(): out[pid] = sorted(rows, key=lambda r: -(r.get('y') or 0))
    json.dump(out, open(out_p, 'w'), ensure_ascii=False, indent=0)
    print(f'\nDone. Send this file to Claude in the chat:\n  {out_p}')

if __name__ == '__main__':
    try: main()
    except KeyboardInterrupt: print('\nStopped. Run it again to go on from here.')
