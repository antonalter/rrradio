# rrradio jingles · 27-28 Dec 2026 · Claude. Everything is made here from numbers (numpy) and the built-in speech of ffmpeg (flite),
# then altered (pitch, chorus, echo) so the voice is a texture of the station, not a person. No samples, no outside sounds.
# The motif is three rings: three notes rising from the station's root (1, 5, octave), the shape of the logo.
import numpy as np, subprocess, os, json, sys
SR = 44100; rng = np.random.default_rng(7)
def t(sec): return np.arange(int(sec * SR)) / SR
def env(n, a=.005, r=.3, curve=4):
    x = np.ones(n); A = max(1, int(a * SR)); x[:A] = np.linspace(0, 1, A); R = min(n, int(r * SR)); x[-R:] *= np.exp(-np.linspace(0, curve, R)); return x
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def place(buf, x, at):
    i = int(at * SR); j = min(len(buf), i + len(x)); buf[i:j] += x[:j - i]
def bell(f, d=2.2, idx=2.5, ratio=3.5):
    x = t(d); m = np.sin(2 * np.pi * f * ratio * x) * idx * np.exp(-x * 3); return np.sin(2 * np.pi * f * x + m) * np.exp(-x * 2.2)
def pluck(f, d=2.0, damp=.996):
    N = int(SR / f); b = rng.uniform(-1, 1, N); out = np.zeros(int(d * SR))
    for i in range(len(out)): out[i] = b[i % N]; b[i % N] = damp * .5 * (b[i % N] + b[(i + 1) % N])
    return out
def pad(f, d=3.0, det=.004, bright=.5):
    x = t(d); s = sum(np.sin(2 * np.pi * f * (1 + k * det) * x + k) for k in (-2, -1, 0, 1, 2)) / 5
    s += bright * sum(np.sin(2 * np.pi * f * 2 * (1 + k * det) * x) for k in (-1, 1)) / 4; return s * env(len(x), .4, 1.2, 3)
def kick(d=.5):
    x = t(d); f = 45 + 110 * np.exp(-x * 30); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x * 7)
def hat(d=.06, open_=False):
    x = t(d if not open_ else .25); n = rng.uniform(-1, 1, len(x)); n = np.diff(n, prepend=0); return n * np.exp(-x * (60 if not open_ else 14)) * .4
def acid(f, d=.4, res=.9):
    x = t(d); saw = 2 * ((f * x) % 1) - 1; cut = 300 + 2500 * np.exp(-x * 9); y = np.zeros_like(saw); lp = 0; bp = 0
    for i in range(len(saw)):
        w = 2 * np.sin(np.pi * cut[i] / SR); hp = saw[i] - lp - (1 - res) * 2 * bp; bp += w * hp; lp += w * bp; y[i] = lp
    return np.tanh(y * 1.5) * env(len(y), .002, .15)
def noise(d, col=1.0):
    n = rng.normal(0, 1, int(d * SR)); return np.convolve(n, np.ones(int(col * 20) + 1) / (col * 20 + 1), 'same')
def reverb(x, sec=2.5, mix=.3, dark=8):
    n = int(sec * SR); ir = rng.normal(0, 1, n) * np.exp(-np.linspace(0, dark, n)); ir = np.convolve(ir, np.ones(30) / 30, 'same'); ir /= np.sqrt(np.sum(ir ** 2))
    L = len(x) + n; w = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L); out = np.zeros(len(x) + n); out[:len(x)] += x * (1 - mix); out += w * mix * .6; return out
def wobble(x, depth=.0025, rate=.6):
    i = np.arange(len(x)) + depth * SR * np.sin(2 * np.pi * rate * np.arange(len(x)) / SR); return np.interp(i, np.arange(len(x)), x)
def crackle(d):
    y = np.zeros(int(d * SR)); k = rng.integers(0, len(y), int(d * 18)); y[k] = rng.uniform(-.5, .5, len(k)); return np.convolve(y, [1, .5, .2], 'same') + noise(d, 3) * .01
def rrr(d=.35, f=95):   # the growl of three r's: a rolled buzz, the radio's own sound
    x = t(d); s = 2 * ((f * x) % 1) - 1; am = .5 + .5 * np.sign(np.sin(2 * np.pi * 28 * x)); return s * am * env(len(x), .01, .1) * .35
def voice(text, v='slt', semis=-3, chorus=True, echo=True, speed=1.0):
    path = '/tmp/vv.wav'; af = [f"aresample={SR}", f"rubberband=pitch={2 ** (semis / 12):.4f}:tempo={speed}"]
    if chorus: af.append("chorus=0.6:0.8:40|60:0.35|0.3:0.25|0.4:2|1.3")
    if echo: af.append("aecho=0.8:0.6:180|360:0.25|0.12")
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', f"flite=text='{text}':voice={v}", '-af', ','.join(af), '-ac', '1', path], check=True)
    d = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(d, np.float32).astype(float)
def motif(root, inst, gap=.32, at=0, gain=1, buf=None):
    for i, m in enumerate((0, 7, 12)): place(buf, inst(hz(root + m)) * gain * (.8 + .1 * i), at + i * gap)
