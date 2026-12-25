import { MOVES } from '../data/moves';
import { ARENA_LEFT, ARENA_RIGHT, FIGHTER_HALF_WIDTH } from '../config';
import type { FighterDef, Fighter, Guard, HitResult, MoveDef } from './types';

const STAMINA_REGEN: Record<'idle' | 'walk' | 'block', number> = {
  idle: 14, // единиц в секунду
  walk: 8,
  block: 4,
};

/** Когда выносливость ниже этой доли, удары слабеют. */
const EXHAUSTED_RATIO = 0.25;
const EXHAUSTED_DAMAGE_MULT = 0.7;
const CHIP_DAMAGE_MULT = 0.2;
const BLOCK_STAMINA_MULT = 1.5;

export const SPECIAL_RAGE_COST = 100;
const RAGE_GAIN_ATTACK = 1.2;
const RAGE_GAIN_DEFEND = 0.6;
const RAGE_GAIN_BLOCK = 0.3;

export function createFighter(def: FighterDef, x: number, facing: 1 | -1): Fighter {
  return {
    def,
    x,
    facing,
    hp: def.maxHp,
    stamina: def.maxStamina,
    stance: 'idle',
    guard: 'none',
    walkDir: 0,
    moveElapsed: 0,
    move: null,
    hitLanded: false,
    stunLeft: 0,
    rage: 0,
  };
}

export function canAct(f: Fighter): boolean {
  return f.stance === 'idle' || f.stance === 'walk' || f.stance === 'block';
}

export function isAlive(f: Fighter): boolean {
  return f.hp > 0;
}

/** Пытается начать удар. Возвращает true, если удар начат. */
export function startAttack(f: Fighter, moveId: string): boolean {
  const move = MOVES[moveId];
  if (!move || !canAct(f) || !isAlive(f)) return false;

  if (move.id === f.def.special) {
    if (f.rage < SPECIAL_RAGE_COST) return false;
    f.rage -= SPECIAL_RAGE_COST;
  } else {
    if (f.stamina < move.stamina) return false;
    f.stamina -= move.stamina;
  }

  f.stance = 'attack';
  f.guard = 'none';
  f.walkDir = 0;
  f.move = move;
  f.moveElapsed = 0;
  f.hitLanded = false;
  return true;
}

/** Задаёт стойку блока. guard 'none' снимает блок. */
export function setGuard(f: Fighter, guard: Guard): void {
  if (!canAct(f)) return;
  f.guard = guard;
  f.stance = guard === 'none' ? 'idle' : 'block';
  if (guard !== 'none') f.walkDir = 0;
}

/** Задаёт направление ходьбы: -1 назад, 1 вперёд, 0 стоять. */
export function setWalk(f: Fighter, dir: -1 | 0 | 1): void {
  if (f.stance !== 'idle' && f.stance !== 'walk') return;
  f.walkDir = dir;
  f.stance = dir === 0 ? 'idle' : 'walk';
  f.guard = 'none';
}

/** Смотрит на соперника. */
export function faceTowards(f: Fighter, other: Fighter): void {
  if (f.stance === 'attack') return;
  if (other.x > f.x) f.facing = 1;
  else if (other.x < f.x) f.facing = -1;
}

/** Продвигает состояние бойца на dt миллисекунд. */
export function tickFighter(f: Fighter, dt: number): void {
  if (f.stance === 'down') return;

  if (f.stance === 'attack' && f.move) {
    f.moveElapsed += dt;
    if (f.moveElapsed >= f.move.startup + f.move.active + f.move.recovery) {
      endAction(f);
    }
  }

  if (f.stance === 'hit') {
    f.stunLeft -= dt;
    if (f.stunLeft <= 0) endAction(f);
  }

  if (f.stance === 'walk') {
    f.x += f.walkDir * f.def.walkSpeed * (dt / 1000);
  }

  // Выносливость восстанавливается всегда, кроме удара.
  if (f.stance !== 'attack' && f.stance !== 'hit') {
    const key = f.stance === 'block' ? 'block' : f.stance === 'walk' ? 'walk' : 'idle';
    f.stamina = Math.min(f.def.maxStamina, f.stamina + STAMINA_REGEN[key] * (dt / 1000));
  }

  f.x = clampX(f.x);
}

