import { MAX_ROUNDS, ROUNDS_TO_WIN, ROUND_TIME_MS } from '../config';
import { isAlive } from './fighter';
import type { Fighter } from './types';

export type Phase = 'intro' | 'fight' | 'ko' | 'matchOver';
/** -1 = ничья, 0 = первый боец, 1 = второй боец */
export type Side = -1 | 0 | 1;

export interface Match {
  round: number;
  phase: Phase;
  timeLeft: number;
  phaseLeft: number;
  wins: [number, number];
  matchWinner: Side | null;
  lastRoundWinner: Side | null;
}

export type MatchEvent = 'roundStart' | 'roundEnd' | 'matchEnd' | null;

const INTRO_MS = 1500;
const KO_MS = 2000;

export function createMatch(): Match {
  return {
    round: 1,
    phase: 'intro',
    timeLeft: ROUND_TIME_MS,
    phaseLeft: INTRO_MS,
    wins: [0, 0],
    matchWinner: null,
    lastRoundWinner: null,
  };
}

/** Судейство по очкам: у кого больше процент здоровья в конце раунда. */
export function judgeByHealth(a: Fighter, b: Fighter): Side {
  const pa = a.hp / a.def.maxHp;
  const pb = b.hp / b.def.maxHp;
  if (pa > pb) return 0;
  if (pb > pa) return 1;
  return -1;
}

/** Продвигает матч на dt мс. Возвращает событие, если нужно сбросить бойцов или закончить матч. */
export function updateMatch(m: Match, dt: number, fighters: [Fighter, Fighter]): MatchEvent {
  switch (m.phase) {
    case 'intro': {
      m.phaseLeft -= dt;
      if (m.phaseLeft <= 0) m.phase = 'fight';
      return null;
    }

    case 'fight': {
      m.timeLeft -= dt;
      const [a, b] = fighters;
      const koSide = !isAlive(a) || !isAlive(b);
      if (koSide || m.timeLeft <= 0) {
        const winner: Side = koSide
          ? isAlive(a) ? 0 : isAlive(b) ? 1 : -1
          : judgeByHealth(a, b);
        return endRound(m, winner);
      }
      return null;
    }

    case 'ko': {
      m.phaseLeft -= dt;
      if (m.phaseLeft > 0) return null;
      const over = isMatchOver(m);
      if (over) {
        m.phase = 'matchOver';
        m.matchWinner = matchWinnerOf(m);
        return 'matchEnd';
      }
      m.round += 1;
      startRound(m);
      return 'roundStart';
    }

    case 'matchOver':
      return null;
  }
}

function endRound(m: Match, winner: Side): MatchEvent {
  m.lastRoundWinner = winner;
  if (winner === 0) m.wins[0] += 1;
  if (winner === 1) m.wins[1] += 1;
  m.phase = 'ko';
  m.phaseLeft = KO_MS;
  return 'roundEnd';
}

export function startRound(m: Match): void {
  m.phase = 'intro';
  m.timeLeft = ROUND_TIME_MS;
  m.phaseLeft = INTRO_MS;
}

export function isMatchOver(m: Match): boolean {
  return m.wins[0] >= ROUNDS_TO_WIN || m.wins[1] >= ROUNDS_TO_WIN || m.round >= MAX_ROUNDS;
}

export function matchWinnerOf(m: Match): Side {
  if (m.wins[0] > m.wins[1]) return 0;
  if (m.wins[1] > m.wins[0]) return 1;
  return -1;
}
