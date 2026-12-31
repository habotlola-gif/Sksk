(async () => {
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = n => n.toLocaleString('ru-RU');
const plural = (n, a, b, c) => { const d = n % 100, e = n % 10; return d > 10 && d < 20 ? c : e === 1 ? a : e > 1 && e < 5 ? b : c; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('zhila.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('zhila.' + k, JSON.stringify(v)); } catch { /* просмотр без памяти */ } } };
const wide = matchMedia('(min-width:1024px)');
const ruDate = s => s.split('-').reverse().join('.');

// ---------- база внутри файла ----------
let DB;
try {
  const bytes = Uint8Array.from(atob(PACK), c => c.charCodeAt(0));
  DB = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
} catch (e) { $('#go').textContent = 'Нужен новый браузер'; $('#status').textContent = 'Встроенная база не открылась. Обновите Chrome, Яндекс Браузер или Safari и откройте файл снова.'; return; }
const base = { osm: DB.osm.map(r => unpack(r, 'osm')), ov: DB.ov.map(r => unpack(r, 'ov')) };
for (const it of [...base.osm, ...base.ov]) it.city = locate(it, DB.towns);
const chains = new Set(DB.chains), marks = store.get('marks', {});

// ---------- подбор ----------
const QUICK = ['Махачкала', 'Каспийск', 'Дербент', 'Хасавюрт', 'Избербаш', 'Кизляр', 'Буйнакск', 'Кизилюрт', 'Дагестанские Огни'];
const SOURCES = [
  { id: 'osm', name: 'OpenStreetMap', hint: `Свежие данные в момент поиска.` },
  { id: 'ov', name: 'Facebook и Foursquare', hint: `Снимок Overture от ${ruDate(DB.ovDate)}, много телефонов.` },
];
const saved = store.get('pick', { cities: ['Махачкала'], niches: ['food', 'stay', 'event', 'med', 'beauty'], src: ['osm', 'ov'] });
const sel = { cities: new Set(saved.cities), niches: new Set(saved.niches.filter(n => NICHE[n])), src: new Set(saved.src.length ? saved.src : ['osm', 'ov']) };
let where = '', run = null, asked = '', R = [], view = [], shown = 0, open = null, facet = null, note = '';
const flags = { states: new Set(['none', 'social', 'dead']), phone: false, indie: true, high: false };

const stamp = () => JSON.stringify([[...sel.cities].sort(), [...sel.niches].sort(), [...sel.src].sort()]);
const chip = (id, name, on, extra = '', n) => `<button type="button" class="chip" data-id="${esc(id)}" aria-pressed="${on}"${extra}>${esc(name)}${n == null ? '' : `<small>${num(n)}</small>`}</button>`;
function drawPick() {
  const extra = [...sel.cities].filter(c => !QUICK.includes(c));
  $('#cities').innerHTML = chip('', 'Вся республика', !sel.cities.size) + [...QUICK, ...extra].map(c => chip(c, c, sel.cities.has(c))).join('');
  $('#niches').innerHTML = chip('', 'Все ниши', !sel.niches.size) + NICHES.map(n => chip(n.id, n.name, sel.niches.has(n.id))).join('');
  $('#sources').innerHTML = SOURCES.map(s => chip(s.id, s.name, sel.src.has(s.id))).join('');
  store.set('pick', { cities: [...sel.cities], niches: [...sel.niches], src: [...sel.src] });
  if (!run) { $('#go').disabled = false; $('#go span').textContent = asked && asked !== stamp() ? 'Искать заново' : 'Найти заведения'; if (asked) $('#status').textContent = asked !== stamp() ? 'Подбор изменён. В таблице пока прошлый поиск.' : note; }
}
const keepFocus = (box, id) => box.querySelector(`[data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
const townsOf = name => DB.towns.filter(t => t.n === name);
const areasOf = names => names.flatMap(n => townsOf(n).map(t => ({ lat: t.lat, lon: t.lon, r: n === 'Махачкала' && t.t === 'city' ? 22000 : { city: 12000, town: 8000, village: 5000, hamlet: 3000 }[t.t] })));
const lookAt = ms => { map.home(areasOf([...sel.cities]).map(a => ({ ...a, r: a.r * .55 }))); map.fit(ms); };

function toggle(set, id) { if (!id) set.clear(); else if (!set.delete(id)) set.add(id); }
$('#cities').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; toggle(sel.cities, b.dataset.id); drawPick(); keepFocus($('#cities'), b.dataset.id); lookAt(); };
const nicheHint = id => { const n = NICHE[id], c = id ? DB.counts[id] : Object.values(DB.counts).reduce((a, b) => a + b, 0); $('#nicheHint').textContent = `${n ? n.hint : 'Все одиннадцать ниш сразу'}. Без сайта по республике: ${num(c)}.`; };
$('#niches').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; toggle(sel.niches, b.dataset.id); if (sel.niches.size === NICHES.length) sel.niches.clear(); drawPick(); keepFocus($('#niches'), b.dataset.id); nicheHint(b.dataset.id); };
$('#niches').addEventListener('pointerover', e => { const b = e.target.closest('.chip'); if (b && e.pointerType === 'mouse') nicheHint(b.dataset.id); });
$('#niches').addEventListener('focusin', e => nicheHint(e.target.dataset.id));
const srcHint = id => { $('#srcHint').textContent = SOURCES.find(s => s.id === id).hint; };
$('#sources').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; const id = b.dataset.id; if (sel.src.has(id) && sel.src.size === 1) { $('#srcHint').textContent = 'Нужна хотя бы одна карта.'; return; } toggle(sel.src, id); drawPick(); keepFocus($('#sources'), id); srcHint(id); };
$('#sources').addEventListener('pointerover', e => { const b = e.target.closest('.chip'); if (b && e.pointerType === 'mouse') srcHint(b.dataset.id); });
$('#nicheHint').textContent = 'Нажмите на нишу, чтобы узнать, зачем ей сайт.';
$('#srcHint').textContent = 'Яндекс, 2ГИС и Google: кнопки в карточке места.';

// подсказки населённых пунктов
const KIND = { city: 'город', town: 'посёлок или город', village: 'село', hamlet: 'хутор' };
const big = DB.towns.filter(t => t.t === 'city' || QUICK.includes(t.n));
let hints = [], at = -1;
const input = $('#town'), list = $('#towns');
function suggest() {
  const q = plain(input.value), seen = new Set(); at = -1;
  hints = !q ? [] : DB.towns.map(t => [plain(t.n), t]).filter(([n]) => n.includes(q)).sort((a, b) => (b[0].startsWith(q) - a[0].startsWith(q)) || b[1].pop - a[1].pop).map(x => x[1]).filter(t => !seen.has(t.n) && seen.add(t.n)).slice(0, 7);
  list.innerHTML = hints.map((t, i) => { const m = big.reduce((a, b) => meters(t, a) < meters(t, b) ? a : b); const inn = parentOf(t) !== t.n ? 'входит в Махачкалу' : m.n === t.n ? KIND[t.t] : `${KIND[t.t]}, ${Math.round(meters(t, m) / 1000)} км от: ${m.n}`; return `<li role="option" id="o${i}" aria-selected="false">${esc(t.n)}<small>${esc(inn)}</small></li>`; }).join('') || (q ? '<li aria-disabled="true">Такого места нет в базе</li>' : '');
  list.hidden = !q; input.setAttribute('aria-expanded', String(!!q)); input.removeAttribute('aria-activedescendant');
}
const move = d => { if (!hints.length) return; at = (at + d + hints.length) % hints.length; [...list.children].forEach((li, i) => li.setAttribute('aria-selected', i === at)); list.children[at].scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', 'o' + at); };
const take = t => { if (!t) return; sel.cities.add(parentOf(t)); input.value = ''; suggest(); drawPick(); lookAt(); };
input.oninput = suggest;
input.onkeydown = e => { if (e.key === 'ArrowDown') { e.preventDefault(); move(1); } else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); } else if (e.key === 'Enter') { e.preventDefault(); take(hints[Math.max(0, at)]); } else if (e.key === 'Escape') { input.value = ''; suggest(); e.stopPropagation(); } };
input.onblur = () => setTimeout(() => { list.hidden = true; input.setAttribute('aria-expanded', 'false'); }, 150);
input.onfocus = () => { if (input.value) suggest(); };
list.onpointerdown = e => e.preventDefault();
list.onclick = e => { const i = [...list.children].indexOf(e.target.closest('li')); take(hints[i]); };

// ---------- поиск ----------
const SERVERS = ['https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
async function overpass(query, limit, signal) {
  for (const url of SERVERS) {
    const own = new AbortController(), stop = () => own.abort(), timer = setTimeout(stop, limit * 1000);
    signal.addEventListener('abort', stop);
    try {
      const r = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: query }), signal: own.signal });
      if (!r.ok) continue;
      const j = await r.json();
      if (!j.remark && Array.isArray(j.elements)) return j.elements; // remark = сервер оборвал ответ на середине
    } catch { if (signal.aborted) throw new DOMException('stop', 'AbortError'); }
    finally { clearTimeout(timer); signal.removeEventListener('abort', stop); }
  }
  return null;
}
function assemble(names, niches, osm) {
  const here = it => !names.length || names.includes(it.city);
  const lists = []; if (sel.src.has('osm')) lists.push(osm.filter(here)); if (sel.src.has('ov')) lists.push(base.ov.filter(here));
  const all = markChains(merge(lists), chains).filter(it => niches.includes(it.c));
  for (const it of all) { const old = dead.get(it.w); if (old) it.dead = true; it.mark = (it.ids || [it.id]).map(i => marks[i]).find(m => MARKS.includes(m)) || ''; Object.assign(it, score(it)); }
  return all;
}
const dead = new Map();
async function search() {
  if (run) { run.abort(); return; }
  run = new AbortController(); const me = run, t0 = Date.now();
  const names = [...sel.cities], niches = sel.niches.size ? [...sel.niches] : NICHES.map(n => n.id), areas = areasOf(names);
  asked = stamp(); where = names.join(', ') || 'Вся республика'; facet = null; closeCard();
  $('#go').classList.add('busy'); $('#go span').textContent = 'Остановить'; map.scan(true);
  R = assemble(names, niches, base.osm); note = '';
  $('#res').hidden = false; lookAt(0); refresh(true); map.fitDots();
  if (!wide.matches) $('#res').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  let tick = 0;
  try {
    if (sel.src.has('osm')) {
      const say = () => { $('#status').textContent = `Показан снимок. Запрашиваю свежие данные OpenStreetMap: ${Math.round((Date.now() - t0) / 1000)} с`; };
      say(); tick = setInterval(say, 1000);
      const limit = names.length ? 45 : 90, got = await overpass(overpassQuery(niches, areas, limit - 5), limit, me.signal);
      if (got) {
        const want = new Set(niches), fresh = got.map(fromOsm).filter(Boolean); for (const it of fresh) it.city = locate(it, DB.towns);
        const known = new Set(base.osm.map(i => i.id)), covered = it => want.has(it.c) && (!areas.length || areas.some(a => meters(a, it) < a.r));
        const before = R.length; R = assemble(names, niches, [...fresh, ...base.osm.filter(it => !covered(it))]);
        const add = fresh.filter(i => !known.has(i.id) && want.has(i.c) && (!names.length || names.includes(i.city))).length;
        note = `OpenStreetMap обновлён только что${add ? `, новых записей: ${num(add)}` : ', новых заведений нет'}.`;
        refresh(false, before !== R.length);
      } else note = `OpenStreetMap сейчас не отвечает. В таблице снимок от ${ruDate(DB.osmDate)}, повторите поиск позже.`;
    } else note = '';
  } catch (e) { if (e.name !== 'AbortError') throw e; note = `Обновление остановлено. В таблице снимок от ${ruDate(DB.osmDate)}.`; }
  finally { clearInterval(tick); run = null; $('#go').classList.remove('busy'); map.scan(false); drawPick(); }
}
$('#go').onclick = search;

// ---------- таблица ----------
const kindOf = it => it.st === 'has' ? 'has' : level(it.v);
const passes = (it, skip) => (skip === 'state' || flags.states.has(it.st)) && (!flags.phone || it.p.length) && (!flags.indie || (!it.chain && !it.gov)) && (!flags.high || it.v >= 75) && (skip === 'facet' || !facet || it.c === facet);
function refresh(ignite, soft) {
  const q = plain($('#q').value), digits = q.replace(/\D/g, ''), text = it => !q || plain(`${it.n} ${it.k} ${it.a} ${it.city}`).includes(q) || (digits.length > 3 && it.p.some(p => p.includes(digits.replace(/^8/, '7'))));
  const pool = R.filter(text), s = $('#sort').value;
  view = pool.filter(it => passes(it)).sort((a, b) => s === 'v' ? b.v - a.v || a.n.localeCompare(b.n, 'ru') : String(a[s]).localeCompare(String(b[s]), 'ru') || b.v - a.v);
  const by = {}; for (const it of pool) if (passes(it, 'state')) by[it.st] = (by[it.st] || 0) + 1;
  const fc = {}; for (const it of pool) if (passes(it, 'facet')) fc[it.c] = (fc[it.c] || 0) + 1;
  const hold = document.activeElement?.closest?.('.flt .chips'), fid = document.activeElement?.dataset?.id;
  $('#states').innerHTML = ['none', 'social', 'dead', 'has'].filter(k => k !== 'dead' || by.dead).map(k => chip(k, STATE[k].name, flags.states.has(k), ` data-tip="${esc(STATE[k].hint)}"`, by[k] || 0)).join('');
  $('#toggles').innerHTML = chip('phone', 'С телефоном', flags.phone, ' data-tip="Только те, кому можно позвонить или написать прямо сейчас"') + chip('high', 'Высокий потенциал', flags.high, ' data-tip="Оценка от 75: нет сайта, есть контакт, ниша платит за сайты"') + chip('indie', 'Без сетей и госучреждений', flags.indie, ' data-tip="Скрывает Магнит, МТС, поликлиники, детские сады с номерами и других, кто сайт у вас не закажет"');
  const keys = NICHES.filter(n => fc[n.id]); $('#facets').innerHTML = keys.length > 1 ? keys.map(n => chip(n.id, n.name, facet === n.id, '', fc[n.id])).join('') : '';
  if (hold && fid != null) keepFocus(hold, fid);
  const n = view.length, noSite = flags.states.has('has') ? '' : ' без сайта';
  $('#resT').textContent = n ? `${num(n)} ${plural(n, 'заведение', 'заведения', 'заведений')}${noSite}` : 'Ничего не подошло';
  const tel = view.filter(i => i.p.length).length, hi = view.filter(i => i.v >= 75).length;
  $('#resS').textContent = n ? `${where}. С телефоном ${num(tel)}, с высоким потенциалом ${num(hi)}.` : '';
  $('#xlsx').disabled = $('#csv').disabled = !n;
  const live = R.filter(i => i.w && !i.gov && !i.chain).length; $('#ping').hidden = !live; if (!pinging) $('#ping').textContent = `Найти неработающие сайты (${num(live)})`;
  $('#empty').hidden = !!n;
  if (!n) $('#empty').innerHTML = R.length ? '<b>Условия слишком строгие</b>Поиск нашёл ' + num(R.length) + ', но фильтры скрыли всех.<br><button type="button" class="ghost" id="reset">Сбросить фильтры</button>' : '<b>Здесь пусто</b>На открытых картах таких заведений нет. Добавьте соседний город или выберите больше ниш.';
  const keep = soft ? $('#scroll').scrollTop : 0, depth = soft ? shown : 0;
  shown = 0; $('#rows').innerHTML = ''; do more(); while (shown < depth && shown < view.length); $('#scroll').scrollTop = keep;
  map.set(view, kindOf, ignite);
}
const badge = st => `<span class="st ${st}" data-tip="${esc(STATE[st].hint)}">${STATE[st].name}</span>`;
const row = it => `<tr data-i="${it.id}"${open?.id === it.id ? ' class="on"' : ''}><td><span class="sc ${kindOf(it)}" data-why="${it.id}" style="--v:${it.v}">${it.v}<i></i></span></td><td><button type="button" class="nm">${esc(it.n)}</button><span class="sub">${esc(it.k)}</span></td><td>${esc(it.city)}<span class="sub">${esc(it.a)}</span></td><td>${it.p.length ? `<a href="tel:${it.p[0]}">${fmtPhone(it.p[0])}</a>${it.p.length > 1 ? `<span class="sub">и ещё ${it.p.length - 1}</span>` : ''}` : '<span class="sub">нет</span>'}</td><td>${badge(it.st)}</td><td>${markBox(it)}</td></tr>`;
const markBox = it => `<select data-mark="${it.id}" aria-label="Отметка: ${esc(it.n)}">${MARKS.map(m => `<option${m === it.mark ? ' selected' : ''} value="${esc(m)}">${m || 'Без отметки'}</option>`).join('')}</select>`;
function more() { const part = view.slice(shown, shown + 80); if (!part.length) return; $('#rows').insertAdjacentHTML('beforeend', part.map(row).join('')); shown += part.length; }
new IntersectionObserver(es => { if (es[0].isIntersecting) more(); }, { rootMargin: '600px' }).observe($('#more'));
$('#scroll').addEventListener('scroll', e => { const s = e.target; if (s.scrollTop + s.clientHeight > s.scrollHeight - 700) more(); }, { passive: true });

const flip = (box, fn) => { $(box).onclick = e => { const b = e.target.closest('.chip'); if (b) { fn(b.dataset.id); refresh(); } }; };
flip('#states', id => { if (!flags.states.delete(id)) flags.states.add(id); });
flip('#toggles', id => { flags[id] = !flags[id]; });
flip('#facets', id => { facet = facet === id ? null : id; });
let typing; $('#q').oninput = () => { clearTimeout(typing); typing = setTimeout(refresh, 160); };
$('#sort').onchange = () => refresh();
$('#empty').onclick = e => { if (e.target.id === 'reset') { flags.states = new Set(['none', 'social', 'dead']); flags.phone = flags.high = false; flags.indie = true; facet = null; $('#q').value = ''; refresh(); $('#resT').focus(); } };
$('#grow').onclick = e => { const on = $('#res').classList.toggle('full'); e.target.textContent = on ? 'Свернуть' : 'Развернуть'; e.target.setAttribute('aria-pressed', on); };
const find = id => R.find(i => i.id === id);
$('#rows').onclick = e => { if (e.target.closest('a,select')) return; const tr = e.target.closest('tr'); if (tr) openCard(find(tr.dataset.i), true); };
function setMark(it, v) {
  const was = it.st; it.mark = v;
  for (const i of it.ids || [it.id]) v ? marks[i] = v : delete marks[i];
  store.set('marks', marks); Object.assign(it, score(it));
  if (open === it) { const focus = document.activeElement?.dataset?.verdict; openCard(it, false, true); if (focus != null) $(`#card [data-verdict="${focus}"]`)?.focus(); }
  refresh(false, true);
  toast(!v ? 'Отметка снята' : it.st === 'has' && was !== 'has' && !flags.states.has('has') ? 'Убрано из списка: сайт есть' : `Отмечено: ${v.toLowerCase()}`);
}
document.addEventListener('change', e => { const id = e.target.dataset?.mark; if (id) setMark(find(id), e.target.value); });

// ---------- карточка ----------
const whyList = it => `<ul class="why">${it.why.map(([n, t]) => `<li${n < 0 ? ' class="m"' : ''}><b>${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}</b>${esc(t)}</li>`).join('')}</ul>`;
const out = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`;
let back = null;
function openCard(it, fly, redraw) {
  if (!it) return;
  if (!open) back = document.activeElement; open = it;
  const L = checkLinks(it), lv = kindOf(it), c = $('#card');
  c.innerHTML = `<button type="button" class="x" aria-label="Закрыть карточку"><svg viewBox="0 0 20 20"><path d="M5 5l10 10M15 5L5 15"/></svg></button>
  <h3 id="cardT" tabindex="-1">${esc(it.n)}</h3><p class="meta">${esc([it.k, it.city, it.a].filter(Boolean).join(', '))}</p>
  <div class="big ${lv}"><b>${it.v}</b>${it.st === 'has' ? 'сайт уже есть' : LEVEL[lv].toLowerCase() + ' потенциал'}</div>
  <h4>Проверить, есть ли сайт</h4><div class="links">${out(L.yandex, 'Яндекс Карты')}${out(L.gis, '2ГИС')}${out(L.google, 'Google Карты')}${out(L.web, 'Поиск сайта')}</div>
  <div class="verdict" role="group" aria-label="Итог проверки">${['Сайта нет', 'Сайт есть'].map(m => `<button type="button" class="chip" data-verdict="${m}" aria-pressed="${it.mark === m}">${m}</button>`).join('')}</div>
  ${it.p.length ? `<h4>Связаться</h4>${it.p.map(p => `<div class="tel${isMobile(p) ? '' : ' one'}"><a href="tel:${p}">${fmtPhone(p)}</a>${isMobile(p) ? out('https://wa.me/' + p.slice(1), 'WhatsApp') : ''}</div>`).join('')}` : ''}
  ${it.w || it.s.length || it.e.length ? `<h4>Страницы</h4><div class="links">${it.w ? out(it.w, it.dead ? 'Сайт не ответил' : 'Открыть сайт') : ''}${it.s.map(s => out(s.u, s.t)).join('')}${it.e.map(m => `<a href="mailto:${esc(m)}">Почта</a>`).join('')}</div>` : ''}
  <h4>Из чего сложилась оценка</h4>${whyList(it)}
  <h4>Отметка</h4>${markBox(it)}
  <p class="src">${it.h ? `Часы работы: ${esc(it.h)}. ` : ''}Источник: ${it.src.map(s => ({ osm: 'OpenStreetMap', ov: 'Overture Maps' })[s]).join(' и ')}.</p>`;
  c.hidden = false; if (!redraw) c.scrollTop = 0; document.body.classList.add('carded');
  for (const tr of document.querySelectorAll('#rows .on')) tr.classList.remove('on');
  const tr = document.querySelector(`#rows [data-i="${it.id}"]`); tr?.classList.add('on'); if (!fly && !redraw) tr?.scrollIntoView({ block: 'nearest' });
  if (redraw) return;
  $('#cardT').focus({ preventScroll: true }); map.focus(it, fly);
}
function closeCard() { if (!open) return; const id = open.id; open = null; $('#card').hidden = true; document.body.classList.remove('carded'); document.querySelector('#rows .on')?.classList.remove('on'); map.focus(null); (back?.isConnected ? back : document.querySelector(`#rows [data-i="${id}"] .nm`))?.focus({ preventScroll: true }); back = null; }
$('#card').onclick = e => { const v = e.target.closest('[data-verdict]'); if (v) setMark(open, open.mark === v.dataset.verdict ? '' : v.dataset.verdict); else if (e.target.closest('.x')) closeCard(); };
addEventListener('keydown', e => { if (e.key === 'Escape') { $('#tip').hidden = true; closeCard(); } });

// ---------- проверка сайтов ----------
let pinging = null;
$('#ping').onclick = async () => {
  if (pinging) { pinging.abort(); return; }
  const me = pinging = new AbortController(), jobs = [...new Set(R.filter(i => i.w && !i.gov && !i.chain).map(i => i.w))], total = jobs.length; let done = 0, bad = 0, skip = 0;
  if (!navigator.onLine) { pinging = null; toast('Нет интернета, проверить сайты не получится'); return; }
  const say = () => { $('#ping').textContent = `Остановить: ${done} из ${total}`; }; say();
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (jobs.length && !me.signal.aborted) {
      const url = jobs.shift(); let ok = false;
      if (location.protocol === 'https:' && url.startsWith('http:')) { skip++; done++; continue; } // браузер не пустит http со страницы https
      for (const u of [url, url.startsWith('https:') ? url.replace('https:', 'http:') : null]) {
        if (!u || ok || me.signal.aborted) continue; const c = new AbortController(), t = setTimeout(() => c.abort(), 12000), stop = () => c.abort(); me.signal.addEventListener('abort', stop);
        try { await fetch(u, { mode: 'no-cors', signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); ok = true; } catch { /* не ответил */ } finally { clearTimeout(t); me.signal.removeEventListener('abort', stop); }
      }
      if (me.signal.aborted) break;
      done++; if (!ok) { bad++; dead.set(url, 1); } else dead.delete(url); say();
    }
  }));
  pinging = null;
  // Если не открылось почти ничего, виновата сеть, а не сайты.
  if (done > 5 && bad / done > .8) { dead.clear(); bad = -1; }
  for (const it of R) { it.dead = dead.has(it.w); Object.assign(it, score(it)); }
  refresh(false, true);
  toast(bad < 0 ? 'Почти ничего не открылось. Похоже на проблему с интернетом, результат не сохранён' : `Проверено ${num(done)}, не открылось ${num(bad)}${skip ? `, пропущено ${num(skip)}` : ''}`);
};

// ---------- выгрузка ----------
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-'); };
function save(data, type, ext) {
  const a = document.createElement('a'), area = where === 'Вся республика' ? 'Дагестан' : where.length > 40 ? 'города Дагестана' : where;
  a.href = URL.createObjectURL(new Blob([data], { type })); a.download = `Заведения, ${area}, ${today()}.${ext}`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  toast(`Таблица сохранена: ${num(view.length)} ${plural(view.length, 'строка', 'строки', 'строк')}`);
}
$('#xlsx').onclick = async () => save(await toXlsx(view, [
  ['Собрано', ruDate(today())], ['Строк', String(view.length)],
  ['Что значит «Не найден»', 'В открытых картах сайт не указан. Это не гарантия, что его нет: перед звонком откройте ссылку в столбце «Яндекс Карты» или «2ГИС».'],
  ['Потенциал', 'От 1 до 100. Складывается из состояния сайта, ниши, наличия контактов и города. Слагаемые записаны в столбце «Почему такая оценка».'],
  ['OpenStreetMap', '© участники OpenStreetMap, лицензия ODbL: openstreetmap.org/copyright. Если публикуете таблицу, укажите этот источник.'],
  ['Overture Maps', `Выпуск ${ruDate(DB.ovDate)}: данные Meta и Microsoft (CDLA Permissive 2.0), Foursquare (Apache 2.0), AllThePlaces (CC0). overturemaps.org`],
]), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'xlsx');
$('#csv').onclick = () => save(toCsv(view), 'text/csv;charset=utf-8', 'csv');

// ---------- мелочи ----------
let toastT; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 3600); }
const tip = $('#tip');
function place(html, x, y, up) { tip.innerHTML = html; tip.hidden = false; const r = tip.getBoundingClientRect(); tip.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x)) + 'px'; tip.style.top = (up && up - r.height - 8 > 8 ? up - r.height - 8 : Math.min(innerHeight - r.height - 8, y)) + 'px'; }
function tipFor(el) { const r = el.getBoundingClientRect(); if (el.dataset.why) { const it = find(el.dataset.why); if (it) place(whyList(it), r.left, r.bottom + 8, r.top); } else place(esc(el.dataset.tip), r.left, r.bottom + 8, r.top); }
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest?.('[data-tip],[data-why]'); if (el) tipFor(el); else if (e.target.id !== 'map') tip.hidden = true; });
document.addEventListener('focusin', e => { if (e.target.matches?.('[data-tip]:focus-visible')) tipFor(e.target); else tip.hidden = true; });
addEventListener('scroll', () => { tip.hidden = true; }, true);

const map = createMap($('#map'), DB.geo, DB.towns, {
  onPick: it => openCard(it, false),
  onHover: (it, x, y) => { if (it) place(`<b>${esc(it.n)}</b><br>${esc(it.k)}. ${it.st === 'has' ? 'Сайт есть' : 'Потенциал ' + it.v}`, x + 14, y + 14); else tip.hidden = true; },
  insets: () => wide.matches ? { l: 404, r: open ? 400 : 20, t: 20, b: $('#res').hidden || $('#res').classList.contains('full') ? 20 : innerHeight * .58 + 32 } : { l: 10, r: 10, t: 16, b: innerHeight * .56 + 6 },
});
$('#zoom').onclick = e => { const z = e.target.closest('button')?.dataset.z; if (z === 'fit') asked ? map.fitDots() : lookAt(); else if (z) map.zoom(z === 'in' ? 1.7 : 1 / 1.7); };
let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { if (wide.matches && !open) asked ? map.fitDots() : map.fit(0, true); }, 200); });
drawPick(); map.fit(0, true);
})();
