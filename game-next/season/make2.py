import sys; sys.path.insert(0, '.')
from synth import *
from season2 import *
# key and colour of each station; the hook is the same everywhere: root, a minor second up, then a fifth, the last note sinks a little
S = {'fresh': (64, 'glass'), 'tube': (57, 'pluck'), 'global': (62, 'rhodes'), 'club': (59, 'metal'), 'clock': (67, 'glass'), 'cellar': (50, 'metal'), 'taste': (55, 'rhodes')}
def saw(f, d, det=.006):
    x = t(d); return sum(2 * ((f * (1 + k * det) * x + k * .13) % 1) - 1 for k in (-1, 0, 1)) / 3
def vocode(speech, root, chord=(0, 3, 7, 10, 14), n=1024, h=256, breath=.25):
    # the voice speaks through the station's chord: carrier spectrum, voice's smoothed spectral envelope
    d = len(speech) / SR + .3; car = sum(saw(hz(root - 12 + c), d) for c in chord) / len(chord) + noise(d, .2) * breath
    car = car[:len(speech)]; speech = speech[:len(car)]; V, C = stft(speech, n, h), stft(car, n, h); m = min(len(V), len(C)); V, C = V[:m], C[:m]
    k = np.ones(24) / 24; ev = np.array([np.convolve(np.abs(v), k, 'same') for v in V]); ec = np.array([np.convolve(np.abs(c), k, 'same') for c in C]) + 1e-6
    y = istft(C / ec * ev, n, h); return y / (np.max(np.abs(y)) + 1e-9)
def tapestop(x, d=.6):
    n = int(d * SR); head, tail = x[:-n], x[-n:]; r = np.cumsum(np.linspace(1, 0, n) ** 1.5); return np.concatenate([head, np.interp(r, np.arange(n), tail)])
def numbers(digits):    # a numbers station, far off, through a narrow radio
    v = pa(' '.join(digits), 'slt', 2, 1.0); v = np.convolve(v, np.ones(4) / 4, 'same'); am = 1 + .3 * np.sin(2 * np.pi * 3.1 * np.arange(len(v)) / SR)
    n = noise(len(v) / SR + .1, .1)[:len(v)]; return v * am * .9 + n * .04
def motif(buf, root, kind, at, gain=1.0, spread=.7):
    notes = ((0, .0, -spread), (1, .19, spread), (7, .52, 0))
    for m, dt, p in notes:
        x = ring(hz(root + m), 3.4, kind) * gain
        if m == 7:  # the last note sinks a quarter tone as it rings
            i = np.arange(len(x)); bend = 1 - .03 * np.minimum(1, i / (2.5 * SR)); x = np.interp(np.cumsum(bend), i, x)
        pan(buf, x, at + dt, p)
        pan(buf, rev(ring(hz(root + m + 12), .5, kind)) * gain * .35, at + dt - .5, -p)   # each note is sucked in backwards first
def bed(k, d):
    b = stereo(int(d * SR)); x = t(d); root = S[k][0]
    drone = sum(np.sin(2 * np.pi * hz(root - 24 + c) * (1 + .0015 * j) * x) for j, c in enumerate((0, 7, 12))) / 3
    drone *= np.minimum(1, x / 1.5) * np.minimum(1, (d - x) / 1.2).clip(0) * .18; pan(b, drone, 0, -.2); pan(b, wobble(drone, .004, .17), 0, .2)
    if k == 'fresh':
        for i in range(int(d * 6)): pan(b, hat(.02) * .2, i / 6 + rng.uniform(0, .05), rng.uniform(-.8, .8))
    if k == 'tube': w = noise(d, 14) * (.04 + .03 * np.sin(2 * np.pi * .35 * x)); pan(b, w, 0, -.5); pan(b, wobble(w, .005, .2), 0, .5)
    if k == 'global':
        for i in range(int(d * 3)):
            if i % 3 != 2: f = 160 * np.exp(-t(.3) * 5) + 80; pan(b, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t(.3) * 8) * .22, i / 3, .4 if i % 2 else -.4)
    if k == 'club':
        for i in range(int(d / .5)): pan(b, np.convolve(kick(.5), np.ones(40) / 40, 'same') * .22, i * .5, 0)   # through the wall
    if k == 'clock':
        for i in range(int(d)): pan(b, hat(.01) * .12, i + .0, -.6); pan(b, hat(.01) * .09, i + .5, .6)        # a clock in the next room
    if k == 'cellar': hum = np.sin(2 * np.pi * 50 * x) * .06 + np.sin(2 * np.pi * 100 * x) * .03; pan(b, hum, 0, 0)
    if k == 'taste': pan(b, crackle(d) * .45, 0, 0)
    return b
