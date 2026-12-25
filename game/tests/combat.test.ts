import { describe, expect, it } from 'vitest';
import {
  createFighter,
  resolveExchange,
  resolveHit,
  setGuard,
  startAttack,
  tickFighter,
} from '../src/combat/fighter';
import { createMatch, judgeByHealth, updateMatch, matchWinnerOf } from '../src/combat/match';
import { FIGHTERS } from '../src/data/fighters';
import { MOVES } from '../src/data/moves';
import type { Fighter } from '../src/combat/types';

function pair(): [Fighter, Fighter] {
  return [createFighter(FIGHTERS.molot, 100, 1), createFighter(FIGHTERS.kosa, 130, -1)];
}

/** Прокручивает удар до момента попадания (середина окна active). */
function advanceToActive(f: Fighter, other: Fighter): void {
  const m = f.move!;
  tickFighter(f, m.startup + 1);
  tickFighter(other, m.startup + 1);
}

describe('удары', () => {
  it('джеб попадает в открытого соперника и снимает здоровье', () => {
    const [a, b] = pair();
    expect(startAttack(a, 'jab')).toBe(true);
    advanceToActive(a, b);
    expect(resolveHit(a, b)).toBe('hit');
    expect(b.hp).toBe(FIGHTERS.kosa.maxHp - MOVES.jab.damage);
    expect(b.stance).toBe('hit');
  });

  it('удар не попадает вне дистанции', () => {
    const [a, b] = pair();
    b.x = 300;
    startAttack(a, 'jab');
    advanceToActive(a, b);
    expect(resolveHit(a, b)).toBe('miss');
    expect(b.hp).toBe(FIGHTERS.kosa.maxHp);
  });

  it('удар не попадает до startup и после active', () => {
    const [a, b] = pair();
    startAttack(a, 'cross');
    expect(resolveHit(a, b)).toBe('miss');
    tickFighter(a, MOVES.cross.startup + MOVES.cross.active + 5);
    expect(resolveHit(a, b)).toBe('miss');
  });

  it('один удар попадает только один раз', () => {
    const [a, b] = pair();
    startAttack(a, 'jab');
    advanceToActive(a, b);
    expect(resolveHit(a, b)).toBe('hit');
    expect(resolveHit(a, b)).toBe('miss');
  });

  it('нельзя начать удар без выносливости', () => {
    const [a] = pair();
    a.stamina = 0;
    expect(startAttack(a, 'cross')).toBe(false);
  });

  it('удар тратит выносливость', () => {
    const [a] = pair();
    const before = a.stamina;
    startAttack(a, 'cross');
    expect(a.stamina).toBe(before - MOVES.cross.stamina);
  });
});

describe('одновременные удары', () => {
  it('оба бойца попадают друг в друга в один кадр', () => {
    const [a, b] = pair();
    b.x = a.x + 30;
    b.facing = -1;
    startAttack(a, 'jab');
    startAttack(b, 'jab');
    advanceToActive(a, b);
    tickFighter(b, 0);
    const [ra, rb] = resolveExchange(a, b);
    expect(ra).toBe('hit');
    expect(rb).toBe('hit');
    expect(a.hp).toBeLessThan(FIGHTERS.molot.maxHp);
    expect(b.hp).toBeLessThan(FIGHTERS.kosa.maxHp);
  });
});

describe('отталкивание', () => {
  it('при одинаковом x толкает в сторону атакующего', () => {
    const [a, b] = pair();
    b.x = a.x;
    startAttack(a, 'cross');
    tickFighter(a, MOVES.cross.startup + 1);
    tickFighter(b, MOVES.cross.startup + 1);
    a.facing = -1;
    const before = b.x;
    expect(resolveHit(a, b)).toBe('hit');
    expect(b.x).toBeLessThan(before);
  });
});

describe('ярость и суперудар', () => {
  it('удар копит ярость у атакующего и у получившего', () => {
    const [a, b] = pair();
    startAttack(a, 'cross');
    tickFighter(a, MOVES.cross.startup + 1);
    tickFighter(b, MOVES.cross.startup + 1);
    expect(resolveHit(a, b)).toBe('hit');
    expect(a.rage).toBeGreaterThan(0);
    expect(b.rage).toBeGreaterThan(0);
  });

  it('суперудар нельзя без полной ярости', () => {
    const [a] = pair();
    expect(startAttack(a, a.def.special)).toBe(false);
  });

  it('суперудар тратит ярость, а не выносливость', () => {
    const [a] = pair();
    a.rage = 100;
    const stamina = a.stamina;
    expect(startAttack(a, a.def.special)).toBe(true);
    expect(a.rage).toBe(0);
    expect(a.stamina).toBe(stamina);
  });
});

