import sys; sys.path.insert(0, '.')
from synth import *
from season1 import LINES, ARRIVE
S = {'fresh': (64, 'glass'), 'tube': (57, 'pluck'), 'global': (62, 'rhodes'), 'club': (60, 'metal'), 'clock': (67, 'glass'), 'cellar': (50, 'metal'), 'taste': (55, 'rhodes')}
def bed(k, d):
    b = stereo(int(d * SR)); x = t(d)
    if k == 'fresh':
        for i in range(int(d * 12)): pan(b, hat(.03) * .35, i / 12 + rng.uniform(0, .02), rng.uniform(-.6, .6))
        pan(b, noise(d, 6) * np.linspace(.0, .08, len(x)), 0, 0)
    if k == 'tube':
        w = noise(d, 12) * (.05 + .03 * np.sin(2 * np.pi * .4 * x)); pan(b, w, 0, -.4); pan(b, wobble(w, .004, .3), 0, .4); pan(b, sub(hz(33), 2.5) * .3, d * .55, 0)
    if k == 'global':
        for i in range(int(d * 4)):
            pan(b, hat(.08) * .45, i / 4, -.5)
            if i % 2: f = 180 * np.exp(-t(.25) * 4) + 90; pan(b, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t(.25) * 9) * .3, i / 4 + .125, .4)
    if k == 'club':
        for i in range(int(d * 2)): pan(b, kick() * .45, i * .5, 0); pan(b, hat() * .35, i * .5 + .25, .3)
        pan(b, acid(hz(36), .45, .93) * .18, d * .45, -.3)
    if k == 'clock': pan(b, noise(.35, .3) * env(int(.35 * SR), .05, .3) * .1, .2, -.6); pan(b, noise(d, 30) * .015, 0, 0)
    if k == 'cellar':
        dr = (np.sin(2 * np.pi * hz(38) * x) + .6 * np.sin(2 * np.pi * hz(38) * 1.006 * x)) * .22 * np.minimum(1, x / 1.2); pan(b, dr, 0, 0); pan(b, rev(ring(hz(74), 1.5, 'metal')) * .2, d * .2, .7)
    if k == 'taste':
        pan(b, crackle(d) * .6, 0, 0)
        for w, at in ((kick(.4), 0), (noise(.18, .5) * env(int(.18 * SR), .001, .15) * .5, .55), (kick(.4), .82), (noise(.18, .5) * env(int(.18 * SR), .001, .15) * .5, 1.38)): pan(b, w * .45, .3 + at, 0)
    return b
def announce(k, text, under, name, arrive=False):
    root, kind = S[k]; v = pa(text, 'rms' if k not in ('clock', 'fresh') else 'slt', -1 if k != 'cellar' else -3)
    d = 1.3 + len(v) / SR + 2.2; b = stereo(int((d + 4) * SR))
    # the interval signal: the three rings, like the tones before a notice; it is also the logo
    hook(b, root, kind, .15, .85, .3, .9)
    bb = bed(k, d); b[:, :bb.shape[1]] += bb * (.55 if not arrive else .4)
    pan(b, v * .95, 1.25, 0)
    if under: w = rev(whisper(under)) * .22; pan(b, w, 1.25 + len(v) / SR * .15, -.35); pan(b, wobble(w, .003, .25) * .14, 1.3 + len(v) / SR * .15, .45)   # the other side, backwards
    if k != 'clock': pan(b, rrr(.6, 62) * .6, 1.25 + len(v) / SR + .2, 0)
    pan(b, ring(hz(root + 12), 3.0, kind) * .55, 1.25 + len(v) / SR + .35, 0); pan(b, sub(hz(root - 24), 2.4) * .8, 1.25 + len(v) / SR + .35, 0)   # the answer: one ring, low
    b = wet(b, 3.0 if k in ('clock', 'tube', 'cellar') else 2.2, .34 if k in ('clock', 'tube') else .26)
    return master2(b, name, -18 if k == 'clock' else -17)
def main():
  out = {}
  for k in S:
    for i, (line, under) in enumerate(LINES[k]): out[f'{k}-{i}'] = announce(k, line, under, f'{k}-{i}')
    out[f'{k}-arrive'] = announce(k, ARRIVE[k], None, f'{k}-arrive', True)
  b = stereo(int(9 * SR)); pan(b, rrr(.9, 55), .1, 0); hook(b, 60, 'bell', .7, 1.0, .4, 1.0); hook(b, 72, 'glass', 1.9, .5, .2, .3)
  pan(b, rev(whisper('the rings close where they open')) * .25, 1.4, 0); pan(b, sub(hz(36), 3), 1.4, 0); b = wet(b, 3.0, .32); out['rrr'] = master2(b, 'rrr', -17)
  json.dump(out, open('out/kit.json', 'w'), indent=1); print(len(out), 'files', sum(out.values()), 's')

if __name__ == '__main__': main()
