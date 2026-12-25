import { describe, expect, it } from 'vitest';
import { PALETTES, POSES, SPRITE_H, SPRITE_W, renderPose } from '../src/render/sprites';

describe('спрайты бойцов', () => {
  it('каждая поза занимает полный холст и не пустая', () => {
    for (const id of Object.keys(PALETTES)) {
      for (const pose of POSES) {
        const px = renderPose(pose, PALETTES[id]);
        expect(px.length).toBe(SPRITE_W * SPRITE_H);
        const filled = px.filter((c) => c !== null).length;
        expect(filled).toBeGreaterThan(150);
      }
    }
  });

  it('у фигуры есть контур вокруг заполненных пикселей', () => {
    const pal = PALETTES.molot;
    const px = renderPose('idle', pal);
    const outlined = px.filter((c) => c === pal.outline).length;
    expect(outlined).toBeGreaterThan(20);
  });

  it('удар вытягивает руку: в позе punch правее пикселей, чем в idle', () => {
    const pal = PALETTES.molot;
    const rightmost = (px: Array<number | null>) => {
      let max = -1;
      for (let i = 0; i < px.length; i++) {
        if (px[i] !== null) max = Math.max(max, i % SPRITE_W);
      }
      return max;
    };
    expect(rightmost(renderPose('punch', pal))).toBeGreaterThan(rightmost(renderPose('idle', pal)));
  });
});
