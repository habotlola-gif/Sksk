import numpy as np, wave, sys

SR = 44100
TOTAL = 85.0
N = int(SR * TOTAL)
rng = np.random.default_rng(3)
t = np.arange(N) / SR
STARTS = [0, 12, 25, 36, 47, 59, 71]
DUR = [12, 13, 11, 11, 12, 12, 14]


def band(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X[(f < lo) | (f > hi)] = 0
    return np.fft.irfft(X, len(x))


def env_curve(points):
    xs, ys = zip(*points)
    return np.interp(t, xs, ys)


def add(buf, sig, at, gain=1.0):
    i = int(at * SR)
    j = min(N, i + len(sig))
    if i < N:
        buf[i:j] += sig[: j - i] * gain


out = np.zeros(N)

# wind: band noise with slow gusts; loud outside, muffled inside
wind = band(rng.standard_normal(N), 120, 900)
wind /= np.abs(wind).max()
gust = 0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t) * np.sin(2 * np.pi * 0.037 * t + 1)
wlevel = env_curve([(0, 0.0), (1.5, 0.55), (25, 0.55), (25.6, 0.12), (59, 0.12), (59.6, 0.6), (71, 0.6), (71.6, 0.05), (85, 0.05)])
out += wind * gust * wlevel * 0.5

# low drone, swelling toward scene ends
drone = np.sin(2 * np.pi * 55 * t) + 0.6 * np.sin(2 * np.pi * 55.7 * t) + 0.3 * np.sin(2 * np.pi * 82.5 * t)
dlevel = env_curve([(0, 0), (3, 0.12), (36, 0.16), (47, 0.22), (59, 0.2), (71, 0.08), (80, 0.18), (83, 0.0), (85, 0)])
out += drone * dlevel * 0.5


def crunch():
    n = int(0.18 * SR)
    s = band(rng.standard_normal(n), 600, 5000)
    s /= np.abs(s).max()
    e = np.exp(-np.linspace(0, 6, n)) * (rng.random(n) > 0.55)
    return s * e


# footsteps in scene 1 (walk 0.05..0.7 of 12 s)
for k in range(15):
    add(out, crunch(), 0.6 + k * 0.52, 0.35)


def knock():
    n = int(0.35 * SR)
    tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * 95 * tt) * np.exp(-tt * 22)
    c = band(rng.standard_normal(n), 300, 3000) * np.exp(-tt * 80)
    c /= np.abs(c).max() + 1e-9
    return s + 0.6 * c


for k in [0.06, 0.1, 0.14, 0.4, 0.43, 0.46, 0.72, 0.75, 0.78, 0.81]:
    add(out, knock(), 25 + k * 11, 0.9)

# tap on window glass, scene 4
for k, at in enumerate([41.6, 41.85, 42.1]):
    n = int(0.12 * SR)
    tt = np.arange(n) / SR
    s = np.sin(2 * np.pi * 2300 * tt) * np.exp(-tt * 60) + np.sin(2 * np.pi * 3700 * tt) * np.exp(-tt * 90)
    add(out, s, at, 0.25)

# bulb buzz + flicker, scene 5 (until 0.2 of 12 s)
n = int(2.4 * SR)
tt = np.arange(n) / SR
buzz = np.sign(np.sin(2 * np.pi * 100 * tt)) * 0.3 + np.sin(2 * np.pi * 200 * tt) * 0.2
flick = np.where(tt < 1.4, 1.0, (np.sin(tt * 70) > 0.2).astype(float))
add(out, buzz * flick, 47, 0.08)

# fire crackle scene 5, stronger after the log
clev = env_curve([(47, 0), (47.5, 0.4), (49.5, 0.2), (53.4, 0.15), (54, 1.0), (59, 0.6), (59.4, 0)])
for _ in range(260):
    at = 47 + rng.random() * 12
    m = int(0.02 * SR)
    s = band(rng.standard_normal(m * 4), 1500, 9000)[:m] * np.exp(-np.linspace(0, 8, m))
    i = int(at * SR)
    add(out, s * clev[i], at, 0.6)
roar = band(rng.standard_normal(int(12 * SR)), 60, 400)
roar /= np.abs(roar).max()
add(out, roar * clev[int(47 * SR):int(59 * SR)], 47, 0.35)
# whoosh when log hits fire
n = int(1.2 * SR)
w = band(rng.standard_normal(n), 200, 2500)
w /= np.abs(w).max()
add(out, w * np.sin(np.linspace(0, np.pi, n)) ** 2, 53.2, 0.5)


def crack():
    n = int(0.6 * SR)
    tt = np.arange(n) / SR
    s = band(rng.standard_normal(n), 800, 8000) * np.exp(-tt * 14)
    s /= np.abs(s).max()
    low = np.sin(2 * np.pi * 70 * tt) * np.exp(-tt * 6)
    return s + 0.8 * low


for at in [60.4, 63.1, 65.0, 66.6]:
    add(out, crack(), at, 0.45)
for k in range(13):
    add(out, crunch(), 60.0 + k * 0.6, 0.25)

# kettle pour, scene 7
n = int(4.2 * SR)
pour = band(rng.standard_normal(n), 700, 4000)
pour /= np.abs(pour).max()
add(out, pour * np.sin(np.linspace(0, np.pi, n)) ** 0.5, 71 + 0.22 * 14, 0.12)

# ending sting
n = int(4 * SR)
tt = np.arange(n) / SR
boom = np.sin(2 * np.pi * 42 * tt) * np.exp(-tt * 1.2)
hi = (np.sin(2 * np.pi * 740 * tt) + np.sin(2 * np.pi * 784 * tt)) * np.exp(-tt * 0.9) * 0.15
add(out, boom + hi, 83.0, 0.9)

# master fade & normalize
fade = env_curve([(0, 0), (0.8, 1), (83, 1), (85, 0)])
fade[int(83.0 * SR):] = np.maximum(fade[int(83.0 * SR):], 0)
out *= np.clip(fade + (t > 83) * 1.0, 0, 1) * env_curve([(0, 0), (0.8, 1), (84, 1), (85, 0)])
out /= np.abs(out).max() * 1.12
stereo = np.stack([out, np.roll(out, 300)], 1)
pcm = (stereo * 32767).astype(np.int16)
with wave.open(sys.argv[1], 'wb') as f:
    f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR)
    f.writeframes(pcm.tobytes())
print('ok', pcm.shape)
