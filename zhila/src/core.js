// Логика без интерфейса: её используют и страница, и сборка, и тесты.

export const NICHES = [
  { id: 'food', name: 'Кафе и рестораны', worth: 15, hint: 'Меню, бронь столика, доставка' },
  { id: 'stay', name: 'Гостиницы и базы отдыха', worth: 18, hint: 'Номера, цены и бронирование без комиссии сервисов' },
  { id: 'event', name: 'Банкеты и досуг', worth: 16, hint: 'Банкетные залы, кинотеатры, развлечения: фото залов и заявка на дату' },
  { id: 'med', name: 'Медицина', worth: 16, hint: 'Частные клиники, стоматологии, аптеки: врачи, цены, запись' },
  { id: 'beauty', name: 'Красота и спа', worth: 14, hint: 'Салоны, барбершопы, сауны: прайс и онлайн-запись' },
  { id: 'home', name: 'Мебель, стройка, ремонт', worth: 13, hint: 'Каталог, замер и расчёт стоимости' },
  { id: 'sport', name: 'Спорт и фитнес', worth: 12, hint: 'Расписание, абонементы, пробное занятие' },
  { id: 'edu', name: 'Обучение и дети', worth: 12, hint: 'Частные сады, курсы, автошколы: программы и запись' },
  { id: 'auto', name: 'Авто', worth: 10, hint: 'Сервисы, запчасти, мойки, прокат' },
  { id: 'service', name: 'Услуги и офисы', worth: 10, hint: 'Юристы, агентства, туризм, ателье' },
  { id: 'shop', name: 'Магазины', worth: 7, hint: 'Одежда, техника, продукты. Мелким точкам сайт нужен реже' },
];
export const NICHE = Object.fromEntries(NICHES.map(n => [n.id, n]));

// тег OSM: ниша и подпись. Порядок ключей важен: первый подходящий побеждает.
const OSM = {
  amenity: {
    food: 'restaurant:Ресторан cafe:Кафе fast_food:Фастфуд bar:Бар pub:Паб food_court:Фудкорт ice_cream:Мороженое hookah_lounge:Кальянная nightclub:Ночной клуб',
    med: 'dentist:Стоматология clinic:Клиника doctors:Врачебный кабинет pharmacy:Аптека veterinary:Ветклиника',
    beauty: 'public_bath:Баня',
    auto: 'car_wash:Автомойка car_rental:Прокат авто fuel:АЗС',
    edu: 'kindergarten:Детский сад language_school:Языковая школа driving_school:Автошкола training:Учебный центр music_school:Музыкальная школа prep_school:Курсы',
    event: 'events_venue:Банкетный зал cinema:Кинотеатр theatre:Театр',
    service: 'studio:Студия',
  },
  tourism: { stay: 'hotel:Гостиница guest_house:Гостевой дом hostel:Хостел motel:Мотель apartment:Апартаменты chalet:Домики' },
  leisure: {
    stay: 'resort:База отдыха',
    sport: 'fitness_centre:Фитнес-клуб sports_centre:Спортивный центр dance:Танцевальная студия',
    beauty: 'sauna:Сауна',
    event: 'water_park:Аквапарк amusement_arcade:Игровой зал bowling_alley:Боулинг escape_game:Квест',
  },
  healthcare: { med: 'dentist:Стоматология clinic:Клиника doctor:Врачебный кабинет laboratory:Лаборатория centre:Медцентр physiotherapist:Физиотерапия psychotherapist:Психотерапевт alternative:Нетрадиционная медицина optometrist:Оптика' },
  shop: {
    food: 'coffee:Кофе bakery:Пекарня pastry:Кондитерская confectionery:Кондитерская',
    beauty: 'beauty:Салон красоты hairdresser:Парикмахерская massage:Массаж cosmetics:Косметика tattoo:Тату-студия perfumery:Парфюмерия',
    med: 'optician:Оптика medical_supply:Медтовары hearing_aids:Слуховые аппараты',
    auto: 'car_repair:Автосервис car_parts:Автозапчасти car:Автосалон tyres:Шины motorcycle:Мототехника truck:Грузовики',
    home: 'furniture:Мебель hardware:Хозтовары и инструмент doityourself:Стройматериалы kitchen:Кухни interior_decoration:Декор curtain:Шторы doors:Двери flooring:Напольные покрытия paint:Краски tiles:Плитка glaziery:Стекло building_materials:Стройматериалы bathroom_furnishing:Сантехника carpet:Ковры lighting:Свет window_blind:Жалюзи bed:Матрасы houseware:Посуда garden_centre:Садовый центр trade:Стройматериалы electrical:Электротовары fireplace:Камины fabric:Ткани',
    event: 'party:Праздничный магазин florist:Цветы',
    service: 'travel_agency:Турагентство copyshop:Копицентр laundry:Прачечная dry_cleaning:Химчистка photo:Фотоуслуги tailor:Ателье funeral_directors:Ритуальные услуги rental:Прокат printing:Типография',
    shop: 'clothes:Одежда shoes:Обувь mobile_phone:Телефоны electronics:Электроника computer:Компьютеры supermarket:Супермаркет convenience:Продукты mall:Торговый центр department_store:Универмаг jewelry:Ювелирный gift:Подарки toys:Игрушки sports:Спорттовары books:Книги stationery:Канцтовары butcher:Мясо greengrocer:Овощи и фрукты seafood:Рыба alcohol:Напитки tea:Чай pet:Зоомагазин baby_goods:Детские товары boutique:Бутик bag:Сумки watches:Часы second_hand:Секонд-хенд appliance:Бытовая техника variety_store:Товары для дома carpet:Ковры tobacco:Табак religion:Религиозные товары wholesale:Опт',
  },
  craft: {
    food: 'caterer:Кейтеринг confectionery:Кондитерская bakery:Пекарня winery:Винодельня brewery:Пивоварня',
    home: 'carpenter:Столярная мастерская window_construction:Окна metal_construction:Металлоконструкции tinsmith:Жестянщик upholsterer:Перетяжка мебели scaffolder:Строительные леса electrician:Электрик plumber:Сантехник glaziery:Стекло roofer:Кровля stonemason:Камень tiler:Плиточник builder:Строительство door_construction:Двери cabinet_maker:Мебельная мастерская',
    service: 'tailor:Ателье dressmaker:Ателье photographer:Фотограф photographic_laboratory:Фотолаборатория electronics_repair:Ремонт техники shoemaker:Ремонт обуви handicraft:Мастерская jeweller:Ювелирная мастерская clockmaker:Ремонт часов printer:Типография',
  },
  office: {
    service: 'company:Компания lawyer:Юрист estate_agent:Агентство недвижимости advertising_agency:Рекламное агентство logistics:Логистика insurance:Страхование travel_agent:Турагентство accountant:Бухгалтерия architect:Архитектор it:IT-компания notary:Нотариус financial:Финансы employment_agency:Кадровое агентство engineer:Инженеры surveyor:Кадастр newspaper:Газета yes:Офис',
    home: 'construction_company:Строительная компания construction:Строительная компания',
    edu: 'educational_institution:Учебный центр tutoring:Репетиторы',
  },
};
const FALLBACK = { shop: ['shop', 'Магазин'], craft: ['service', 'Мастерская'] };
const SKIP = { shop: new Set(['outpost', 'kiosk', 'vacant', 'newsagent', 'lottery', 'bookmaker', 'pawnbroker', 'money_lender', 'ticket']) };

