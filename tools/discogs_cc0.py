#!/usr/bin/env python3
"""rrradio: our own copy of the Discogs facts we use, from the monthly Discogs data dump (CC0, free, no API key).

The dump is the whole Discogs database as one big XML file a month, published under CC0 (no rights reserved), so unlike
answers of the live API it may be kept as long as we like. This script reads it as a stream and keeps only the releases
of the artists in our track base, and of them only what the game uses: title, year, country, labels with catalogue
numbers, formats, credits (producer, mixing, mastering...), genres and styles, identifiers. No images: the dump has none.

Run it where there is room and a good line (the radio server or a Mac). It downloads about 10 GB and writes a small file:
    python3 discogs_cc0.py                       # this month's dump, artists from the game's track lists on GitHub
    python3 discogs_cc0.py --month 2026-12 --artists artists.txt --out discogs-cc0.jsonl
    python3 discogs_cc0.py --dump discogs_20261201_releases.xml.gz      # a file you already have
Nothing is sent anywhere. Interrupting is safe; run it again to start over.
"""
import argparse, gzip, json, re, sys, time, unicodedata, urllib.request
import xml.etree.ElementTree as ET

UA = 'rrradio-cc0/1.0 ( https://antonalter.github.io/rrradio/ )'
DUMP = 'https://data.discogs.com/?download=data%2F{y}%2Fdiscogs_{y}{m}01_releases.xml.gz'
GAME = 'https://raw.githubusercontent.com/antonalter/rrradio/main/game/'

def norm(s):
    s = unicodedata.normalize('NFKD', s or '').encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'\s*\(\d+\)$', '', s)               # Discogs adds (2) to tell namesakes apart
    s = re.sub(r'^the\s+', '', s)
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()

def game_artists():
    import os
    names, here = set(), os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game')
    for f in ('tracks.json', 'more.json'):
        try:
            local = os.path.join(here, f)                    # the clone's own game folder first, GitHub only without it
            src = open(local, 'rb') if os.path.exists(local) else urllib.request.urlopen(urllib.request.Request(GAME + f, headers={'User-Agent': UA}), timeout=60)
            with src as r:
                for lst in json.load(r).values():
                    for t in lst if isinstance(lst, list) else []:
                        if t.get('a'): names.add(t['a'])
        except Exception as e:
            print('could not read', f, e, file=sys.stderr)
    return names

def text(e, tag):
    x = e.find(tag)
    return (x.text or '').strip() if x is not None and x.text else ''

def release(e):
    fm = []
    for f in e.findall('formats/format'):
        fm.append({'name': f.get('name'), 'qty': f.get('qty'), 'descriptions': [d.text for d in f.findall('descriptions/description') if d.text]})
    year = text(e, 'released')[:4]
    return {
        'id': int(e.get('id')), 'master': int(text(e, 'master_id') or 0) or None, 'title': text(e, 'title'),
        'year': int(year) if year.isdigit() and year != '0000' else None, 'country': text(e, 'country') or None,
        'artists': [{'id': int(text(a, 'id') or 0), 'name': text(a, 'name')} for a in e.findall('artists/artist')],
        'labels': [{'id': int(l.get('id') or 0), 'name': l.get('name'), 'catno': l.get('catno')} for l in e.findall('labels/label')],
        'formats': fm,
        'credits': [{'id': int(text(a, 'id') or 0), 'name': text(a, 'name'), 'role': text(a, 'role')} for a in e.findall('extraartists/artist')],
        'genres': [g.text for g in e.findall('genres/genre') if g.text], 'styles': [s.text for s in e.findall('styles/style') if s.text],
        'tracks': [text(t, 'title') for t in e.findall('tracklist/track') if text(t, 'title')][:40],
        'ids': [{'type': i.get('type'), 'value': i.get('value')} for i in e.findall('identifiers/identifier') if re.search('barcode|isrc', i.get('type') or '', re.I)],
        'source': 'Discogs data dump, CC0', 'url': 'https://www.discogs.com/release/' + e.get('id'),
    }

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--month', help='YYYY-MM of the dump, default this month')
    ap.add_argument('--dump', help='a local .xml.gz file or a URL, instead of --month')
    ap.add_argument('--artists', help='a text file, one artist a line; default: every artist in the game')
    ap.add_argument('--out', default='discogs-cc0.jsonl')
    a = ap.parse_args()
    names = set(open(a.artists, encoding='utf-8').read().splitlines()) if a.artists else game_artists()
    want = {norm(n) for n in names if n.strip()}
    if not want: sys.exit('no artists to look for')
    src = a.dump
    if not src:
        y, m = (a.month or time.strftime('%Y-%m')).split('-')
        src = DUMP.format(y=y, m=m)
    raw = open(src, 'rb') if not re.match(r'https?://', src) else urllib.request.urlopen(urllib.request.Request(src, headers={'User-Agent': UA}), timeout=120)
    print(f'reading {src}\nlooking for {len(want)} artists', file=sys.stderr)
    n = kept = 0
    with gzip.GzipFile(fileobj=raw) as gz, open(a.out, 'w', encoding='utf-8') as out:
        it = ET.iterparse(gz, events=('start', 'end'))
        _, root = next(it)                                  # cleared after every release, so memory stays flat
        for ev, e in it:
            if ev != 'end' or e.tag != 'release': continue
            n += 1
            arts = [norm(text(x, 'name')) for x in e.findall('artists/artist')]
            if any(x in want for x in arts):
                out.write(json.dumps(release(e), ensure_ascii=False) + '\n'); kept += 1
            root.clear()
            if n % 200000 == 0: print(f'  {n:,} releases read, {kept:,} kept', file=sys.stderr)
    print(f'done: {n:,} releases read, {kept:,} kept in {a.out}', file=sys.stderr)

if __name__ == '__main__':
    main()
