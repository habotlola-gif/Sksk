// node --test test/*.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/core.js';

const osm = (tags, lat = 42.98, lon = 47.5, id = 1) => C.fromOsm({ type: 'node', id, lat, lon, tags });
const ov = o => C.fromOverture({ id: 'aaaa-bbbb-cccc-1', name: 'Орион', cat: 'cafe', sub: 'cafe', conf: .8, lat: 42.98, lon: 47.5, ...o });
const scored = it => { it.city = 'Махачкала'; C.markChains([it]); return Object.assign(it, C.score(it)); };

test('телефоны приводятся к одному виду', () => {
  for (const s of ['8 (928) 530-14-14', '+7 928 5301414', '9285301414', '7-928-530-14-14']) assert.equal(C.normPhone(s), '+79285301414');
  assert.equal(C.normPhone('112'), null);
  assert.equal(C.normPhone('+380441234567'), null);
  assert.equal(C.fmtPhone('+78722673675'), '+7 (8722) 67-36-75');
  assert.deepEqual(osm({ amenity: 'cafe', name: 'А', phone: '+7 8722 515333; +7 963 4215333' }).p, ['+78722515333', '+79634215333']);
});

test('соцсеть вместо сайта сайтом не считается', () => {
  const a = osm({ amenity: 'cafe', name: 'Орион', website: 'https://www.instagram.com/orion' });
  assert.equal(a.w, ''); assert.equal(C.siteState(a), 'social');
  assert.equal(C.siteState(osm({ amenity: 'cafe', name: 'Орион', website: 'orion05.ru' })), 'has');
  assert.equal(C.siteState(ov({ socials: ['https://www.facebook.com/123'] })), 'none');
  assert.equal(osm({ amenity: 'cafe', name: 'Орион', 'contact:instagram': '@orion' }).s[0].u, 'https://instagram.com/orion');
});

test('опасные и битые ссылки отбрасываются', () => {
  for (const s of ['javascript:alert(1)', 'data:text/html,x', '', 'нет', 'http://']) { const l = C.parseLink(s); assert.ok(l === null || /^https?:/.test(l.url), s); }
  assert.equal(C.parseLink('javascript:alert(1)'), null);
});

test('номер из ссылки WhatsApp попадает в телефоны', () => assert.deepEqual(ov({ websites: ['https://wa.me/79285301414'] }).p, ['+79285301414']));

test('дубли из двух карт склеиваются, сайт из любой из них учитывается', () => {
  const m = C.merge([[osm({ amenity: 'cafe', name: 'Кафе «Орион»', phone: '89640070205' })], [ov({ name: 'Orion', lat: 42.9804, websites: ['https://orion.ru'] })]]);
  assert.equal(m.length, 1); assert.equal(m[0].w, 'https://orion.ru/'); assert.deepEqual(m[0].src, ['osm', 'ov']); assert.equal(m[0].ids.length, 2);
});

test('разные места с общим названием не склеиваются', () => {
  const m = C.merge([[osm({ shop: 'convenience', name: 'Гастроном' }, 42.98, 47.5, 1), osm({ shop: 'convenience', name: 'Гастроном' }, 42.981, 47.5, 2), osm({ shop: 'convenience', name: 'Гастроном Аминка' }, 42.98, 47.5003, 3)]]);
  assert.equal(m.length, 3);
});

test('склейка не портит исходный снимок', () => {
  const a = osm({ amenity: 'cafe', name: 'Орион' }), was = JSON.stringify(a);
  C.merge([[a], [ov({ phones: ['+79640070205'] })]]); assert.equal(JSON.stringify(a), was);
});

test('сети и госучреждения распознаются', () => {
  const [a, b, c, d] = C.markChains([osm({ shop: 'mobile_phone', name: 'МТС' }), osm({ amenity: 'kindergarten', name: 'МБДОУ Детский сад №9' }), osm({ amenity: 'cafe', name: 'Орион' }), osm({ amenity: 'dentist', name: 'Мадоудент' })]);
  assert.ok(a.chain); assert.ok(b.gov); assert.ok(!c.chain && !c.gov); assert.ok(!d.gov);
});

