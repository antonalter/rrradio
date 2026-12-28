import sys; sys.path.insert(0, '.')
from synth import *
from make import S
# the ride's own sound: one ring of the station, low and far, in place of the old effects (doors, steps, passers-by)
for k, (root, kind) in S.items():
    b = stereo(int(5 * SR)); pan(b, ring(hz(root), 3.2, kind) * .6, .05, -.3); pan(b, ring(hz(root + 7), 3.0, kind) * .35, .35, .3); pan(b, sub(hz(root - 24), 2.2) * .5, .05, 0)
    b = wet(b, 2.6, .4); master2(b, f'ring-{k}', -24)
print('ok')
