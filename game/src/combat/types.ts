export type Zone = 'head' | 'body' | 'legs';
export type Guard = 'none' | 'high' | 'low';
export type Stance = 'idle' | 'walk' | 'attack' | 'block' | 'hit' | 'down';

export interface MoveDef {
  id: string;
  name: string;
  zone: Zone;
  /** мс до момента, когда удар может попасть */
  startup: number;
  /** мс окна, в котором удар попадает */
  active: number;
  /** мс восстановления после удара */
  recovery: number;
  damage: number;
  /** дистанция от центра до центра, на которой удар достаёт */
  range: number;
  stamina: number;
  /** на сколько отбрасывает цель при попадании */
  knockback: number;
  /** мс оглушения цели при попадании */
  hitstun: number;
}

export interface FighterDef {
  id: string;
  name: string;
  color: number;
  maxHp: number;
  maxStamina: number;
  walkSpeed: number;
  moves: string[];
  /** id суперудара, доступного при полной ярости */
  special: string;
}

export interface Fighter {
  def: FighterDef;
  x: number;
  facing: 1 | -1;
  hp: number;
  stamina: number;
  stance: Stance;
  guard: Guard;
  walkDir: -1 | 0 | 1;
  /** прошедшее время текущего удара, мс */
  moveElapsed: number;
  move: MoveDef | null;
  hitLanded: boolean;
  /** оставшееся оглушение, мс */
  stunLeft: number;
  /** ярость 0..100, копится от ударов */
  rage: number;
}

export type HitResult = 'miss' | 'blocked' | 'hit' | 'ko';