const TAG = {}; // TAG.amenity.cafe = ['food', 'Кафе']
for (const [key, groups] of Object.entries(OSM)) {
  TAG[key] = {};
  for (const [niche, list] of Object.entries(groups))
    for (const m of list.matchAll(/([a-z_]+):(.+?)(?= [a-z_]+:|$)/g)) TAG[key][m[1]] ??= [niche, m[2]];
}

// категория Overture: ниша и подпись
const OV_RAW = {
  food: 'restaurant:Ресторан cafe:Кафе coffee_shop:Кофейня casual_eatery:Кафе fast_food_restaurant:Фастфуд bar:Бар lounge:Лаунж dance_club:Клуб food_service:Кейтеринг food_and_drink:Кафе non_alcoholic_beverage_venue:Напитки winery:Винодельня dessert_shop:Десерты bakery:Пекарня cupcake_shop:Кондитерская candy_store:Кондитерская donut_shop:Пончики caterer:Кейтеринг',
  stay: 'hotel:Гостиница lodging:Гостиница inn:Гостевой дом private_lodging:Апартаменты bed_and_breakfast:Гостевой дом resort:База отдыха campground:Кемпинг',
  beauty: 'personal_or_beauty_service:Салон красоты personal_care_and_beauty_store:Косметика wellness_service:Спа и массаж beauty_salon:Салон красоты barber:Барбершоп hair_salon:Парикмахерская spa:Спа massage_therapy:Массаж',
  med: 'dental_clinic:Стоматология health_care:Медцентр hospital:Больница diagnostics_imaging_or_lab_service:Диагностика outpatient_care_facility:Клиника reproductive_perinatal_and_womens_care:Женская клиника specialized_health_care:Клиника vision_or_eye_care_clinic:Оптика pharmacy_and_drug_store:Аптека primary_care_or_general_clinic:Клиника',
  auto: 'automotive_service:Автосервис auto_dealer:Автосалон vehicle_parts_store:Автозапчасти gas_station:АЗС car_wash:Автомойка',
  sport: 'gym:Фитнес-клуб sport_or_fitness_facility:Спортивный центр sport_or_recreation_club:Спортивный клуб',
  edu: 'specialty_school:Курсы educational_service:Обучение preschool:Детский сад education:Обучение driving_school:Автошкола language_school:Языковая школа music_school:Музыкальная школа private_school:Частная школа',
  event: 'event_or_party_service:Организация праздников movie_theater:Кинотеатр amusement_park:Парк развлечений arcade:Игровой зал music_venue:Концертный зал flowers_and_gifts_store:Цветы и подарки',
  home: 'hardware_home_and_garden_store:Товары для дома home_service:Ремонт и быт building_or_construction_service:Стройка design_service:Дизайн interior_design:Дизайн интерьера windows_installation:Окна furniture_store:Мебель',
  service: 'professional_service:Услуги real_estate_service:Недвижимость travel_service:Турагентство attorney_or_law_firm:Юрист technical_service:IT и техника b2b_service:Услуги для бизнеса b2b_office_and_professional_service:Услуги для бизнеса b2b_transportation_and_storage_service:Перевозки rental_service:Прокат laundry_service:Химчистка animal_or_pet_service:Зооуслуги media_service:Медиа family_service:Услуги sewing_and_alterations:Ателье manufacturer:Производство',
  shop: 'shopping:Магазин fashion_and_apparel_store:Одежда electronics_store:Электроника food_and_beverage_store:Продукты shopping_mall:Торговый центр sporting_goods_store:Спорттовары toys_and_games_store:Игрушки books_music_and_video_store:Книги department_store:Универмаг convenience_store:Продукты specialty_store:Магазин second_hand_store:Секонд-хенд wholesaler:Опт arts_crafts_and_hobby_store:Хобби discount_store:Товары для дома',
};
const OV = {};
for (const [niche, list] of Object.entries(OV_RAW))
  for (const m of list.matchAll(/([a-z0-9_]+):(.+?)(?= [a-z0-9_]+:|$)/g)) OV[m[1]] ??= [niche, m[2]];