def notice(k, text, name, slot, arrive=False):
    root, kind = S[k]; sp = voice(text, 'rms' if k not in ('clock', 'fresh', 'taste') else 'slt', 0, False, False, .88)
    vo = vocode(sp, root); dry = pa(text, 'rms' if k not in ('clock', 'fresh', 'taste') else 'slt', -1, .88)
    L = len(vo) / SR; d = 1.25 + L + (3.2 if not arrive else 2.0); b = stereo(int((d + 4) * SR))
    pan(b, swell(1.0, 3) * .5, 0, -.3); pan(b, rev(swell(1.0, 3)) * 0, 0, 0)
    motif(b, root, kind, .55, .85)
    bb = bed(k, d); b[:, :bb.shape[1]] += bb
    at = 1.45; pan(b, vo * .62, at, -.1); pan(b, dry[:len(vo)] * .38, at + .012, .1)                 # the voice of the line, half voice, half chord
    w = whisper(WORD[k], 'slt', -4) * .28; pan(b, w, at + L * .35, .6 if k in ('fresh', 'global', 'clock') else -.6)   # one word of the sentence, beside you
    end = at + L
    if not arrive:
        nn = numbers([str(ORDER.index(k) + 1), str(slot), str(ORDER.index(k) + 1)]); pan(b, nn * .16, end + .6, -.75)   # the numbers, far off
        nxt = ORDER[(ORDER.index(k) + 1) % 7]; pan(b, rev(whisper(WORD[nxt], 'slt', -6)) * .2, end + .3, .75)           # backwards: the next station's word
    pan(b, sub(hz(root - 24), 2.6) * .7, end + .25, 0)
    tail = stereo(int(3.5 * SR)); pan(tail, ring(hz(root + 7), 3.2, kind) * .5, 0, 0)   # the last ring, stopped like a tape
    tail = np.array([tapestop(tail[c][:int(2.2 * SR)], .9) for c in (0, 1)]); place(b[0], tail[0], end + .45); place(b[1], tail[1], end + .45)
    b = wet(b, 3.2 if k in ('clock', 'tube', 'cellar', 'taste') else 2.4, .3)
    return master2(b, name, -18)
def main():
    out = {}
    for k in S:
        for i, line in enumerate(LINES[k]): out[f'{k}-{i}'] = notice(k, line, f'{k}-{i}', i + 1)
        out[f'{k}-arrive'] = notice(k, ARRIVE[k], f'{k}-arrive', 0, True)
    b = stereo(int(10 * SR)); motif(b, 60, 'bell', .6, 1.0, .9); motif(b, 48, 'metal', 1.4, .35, .3)
    sp = voice('rrradio', 'rms', -2, False, False, .8); vo = vocode(sp, 48); pan(b, vo * .6, 2.3, 0)
    pan(b, whisper(' '.join(SENTENCE), 'slt', -5) * .14, 3.1, .5); pan(b, sub(hz(36), 3) * .7, 2.3, 0); b = wet(b, 3.2, .32); out['rrr'] = master2(b, 'rrr', -18)
    for k, (root, kind) in S.items():
        b = stereo(int(5 * SR)); motif(b, root - 12, kind, .5, .5, .5); pan(b, sub(hz(root - 24), 2.2) * .4, .6, 0); b = wet(b, 2.8, .42); master2(b, f'ring-{k}', -25)
    json.dump(out, open('out/kit.json', 'w'), indent=1); print(len(out), 'files', round(sum(out.values())), 's')
if __name__ == '__main__': main()
