#!/usr/bin/env python3
"""rrradio: joins the free, CC0 facts into the one small file the recommender reads (reco/data/open.json).

In:  mb-cc0.jsonl (mb_cc0.py), discogs-cc0.jsonl (discogs_cc0.py), and Wikidata (CC0), asked here once per build
     through its free public query service, 100 artists a question, one question a second. --no-wikidata skips it.
Out: reco/data/open.json. Then deploy the worker again (it ships with the file).
    python3 build_open.py --mb mb-cc0.jsonl --discogs discogs-cc0.jsonl --out ../reco/data/open.json
"""
import argparse, collections, json, sys, time, urllib.parse, urllib.request
from discogs_cc0 import norm, UA

WDQ = 'https://query.wikidata.org/sparql'
Q = """SELECT ?mb ?genreLabel ?labelLabel ?originLabel WHERE { VALUES ?mb { %s } ?a wdt:P434 ?mb .
 OPTIONAL { ?a wdt:P136 ?genre } OPTIONAL { ?a wdt:P264 ?label } OPTIONAL { ?a wdt:P740 ?origin }
 SERVICE wikibase:label { bd:serviceParam wikibase:language "en" } }"""

def wikidata(mbids):
    out = collections.defaultdict(lambda: {'genres': set(), 'labels': set(), 'city': None})
    ids = sorted(set(mbids))
    for i in range(0, len(ids), 100):
        q = Q % ' '.join('"%s"' % x for x in ids[i:i + 100])
        req = urllib.request.Request(WDQ + '?' + urllib.parse.urlencode({'query': q, 'format': 'json'}), headers={'User-Agent': UA, 'Accept': 'application/sparql-results+json'})
        try:
            rows = json.load(urllib.request.urlopen(req, timeout=90))['results']['bindings']
        except Exception as e:
            print('wikidata batch skipped:', e, file=sys.stderr); rows = []
        for r in rows:
            o = out[r['mb']['value']]
            if 'genreLabel' in r: o['genres'].add(r['genreLabel']['value'])
            if 'labelLabel' in r: o['labels'].add(r['labelLabel']['value'])
            if 'originLabel' in r and not o['city']: o['city'] = r['originLabel']['value']
        time.sleep(1.1)
    return out

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--mb', default='mb-cc0.jsonl'); ap.add_argument('--discogs', default='discogs-cc0.jsonl')
    ap.add_argument('--out', default='../reco/data/open.json'); ap.add_argument('--no-wikidata', action='store_true')
    a = ap.parse_args()
    A = {}
    def slot(name):
        k = norm(name)
        return A.setdefault(k, {'name': name, 'mbid': None, 'country': None, 'city': None, 'since': None, 'labels': collections.Counter(),
                                'credits': collections.Counter(), 'members': [], 'styles': collections.Counter(), 'tracks': collections.Counter()})
    for line in open(a.mb, encoding='utf-8'):
        m = json.loads(line); s = slot(m['name'])
        s.update(mbid=m['mbid'], country=m.get('country'), city=m.get('city') or m.get('area'), since=m.get('since'), members=m.get('members') or [])
        s['labels'].update(m.get('labels') or [])
    for line in open(a.discogs, encoding='utf-8'):
        r = json.loads(line)
        for art in r.get('artists') or []:
            s = slot(art['name'].rstrip(' 0123456789()').strip() or art['name'])
            s['labels'].update(l['name'] for l in r.get('labels') or [] if l.get('name') and l['name'] != 'Not On Label')
            s['credits'].update(c['name'] for c in r.get('credits') or [] if c.get('name'))
            s['styles'].update((r.get('styles') or []) + (r.get('genres') or []))
            s['tracks'].update(set(r.get('tracks') or []))
            if r.get('year') and not s['since']: s['since'] = str(r['year'])   # first release year when MusicBrainz has no date
    if not a.no_wikidata:
        W = wikidata([s['mbid'] for s in A.values() if s['mbid']])
        for s in A.values():
            w = W.get(s['mbid']) if s['mbid'] else None
            if not w: continue
            s['styles'].update(w['genres']); s['labels'].update(w['labels']); s['city'] = s['city'] or w['city']
    top = lambda c, k: [x for x, _ in c.most_common(k)]
    out = {k: {'name': s['name'], 'mbid': s['mbid'], 'country': s['country'], 'city': s['city'], 'since': s['since'],
               'labels': top(s['labels'], 12), 'credits': top(s['credits'], 25), 'members': s['members'][:20],
               'styles': [x.lower() for x in top(s['styles'], 12)], 'tracks': top(s['tracks'], 40)} for k, s in A.items()}
    json.dump({'v': 1, 'built': time.strftime('%Y-%m-%d'), 'licence': 'CC0 parts of MusicBrainz, Discogs data dump, Wikidata', 'artists': out},
              open(a.out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(out)} artists in {a.out}', file=sys.stderr)

if __name__ == '__main__':
    main()
