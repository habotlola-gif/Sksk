import type { MoveDef } from '../combat/types';

export const MOVES: Record<string, MoveDef> = {
  jab: {
    id: 'jab', name: 'Джеб', zone: 'head',
    startup: 70, active: 60, recovery: 170,
    damage: 5, range: 44, stamina: 5, knockback: 4, hitstun: 220,
  },
  cross: {
    id: 'cross', name: 'Кросс', zone: 'head',
    startup: 130, active: 80, recovery: 300,
    damage: 11, range: 48, stamina: 11, knockback: 10, hitstun: 360,
  },
  hook: {
    id: 'hook', name: 'Хук в корпус', zone: 'body',
    startup: 110, active: 70, recovery: 260,
    damage: 8, range: 44, stamina: 9, knockback: 6, hitstun: 300,
  },
  lowKick: {
    id: 'lowKick', name: 'Лоу-кик', zone: 'legs',
    startup: 150, active: 80, recovery: 320,
    damage: 9, range: 52, stamina: 10, knockback: 5, hitstun: 300,
  },
};