def master(buf, name, lufs=-16):
    buf = buf[:int(np.nonzero(np.abs(buf) > 1e-4)[0][-1]) + SR // 4] if np.any(np.abs(buf) > 1e-4) else buf
    f = len(buf); fade = int(.25 * SR); buf[-fade:] *= np.linspace(1, 0, fade); buf /= max(1e-9, np.max(np.abs(buf))); buf *= .9
    raw = '/tmp/j.f32'; buf.astype(np.float32).tofile(raw)
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', raw, '-af', f"loudnorm=I={lufs}:TP=-1.5:LRA=11", '-ar', '44100', '-ac', '2', '-b:a', '160k', f'out/{name}.mp3'], check=True)
    return round(f / SR, 2)

# ---- v2 (Anton, 28.12: not a mainstream radio station; insinuating, complex, real hooks, the DNA of the brand) ----
# The hook is the logo: three rings from one centre. Three notes rise (root, fifth, octave), each a ring that opens outward in the stereo
# field and rings on; a breath of noise pulls in before it, the low "rrr" growl sits under it, and it ends on one sub note. Words are only
# a whisper inside the texture (the station's name, the voice turned to breath), never an announcer.
def stft(x, n=1024, h=256):
    w = np.hanning(n); fr = [np.fft.rfft(w * x[i:i + n]) for i in range(0, len(x) - n, h)]; return np.array(fr)
def istft(F, n=1024, h=256):
    w = np.hanning(n); out = np.zeros(h * len(F) + n); nrm = np.zeros_like(out)
    for k, f in enumerate(F): out[k * h:k * h + n] += w * np.fft.irfft(f, n); nrm[k * h:k * h + n] += w * w
    return out / np.maximum(nrm, 1e-6)
def whisper(text, v='slt', semis=-2):
    x = voice(text, v, semis, chorus=False, echo=False); F = stft(x); mag = np.abs(F)
    ph = np.exp(1j * rng.uniform(0, 2 * np.pi, F.shape)); y = istft(mag * ph); y = y / (np.max(np.abs(y)) + 1e-9)
    return np.convolve(y, [1, -.6], 'same') * .7     # a little brighter: breath, not hum
def rev(x): return x[::-1]
def stereo(n): return np.zeros((2, n))
def pan(buf, x, at, p):   # p -1 left .. 1 right
    l, r = np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4); place(buf[0], x * l, at); place(buf[1], x * r, at)
def ring(f, d=3.5, kind='bell'):
    if kind == 'bell': x = bell(f, d, 1.6, 2.01) * .7; y = bell(f * 2.76, d * .6, .6, 1.5) * .15; x[:len(y)] += y
    elif kind == 'glass': x = sum(np.sin(2 * np.pi * f * m * t(d)) * np.exp(-t(d) * (1.2 + m)) * a for m, a in ((1, 1), (2.32, .35), (4.25, .12), (6.63, .05)))
    elif kind == 'pluck': x = pluck(f, d, .9985)
    elif kind == 'rhodes': x = np.sin(2 * np.pi * f * t(d) + 1.2 * np.sin(2 * np.pi * f * t(d)) * np.exp(-t(d) * 3)) * np.exp(-t(d) * 1.1)
    elif kind == 'metal': x = sum(np.sin(2 * np.pi * f * m * t(d) + m) * np.exp(-t(d) * (.6 + m * .3)) / m for m in (1, 1.41, 2.13, 2.97, 3.73))
    else: x = pad(f, d, .006, .3)
    return x * env(len(x), .003, d * .6, 3)
def swell(d=1.0, col=2.0): x = noise(d, col); return x * np.linspace(0, 1, len(x)) ** 3 * .25
def sub(f, d=2.0): x = t(d); return np.sin(2 * np.pi * f * x) * env(len(x), .02, d * .9, 3) * .8
def hook(buf, root, kind, at, spread=.9, gap=.36, gain=1.0, fifth=7):
    for i, (m, p) in enumerate(((0, -spread), (fifth, spread), (12, 0))): pan(buf, ring(hz(root + m), 3.6, kind) * gain * (.75 + .12 * i), at + i * gap, p)
def master2(buf, name, lufs=-17):
    n = buf.shape[1]; last = np.nonzero(np.abs(buf).max(0) > 1e-4)[0]; buf = buf[:, :last[-1] + SR // 5] if len(last) else buf
    fade = int(.3 * SR); buf[:, -fade:] *= np.linspace(1, 0, fade); buf /= max(1e-9, np.abs(buf).max()); buf *= .9
    raw = '/tmp/j2.f32'; buf.T.astype(np.float32).tofile(raw)
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', raw, '-af', f"loudnorm=I={lufs}:TP=-1.5:LRA=14", '-ar', '44100', '-b:a', '160k', f'out/{name}.mp3'], check=True)
    return round(buf.shape[1] / SR, 2)
def wet(buf, sec, mix, dark=7):
    return np.array([reverb(buf[c], sec, mix, dark)[:buf.shape[1] + int(sec * SR)] for c in (0, 1)])

def pa(text, v='rms', semis=-1, speed=.92):   # the announcement: a station speaker, narrow and far, a little slow
    path = '/tmp/pa.wav'; af = [f"aresample={SR}", f"rubberband=pitch={2 ** (semis / 12):.4f}:tempo={speed}", "highpass=f=320", "lowpass=f=3600", "acompressor=threshold=0.1:ratio=4", "aecho=0.7:0.5:90|210:0.18|0.08"]
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', f"flite=text='{text}':voice={v}", '-af', ','.join(af), '-ac', '1', path], check=True)
    d = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout
    return np.frombuffer(d, np.float32).astype(float)
