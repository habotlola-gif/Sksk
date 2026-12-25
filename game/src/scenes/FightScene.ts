import Phaser from 'phaser';
import { ARENA_LEFT, ARENA_RIGHT, GROUND_Y, VIEW_H, VIEW_W } from '../config';
import { FIGHTERS } from '../data/fighters';
import {
  createFighter,
  faceTowards,
  isAlive,
  resolveHit,
  setGuard,
  setWalk,
  startAttack,
  tickFighter,
} from '../combat/fighter';
import { createMatch, matchWinnerOf, updateMatch } from '../combat/match';
import type { Match } from '../combat/match';
import { createBrain, thinkBot } from '../ai/bot';
import type { BotBrain, Difficulty } from '../ai/bot';
import type { Fighter, Guard, HitResult } from '../combat/types';

const SKY = 0x1b1433;
const FLOOR = 0x3a2d24;
const ROPE = 0xd8d8e0;
const POST = 0x8a8a96;
const SKIN = 0xf2c7a0;
const DARK = 0x161616;
const WHITE = 0xffffff;

const ATTACK_KEYS: Array<[string, string]> = [
  ['J', 'jab'],
  ['K', 'cross'],
  ['L', 'hook'],
  ['SEMICOLON', 'lowKick'],
];

interface Spark {
  x: number;
  y: number;
  life: number;
  color: number;
}

export class FightScene extends Phaser.Scene {
  private fighters: [Fighter, Fighter] = [
    createFighter(FIGHTERS.molot, 100, 1),
    createFighter(FIGHTERS.kosa, 220, -1),
  ];
  private match: Match = createMatch();
  private difficulty: Difficulty = 'medium';
  private brain: BotBrain = createBrain(this.difficulty);
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private fightGfx!: Phaser.GameObjects.Graphics;
  private hudGfx!: Phaser.GameObjects.Graphics;
  private timerText!: Phaser.GameObjects.Text;
  private banner!: Phaser.GameObjects.Text;
  private flashLeft: [number, number] = [0, 0];
  private sparks: Spark[] = [];

  constructor() {
    super('fight');
  }

  create(): void {
    this.keys = this.input.keyboard!.addKeys('A,D,W,S,J,K,L,SEMICOLON,U,R') as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;

    this.drawArena();
    this.fightGfx = this.add.graphics();
    this.hudGfx = this.add.graphics();

    this.timerText = this.add
      .text(VIEW_W / 2, 3, '', { fontFamily: 'monospace', fontSize: '10px', color: '#ffffff' })
      .setOrigin(0.5, 0);
    this.banner = this.add
      .text(VIEW_W / 2, 64, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#ffd166',
        stroke: '#000000',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5);

    this.newMatch();
  }

  private newMatch(): void {
    this.match = createMatch();
    this.sparks = [];
    this.resetFighters();
  }

  private resetFighters(): void {
    this.fighters = [createFighter(FIGHTERS.molot, 100, 1), createFighter(FIGHTERS.kosa, 220, -1)];
    this.brain = createBrain(this.difficulty);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50);
    const [p, b] = this.fighters;
    const fighting = this.match.phase === 'fight';

    if (fighting) {
      this.handlePlayer(p);
      this.applyBot(b, p, dt);
    }

    tickFighter(p, dt);
    tickFighter(b, dt);
    faceTowards(p, b);
    faceTowards(b, p);

    if (fighting) {
      this.applyHit(0, resolveHit(p, b), b);
      this.applyHit(1, resolveHit(b, p), p);
    }

    for (const f of this.fighters) {
      if (!isAlive(f)) f.stance = 'down';
    }

    const event = updateMatch(this.match, dt, this.fighters);
    if (event === 'roundStart') this.resetFighters();

    this.flashLeft = [Math.max(0, this.flashLeft[0] - dt), Math.max(0, this.flashLeft[1] - dt)];
    this.sparks = this.sparks
      .map((s) => ({ ...s, life: s.life - dt }))
      .filter((s) => s.life > 0);

