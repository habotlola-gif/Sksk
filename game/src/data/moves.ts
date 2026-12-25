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
  uppercut: {
    id: 'uppercut', name: 'Громовой апперкот', zone: 'head',
    startup: 200, active: 70, recovery: 420,
    damage: 24, range: 46, stamina: 0, knockback: 16, hitstun: 520,
  },
  sweep: {
    id: 'sweep', name: 'Коса', zone: 'legs',
    startup: 170, active: 110, recovery: 380,
    damage: 20, range: 72, stamina: 0, knockback: 8, hitstun: 480,
  },
  lowKick: {
    id: 'lowKick', name: 'Лоу-кик', zone: 'legs',
    startup: 150, active: 80, recovery: 320,
    damage: 9, range: 52, stamina: 10, knockback: 5, hitstun: 300,
  },
};