const uniq = a => [...new Set(a)];
const split = v => (Array.isArray(v) ? v : String(v ?? '').split(/[;,\n]| \/ /)).map(s => String(s).trim()).filter(Boolean);

// ---------- телефоны ----------
export function normPhone(raw) {
  let d = String(raw).replace(/\D/g, '');
  if (d.length === 10) d = '7' + d;
  if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
  return d.length === 11 && d[0] === '7' ? '+' + d : null;
}
export const isMobile = p => p[2] === '9';
export function fmtPhone(p) {
  const d = p.slice(2);
  if (d.startsWith('8722')) return `+7 (8722) ${d.slice(4, 6)}-${d.slice(6, 8)}-${d.slice(8)}`;
  return `+7 (${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6, 8)}-${d.slice(8)}`;
}

// ---------- сайты и соцсети ----------
const SOCIAL = [
  [/(^|\.)instagram\.com$/, 'Instagram'], [/(^|\.)(vk\.com|vk\.ru|vkontakte\.ru)$/, 'ВКонтакте'],
  [/(^|\.)(t\.me|telegram\.me)$/, 'Telegram'], [/(^|\.)(wa\.me|whatsapp\.com|wa\.link)$/, 'WhatsApp'],
  [/(^|\.)(facebook\.com|fb\.com)$/, 'Facebook'], [/(^|\.)ok\.ru$/, 'Одноклассники'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'], [/(^|\.)(tiktok\.com)$/, 'TikTok'], [/(^|\.)max\.ru$/, 'MAX'],
  [/(^|\.)(twitter\.com|x\.com)$/, 'Twitter'],
  [/(^|\.)(taplink\.(cc|ws|ru|at)|linktr\.ee|hipolink\.(me|net)|mssg\.me|vk\.link|clck\.ru)$/, 'Страница-визитка'],
  [/(^|\.)(avito\.ru|2gis\.(ru|com)|yandex\.(ru|com)|booking\.com|ostrovok\.ru|sutochno\.ru|101hotels\.(ru|com)|zoon\.ru|yell\.ru|orgpage\.ru|tripadvisor\.(ru|com)|google\.(com|ru)|goo\.gl|prodoctorov\.ru)$/, 'Карточка в сервисе'],
];
// Facebook и Twitter заполняются автоматически, поэтому живой страницей не считаются.
const PASSIVE = new Set(['Facebook', 'Twitter', 'WhatsApp', 'Карточка в сервисе']);

export function parseLink(raw, hint) {
  let s = String(raw ?? '').trim();
  if (!s) return null;
  if (hint && !/[/.]/.test(s)) s = hint + s.replace(/^@/, '');
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s.replace(/^\/+/, '');
  let u;
  try { u = new URL(s); } catch { return null; }
  if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) return null;
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  const hit = SOCIAL.find(([re]) => re.test(host));
  return { url: u.href, host, social: hit ? hit[1] : null };
}

