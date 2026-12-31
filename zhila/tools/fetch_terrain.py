"""Линии высот Дагестана для карты: data/terrain.json. Источник: открытые Terrain Tiles (SRTM и др.).
Нужно: pip install pillow numpy scipy contourpy shapely. Запускать после fetch_data.py, обычно один раз."""
import io, json, math, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from contourpy import contour_generator
from PIL import Image
from scipy.ndimage import gaussian_filter
from shapely.geometry import LineString, Polygon

D = Path(__file__).resolve().parent.parent / 'data'
Z, N = 8, 2 ** 8
flat = json.loads((D / 'raw.json').read_text())['land']
land = Polygon(list(zip(flat[::2], flat[1::2]))).buffer(0)
x0, y0, x1, y1 = land.bounds
tx = lambda lon: (lon + 180) / 360 * N
ty = lambda lat: (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * N
X, Y = range(int(tx(x0)), int(tx(x1)) + 1), range(int(ty(y1)), int(ty(y0)) + 1)


def tile(xy):
    u = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{xy[0]}/{xy[1]}.png'
    a = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(u, timeout=30).read())).convert('RGB')).astype(float)
    return xy, a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


H = np.zeros((len(Y) * 256, len(X) * 256))
with ThreadPoolExecutor(6) as ex:
    for (x, y), a in ex.map(tile, [(x, y) for x in X for y in Y]):
        H[(y - Y[0]) * 256:(y - Y[0] + 1) * 256, (x - X[0]) * 256:(x - X[0] + 1) * 256] = a
H = gaussian_filter(H, 2.2)
lon = (X[0] + (np.arange(H.shape[1]) + .5) / 256) / N * 360 - 180
lat = np.degrees(np.arctan(np.sinh(math.pi * (1 - 2 * (Y[0] + (np.arange(H.shape[0]) + .5) / 256) / N))))
gen, out, pts = contour_generator(lon, lat, H), [], 0
for h in range(200, 4200, 200):
    rows = []
    for ln in gen.lines(h):
        if len(ln) < 12: continue
        g = LineString(ln).intersection(land)
        for p in getattr(g, 'geoms', [g]):
            if p.geom_type != 'LineString' or p.length < 0.09: continue
            q = [[round(a * 1000), round(b * 1000)] for a, b in p.simplify(0.0035).coords]
            rows.append([q[0][0], q[0][1]] + [v for a, b in zip(q, q[1:]) for v in (b[0] - a[0], b[1] - a[1])]); pts += len(q)
    if rows: out.append([h, rows])
(D / 'terrain.json').write_text(json.dumps(out, separators=(',', ':')))
print('линий', sum(len(r) for _, r in out), 'точек', pts, 'макс. высота', round(H.max()), 'байт', (D / 'terrain.json').stat().st_size)