test('оценка: контакт и соцсети поднимают, готовый сайт обнуляет, сумма сходится', () => {
  const bare = scored(osm({ amenity: 'cafe', name: 'Орион' })), hot = scored(osm({ amenity: 'cafe', name: 'Орион', phone: '89285301414', 'contact:instagram': 'orion' })), has = scored(osm({ amenity: 'cafe', name: 'Орион', website: 'orion.ru' }));
  assert.ok(hot.v > bare.v + 20); assert.equal(has.v, 0);
  assert.equal(hot.v, Math.min(100, hot.why.reduce((s, [n]) => s + n, 0)));
});

test('запрос к карте содержит только выбранные ниши', () => {
  const q = C.overpassQuery(['stay'], [{ lat: 42, lon: 47, r: 5000 }], 40);
  assert.match(q, /guest_house/); assert.match(q, /around:5000,42,47/); assert.doesNotMatch(q, /restaurant|"shop"/);
  assert.match(C.overpassQuery(['shop'], [], 40), /area\["ISO3166-2"="RU-DA"\]/);
});

test('снимок распаковывается без потерь', () => {
  const a = osm({ amenity: 'cafe', name: 'Орион', phone: '89285301414', 'contact:vk': 'orion', opening_hours: '24/7' });
  assert.deepEqual(C.unpack(JSON.parse(JSON.stringify(C.pack(a))), 'osm'), { ...a });
});

test('CSV экранирует кавычки и формулы, но не портит телефоны', () => {
  const csv = C.toCsv([scored(osm({ amenity: 'cafe', name: '=HYPERLINK("x")', phone: '89285301414' }))]);
  assert.ok(csv.startsWith('\ufeff')); assert.match(csv, /"'=HYPERLINK\(""x""\)"/); assert.match(csv, /;\+7 \(928\) 530-14-14;/);
});

test('пригороды относятся к Махачкале', () => {
  const towns = [{ n: 'Махачкала', t: 'city', lat: 42.98, lon: 47.5 }, { n: 'Семендер', t: 'town', lat: 43.0, lon: 47.38 }, { n: 'Каспийск', t: 'city', lat: 42.89, lon: 47.64 }];
  assert.equal(C.locate({ lat: 43.001, lon: 47.381 }, towns), 'Махачкала'); assert.equal(C.locate({ lat: 42.89, lon: 47.63 }, towns), 'Каспийск');
});

test('ручная проверка важнее данных карты', () => {
  const it = osm({ amenity: 'cafe', name: 'Орион', phone: '89285301414' }), was = scored(it).v;
  it.mark = 'Сайта нет'; assert.equal(scored(it).v, was + 10);
  it.mark = 'Сайт есть'; assert.equal(scored(it).v, 0); assert.equal(it.st, 'has');
});

test('таблица собирается в корректный сжатый архив', async () => {
  const { inflateRawSync } = await import('node:zlib');
  const b = Buffer.from(await C.toXlsx([scored(osm({ amenity: 'cafe', name: 'Тёща & <Зять>\u0001', phone: '89285301414' }))], [['а', 'б']]));
  const seen = {}; let at = 0;
  while (b.readUInt32LE(at) === 0x04034b50) { const m = b.readUInt16LE(at + 8), n = b.readUInt32LE(at + 18), k = b.readUInt16LE(at + 26), d = b.subarray(at + 30 + k, at + 30 + k + n); seen[b.toString('utf8', at + 30, at + 30 + k)] = String(m ? inflateRawSync(d) : d); at += 30 + k + n; }
  assert.match(seen['xl/worksheets/sheet1.xml'], /Тёща &amp; &lt;Зять&gt;</); assert.match(seen['xl/worksheets/_rels/sheet1.xml.rels'], /wa\.me\/79285301414/);
});
