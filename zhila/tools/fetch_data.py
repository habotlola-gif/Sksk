"""Обновляет снимок открытых карт: data/raw.json.
Нужно: pip install duckdb shapely.  Запуск: python tools/fetch_data.py [выпуск Overture]
Ответы OpenStreetMap складываются в data/cache: если сервер перегружен, запустите ещё раз, готовое не перекачается.
Чтобы обновить всё, удалите папку data/cache."""
import datetime, json, re, sys, time, urllib.parse, urllib.request
from pathlib import Path

import duckdb
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import linemerge, polygonize, unary_union
from shapely.prepared import prep

OUT = Path(__file__).resolve().parent.parent / 'data' / 'raw.json'
CACHE = OUT.parent / 'cache'
S3 = 'https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/'
OVERPASS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.kumi.systems/api/interpreter',
            'https://overpass-api.de/api/interpreter']
UA = {'User-Agent': 'zhila-snapshot/1.0'}


def get(url, data=None, timeout=90):
    return urllib.request.urlopen(urllib.request.Request(url, data=data, headers=UA), timeout=timeout).read()


def overpass(name, q):
    kept = CACHE / f'{name}.json'
    if kept.exists():
        return json.loads(kept.read_text())
    print('  ', name)
    for i in range(6):
        host = OVERPASS[i % len(OVERPASS)]
        try:
            r = json.loads(get(host, urllib.parse.urlencode({'data': q}).encode()))
            if r.get('remark') or not r['elements']:
                raise RuntimeError(r.get('remark') or 'пустой ответ')
            CACHE.mkdir(exist_ok=True); kept.write_text(json.dumps(r['elements'], ensure_ascii=False))
            return r['elements']
        except Exception as e:
            print('  повтор:', host.split('/')[2], str(e)[:90]); time.sleep(4)
    sys.exit('OpenStreetMap не ответил, попробуйте позже')


def lines(els):
    return [LineString([(p['lon'], p['lat']) for p in w['geometry']]) for w in els if len(w.get('geometry', [])) > 1]


def pack(coords):
    return [round(v, 4) for xy in coords for v in xy]


def net(els, tol, least):
    g = linemerge(unary_union(lines(els)))
    return [pack(x.simplify(tol).coords) for x in getattr(g, 'geoms', [g]) if x.length > least]


print('Граница, берег, дороги, населённые пункты')
rel = overpass('border', '[out:json][timeout:60];relation["ISO3166-2"="RU-DA"];out geom;')[0]
border = unary_union(lines([m for m in rel['members'] if m['type'] == 'way' and m['role'] == 'outer']))
region = max(polygonize(border), key=lambda p: p.area)
coast = unary_union(lines(overpass('coast', '[out:json][timeout:60];way["natural"="coastline"](41.1,45.8,45.1,48.9);out geom;')))
capital = Point(47.45, 42.97)
parts = [p for p in polygonize(unary_union([region.boundary, coast])) if region.contains(p.representative_point())]
land = next(p for p in parts if p.contains(capital))
AREA = 'area["ISO3166-2"="RU-DA"]->.a;'
roads = net(overpass('roads', '[out:json][timeout:60];' + AREA + 'way["highway"~"^(motorway|trunk|primary)$"](area.a);out geom;'), 0.0008, 0.004)
CITIES = [(42.98, 47.50, 12000), (42.89, 47.64, 6000), (42.06, 48.29, 6000), (43.25, 46.59, 6000), (42.12, 47.87, 4000), (43.85, 46.71, 4000),
          (42.82, 47.12, 4000), (43.21, 46.87, 4000)]
streets = net([w for i, (a, b, r) in enumerate(CITIES) for w in
               overpass(f'streets{i}', f'[out:json][timeout:25];way["highway"~"^(secondary|tertiary)$"](around:{r},{a},{b});out geom;')], 0.0005, 0.003)
towns = overpass('towns', '[out:json][timeout:60];' + AREA + 'node["place"~"^(city|town|village|hamlet)$"]["name"](area.a);out;')

print('Заведения OpenStreetMap')
osm = overpass('places', '[out:json][timeout:85];' + AREA + '(' + ''.join(f'nwr["name"]["{k}"](area.a);' for k in
               ('amenity', 'shop', 'tourism', 'leisure', 'craft', 'office', 'healthcare')) + ');out center tags;')

print('Заведения Overture')
rels = re.findall(r'<Prefix>release/([^/<]+)/', get(S3 + '?list-type=2&prefix=release/&delimiter=/').decode())
release = sys.argv[1] if len(sys.argv) > 1 else sorted(rels)[-1]
keys = re.findall(r'<Key>([^<]+parquet)</Key>', get(f'{S3}?list-type=2&prefix=release/{release}/theme=places/type=place/').decode())
db = duckdb.connect(); db.execute('INSTALL httpfs; LOAD httpfs; SET enable_progress_bar=false')
x0, y0, x1, y1 = region.bounds
cur = db.execute(f"""SELECT id, names.primary name, basic_category cat, taxonomy.primary sub, confidence conf, websites, socials, emails, phones,
  coalesce(brand.names.primary, brand.wikidata) brand, addresses[1].freeform addr, bbox.xmin lon, bbox.ymin lat
  FROM read_parquet(?) WHERE bbox.xmin BETWEEN {x0} AND {x1} AND bbox.ymin BETWEEN {y0} AND {y1}
  AND coalesce(operating_status, 'open') = 'open'""", [[S3 + k for k in keys]])
names = [d[0] for d in cur.description]
inside = prep(region)
over = [dict(zip(names, r)) for r in cur.fetchall()]
over = [r for r in over if inside.contains(Point(r['lon'], r['lat']))]

OUT.write_text(json.dumps({
    'osmDate': datetime.date.fromtimestamp((CACHE / 'places.json').stat().st_mtime).isoformat(), 'ovDate': release[:10],
    'land': pack(land.simplify(0.0009).exterior.coords),
    'roads': roads, 'streets': streets,
    'towns': [{'n': t['tags'].get('name:ru') or t['tags']['name'], 't': t['tags']['place'], 'lat': round(t['lat'], 4), 'lon': round(t['lon'], 4),
               'pop': int(re.sub(r'\D', '', t['tags'].get('population', '')) or 0)} for t in towns],
    'osm': osm, 'overture': over}, ensure_ascii=False, default=str))
print(f'Готово: OSM {len(osm)}, Overture {len(over)}, населённых пунктов {len(towns)}')
