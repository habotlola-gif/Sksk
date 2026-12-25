import type { FighterDef } from '../combat/types';

export const FIGHTERS: Record<string, FighterDef> = {
  molot: {
    id: 'molot', name: 'Тоха «Молот»', color: 0xd9534f,
    maxHp: 100, maxStamina: 100, walkSpeed: 60,
    moves: ['jab', 'cross', 'hook'],
    special: 'uppercut',
  },
  kosa: {
    id: 'kosa', name: 'Руслан «Коса»', color: 0x5bc0de,
    maxHp: 95, maxStamina: 100, walkSpeed: 70,
    moves: ['jab', 'lowKick', 'hook'],
    special: 'sweep',
  },
};
