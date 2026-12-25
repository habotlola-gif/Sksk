import { describe, expect, it } from 'vitest';
import { createFighter, resolveHit, setGuard, startAttack, tickFighter, setWalk } from '../src/combat/fighter';
import { createBrain, PROFILES, thinkBot } from '../src/ai/bot';
import { createMatch, updateMatch } from '../src/combat/match';
import type { Match } from '../src/combat/match';
import { FIGHTERS } from '../src/data/fighters';
import type { Fighter } from '../src/combat/types';

/** Простой детерминированный генератор, чтобы тесты были повторяемыми. */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe('бот', () => {
  it('сближается, если далеко', () => {
    const bot = createFighter(FIGHTERS.kosa, 250, -1);
    const opp = createFighter(FIGHTERS.molot, 60, 1);
    const brain = createBrain('medium');
    const intent = thinkBot(brain, bot, opp, 16, () => 0.99);
    expect(intent.walkDir).toBe(-1);
    expect(intent.attack).toBeNull();
  });

  it('не атакует вне дистанции удара', () => {
    const bot = createFighter(FIGHTERS.kosa, 250, -1);
    const opp = createFighter(FIGHTERS.molot, 60, 1);
    const brain = createBrain('hard');
    for (let i = 0; i < 50; i++) {
      const intent = thinkBot(brain, bot, opp, 300, seeded(i + 1));
      expect(intent.attack).toBeNull();
    }
  });

  it('ставит блок на атаку соперника, если повезло', () => {
    const bot = createFighter(FIGHTERS.kosa, 130, -1);
    const opp = createFighter(FIGHTERS.molot, 100, 1);
    startAttack(opp, 'jab');
    tickFighter(opp, opp.move!.startup + 1);
    const brain = createBrain('hard');
    const intent = thinkBot(brain, bot, opp, 16, () => 0);
    expect(intent.guard).toBe('high');
  });

  it('ставит низкий блок на лоу-кик', () => {
    const bot = createFighter(FIGHTERS.molot, 130, -1);
    const opp = createFighter(FIGHTERS.kosa, 100, 1);
    startAttack(opp, 'lowKick');
    tickFighter(opp, opp.move!.startup + 1);
    const brain = createBrain('hard');
    const intent = thinkBot(brain, bot, opp, 16, () => 0);
    expect(intent.guard).toBe('low');
  });

  it('использует суперудар при полной ярости в зоне', () => {
    const bot = createFighter(FIGHTERS.molot, 130, -1);
    const opp = createFighter(FIGHTERS.kosa, 100, 1);
    bot.rage = 100;
    const brain = createBrain('hard');
    const intent = thinkBot(brain, bot, opp, 16, () => 0.1);
    expect(intent.attack).toBe('uppercut');
  });

  it('наказывает соперника, который восстанавливается после удара', () => {
    const bot = createFighter(FIGHTERS.kosa, 130, -1);
    const opp = createFighter(FIGHTERS.molot, 100, 1);
    startAttack(opp, 'jab');
    tickFighter(opp, opp.move!.startup + opp.move!.active + 10);
    const brain = createBrain('hard');
    // Первый бросок — блок (не блокируем), второй — наказание (бьём).
    const seq = [0.9, 0.1];
    let i = 0;
    const intent = thinkBot(brain, bot, opp, 16, () => seq[i++ % seq.length]);
    expect(intent.attack).not.toBeNull();
  });

  it('при низкой выносливости отходит', () => {
    const bot = createFighter(FIGHTERS.kosa, 130, -1);
    const opp = createFighter(FIGHTERS.molot, 100, 1);
    bot.stamina = 5;
    const brain = createBrain('medium');
    const intent = thinkBot(brain, bot, opp, 16, () => 0.9);
    // Бот справа от соперника: отход — вправо (+1).
    expect(intent.walkDir).toBe(1);
  });

  it('уровни сложности отличаются по паузе между решениями', () => {
    expect(PROFILES.easy.thinkMs).toBeGreaterThan(PROFILES.medium.thinkMs);
    expect(PROFILES.medium.thinkMs).toBeGreaterThan(PROFILES.hard.thinkMs);
  });

  it('бой бот против бота заканчивается и не зависает', () => {
    for (const seed of [1, 7, 42]) {
      const rng = seeded(seed);
      const a = createFighter(FIGHTERS.molot, 100, 1);
      const b = createFighter(FIGHTERS.kosa, 220, -1);
      const brainA = createBrain('medium');
      const brainB = createBrain('medium');
      const m = createMatch();
      m.phase = 'fight';
      const dt = 16;
      let ticks = 0;
      while (!isOver(m) && ticks < 60 * 60 * 10) {
        ticks++;
        if (!isOver(m)) {
          applyIntent(a, thinkBot(brainA, a, b, dt, rng));
          applyIntent(b, thinkBot(brainB, b, a, dt, rng));
        }
        tickFighter(a, dt);
        tickFighter(b, dt);
        if (m.phase === 'fight') {
          resolveHit(a, b);
          resolveHit(b, a);
        }
        for (const f of [a, b]) if (f.hp <= 0) f.stance = 'down';
        const ev = updateMatch(m, dt, [a, b]);
        if (ev === 'roundStart') {
          Object.assign(a, createFighter(FIGHTERS.molot, 100, 1));
          Object.assign(b, createFighter(FIGHTERS.kosa, 220, -1));
        }
      }
      expect(isOver(m)).toBe(true);
    }
  });
});

function isOver(m: Match): boolean {
  return m.phase === 'matchOver';
}

function applyIntent(self: Fighter, intent: ReturnType<typeof thinkBot>): void {
  if (intent.guard !== 'none') setGuard(self, intent.guard);
  else {
    if (self.stance === 'block') setGuard(self, 'none');
    setWalk(self, intent.walkDir);
  }
  if (intent.attack) startAttack(self, intent.attack);
}