describe('блок суперудара', () => {
  it('заблокированный суперудар отнимает выносливость, иначе его можно держать бесконечно', () => {
    const [a, b] = pair();
    a.rage = 100;
    b.stamina = 100;
    setGuard(b, 'high');
    startAttack(a, a.def.special);
    advanceToActive(a, b);
    expect(resolveHit(a, b)).toBe('blocked');
    expect(b.stamina).toBeLessThan(100);
  });
});

describe('блок', () => {
  it('высокий блок гасит удар в голову до chip-урона', () => {
    const [a, b] = pair();
    setGuard(b, 'high');
    startAttack(a, 'jab');
    advanceToActive(a, b);
    expect(resolveHit(a, b)).toBe('blocked');
    expect(b.hp).toBeLessThan(FIGHTERS.kosa.maxHp);
    expect(b.hp).toBeGreaterThan(FIGHTERS.kosa.maxHp - MOVES.jab.damage);
    expect(b.stance).toBe('block');
  });

  it('низкий блок не спасает от удара в голову', () => {
    const [a, b] = pair();
    setGuard(b, 'low');
    startAttack(a, 'jab');
    advanceToActive(a, b);
    expect(resolveHit(a, b)).toBe('hit');
  });

  it('высокий блок не спасает от лоу-кика', () => {
    const [, b] = pair();
    const a = createFighter(FIGHTERS.kosa, 100, 1);
    setGuard(b, 'high');
    startAttack(a, 'lowKick');
    advanceToActive(a, b);
    expect(resolveHit(a, b)).toBe('hit');
  });

  it('блок стоит выносливости и пробивается, когда её нет', () => {
    const [a, b] = pair();
    setGuard(b, 'high');
    b.stamina = 0.5;
    startAttack(a, 'cross');
    advanceToActive(a, b);
    expect(resolveHit(a, b)).toBe('hit');
    expect(b.stamina).toBe(0);
  });
});

describe('выносливость и усталость', () => {
  it('усталый боец бьёт слабее', () => {
    const [a, b] = pair();
    a.stamina = 5;
    startAttack(a, 'jab');
    advanceToActive(a, b);
    resolveHit(a, b);
    const dmg = FIGHTERS.kosa.maxHp - b.hp;
    expect(dmg).toBeCloseTo(MOVES.jab.damage * 0.7, 5);
  });

  it('выносливость восстанавливается в простое', () => {
    const [a] = pair();
    a.stamina = 50;
    tickFighter(a, 1000);
    expect(a.stamina).toBeGreaterThan(50);
  });
});

describe('раунд и матч', () => {
  it('KO сразу заканчивает раунд и даёт победу живому', () => {
    const [a, b] = pair();
    const m = createMatch();
    m.phase = 'fight';
    b.hp = 0;
    b.stance = 'down';
    const ev = updateMatch(m, 16, [a, b]);
    expect(ev).toBe('roundEnd');
    expect(m.phase).toBe('ko');
    expect(m.wins).toEqual([1, 0]);
  });

  it('по времени побеждает тот, у кого больше процент здоровья', () => {
    const [a, b] = pair();
    b.hp = 40;
    expect(judgeByHealth(a, b)).toBe(0);
    a.hp = 10;
    expect(judgeByHealth(a, b)).toBe(1);
  });

  it('при равенстве здоровья раунд — ничья', () => {
    const [a, b] = pair();
    expect(judgeByHealth(a, b)).toBe(-1);
  });

  it('матч заканчивается, когда у кого-то два раунда', () => {
    const [a, b] = pair();
    const m = createMatch();
    m.wins = [2, 0];
    m.round = 2;
    m.phase = 'ko';
    m.phaseLeft = 1;
    const ev = updateMatch(m, 5, [a, b]);
    expect(ev).toBe('matchEnd');
    expect(m.phase).toBe('matchOver');
    expect(matchWinnerOf(m)).toBe(0);
  });
});
