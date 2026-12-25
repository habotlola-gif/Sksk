// Пиксельные спрайты бойцов. Каждая поза собирается из скелета: суставы задают
// положение конечностей, а поверх рисуются тело, шорты, лицо, перчатки. Контур
// добавляется автоматически по соседним пикселям. Чистый код, без Phaser.

export const SPRITE_W = 28;
export const SPRITE_H = 40;

export type Pose = 'idle' | 'walk1' | 'walk2' | 'guardHigh' | 'guardLow' | 'punch' | 'kick' | 'hit';
export const POSES: Pose[] = ['idle', 'walk1', 'walk2', 'guardHigh', 'guardLow', 'punch', 'kick', 'hit'];

export type HairStyle = 'short' | 'mohawk';

export interface Palette {
  skin: number;
  skinLight: number;
  skinShade: number;
  hair: number;
  shorts: number;
  shortsShade: number;
  glove: number;
  gloveLight: number;
  gloveShade: number;
  boot: number;
  eye: number;
  mouth: number;
  outline: number;
  hairStyle: HairStyle;
}

export const PALETTES: Record<string, Palette> = {
  molot: {
    skin: 0xc8875a, skinLight: 0xe2a777, skinShade: 0x8a5535,
    hair: 0x1d140e, shorts: 0xd9534f, shortsShade: 0x8f2d2b,
    glove: 0xf0f0f0, gloveLight: 0xffffff, gloveShade: 0x9a9a9a,
    boot: 0x262626, eye: 0x0d0d0d, mouth: 0x5a1d1d, outline: 0x120c14,
    hairStyle: 'short',
  },
  kosa: {
    skin: 0xe8b48a, skinLight: 0xf8d3ad, skinShade: 0xb07656,
    hair: 0xe3b948, shorts: 0x3b82c4, shortsShade: 0x1f4a7a,
    glove: 0x222222, gloveLight: 0x5c5c5c, gloveShade: 0x0a0a0a,
    boot: 0x1a1a1a, eye: 0x0d0d0d, mouth: 0x6a2a2a, outline: 0x120c14,
    hairStyle: 'mohawk',
  },
};

type P = { x: number; y: number };

interface Skeleton {
  head: P;
  neck: P;
  hip: P;
  fSh: P;
  fEl: P;
  fFi: P;
  bSh: P;
  bEl: P;
  bFi: P;
  fKn: P;
  fFo: P;
  bKn: P;
  bFo: P;
}

const BASE: Skeleton = {
  head: { x: 12, y: 7 },
  neck: { x: 12, y: 14 },
  hip: { x: 12, y: 25 },
  fSh: { x: 15, y: 15 },
  fEl: { x: 18, y: 21 },
  fFi: { x: 17, y: 18 },
  bSh: { x: 9, y: 15 },
  bEl: { x: 6, y: 21 },
  bFi: { x: 8, y: 18 },
  fKn: { x: 15, y: 32 },
  fFo: { x: 16, y: 38 },
  bKn: { x: 9, y: 32 },
  bFo: { x: 8, y: 38 },
};

const POSE_OVERRIDES: Record<Pose, Partial<Skeleton>> = {
  idle: {},
  walk1: {
    fKn: { x: 16, y: 32 }, fFo: { x: 18, y: 38 },
    bKn: { x: 8, y: 32 }, bFo: { x: 6, y: 38 },
  },
  walk2: {
    fKn: { x: 14, y: 32 }, fFo: { x: 13, y: 38 },
    bKn: { x: 10, y: 32 }, bFo: { x: 11, y: 38 },
  },
  guardHigh: {
    fEl: { x: 18, y: 18 }, fFi: { x: 15, y: 10 },
    bEl: { x: 7, y: 18 }, bFi: { x: 11, y: 9 },
  },
  guardLow: {
    fEl: { x: 18, y: 22 }, fFi: { x: 17, y: 23 },
    bEl: { x: 6, y: 22 }, bFi: { x: 9, y: 23 },
  },
  punch: {
    fEl: { x: 20, y: 15 }, fFi: { x: 25, y: 14 },
    bEl: { x: 7, y: 18 }, bFi: { x: 11, y: 9 },
  },
  kick: {
    fKn: { x: 20, y: 26 }, fFo: { x: 26, y: 27 },
    fEl: { x: 18, y: 18 }, fFi: { x: 15, y: 10 },
    bEl: { x: 7, y: 18 }, bFi: { x: 11, y: 9 },
  },
  hit: {
    neck: { x: 10, y: 14 }, head: { x: 9, y: 6 },
    fEl: { x: 19, y: 14 }, fFi: { x: 22, y: 10 },
    bEl: { x: 4, y: 14 }, bFi: { x: 3, y: 11 },
  },
};

/** Холст с пикселями: null — прозрачно, иначе цвет 0xRRGGBB. */
class Canvas {
  readonly px: Array<number | null> = new Array(SPRITE_W * SPRITE_H).fill(null);

  set(x: number, y: number, c: number): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= SPRITE_W || iy >= SPRITE_H) return;
    this.px[iy * SPRITE_W + ix] = c;
  }

  disc(cx: number, cy: number, rx: number, ry: number, c: number): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.set(x, y, c);
      }
    }
  }

  /** Конечность от сустава к суставу толщиной 2r. */
  limb(a: P, b: P, r: number, c: number): void {
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      this.disc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, r, r, c);
    }
  }
}

