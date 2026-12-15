"""Soundtrack with ElevenLabs voices: ambience + sfx fitted to timeline.json, voices with fx, ducking."""
import json, os, subprocess, sys, wave
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
SR = 44100
tl = json.load(open(os.path.join(HERE, 'timeline.json')))
TOTAL = tl['total']
N = int(SR * TOTAL)
rng = np.random.default_rng(3)
t = np.arange(N) / SR
ST = [s['start'] for s in tl['scenes']]
DU = [s['dur'] for s in tl['scenes']]
at = lambda s, frac: ST[s] + DU[s] * frac


def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))


def env_curve(points):
    xs, ys = zip(*points)
    return np.interp(t, xs, ys)


def add(buf, sig, when, gain=1.0):
    i = int(when * SR); j = min(N, i + len(sig))
    if 0 <= i < N:
        buf[i:j] += sig[: j - i] * gain


bg = np.zeros(N)
# wind: loud outside (scenes 0,1,5), muffled inside
wind = band(rng.standard_normal(N), 120, 900); wind /= np.abs(wind).max()
gust = 0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t) * np.sin(2 * np.pi * 0.037 * t + 1)
wl = env_curve([(0, 0), (1.5, .55), (ST[2], .55), (ST[2] + .6, .12), (ST[5], .12), (ST[5] + .6, .6),
                (ST[6], .6), (ST[6] + .6, .05), (TOTAL, .05)])
bg += wind * gust * wl * 0.5
drone = np.sin(2 * np.pi * 55 * t) + .6 * np.sin(2 * np.pi * 55.7 * t) + .3 * np.sin(2 * np.pi * 82.5 * t)
dl = env_curve([(0, 0), (3, .12), (ST[3], .16), (ST[4], .22), (ST[5], .2), (ST[6], .08), (at(6, .8), .18), (at(6, .86), 0), (TOTAL, 0)])
bg += drone * dl * 0.5


def crunch():
    n = int(.18 * SR); s = band(rng.standard_normal(n), 600, 5000); s /= np.abs(s).max()
    return s * np.exp(-np.linspace(0, 6, n)) * (rng.random(n) > .55)


w0, w1 = at(0, .05), at(0, .72)
for k in range(int((w1 - w0) / .52)):
    add(bg, crunch(), w0 + k * .52, .35)


def knock():
    n = int(.35 * SR); tt = np.arange(n) / SR
    c = band(rng.standard_normal(n), 300, 3000) * np.exp(-tt * 80); c /= np.abs(c).max() + 1e-9
    return np.sin(2 * np.pi * 95 * tt) * np.exp(-tt * 22) + .6 * c


for k in [0.06, 0.1, 0.14, 0.4, 0.43, 0.46, 0.72, 0.75, 0.78, 0.81]:
    add(bg, knock(), at(2, k), .9)
for d in [0, .25, .5]:
    n = int(.12 * SR); tt = np.arange(n) / SR
    add(bg, np.sin(2 * np.pi * 2300 * tt) * np.exp(-tt * 60) + np.sin(2 * np.pi * 3700 * tt) * np.exp(-tt * 90), at(3, .03) + d, .25)
# bulb buzz + flicker until 0.2 of scene 4
n = int(DU[4] * .2 * SR); tt = np.arange(n) / SR
buzz = np.sign(np.sin(2 * np.pi * 100 * tt)) * .3 + np.sin(2 * np.pi * 200 * tt) * .2
add(bg, buzz * np.where(tt < DU[4] * .12, 1., (np.sin(tt * 70) > .2).astype(float)), ST[4], .08)
cl = env_curve([(ST[4], 0), (ST[4] + .5, .4), (at(4, .22), .2), (at(4, .5), .15), (at(4, .55), 1), (ST[5], .6), (ST[5] + .4, 0), (TOTAL, 0)])
for _ in range(int(22 * DU[4])):
    w = ST[4] + rng.random() * DU[4]; m = int(.02 * SR)
    s = band(rng.standard_normal(m * 4), 1500, 9000)[:m] * np.exp(-np.linspace(0, 8, m))
    add(bg, s * cl[min(N - 1, int(w * SR))], w, .6)
roar = band(rng.standard_normal(int(DU[4] * SR)), 60, 400); roar /= np.abs(roar).max()
add(bg, roar * cl[int(ST[4] * SR):int(ST[4] * SR) + len(roar)], ST[4], .35)
n = int(1.2 * SR); w = band(rng.standard_normal(n), 200, 2500); w /= np.abs(w).max()
add(bg, w * np.sin(np.linspace(0, np.pi, n)) ** 2, at(4, .5), .5)


def crack():
    n = int(.6 * SR); tt = np.arange(n) / SR
    s = band(rng.standard_normal(n), 800, 8000) * np.exp(-tt * 14); s /= np.abs(s).max()
    return s + .8 * np.sin(2 * np.pi * 70 * tt) * np.exp(-tt * 6)


for f in [.12, .35, .5, .63]:
    add(bg, crack(), at(5, f), .45)
b0, b1 = at(5, .08), at(5, .7)
for k in range(int((b1 - b0) / .6)):
    add(bg, crunch(), b0 + k * .6, .25)
n = int(DU[6] * .3 * SR); pour = band(rng.standard_normal(n), 700, 4000); pour /= np.abs(pour).max()
add(bg, pour * np.sin(np.linspace(0, np.pi, n)) ** .5, at(6, .22), .12)
n = int(4 * SR); tt = np.arange(n) / SR
add(bg, np.sin(2 * np.pi * 42 * tt) * np.exp(-tt * 1.2) + (np.sin(2 * np.pi * 740 * tt) + np.sin(2 * np.pi * 784 * tt)) * np.exp(-tt * .9) * .15, at(6, .88), .9)
bg /= np.abs(bg).max()

# voices
FX = {
    'narr': 'volume=1.0',
    'boy': 'volume=1.0',
    'gran': 'volume=1.0',
    'thing': 'asetrate=44100*0.93,aresample=44100,atempo=1.0753,aecho=0.8:0.6:45:0.25',
    'door': 'asetrate=44100*0.93,aresample=44100,atempo=1.0753,lowpass=f=1800,aecho=0.8:0.7:60:0.3,volume=1.4',
    'ghost': 'asetrate=44100*0.9,aresample=44100,atempo=1.111,aecho=0.8:0.8:70|140:0.35|0.22,highpass=f=200',
}
vo = np.zeros(N)
for v in tl['voices']:
    src = os.path.join(HERE, 'vo', v['id'] + '.mp3')
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', src, '-af', FX[v['fx']] + ',aresample=44100', '-ac', '1', '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    sig = np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768
    add(vo, sig, v['start'], 1.0)

# ducking: background down while someone speaks
a = np.abs(vo)
k = int(.12 * SR)
envv = np.convolve(a, np.ones(k) / k, mode='same')
duck = 1 - .65 * np.clip(envv / .04, 0, 1)
duck = np.convolve(duck, np.ones(k) / k, mode='same')
mix = bg * .55 * duck + vo * 1.0
fade = env_curve([(0, 0), (.6, 1), (TOTAL - 1.2, 1), (TOTAL, 0)])
mix *= fade
mix /= np.abs(mix).max() * 1.05
st = np.stack([mix, np.roll(mix, 200)], 1)
with wave.open(sys.argv[1], 'wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
    f.writeframes((st * 32767).astype(np.int16).tobytes())
print('ok', TOTAL)