    if (this.keys.R && Phaser.Input.Keyboard.JustDown(this.keys.R) && this.match.phase === 'matchOver') {
      this.newMatch();
    }

    this.updateBanner();
    this.render();
  }

  private handlePlayer(p: Fighter): void {
    const k = this.keys;
    const forward = p.facing;

    let dir: -1 | 0 | 1 = 0;
    if (k.D.isDown && !k.A.isDown) dir = forward;
    else if (k.A.isDown && !k.D.isDown) dir = (-forward) as -1 | 1;

    const guard: Guard = k.W.isDown ? 'high' : k.S.isDown ? 'low' : 'none';
    if (guard !== 'none') {
      setGuard(p, guard);
    } else {
      if (p.stance === 'block') setGuard(p, 'none');
      setWalk(p, dir);
    }

    const u = this.keys.U;
    if (u && Phaser.Input.Keyboard.JustDown(u)) startAttack(p, p.def.special);

    for (const [key, moveId] of ATTACK_KEYS) {
      const keyObj = this.keys[key];
      if (keyObj && Phaser.Input.Keyboard.JustDown(keyObj) && p.def.moves.includes(moveId)) {
        startAttack(p, moveId);
      }
    }
  }

  private applyBot(b: Fighter, p: Fighter, dt: number): void {
    const intent = thinkBot(this.brain, b, p, dt, Math.random);
    if (intent.guard !== 'none') {
      setGuard(b, intent.guard);
    } else {
      if (b.stance === 'block') setGuard(b, 'none');
      setWalk(b, intent.walkDir);
    }
    if (intent.attack) startAttack(b, intent.attack);
  }

  private applyHit(attackerIndex: 0 | 1, result: HitResult, defender: Fighter): void {
    if (result === 'miss') return;
    const defenderIndex = attackerIndex === 0 ? 1 : 0;
    const x = (defender.x + this.fighters[attackerIndex].x) / 2;

    if (result === 'blocked') {
      this.spawnSparks(x, GROUND_Y - 30, 0x9fd8ff, 4);
      return;
    }
    this.flashLeft[defenderIndex] = 110;
    this.spawnSparks(x, GROUND_Y - 30, 0xffd166, 8);
    this.cameras.main.shake(90, 0.006);
  }

  private spawnSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.sparks.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 12,
        life: 180 + Math.random() * 120,
        color,
      });
    }
  }

  private updateBanner(): void {
    const m = this.match;
    const [p, b] = this.fighters;
    let text = '';
    switch (m.phase) {
      case 'intro':
        text = `РАУНД ${m.round}`;
        break;
      case 'ko':
        text = !isAlive(p) || !isAlive(b) ? 'КО!' : 'ВРЕМЯ!';
        break;
      case 'matchOver': {
        const w = matchWinnerOf(m);
        const name = w === 0 ? p.def.name : w === 1 ? b.def.name : '';
        text = (w === -1 ? 'НИЧЬЯ' : `ПОБЕДИЛ: ${name}`) + '\nR — реванш';
        break;
      }
      default:
        text = '';
    }
    this.banner.setText(text);

    const secs = Math.max(0, Math.ceil(m.timeLeft / 1000));
    this.timerText.setText(m.phase === 'fight' ? String(secs) : '');
  }

  // ─── отрисовка ──────────────────────────────────────────────────────────

  private drawArena(): void {
    const g = this.add.graphics();
    g.fillStyle(SKY).fillRect(0, 0, VIEW_W, GROUND_Y);
    g.fillStyle(FLOOR).fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
    g.fillStyle(POST).fillRect(ARENA_LEFT - 8, 30, 3, GROUND_Y - 30);
    g.fillStyle(POST).fillRect(ARENA_RIGHT + 6, 30, 3, GROUND_Y - 30);
    g.fillStyle(ROPE);
    for (const y of [40, 56, 72]) {
      g.fillRect(ARENA_LEFT - 8, y, ARENA_RIGHT - ARENA_LEFT + 17, 1);
    }
  }

  private render(): void {
    const g = this.fightGfx;
    g.clear();

    const [p, b] = this.fighters;
    this.drawFighter(p, this.flashLeft[0] > 0);
    this.drawFighter(b, this.flashLeft[1] > 0);

    for (const s of this.sparks) {
      g.fillStyle(s.color).fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
    }

    this.drawHud();
  }

  private drawFighter(f: Fighter, flash: boolean): void {
    const g = this.fightGfx;
    const x = Math.round(f.x);
    const top = GROUND_Y;
    const fx = f.facing;
    const color = flash ? WHITE : f.def.color;

    const rect = (x0: number, y0: number, w: number, h: number, c: number) => {
      g.fillStyle(c).fillRect(Math.round(x0), Math.round(y0), w, h);
    };
    const seg = (xa: number, xb: number, y: number, h: number, c: number) => {
      rect(Math.min(xa, xb), y, Math.abs(xb - xa), h, c);
    };

    if (f.stance === 'down') {
      rect(x - 18, top - 6, 36, 6, color);
      rect(x + fx * 16 - 4, top - 10, 8, 8, SKIN);
      return;
    }

    // Ноги и торс
    rect(x - 5, top - 16, 4, 16, DARK);
    rect(x + 1, top - 16, 4, 16, DARK);
    rect(x - 5, top - 34, 10, 18, color);
    rect(x - 4, top - 44, 8, 9, SKIN);

    // Задняя рука
    seg(x - fx * 3, x - fx * 7, top - 30, 4, SKIN);

    // Передняя рука: по умолчанию, блок или удар
    const frontStart = x + fx * 3;
    if (f.stance === 'block') {
      const y = f.guard === 'low' ? top - 24 : top - 40;
      seg(frontStart, x + fx * 12, y, 4, SKIN);
      seg(x - fx * 2, x + fx * 4, y - 4, 4, SKIN);
      return;
    }

    const move = f.move;
    if (f.stance === 'attack' && move) {
      const t = f.moveElapsed;
      const active = t >= move.startup && t <= move.startup + move.active;
      const ext = active ? move.range : Math.max(10, move.range * 0.4);

      if (move.zone === 'legs') {
        seg(x + fx * 2, x + fx * ext, top - 6, 5, DARK);
      } else {
        const y = move.zone === 'head' ? top - 40 : top - 26;
        seg(frontStart, x + fx * ext, y, 4, SKIN);
      }
      return;
    }

    seg(frontStart, x + fx * 9, top - 30, 4, SKIN);
  }

  private drawHud(): void {
    const g = this.hudGfx;
    g.clear();
    const [p, b] = this.fighters;
    const barW = 130;

    const bar = (x0: number, hp: number, max: number, stamina: number, staminaMax: number, rage: number, color: number) => {
      g.fillStyle(0x000000).fillRect(x0 - 1, 5, barW + 2, 9);
      g.fillStyle(0x552222).fillRect(x0, 6, barW, 7);
      g.fillStyle(color).fillRect(x0, 6, Math.round(barW * Math.max(0, hp / max)), 7);
      g.fillStyle(0x000000).fillRect(x0, 14, barW, 2);
      g.fillStyle(0x66ccff).fillRect(x0, 14, Math.round(barW * Math.max(0, stamina / staminaMax)), 2);
      g.fillStyle(0x000000).fillRect(x0, 17, barW, 2);
      g.fillStyle(rage >= 100 ? 0xffffff : 0xb36bff).fillRect(x0, 17, Math.round(barW * Math.min(1, rage / 100)), 2);
    };

    bar(8, p.hp, p.def.maxHp, p.stamina, p.def.maxStamina, p.rage, 0x6ec36e);
    bar(VIEW_W - 8 - barW, b.hp, b.def.maxHp, b.stamina, b.def.maxStamina, b.rage, 0xe05555);
  }
}
