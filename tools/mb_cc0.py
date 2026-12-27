#!/usr/bin/env python3
"""rrradio: our own copy of the MusicBrainz facts we use, from the free MusicBrainz JSON dump, keeping only the CC0 part.

MusicBrainz core data (artists, areas, life spans, relationships, links) is CC0. Its tags, genre tags, ratings and
annotations are CC BY-NC-SA, which forbids commercial use, so this script throws them away before anything is written.
No API is called, so MetaBrainz's paid tiers for its live API don't apply. MetaBrainz still asks commercial users of CC0
data for support "on a moral basis"; a donation when rrradio earns is a good gesture, not a condition.

Reads artist.tar.xz (about 2 GB) as a stream and keeps the artists of our track base:
    python3 mb_cc0.py                          # latest dump from data.metabrainz.org, artists from the game on GitHub
    python3 mb_cc0.py --dump artist.tar.xz --artists artists.txt --out mb-cc0.jsonl
Nothing is sent anywhere.
"""
import argparse, json, re, sys, tarfile, urllib.request
from discogs_cc0 import norm, game_artists, UA

BASE = 'https://data.metabrainz.org/pub/musicbrainz/data/json-dumps/'
DROP = ('tags', 'genres', 'rating', 'annotation', 'user-tags', 'user-genres', 'user-rating')  # CC BY-NC-SA, never kept
LINKS = re.compile(r'discogs\.com/(?:[a-z]{2}/)?artist/(\d+)|wikidata\.org/wiki/(Q\d+)')

def keep(a):
    for k in DROP: a.pop(k, None)
    members, labels, links = [], [], {}
    for r in a.get('relations') or []:
        t, typ = r.get('target-type'), r.get('type') or ''
        if t == 'artist' and r.get('artist') and re.search('member of band|collaboration|is person|supporting musician|founder', typ):
            members.append(r['artist'].get('name'))
        elif t == 'label' and r.get('label'):
            labels.append(r['label'].get('name'))
        elif t == 'url':
            m = LINKS.search((r.get('url') or {}).get('resource') or '')
            if m and m.group(1): links['discogs'] = int(m.group(1))
            if m and m.group(2): links['wikidata'] = m.group(2)
    return {
        'mbid': a.get('id'), 'name': a.get('name'), 'type': a.get('type'), 'country': a.get('country'),
        'area': (a.get('area') or {}).get('name'), 'city': (a.get('begin-area') or {}).get('name'),
        'since': (a.get('life-span') or {}).get('begin'), 'aliases': [x.get('name') for x in a.get('aliases') or [] if x.get('name')][:10],
        'members': [m for m in members if m][:30], 'labels': [l for l in labels if l][:20], **links,
        'source': 'MusicBrainz JSON dump, CC0 part', 'url': 'https://musicbrainz.org/artist/' + a.get('id', ''),
    }

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dump', help='a local artist.tar.xz or its URL; default: the latest from data.metabrainz.org')
    ap.add_argument('--artists', help='a text file, one artist a line; default: every artist in the game')
    ap.add_argument('--out', default='mb-cc0.jsonl')
    a = ap.parse_args()
    names = set(open(a.artists, encoding='utf-8').read().splitlines()) if a.artists else game_artists()
    want = {norm(n) for n in names if n.strip()}
    if not want: sys.exit('no artists to look for')
    src = a.dump
    if not src:
        latest = urllib.request.urlopen(urllib.request.Request(BASE + 'LATEST', headers={'User-Agent': UA}), timeout=60).read().decode().strip()
        src = BASE + latest + '/artist.tar.xz'
    raw = open(src, 'rb') if not re.match(r'https?://', src) else urllib.request.urlopen(urllib.request.Request(src, headers={'User-Agent': UA}), timeout=120)
    print(f'reading {src}\nlooking for {len(want)} artists', file=sys.stderr)
    n = kept = 0
    with tarfile.open(fileobj=raw, mode='r|xz') as tar, open(a.out, 'w', encoding='utf-8') as out:
        for m in tar:
            if not m.isfile() or not m.name.endswith('mbdump/artist'): continue
            for line in tar.extractfile(m):
                n += 1
                x = json.loads(line)
                if norm(x.get('name')) in want or any(norm(z.get('name')) in want for z in x.get('aliases') or []):
                    out.write(json.dumps(keep(x), ensure_ascii=False) + '\n'); kept += 1
                if n % 500000 == 0: print(f'  {n:,} artists read, {kept:,} kept', file=sys.stderr)
    print(f'done: {n:,} artists read, {kept:,} kept in {a.out}', file=sys.stderr)

if __name__ == '__main__':
    main()
