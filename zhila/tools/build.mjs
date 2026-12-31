// Сборка в один файл: node tools/build.mjs
// Если рядом лежит свежий data/raw.json (tools/fetch_data.py), сначала пересобирает data/base.json.
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import * as C from '../src/core.js';

const at = p => new URL('../' + p, import.meta.url), read = p => fs.readFileSync(at(p), 'utf8');

if (fs.existsSync(at('data/raw.json'))) {
  const raw = JSON.parse(read('data/raw.json'));
  // Пункты выдачи занимают сотни строк и никогда не бывают клиентами.
  const pickup = new Set(['wildberries', 'ozon', 'boxberry', 'сдэк', 'cdek']);
  const norm = (list, f) => { const seen = new Set(); return list.map(f).filter(i => i && !pickup.has(C.plain(i.n)) && !seen.has(i.id) && seen.add(i.id)); };
  const osm = norm(raw.osm, C.fromOsm), ov = norm(raw.overture, C.fromOverture);
  const all = C.markChains(C.merge([osm, ov])), counts = {};
  for (const it of all) if (!it.chain && !it.gov && C.siteState(it) !== 'has') counts[it.c] = (counts[it.c] || 0) + 1;
  fs.writeFileSync(at('data/base.json'), JSON.stringify({
    osmDate: raw.osmDate, ovDate: raw.ovDate, counts,
    chains: [...new Set(all.filter(i => i.chain).map(i => C.plain(i.n)))].sort(),
    towns: raw.towns, geo: { land: raw.land, roads: raw.roads, streets: raw.streets }, osm: osm.map(C.pack), ov: ov.map(C.pack),
  }));
  console.log(`Снимок: OpenStreetMap ${osm.length}, Overture ${ov.length}, после склейки ${all.length}`);
}

const db = JSON.parse(read('data/base.json')); db.geo.terrain = JSON.parse(read('data/terrain.json'));
const pack = gzipSync(JSON.stringify(db), { level: 9 }).toString('base64');
const b64 = p => fs.readFileSync(at(p)).toString('base64');
const js = [`const PACK="${pack}";`, read('src/core.js').replace(/^export /gm, ''), read('src/map.js'), read('src/app.js')].join('\n');
if (/<\/script/i.test(js)) throw new Error('В коде встретился </script>');
const css = read('src/style.css').replace('/*CYR*/', () => b64('assets/geologica-cyrillic-shrp-normal.woff2')).replace('/*LAT*/', () => b64('assets/geologica-latin-shrp-normal.woff2'));
const html = read('src/index.html').replace('/*CSS*/', () => css).replace('/*JS*/', () => js);
fs.writeFileSync(at('zhila.html'), html);
console.log(`zhila.html: ${(html.length / 1024).toFixed(0)} КБ`);