/** Добавляет тёмный контур вокруг всех непрозрачных пикселей. */
function addOutline(px: Array<number | null>, color: number): Array<number | null> {
  const out = px.slice();
  for (let y = 0; y < SPRITE_H; y++) {
    for (let x = 0; x < SPRITE_W; x++) {
      if (px[y * SPRITE_W + x] !== null) continue;
      const near =
        (x > 0 && px[y * SPRITE_W + x - 1] !== null) ||
        (x < SPRITE_W - 1 && px[y * SPRITE_W + x + 1] !== null) ||
        (y > 0 && px[(y - 1) * SPRITE_W + x] !== null) ||
        (y < SPRITE_H - 1 && px[(y + 1) * SPRITE_W + x] !== null);
      if (near) out[y * SPRITE_W + x] = color;
    }
  }
  return out;
}

/** Собирает позу бойца в массив пикселей SPRITE_W x SPRITE_H (лицом вправо). */
export function renderPose(pose: Pose, pal: Palette): Array<number | null> {
  const s: Skeleton = { ...BASE, ...POSE_OVERRIDES[pose] };
  const c = new Canvas();
  const hip = s.hip;
  const fHip = { x: hip.x + 2, y: hip.y };
  const bHip = { x: hip.x - 2, y: hip.y };

  // Задние конечности — в тени.
  c.limb(bHip, s.bKn, 2.6, pal.skinShade);
  c.limb(s.bKn, s.bFo, 2.3, pal.skinShade);
  c.disc(s.bFo.x, s.bFo.y, 2.8, 1.8, pal.boot);
  c.limb(s.bSh, s.bEl, 2, pal.skinShade);
  c.limb(s.bEl, s.bFi, 2, pal.skinShade);
  c.disc(s.bFi.x, s.bFi.y, 2.6, 2.6, pal.gloveShade);

  // Торс с бликом слева и тенью справа.
  c.limb(s.head, s.neck, 2.2, pal.skinShade);
  c.limb(s.neck, hip, 5.2, pal.skin);
  c.limb({ x: s.neck.x - 2, y: s.neck.y + 2 }, { x: hip.x - 2, y: hip.y - 3 }, 1.4, pal.skinLight);
  c.limb({ x: s.neck.x + 3, y: s.neck.y + 3 }, { x: hip.x + 3, y: hip.y - 2 }, 1.2, pal.skinShade);

  // Шорты с поясом.
  c.disc(hip.x, hip.y + 1, 6.5, 4, pal.shorts);
  for (let x = hip.x - 6; x <= hip.x + 6; x++) c.set(x, hip.y + 4, pal.shortsShade);
  c.set(hip.x - 4, hip.y - 2, pal.shortsShade); // складка шорт

  // Передняя нога.
  c.limb(fHip, s.fKn, 2.8, pal.skin);
  c.limb(s.fKn, s.fFo, 2.4, pal.skin);
  c.limb(s.fKn, s.fFo, 0.8, pal.skinLight);
  c.disc(s.fFo.x, s.fFo.y, 2.8, 1.8, pal.boot);

  // Голова: лицо, уши, волосы.
  const hd = s.head;
  c.disc(hd.x, hd.y, 4.8, 5.4, pal.skin);
  c.disc(hd.x - 4.4, hd.y + 0.5, 1, 1.6, pal.skinShade);
  if (pal.hairStyle === 'mohawk') {
    c.disc(hd.x, hd.y - 4.5, 1.8, 3.6, pal.hair);
  } else {
    c.disc(hd.x - 0.5, hd.y - 3, 5.2, 3.2, pal.hair);
    c.disc(hd.x - 3.2, hd.y - 0.5, 1.4, 2.6, pal.hair);
  }
  c.set(hd.x + 1, hd.y - 0.5, pal.hair); // бровь
  c.set(hd.x + 3, hd.y - 0.5, pal.hair);
  c.set(hd.x + 1, hd.y + 1, pal.eye);
  c.set(hd.x + 3, hd.y + 1, pal.eye);
  c.set(hd.x + 2, hd.y + 2.5, pal.skinShade); // нос
  c.set(hd.x + 1.5, hd.y + 3.8, pal.mouth);
  c.set(hd.x + 2.5, hd.y + 3.8, pal.mouth);

  // Передняя рука с перчаткой.
  c.limb(s.fSh, s.fEl, 2.3, pal.skin);
  c.limb(s.fEl, s.fFi, 2.2, pal.skinLight);
  c.disc(s.fSh.x, s.fSh.y, 2.4, 2.4, pal.skin);
  c.disc(s.fFi.x, s.fFi.y, 2.9, 2.7, pal.glove);
  c.set(s.fFi.x + 1, s.fFi.y - 1, pal.gloveLight);
  c.set(s.fFi.x - 1, s.fFi.y - 1, pal.gloveLight);
  c.set(s.fFi.x + 2, s.fFi.y + 1, pal.gloveShade);

  return addOutline(c.px, pal.outline);
}
