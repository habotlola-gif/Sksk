// Карта без внешних плиток: контур, рельеф и дороги лежат в самом файле, поэтому работает и без сети.
const KX = 1000 * Math.cos(43.1 * Math.PI / 180), wx = lon => (lon - 47) * KX, wy = lat => (43.1 - lat) * 1000;

function createMap(canvas, geo, towns, { onPick, onHover, insets }) {
  const ctx = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const view = { x: 0, y: 0, k: 0.1 };
  let W = 0, H = 0, D = 1, dots = [], scan = null, born = 0, active = null, frame = 0, anim = null, home = [];

  const trace = (path, flat, step) => { for (let i = 0; i < flat.length; i += 2) path[i ? 'lineTo' : 'moveTo'](step(flat[i], 0), step(flat[i + 1], 1)); };
  const geoStep = (v, i) => i ? wy(v) : wx(v);
  const land = new Path2D(); trace(land, geo.land, geoStep); land.closePath();
  const roads = new Path2D(); for (const r of geo.roads) trace(roads, r, geoStep);
  const streets = new Path2D(); for (const r of geo.streets) trace(streets, r, geoStep);
  const relief = geo.terrain.map(([h, rows]) => {
    const p = new Path2D();
    for (const r of rows) { let x = r[0], y = r[1]; p.moveTo(wx(x / 1000), wy(y / 1000)); for (let i = 2; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; p.lineTo(wx(x / 1000), wy(y / 1000)); } }
    return [h, p];
  });
  const names = towns.filter(t => t.t === 'city' || t.t === 'town' || t.pop > 800).map(t => ({ n: t.n, x: wx(t.lon), y: wy(t.lat), pop: t.t === 'city' ? 1e6 + t.pop : t.pop })).sort((a, b) => b.pop - a.pop);

  // Точки рисуем готовыми картинками: золото для высокого потенциала, серебро для остальных.
  const disc = (core, r, glow, g) => { const s = document.createElement('canvas'); s.width = s.height = 64; const c = s.getContext('2d'); if (glow) { const q = c.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, `rgba(${glow},${g})`); q.addColorStop(1, `rgba(${glow},0)`); c.fillStyle = q; c.fillRect(0, 0, 64, 64); } if (core) { c.fillStyle = core; c.beginPath(); c.arc(32, 32, r, 0, 7); c.fill(); c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.7)'; c.stroke(); } return s; };
  const ART = { high: [disc('#f2c35c', 22), 3.4], mid: [disc('#c3cad5', 22), 2.7], low: [disc('#69717d', 22), 2.2], has: [disc('#3b414a', 22), 2] }, HALO = disc(null, 0, '232,181,74', .5);

  const sx = x => (x - view.x) * view.k + W / 2, sy = y => (y - view.y) * view.k + H / 2;
  const ask = () => { frame ||= requestAnimationFrame(draw); };

  function draw(now) {
    frame = 0;
    let again = false;
    if (anim) { const t = Math.max(0, Math.min(1, (now - anim.t0) / anim.ms)), e = 1 - (1 - t) ** 3; for (const p of ['x', 'y']) view[p] = anim.from[p] + (anim.to[p] - anim.from[p]) * e; view.k = anim.from.k * (anim.to.k / anim.from.k) ** e; t < 1 ? again = true : anim = null; }
    const { k } = view, px = n => n / k;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(D * k, 0, 0, D * k, D * (W / 2 - view.x * k), D * (H / 2 - view.y * k));
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(96,140,170,.10)'; ctx.lineWidth = px(26); ctx.stroke(land);
    ctx.strokeStyle = 'rgba(110,160,190,.12)'; ctx.lineWidth = px(11); ctx.stroke(land);
    ctx.fillStyle = '#0a0c0f'; ctx.fill(land);
    const fade = Math.min(1, 1.45 - k * .8);
    if (fade > .05) for (const [h, p] of relief) { ctx.strokeStyle = `rgba(201,210,224,${((h % 1000 ? .15 : .32) + h / 26000) * fade})`; ctx.lineWidth = px(h % 1000 ? .8 : 1.15); ctx.stroke(p); }
    if (k > .8) { ctx.strokeStyle = 'rgba(201,206,214,.15)'; ctx.lineWidth = px(Math.min(2.2, .5 + k * .16)); ctx.stroke(streets); }
    ctx.strokeStyle = 'rgba(201,206,214,.26)'; ctx.lineWidth = px(Math.min(3, .9 + k * .8)); ctx.stroke(roads);
    ctx.strokeStyle = 'rgba(226,232,240,.72)'; ctx.lineWidth = px(1.2); ctx.stroke(land);
    ctx.setTransform(D, 0, 0, D, 0, 0);

    if (scan) {
      again = !calm.matches;
      const t = calm.matches ? .5 : (Math.max(0, now - scan) % 2600) / 2600;
      for (const a of home.length ? home : [{ x: 0, y: 0, r: 2100 }]) for (const o of [0, .5]) {
        const f = (t + o) % 1; ctx.strokeStyle = `rgba(247,217,141,${.55 * (1 - f)})`; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(sx(a.x), sy(a.y), Math.max(40, a.r * k) * f, 0, 7); ctx.stroke();
      }
    }

    // Свечение слабеет, когда точек много, иначе центр города превращается в белое пятно.
    const zoom = Math.max(.7, Math.min(2.2, .62 + k * .16)), gold = dots.filter(d => d.kind === 'high').length, halo = Math.min(.8, 5.5 / Math.sqrt(gold + 1)) * Math.min(1, .5 + k * .1);
    const put = (img, d, s) => { const X = sx(d.x), Y = sy(d.y); if (X > -20 && Y > -20 && X < W + 20 && Y < H + 20) ctx.drawImage(img, X - s, Y - s, s * 2, s * 2); };
    const grow = d => { if (!born || calm.matches) return 1; const t = (now - born - d.late) / 280; if (t >= 1) return 1; again = true; return t <= 0 ? 0 : 1 + (1 - t) * 1.6; };
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = halo;
    for (const d of dots) if (d.kind === 'high') { const g = grow(d); if (g) put(HALO, d, 13 * zoom * g); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    for (const d of dots) { const g = grow(d), [img, r] = ART[d.kind]; if (g) put(img, d, r * zoom * g * 32 / 24); }

    const taken = [], label = (text, X, Y, color, font, force) => {
      ctx.font = font; const w = ctx.measureText(text).width, b = [X - 3, Y - 9, X + w + 3, Y + 9];
      if (X < 4 || X + w > W || Y < 8 || Y > H - 8) return false;
      if (!force && taken.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) return false;
      taken.push(b); ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(text, X, Y); ctx.fillStyle = color; ctx.fillText(text, X, Y); return true;
    };
    ctx.textBaseline = 'middle';
    if (active) { const X = sx(active.x), Y = sy(active.y); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(X, Y, 11, 0, 7); ctx.stroke(); label(active.it.n, X + 17, Y, '#fff', '600 14px Geologica', true); }
    const least = k > 2.4 ? 800 : k > 1 ? 4000 : k > .45 ? 14000 : 40000;
    for (const t of names) { if (t.pop < least) break; label(t.n, sx(t.x) + 9, sy(t.y), t.pop > 1e6 ? '#f3f5f8' : '#aab1bc', `${t.pop > 1e6 ? 550 : 400} ${t.pop > 1e6 ? 14 : 12.5}px Geologica`); }
    if (k > 8) { let n = 0; for (let i = dots.length - 1; i >= 0 && n < 26; i--) { const d = dots[i]; const X = sx(d.x), Y = sy(d.y); if (X > 0 && Y > 0 && X < W && Y < H && label(d.it.n.slice(0, 32), X + 9, Y, d.kind === 'high' ? '#f7d98d' : '#aab1bc', '400 12px Geologica')) n++; } }
    if (k > .13 && k < 1.2) { ctx.save(); ctx.translate(sx(wx(48.35)), sy(wy(42.95))); ctx.rotate(1.02); ctx.font = '300 15px Geologica'; ctx.fillStyle = 'rgba(150,186,208,.62)'; ctx.fillText('Каспийское море', 0, 0); ctx.restore(); }
    if (again) ask();
  }

  function size() { D = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; canvas.width = W * D; canvas.height = H * D; ask(); }
  const clamp = k => Math.max(.06, Math.min(60, k));
  function fly(to, ms = 620) { if (calm.matches || document.hidden) { Object.assign(view, to); anim = null; } else anim = { from: { ...view }, to, t0: performance.now(), ms }; ask(); }
  function fit(pts, ms) {
    const i = insets(); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of pts) { x0 = Math.min(x0, p.x - (p.r || 0)); x1 = Math.max(x1, p.x + (p.r || 0)); y0 = Math.min(y0, p.y - (p.r || 0)); y1 = Math.max(y1, p.y + (p.r || 0)); }
    const w = Math.max(80, W - i.l - i.r), h = Math.max(80, H - i.t - i.b), k = clamp(Math.min(w / Math.max(6, x1 - x0), h / Math.max(6, y1 - y0)) * .92);
    fly({ x: (x0 + x1) / 2 - (i.l - i.r) / 2 / k, y: (y0 + y1) / 2 - (i.t - i.b) / 2 / k, k }, ms);
  }
  const whole = []; for (let i = 0; i < geo.land.length; i += 2) whole.push({ x: wx(geo.land[i]), y: wy(geo.land[i + 1]) });
  function zoomAt(f, X, Y) { const k = clamp(view.k * f), x = view.x + (X - W / 2) / view.k, y = view.y + (Y - H / 2) / view.k; anim = null; view.x = x - (X - W / 2) / k; view.y = y - (Y - H / 2) / k; view.k = k; ask(); }
  function hit(X, Y, R) { let best = null, m = R * R; for (const d of dots) { const a = sx(d.x) - X, b = sy(d.y) - Y, q = a * a + b * b; if (q < m) { m = q; best = d; } } return best; }

  // мышь: тянуть и крутить колесо; палец: горизонтально, два пальца: масштаб
  const ptr = new Map(); let moved = 0, gap = 0;
  canvas.addEventListener('pointerdown', e => { ptr.set(e.pointerId, e); moved = 0; gap = 0; canvas.setPointerCapture(e.pointerId); canvas.classList.add('drag'); onHover(null); });
  canvas.addEventListener('pointermove', e => {
    const was = ptr.get(e.pointerId);
    if (!was) { if (e.pointerType === 'mouse') { const d = hit(e.clientX, e.clientY, 12); canvas.style.cursor = d ? 'pointer' : ''; onHover(d?.it, e.clientX, e.clientY); } return; }
    ptr.set(e.pointerId, e);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], g = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (gap) zoomAt(g / gap, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2); gap = g; moved = 99; return; }
    const dx = e.clientX - was.clientX, dy = e.clientY - was.clientY; moved += Math.abs(dx) + Math.abs(dy); anim = null; view.x -= dx / view.k; view.y -= dy / view.k; ask();
  });
  const up = e => { if (!ptr.delete(e.pointerId)) return; gap = 0; canvas.classList.remove('drag'); if (e.type === 'pointerup' && moved < 6) { const d = hit(e.clientX, e.clientY, e.pointerType === 'mouse' ? 12 : 22); if (d) onPick(d.it); } };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => onHover(null));
  canvas.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0016)), e.clientX, e.clientY); }, { passive: false });
  addEventListener('resize', size); size(); document.fonts?.ready.then(ask);

  return {
    home(areas) { home = areas.map(a => ({ x: wx(a.lon), y: wy(a.lat), r: a.r / 111.2 })); },
    fit(ms, all) { fit(home.length && !all ? home : whole, ms); },
    // Кадр по самим точкам: 4% дальних с каждого края не учитываем, иначе одно село растянет весь город.
    fitDots() {
      if (dots.length < 3) return this.fit();
      const cut = key => { const v = dots.map(d => d[key]).sort((a, b) => a - b), n = Math.floor(v.length * .04); return [v[n], v[v.length - 1 - n]]; };
      const [x0, x1] = cut('x'), [y0, y1] = cut('y'), pad = Math.max(8, (x1 - x0) * .06, (y1 - y0) * .06);
      fit([{ x: x0, y: y0, r: pad }, { x: x1, y: y1, r: pad }]);
    },
    zoom(f) { const i = insets(); zoomAt(f, (i.l + W - i.r) / 2, (i.t + H - i.b) / 2); },
    scan(on) { scan = on ? performance.now() : null; ask(); },
    set(items, kindOf, ignite) {
      const c = home[0] || { x: 0, y: 0 }; let far = 1;
      dots = items.map(it => { const x = wx(it.lon), y = wy(it.lat), late = Math.hypot(x - c.x, y - c.y); far = Math.max(far, late); return { it, x, y, late, kind: kindOf(it) }; });
      const rank = { has: 0, low: 1, mid: 2, high: 3 }; dots.sort((a, b) => rank[a.kind] - rank[b.kind]);
      for (const d of dots) d.late = d.late / far * 800;
      born = ignite ? performance.now() : 0; if (active && !items.includes(active.it)) active = null; ask();
    },
    focus(it, move) { active = it ? { it, x: wx(it.lon), y: wy(it.lat) } : null; if (it && move) { const i = insets(), k = Math.max(view.k, 9); fly({ x: active.x - (i.l - i.r) / 2 / k, y: active.y - (i.t - i.b) / 2 / k, k }, 480); } ask(); },
  };
}
