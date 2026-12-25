import { canAct, distance, SPECIAL_RAGE_COST } from '../combat/fighter';
import { MOVES } from '../data/moves';
import type { Fighter, Guard } from '../combat/types';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface BotProfile {
  /** средняя пауза между решениями, мс */
  thinkMs: number;
  /** шанс начать удар, когда соперник в зоне */
  attackChance: number;
  /** шанс поставить блок на атаку соперника */
  blockChance: number;
  /** шанс наказать соперника, пока тот восстанавливается после удара */
  punishChance: number;
}

export const PROFILES: Record<Difficulty, BotProfile> = {
  easy: { thinkMs: 700, attackChance: 0.3, blockChance: 0.1, punishChance: 0.2 },
  medium: { thinkMs: 450, attackChance: 0.45, blockChance: 0.35, punishChance: 0.5 },
  hard: { thinkMs: 260, attackChance: 0.6, blockChance: 0.6, punishChance: 0.85 },
};

export interface Intent {
  walkDir: -1 | 0 | 1;
  guard: Guard;
  /** удар, который нужно начать в этом кадре (только один раз) */
  attack: string | null;
}

export interface BotBrain {
  profile: BotProfile;
  timer: number;
  intent: Intent;
}

/** Соперник уже закончил удар и восстанавливается (окно попадания прошло). */
function isRecovering(f: Fighter): boolean {
  return f.stance === 'attack' && !!f.move && f.moveElapsed > f.move.startup + f.move.active;
}

/** Радиус, на котором бот считает соперника «в зоне» для блока. */
const THREAT_RANGE_BONUS = 12;

export function createBrain(difficulty: Difficulty): BotBrain {
  return {
    profile: PROFILES[difficulty],
    timer: 0,
    intent: { walkDir: 0, guard: 'none', attack: null },
  };
}

/**
 * Возвращает намерение бота на этот кадр.
 * rng — источник случайных чисел [0, 1), передаётся снаружи для тестов.
 */
export function thinkBot(
  brain: BotBrain,
  bot: Fighter,
  opp: Fighter,
  dt: number,
  rng: () => number,
): Intent {
  brain.timer -= dt;
  const intent = brain.intent;
  intent.attack = null;

  if (brain.timer <= 0) {
    decide(brain, bot, opp, rng);
    brain.timer = brain.profile.thinkMs * (0.7 + rng() * 0.6);
  }
  return intent;
}

function decide(brain: BotBrain, bot: Fighter, opp: Fighter, rng: () => number): void {
  const intent = brain.intent;
  const d = distance(bot, opp);
  const towardOpp = (opp.x >= bot.x ? 1 : -1) as 1 | -1;

  intent.walkDir = 0;
  intent.guard = 'none';

  // Соперник атакует и достаёт до нас: пробуем блок.
  const oppMove = opp.stance === 'attack' ? opp.move : null;
  if (oppMove && d <= oppMove.range + THREAT_RANGE_BONUS && rng() < brain.profile.blockChance) {
    intent.guard = oppMove.zone === 'legs' ? 'low' : 'high';
    return;
  }

  if (!canAct(bot)) return;

  // Суперудар, когда ярость полная и соперник в зоне.
  const special = MOVES[bot.def.special];
  if (bot.rage >= SPECIAL_RAGE_COST && special.range >= d && rng() < 0.5) {
    intent.attack = special.id;
    return;
  }

  const usable = bot.def.moves
    .map((id) => MOVES[id])
    .filter((m) => m && m.range >= d && bot.stamina >= m.stamina);

  // Соперник промахнулся и восстанавливается: бьём, пока он открыт.
  if (isRecovering(opp) && usable.length > 0 && rng() < brain.profile.punishChance) {
    intent.attack = usable[usable.length - 1].id;
    return;
  }

  // Мало сил: отходим и держим блок, а не лезем в размен.
  if (bot.stamina < bot.def.maxStamina * 0.2) {
    intent.walkDir = (-towardOpp) as -1 | 1;
    if (rng() < 0.5) intent.guard = 'high';
    return;
  }

  if (usable.length === 0) {
    // Далеко или нет сил: сближаемся, но не лезем вплотную без повода.
    if (d > 40) intent.walkDir = towardOpp;
    return;
  }

  if (rng() < brain.profile.attackChance) {
    const pick = usable[Math.floor(rng() * usable.length)];
    intent.attack = pick.id;
    return;
  }

  // Иначе переминаемся: иногда отходим, иногда подходим, иногда держим блок.
  const roll = rng();
  if (roll < 0.3) intent.walkDir = towardOpp;
  else if (roll < 0.45) intent.walkDir = (-towardOpp) as -1 | 1;
  else if (roll < 0.6) intent.guard = 'high';
}