function endAction(f: Fighter): void {
  f.stance = 'idle';
  f.move = null;
  f.moveElapsed = 0;
  f.hitLanded = false;
  f.stunLeft = 0;
  f.walkDir = 0;
}

export function clampX(x: number): number {
  return Math.min(ARENA_RIGHT - FIGHTER_HALF_WIDTH, Math.max(ARENA_LEFT + FIGHTER_HALF_WIDTH, x));
}

/** Расстояние между центрами бойцов. */
export function distance(a: Fighter, b: Fighter): number {
  return Math.abs(a.x - b.x);
}

/** Закрывает ли стойка блока зону удара. */
export function guardCovers(guard: Guard, zone: MoveDef['zone']): boolean {
  if (guard === 'high') return zone === 'head' || zone === 'body';
  if (guard === 'low') return zone === 'legs' || zone === 'body';
  return false;
}

/** Открыто ли сейчас окно попадания у атакующего (без изменения состояния). */
export function windowOpen(attacker: Fighter, defender: Fighter): boolean {
  if (attacker.stance !== 'attack' || !attacker.move || attacker.hitLanded) return false;
  if (!isAlive(defender) || defender.stance === 'down') return false;

  const move = attacker.move;
  if (attacker.moveElapsed < move.startup || attacker.moveElapsed > move.startup + move.active) return false;
  return distance(attacker, defender) <= move.range;
}

/**
 * Проверяет попадание одного удара. Если оба бойца бьют в один кадр,
 * используйте resolveExchange: иначе первый удар отменит второй.
 */
export function resolveHit(attacker: Fighter, defender: Fighter): HitResult {
  if (!windowOpen(attacker, defender) || !attacker.move) return 'miss';
  return landHit(attacker, defender, attacker.move);
}

/** Обмен ударами за кадр: оба удара считаются по состоянию до применения. */
export function resolveExchange(a: Fighter, b: Fighter): [HitResult, HitResult] {
  const aMove = a.move;
  const bMove = b.move;
  const aHits = windowOpen(a, b) && aMove !== null;
  const bHits = windowOpen(b, a) && bMove !== null;
  const aResult = aHits && aMove ? landHit(a, b, aMove) : 'miss';
  const bResult = bHits && bMove ? landHit(b, a, bMove) : 'miss';
  return [aResult, bResult];
}

function landHit(attacker: Fighter, defender: Fighter, move: MoveDef): HitResult {
  attacker.hitLanded = true;

  const exhausted = attacker.stamina < attacker.def.maxStamina * EXHAUSTED_RATIO;
  const power = exhausted ? EXHAUSTED_DAMAGE_MULT : 1;
  const baseDamage = move.damage * power;

  if (defender.stance === 'block' && guardCovers(defender.guard, move.zone)) {
    // Суперудары не тратят выносливость при ударе, поэтому блок от них тоже должен её отнимать.
    const drain = move.stamina > 0 ? move.stamina : move.damage * 0.6;
    defender.stamina -= drain * BLOCK_STAMINA_MULT;
    if (defender.stamina > 0) {
      defender.hp = Math.max(0, defender.hp - baseDamage * CHIP_DAMAGE_MULT);
      defender.rage = Math.min(100, defender.rage + baseDamage * RAGE_GAIN_BLOCK);
      return 'blocked';
    }
    // Выносливость кончилась: блок пробит, удар проходит полностью.
    defender.stamina = 0;
  }

  defender.hp = Math.max(0, defender.hp - baseDamage);
  attacker.rage = Math.min(100, attacker.rage + baseDamage * RAGE_GAIN_ATTACK);
  defender.rage = Math.min(100, defender.rage + baseDamage * RAGE_GAIN_DEFEND);
  pushBack(defender, attacker, move.knockback);
  defender.stance = 'hit';
  defender.guard = 'none';
  defender.move = null;
  defender.stunLeft = move.hitstun;
  return isAlive(defender) ? 'hit' : 'ko';
}

function pushBack(target: Fighter, attacker: Fighter, amount: number): void {
  // Если бойцы стоят в одной точке, отталкиваем по направлению атакующего.
  const dir = target.x !== attacker.x ? (target.x > attacker.x ? 1 : -1) : attacker.facing;
  target.x = clampX(target.x + dir * amount);
}