// ---------- сети и госучреждения ----------
const CHAINS = 'ozon|озон|wildberries|вайлдберриз|boxberry|сдэк|cdek|мтс|mts|билайн|beeline|мегафон|megafon|теле2|tele2|t2|yota|dns|днс|инвитро|invitro|kdl|пятерочка|магнит|красное и белое|лига ставок|betboom|betcity|fonbet|фонбет|winline|винлайн|сбер|сбербанк|втб|почта банк|россельхозбанк|альфа банк|эльдорадо|мвидео|м видео|ситилинк|citilink|спортмастер|gloria jeans|глория джинс|familia|летуаль|рив гош|золотое яблоко|kfc|rostics|rostic s|ростикс|додо пицца|бургер кинг|burger king|coffee like|cinnabon|surf coffee|лукойл|роснефть|газпром|татнефть|детский мир|fix price|фикс прайс|светофор|ecco|adidas|sunlight|sokolov|пэк|деловые линии|яндекс маркет|яндекс|авито|почта россии|lada деталь|lada dеталь|585 золотой|таблетка26 ру|мфс'.split('|');
export const plain = s => String(s).toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const CHAIN_SET = new Set(CHAINS.map(plain));
const GOV = /(?<!\p{L})(ГБУ|ГКУ|ГАУ|МБУ|МКУ|МАУ|МБДОУ|МКДОУ|МАДОУ|МДОУ|ДОУ|МБОУ|МКОУ|ГБОУ|ГБПОУ|ГБУЗ|ФГБУ|ФГУП|УФНС|МФЦ|СОШ|ФАП|ЦРБ|ЦГБ|РКБ|ОПФР|СФР|МВД|ДЮСШ|СДЮСШОР|СШОР)(?!\p{L})/u;
const GOV2 = /администраци|министерств|управление |прокуратур|районн\p{L}* (суд|больниц|библиотек)|центральная (районная|городская)|поликлиник|участковая|амбулатори|республиканск\p{L}* .*(больниц|диспансер|центр|клиник)|городск\p{L}* (больниц|клиническ)|росреестр|роспотребнадзор|росгосстрах|пенсионн|судебн|военкомат|избирательн|дворец культуры|школа №|детский сад №|детский сад\s*[«"]|государственн/iu;

const GENERIC = new Set(plain('магазин гастроном продукты автомойка автосервис шиномонтаж сто аптека столовая кафе ресторан стоматология спортзал хозмаг хозтовары парикмахерская салон красоты детский сад гостиница отель сауна баня шашлычная пекарня мебель автозапчасти запчасти супермаркет минимаркет одежда обувь цветы кулинария стройматериалы место под палатку').split(' '));
const GENERIC_WORDS = new Set(plain('кафе ресторан магазин отель гостиница салон красоты клиника стоматология аптека гостевой дом база отдыха банкетный зал кофейня пиццерия супермаркет центр студия cafe restaurant hotel hostel shop store salon beauty clinic coffee пекарня кондитерская автомойка автосервис the и').split(' '));
export const isGeneric = name => plain(name).split(' ').every(w => GENERIC.has(w) || /^\d+$/.test(w) || w === 'и');

// ---------- сравнение названий ----------
const TR = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'i',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sh',ъ:'',ы:'i',ь:'',э:'e',ю:'iu',я:'ia' };
const latin = w => w.replace(/[а-я]/g, c => TR[c] ?? '').replace(/kh/g, 'h').replace(/ph/g, 'f').replace(/ck/g, 'k').replace(/c(?!h)/g, 'k').replace(/w/g, 'v').replace(/x/g, 'ks').replace(/q/g, 'k').replace(/[yj]/g, 'i').replace(/(.)\1+/g, '$1');
export function nameTokens(name) {
  const all = plain(name).split(' ').filter(Boolean);
  const own = all.filter(w => !GENERIC_WORDS.has(w));
  return uniq((own.length ? own : all).map(latin).filter(Boolean));
}
export function similar(a, b, ja = a.join(''), jb = b.join('')) {
  if (!ja || !jb) return 0;
  if (ja === jb) return 1;
  const [s, l] = ja.length < jb.length ? [ja, jb] : [jb, ja];
  if (s.length >= 5 && l.includes(s)) return 0.8;
  const B = new Set(b), common = a.filter(x => x.length > 2 && B.has(x)).length;
  return common / (a.length + b.length - common);
}
export function meters(a, b) {
  const k = Math.PI / 180, x = (b.lon - a.lon) * k * Math.cos((a.lat + b.lat) / 2 * k), y = (b.lat - a.lat) * k;
  return Math.hypot(x, y) * 6371000;
}

// ---------- приведение источников к одному виду ----------
function build(p) {
  const links = p.links.filter(Boolean);
  const phones = uniq(p.phones.map(normPhone).filter(Boolean));
  for (const l of links) if (l.social === 'WhatsApp') { const n = normPhone(l.url.match(/\d{10,}/)?.[0] ?? ''); if (n) phones.push(n); }
  const socials = [], seen = new Set();
  for (const l of links) if (l.social && !seen.has(l.url)) { seen.add(l.url); socials.push({ t: l.social, u: l.url }); }
  return {
    id: p.id, src: [p.src], n: p.n.replace(/[\ufffd\u200b-\u200f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim(), c: p.c, k: p.k, lat: +(+p.lat).toFixed(5), lon: +(+p.lon).toFixed(5),
    a: p.a || '', p: uniq(phones), w: links.find(l => !l.social)?.url || '', s: socials, e: uniq(p.e), h: p.h || '', b: p.b ? 1 : 0, q: p.q ?? 1,
  };
}

export function fromOsm(el) {
  const t = el.tags || {}, name = t['name:ru'] || t.name;
  const lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon;
  if (!name || lat == null) return null;
  let hit = null;
  for (const key of Object.keys(TAG)) {
    const v = t[key]; if (!v) continue;
    if (SKIP[key]?.has(v)) return null;
    hit = TAG[key][v] || (FALLBACK[key] && v !== 'no' ? FALLBACK[key] : null);
    if (hit) break;
  }
  if (!hit) return null;
  const c = k => split(t[k]).concat(split(t['contact:' + k]));
  return build({
    id: String(el.type)[0] + Number(el.id), src: 'osm', n: name, c: hit[0], k: hit[1], lat, lon,
    a: [t['addr:street'] || t['addr:place'], t['addr:housenumber']].filter(Boolean).join(', '),
    phones: [...c('phone'), ...c('mobile'), ...c('whatsapp')],
    links: [...c('website').map(x => parseLink(x)), ...split(t.url).map(x => parseLink(x)),
      ...c('instagram').map(x => parseLink(x, 'https://instagram.com/')), ...c('vk').map(x => parseLink(x, 'https://vk.com/')),
      ...c('telegram').map(x => parseLink(x, 'https://t.me/')), ...c('ok').map(x => parseLink(x, 'https://ok.ru/')),
      ...c('youtube').map(x => parseLink(x, 'https://youtube.com/')), ...c('facebook').map(x => parseLink(x, 'https://facebook.com/'))],
    e: c('email'), h: t.opening_hours, b: !!(t['brand:wikidata'] || t['operator:wikidata']),
  });
}

export function fromOverture(r) {
  const hit = OV[r.sub] || OV[r.cat];
  if (!r.name || !hit || r.conf < 0.4) return null;
  return build({
    id: 'v' + r.id.replace(/-/g, '').slice(0, 14), src: 'ov', n: r.name, c: hit[0], k: hit[1], lat: r.lat, lon: r.lon,
    a: r.addr, phones: r.phones || [], links: [...(r.websites || []), ...(r.socials || [])].map(x => parseLink(x)),
    e: r.emails || [], h: '', b: !!r.brand, q: r.conf,
  });
}

// ---------- город ----------
const SUBURB = new Set(['Тарки', 'Альбурикент', 'Семендер', 'Ленинкент', 'Кяхулай', 'Новый Кяхулай', 'Сулак', 'Новый Хушет', 'Шамхал', 'Шамхал-Термен', 'Красноармейское', 'Богатырёвка', 'Богатыревка', 'Талги', 'Остров Чечень']);
export const REACH = { city: 9000, town: 4000, village: 2200, hamlet: 1200 };
export const parentOf = p => SUBURB.has(p.n) ? 'Махачкала' : p.n;
const near = new WeakMap(); // список населённых пунктов → кандидаты по клеткам сетки
export function locate(pt, towns) {
  let cells = near.get(towns); if (!cells) near.set(towns, cells = new Map());
  const cx = Math.floor(pt.lon * 10), cy = Math.floor(pt.lat * 10), key = cx + '_' + cy;
  let list = cells.get(key);
  if (!list) cells.set(key, list = towns.filter(t => Math.abs(t.lat - (cy + .5) / 10) < 0.4 && Math.abs(t.lon - (cx + .5) / 10) < 0.5));
  let best = null, top = Infinity;
  for (const t of list) { const s = meters(pt, t) / REACH[t.t]; if (s < top) { top = s; best = t; } }
  return best ? parentOf(best) : '';
}

// ---------- склейка дублей ----------
function absorb(a, b) {
  for (const s of b.src) if (!a.src.includes(s)) a.src.push(s);
  (a.ids ??= [a.id]).push(...(b.ids || [b.id]));
  a.p = uniq([...a.p, ...b.p]); a.e = uniq([...a.e, ...b.e]);
  for (const s of b.s) if (!a.s.some(x => x.u === s.u)) a.s.push(s);
  a.w ||= b.w; a.a ||= b.a; a.h ||= b.h; a.b ||= b.b; a.q = Math.max(a.q, b.q);
}
const STEP = 0.0035; // клетка сетки: не меньше 280 м в обе стороны на широте Дагестана
export function merge(lists) {
  const out = [], grid = new Map(), phones = new Map();
  for (const src of lists) for (const item of src) {
    const it = { ...item, src: [...item.src], s: [...item.s] }, tok = nameTokens(it.n), key = tok.join(''), gen = isGeneric(it.n);
    const gx = Math.floor(it.lon / STEP), gy = Math.floor(it.lat / STEP);
    let twin = null;
    for (const p of it.p) for (const o of phones.get(p) || [])
      if (!twin && meters(it, o.it) < 1500 && similar(tok, o.tok, key, o.key) >= 0.5) twin = o;
    for (let x = gx - 1; x <= gx + 1 && !twin; x++) for (let y = gy - 1; y <= gy + 1 && !twin; y++)
      for (const o of grid.get(x + '_' + y) || []) {
        const d = meters(it, o.it); if (d > 250) continue;
        const sim = similar(tok, o.tok, key, o.key);
        // У общих названий («Гастроном», «Аптека») сравниваем только точное совпадение почти в одной точке.
        if (gen || o.gen ? sim === 1 && d < 40 : sim === 1 || (sim >= 0.6 && d < 120 && it.c === o.it.c)) { twin = o; break; }
      }
    if (twin) absorb(twin.it, it);
    else { twin = { it, tok, key, gen }; out.push(it); const k = gx + '_' + gy; grid.has(k) ? grid.get(k).push(twin) : grid.set(k, [twin]); }
    for (const p of it.p) { const l = phones.get(p); if (!l) phones.set(p, [twin]); else if (!l.includes(twin)) l.push(twin); }
  }
  return out;
}

// Сети: известные бренды плюс названия, у нескольких точек которых один и тот же сайт.
export function markChains(items, known) {
  const by = new Map();
  for (const it of items) {
    it.gov = GOV.test(it.n) || GOV2.test(it.n);
    const key = plain(it.n);
    it.chain = !!it.b || CHAIN_SET.has(key) || !!known?.has(key);
    if (!isGeneric(it.n)) (by.get(key) || by.set(key, []).get(key)).push(it);
  }
  for (const g of by.values()) {
    if (g.length < 3) continue;
    const hosts = {};
    for (const it of g) if (it.w) { const h = parseLink(it.w)?.host; if (h) hosts[h] = (hosts[h] || 0) + 1; }
    if (Object.values(hosts).some(n => n >= 2)) for (const it of g) it.chain = true;
  }
  return items;
}

// ---------- компактная запись снимка ----------
const KEYS = ['id', 'n', 'c', 'k', 'lat', 'lon', 'a', 'p', 'w', 's', 'e', 'h', 'b', 'q'];
export const pack = it => KEYS.map(k => k === 's' ? it.s.map(s => [s.t, s.u]) : it[k]);
export const unpack = (row, src) => { const it = { src: [src] }; KEYS.forEach((k, i) => { it[k] = k === 's' ? row[i].map(([t, u]) => ({ t, u })) : row[i]; }); return it; };

// ---------- оценка ----------
export const siteState = it => it.mark === 'Сайт есть' ? 'has' : it.dead ? 'dead' : it.w ? 'has' : it.s.some(s => !PASSIVE.has(s.t)) ? 'social' : 'none';
export const STATE = {
  none: { name: 'Не найден', hint: 'Ни в одном источнике сайт не указан. Перед звонком проверьте на Яндекс Картах или в 2ГИС: кнопки есть в карточке.' },
  social: { name: 'Только соцсети', hint: 'Вместо сайта страница в Instagram, ВКонтакте или Telegram. Такие уже продвигаются, им проще объяснить пользу сайта.' },
  dead: { name: 'Не открывается', hint: 'Адрес сайта указан, но он не ответил вашему браузеру. Откройте вручную, чтобы убедиться.' },
  has: { name: 'Есть сайт', hint: 'Сайт указан хотя бы в одном источнике.' },
};
const MAIN = new Set(['Махачкала', 'Каспийск', 'Дербент']);
const TOWN = new Set(['Хасавюрт', 'Избербаш', 'Буйнакск', 'Кизляр', 'Кизилюрт', 'Дагестанские Огни']);

export function score(it) {
  const st = siteState(it), why = [];
  const add = (n, t) => { if (n) why.push([n, t]); };
  if (st === 'has') return { v: 0, why: [[0, it.mark === 'Сайт есть' ? 'Вы отметили, что сайт есть' : 'Сайт уже есть']], st };
  if (st === 'dead') add(42, 'Сайт указан, но не открывается');
  else if (st === 'social') add(40, 'Есть соцсети, а сайта нет');
  else add(33, 'Сайт не найден');
  if (it.mark === 'Сайта нет') add(10, 'Вы проверили: сайта нет');
  add(NICHE[it.c].worth, `Ниша: ${NICHE[it.c].name.toLowerCase()}`);
  if (it.p.some(isMobile)) add(20, 'Есть мобильный: можно позвонить или написать в WhatsApp');
  else if (it.p.length) add(14, 'Есть городской телефон');
  else if (st === 'social') add(8, 'Телефона нет, но можно написать в соцсети');
  else if (it.e.length) add(6, 'Есть только почта');
  if (it.src.length > 1) add(6, 'Найдено в двух источниках');
  if (it.h) add(4, 'Указаны часы работы');
  if (it.a) add(3, 'Есть точный адрес');
  if (MAIN.has(it.city)) add(6, 'Крупный город'); else if (TOWN.has(it.city)) add(3, 'Город');
  if (isGeneric(it.n)) add(-15, 'Общее название, трудно найти владельца');
  if (it.q < 0.55 && it.src.length === 1) add(-10, 'Источник не уверен, что заведение работает');
  if (it.chain) add(-30, 'Сеть: решения принимают в головном офисе');
  if (it.gov) add(-40, 'Похоже на госучреждение');
  return { v: Math.max(1, Math.min(100, why.reduce((s, [n]) => s + n, 0))), why, st };
}
export const level = v => v >= 75 ? 'high' : v >= 55 ? 'mid' : 'low';
export const LEVEL = { high: 'Высокий', mid: 'Средний', low: 'Низкий' };

// ---------- запрос к OpenStreetMap ----------
export function overpassQuery(niches, areas, timeout) {
  const want = new Set(niches), lines = [];
  for (const [key, groups] of Object.entries(OSM)) {
    const fb = FALLBACK[key];
    if (fb && want.has(fb[0])) { lines.push(`["${key}"]${SKIP[key] ? `["${key}"!~"^(${[...SKIP[key]].join('|')})$"]` : ''}`); continue; }
    const vals = Object.entries(TAG[key]).filter(([, [n]]) => want.has(n)).map(([v]) => v);
    if (vals.length) lines.push(`["${key}"~"^(${vals.join('|')})$"]`);
  }
  const spots = areas.length ? areas.map(a => `(around:${a.r},${a.lat},${a.lon})`) : ['(area.d)'];
  return `[out:json][timeout:${timeout}];${areas.length ? '' : 'area["ISO3166-2"="RU-DA"]->.d;'}(${spots.map(s => lines.map(l => `nwr["name"]${l}${s};`).join('')).join('')});out center tags qt;`;
}

// ---------- ссылки для проверки ----------
export function checkLinks(it) {
  const q = encodeURIComponent(`${it.n} ${it.city}`.trim());
  return {
    yandex: `https://yandex.ru/maps/?ll=${it.lon}%2C${it.lat}&z=16&text=${q}`,
    gis: `https://2gis.ru/search/${q}?m=${it.lon}%2C${it.lat}%2F16`,
    google: `https://www.google.com/maps/search/?api=1&query=${q}`,
    web: `https://yandex.ru/search/?text=${encodeURIComponent(`${it.n} ${it.city} официальный сайт`)}`,
  };
}

// ---------- таблица ----------
export const MARKS = ['', 'Сайта нет', 'Сайт есть', 'Связались', 'Клиент', 'Отказ'];
const SRC = { osm: 'OpenStreetMap', ov: 'Overture' };
export const COLUMNS = [
  ['Потенциал', 11, r => r.v], ['Уровень', 10, r => LEVEL[level(r.v)]], ['Название', 34, r => r.n], ['Тип', 20, r => r.k],
  ['Ниша', 24, r => NICHE[r.c].name], ['Город', 18, r => r.city], ['Адрес', 32, r => r.a], ['Телефон', 38, r => r.p.map(fmtPhone).join('; ')],
  ['WhatsApp', 26, r => { const m = r.p.find(isMobile); return m ? 'https://wa.me/' + m.slice(1) : ''; }, 1],
  ['Сайт', 17, r => STATE[r.st].name], ['Адрес сайта', 28, r => r.w, 1],
  ['Соцсети', 40, r => r.s.map(s => s.u).join(' ; ')], ['Почта', 26, r => r.e.join('; ')], ['Часы работы', 22, r => r.h],
  ['Почему такая оценка', 60, r => r.why.map(([n, t]) => `${t} (${n > 0 ? '+' : ''}${n})`).join('; ')],
  ['Отметка', 20, r => r.mark || ''], ['Яндекс Карты', 22, r => checkLinks(r).yandex, 1], ['2ГИС', 22, r => checkLinks(r).gis, 1],
  ['Источник', 26, r => r.src.map(s => SRC[s]).join(', ')], ['Широта', 11, r => r.lat], ['Долгота', 11, r => r.lon],
];

export function toCsv(rows) {
  const cell = v => { let s = String(v ?? ''); if (/^[=@\t\r]|^[+-](?![\d (])/.test(s)) s = "'" + s; return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return '\ufeff' + [COLUMNS.map(c => c[0]), ...rows.map(r => COLUMNS.map(c => c[2](r)))].map(r => r.map(cell).join(';')).join('\r\n');
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc32 = b => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
async function squeeze(d) {
  try { return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); } catch { return null; } // старый браузер: кладём без сжатия
}
async function zip(files) {
  const enc = new TextEncoder(), parts = [], dir = []; let at = 0;
  for (const [name, text] of files) {
    const n = enc.encode(name), full = enc.encode(text), c = crc32(full), small = await squeeze(full), d = small || full;
    const head = (sig, extra) => { const v = new DataView(new ArrayBuffer(sig === 0x02014b50 ? 46 : 30)); let o = 0; const w2 = x => { v.setUint16(o, x, true); o += 2; }, w4 = x => { v.setUint32(o, x, true); o += 4; };
      w4(sig); if (sig === 0x02014b50) w2(20); w2(20); w2(0x0800); w2(small ? 8 : 0); w2(0); w2(0x21); w4(c); w4(d.length); w4(full.length); w2(n.length); w2(0); if (sig === 0x02014b50) { w2(0); w2(0); w2(0); w4(0); w4(extra); } return new Uint8Array(v.buffer); };
    parts.push(head(0x04034b50), n, d); dir.push(head(0x02014b50, at), n); at += 30 + n.length + d.length;
  }
  const size = dir.reduce((s, x) => s + x.length, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, at, true);
  const all = [...parts, ...dir, new Uint8Array(e.buffer)], out = new Uint8Array(all.reduce((s, x) => s + x.length, 0)); let o = 0;
  for (const x of all) { out.set(x, o); o += x.length; }
  return out;
}
const colName = i => (i > 25 ? String.fromCharCode(64 + Math.floor(i / 26)) : '') + String.fromCharCode(65 + i % 26);
const xml = s => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);

export async function toXlsx(rows, about) {
  const links = [], X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', P = 'http://schemas.openxmlformats.org/package/2006/relationships';
  const str = (ref, v, s) => `<c r="${ref}" t="inlineStr" s="${s}"><is><t xml:space="preserve">${xml(v)}</t></is></c>`;
  const body = rows.map((r, i) => `<row r="${i + 2}">` + COLUMNS.map(([, , get, link], j) => {
    const v = get(r), ref = colName(j) + (i + 2);
    if (v === '' || v == null) return '';
    if (typeof v === 'number') return `<c r="${ref}" s="${j ? 0 : { high: 4, mid: 5, low: 0 }[level(v)]}"><v>${v}</v></c>`;
    if (link && links.length < 60000) { links.push([ref, v]); return str(ref, v, 2); }
    return str(ref, v, 0);
  }).join('') + '</row>').join('');
  const last = colName(COLUMNS.length - 1);
  const sheet = `${X}<worksheet xmlns="${M}" xmlns:r="${R}"><sheetViews><sheetView workbookViewId="0"><pane xSplit="3" ySplit="1" topLeftCell="D2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>${COLUMNS.map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c[1]}" customWidth="1"/>`).join('')}</cols><sheetData><row r="1">${COLUMNS.map((c, i) => str(colName(i) + 1, c[0], 1)).join('')}</row>${body}</sheetData><autoFilter ref="A1:${last}${rows.length + 1}"/>${links.length ? `<hyperlinks>${links.map(([ref], i) => `<hyperlink ref="${ref}" r:id="h${i}"/>`).join('')}</hyperlinks>` : ''}</worksheet>`;
  const info = `${X}<worksheet xmlns="${M}"><cols><col min="1" max="1" width="26" customWidth="1"/><col min="2" max="2" width="100" customWidth="1"/></cols><sheetData>${about.map(([a, b], i) => `<row r="${i + 1}">${str('A' + (i + 1), a, 3)}${str('B' + (i + 1), b, 0)}</row>`).join('')}</sheetData></worksheet>`;
  const font = (x = '') => `<font>${x}<sz val="11"/><name val="Calibri"/></font>`, fill = c => `<fill><patternFill patternType="solid"><fgColor rgb="${c}"/></patternFill></fill>`;
  return zip([
    ['[Content_Types].xml', `${X}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels', `${X}<Relationships xmlns="${P}"><Relationship Id="r1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${X}<workbook xmlns="${M}" xmlns:r="${R}"><sheets><sheet name="Заведения" sheetId="1" r:id="r1"/><sheet name="О данных" sheetId="2" r:id="r2"/></sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'Заведения'!$A$1:$${last}$${rows.length + 1}</definedName></definedNames></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${X}<Relationships xmlns="${P}"><Relationship Id="r1" Type="${R}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="r2" Type="${R}/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="r3" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `${X}<styleSheet xmlns="${M}"><fonts count="4">${font()}${font('<b/>').replace('<sz val="11"/>', '<sz val="11"/><color rgb="FFFFFFFF"/>')}${font().replace('<sz val="11"/>', '<u/><sz val="11"/><color rgb="FF0563C1"/>')}${font('<b/>')}</fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>${fill('FF14171C')}${fill('FFF3CF7A')}${fill('FFFBEFD0')}</fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" xfId="0" fontId="0" fillId="0" borderId="0"/><xf numFmtId="0" xfId="0" fontId="1" fillId="2" borderId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" xfId="0" fontId="2" fillId="0" borderId="0" applyFont="1"/><xf numFmtId="0" xfId="0" fontId="3" fillId="0" borderId="0" applyFont="1"/><xf numFmtId="0" xfId="0" fontId="3" fillId="3" borderId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" xfId="0" fontId="0" fillId="4" borderId="0" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ['xl/worksheets/sheet1.xml', sheet],
    ['xl/worksheets/_rels/sheet1.xml.rels', `${X}<Relationships xmlns="${P}">${links.map(([, u], i) => `<Relationship Id="h${i}" Type="${R}/hyperlink" Target="${xml(u)}" TargetMode="External"/>`).join('')}</Relationships>`],
    ['xl/worksheets/sheet2.xml', info],
  ]);
}
