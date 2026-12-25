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
import { PALETTES, POSES, SPRITE_H, SPRITE_W, renderPose } from '../render/sprites';
import type { Pose } from '../render/sprites';
import type { Fighter, Guard, HitResult } from '../combat/types';

const SKY = 0x1b1433;
const FLOOR = 0x3a2d24;
const ROPE = 0xd8d8e0;
const POST = 0x8a8a96;

const ATTACK_KEYS: Array<[string, string]> = [
  ['J', 'jab'],
  ['K', 'cross'],
  ['L', 'hook'],
  ['SEMICOLON', 'lowKick'],
];

/** Спрайт 28x40 рисуется в два раза крупнее: бойцы занимают заметную часть ринга. */
const SPRITE_SCALE = 2;

const START_X: [number, number] = [100, 220];
const START_FACING: [1 | -1, 1 | -1] = [1, -1];

interface Spark {
  x: number;
  y: number;
  life: number;
  color: number;
}

function createFighters(): [Fighter, Fighter] {
  return [
    createFighter(FIGHTERS.molot, START_X[0], START_FACING[0]),
    createFighter(FIGHTERS.kosa, START_X[1], START_FACING[1]),
  ];
}

/** Поза спрайта по состоянию бойца. */
function poseFor(f: Fighter): Pose {
  if (f.stance === 'attack' && f.move) return f.move.zone === 'legs' ? 'kick' : 'punch';
  if (f.stance === 'block') return f.guard === 'low' ? 'guardLow' : 'guardHigh';
  if (f.stance === 'hit' || f.stance === 'down') return 'hit';
  return 'idle';
}

function hex(c: number): string {
  return '#' + c.toString(16).padStart(6, '0');
}

export class FightScene extends Phaser.Scene {
  private difficulty: Difficulty = 'medium';
  private fighters: [Fighter, Fighter] = createFighters();
  private match: Match = createMatch();
  private brain: BotBrain = createBrain(this.difficulty);
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private fightGfx!: Phaser.GameObjects.Graphics;
  private hudGfx!: Phaser.GameObjects.Graphics;
  private sprites: Phaser.GameObjects.Image[] = [];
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
    this.buildSprites();

    this.fightGfx = this.add.graphics().setDepth(10);
    this.hudGfx = this.add.graphics().setDepth(20);
    this.sprites = this.fighters.map((f) =>
      this.add.image(f.x, GROUND_Y, `${f.def.id}-idle`).setOrigin(0.5, 1).setScale(SPRITE_SCALE),
    );

    this.timerText = this.add
      .text(VIEW_W / 2, 3, '', { fontFamily: 'monospace', fontSize: '10px', color: '#ffffff' })
      .setOrigin(0.5, 0)
      .setDepth(30);
    this.banner = this.add
      .text(VIEW_W / 2, 64, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#ffd166',
        stroke: '#000000',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(30);

    this.newMatch();
  }

  /** Рисует все позы обоих бойцов один раз в текстуры. */
  private buildSprites(): void {
    for (const f of this.fighters) {
      const pal = PALETTES[f.def.id];
      for (const pose of POSES) {
        const key = `${f.def.id}-${pose}`;
        if (this.textures.exists(key)) continue;
        const tex = this.textures.createCanvas(key, SPRITE_W, SPRITE_H);
        if (!tex) continue;
        const ctx = tex.getContext();
        const px = renderPose(pose, pal);
        for (let y = 0; y < SPRITE_H; y++) {
          for (let x = 0; x < SPRITE_W; x++) {
            const c = px[y * SPRITE_W + x];
            if (c === null) continue;
            ctx.fillStyle = hex(c);
            ctx.fillRect(x, y, 1, 1);
          }
        }
        tex.refresh();
      }
    }
  }

  private newMatch(): void {
    this.match = createMatch();
    this.sparks = [];
    this.resetFighters();
  }

  private resetFighters(): void {
    this.fighters = createFighters();
    this.brain = createBrain(this.difficulty);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50);
    const fighting = this.match.phase === 'fight';

    if (fighting) {
      this.handlePlayer(this.fighters[0]);
      this.applyBot(this.fighters[1], this.fighters[0], dt);
    } else {
      // Вне боя никто не ходит: раунд закончился на ходу — останавливаемся.
      for (const f of this.fighters) setWalk(f, 0);
    }

    const [p, b] = this.fighters;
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

    if (Phaser.Input.Keyboard.JustDown(k.U)) startAttack(p, p.def.special);

    for (const [key, moveId] of ATTACK_KEYS) {
      const keyObj = k[key];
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

    this.placeSprite(0, this.fighters[0], this.flashLeft[0] > 0);
    this.placeSprite(1, this.fighters[1], this.flashLeft[1] > 0);

    for (const s of this.sparks) {
      g.fillStyle(s.color).fillRect(Math.round(s.x), Math.round(s.y), 2, 2);
    }

    this.drawHud();
  }

  private placeSprite(index: number, f: Fighter, flash: boolean): void {
    const img = this.sprites[index];
    img.setTexture(`${f.def.id}-${poseFor(f)}`);
    img.setFlipX(f.facing < 0);

    if (f.stance === 'down') {
      img.setOrigin(0.5, 0.5);
      img.setRotation((-f.facing * Math.PI) / 2);
      img.setPosition(Math.round(f.x), GROUND_Y - 6 * SPRITE_SCALE);
    } else {
      img.setOrigin(0.5, 1);
      img.setRotation(0);
      img.setScale(SPRITE_SCALE);
      img.setPosition(Math.round(f.x), GROUND_Y);
    }

    if (flash) img.setTintFill(0xffffff);
    else img.clearTint();
  }

  private drawHud(): void {
    const g = this.hudGfx;
    g.clear();
    const [p, b] = this.fighters;
    const barW = 130;

    const bar = (
      x0: number,
      hp: number,
      maxHp: number,
      stamina: number,
      maxStamina: number,
      rage: number,
      color: number,
    ) => {
      g.fillStyle(0x000000).fillRect(x0 - 1, 5, barW + 2, 9);
      g.fillStyle(0x552222).fillRect(x0, 6, barW, 7);
      g.fillStyle(color).fillRect(x0, 6, Math.round(barW * Math.max(0, hp / maxHp)), 7);
      g.fillStyle(0x000000).fillRect(x0, 14, barW, 2);
      g.fillStyle(0x66ccff).fillRect(x0, 14, Math.round(barW * Math.max(0, stamina / maxStamina)), 2);
      g.fillStyle(0x000000).fillRect(x0, 17, barW, 2);
      g.fillStyle(rage >= 100 ? 0xffffff : 0xb36bff).fillRect(x0, 17, Math.round(barW * Math.min(1, rage / 100)), 2);
    };

    bar(8, p.hp, p.def.maxHp, p.stamina, p.def.maxStamina, p.rage, 0x6ec36e);
    bar(VIEW_W - 8 - barW, b.hp, b.def.maxHp, b.stamina, b.def.maxStamina, b.rage, 0xe05555);
  }
}
