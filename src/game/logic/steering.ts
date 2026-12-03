/**
 * Movimento del giocatore: tastiera a 8 direzioni e "tocca per muoverti" in linea retta.
 * Funzioni pure, senza Phaser.
 */
import { BLOCKED_STOP_MS } from "../config";
import { distance, type Point } from "./geometry";

export type Facing = "down" | "up" | "left" | "right";

export interface Velocity {
  vx: number;
  vy: number;
}

export interface DirectionInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
}

/** Entro questa distanza (px) dalla meta il movimento al tocco è concluso. */
export const ARRIVE_DISTANCE = 3;
/** Sotto questa frazione dello spostamento richiesto il giocatore è considerato bloccato. */
const STUCK_RATIO = 0.25;

/** Velocità da tastiera: 8 direzioni, modulo costante anche in diagonale. */
export function keyboardVelocity(input: DirectionInput, speed: number): Velocity {
  const x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const y = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (x === 0 && y === 0) return { vx: 0, vy: 0 };
  const scale = speed / Math.hypot(x, y);
  return { vx: x * scale, vy: y * scale };
}

export function isMoving(v: Velocity): boolean {
  return v.vx !== 0 || v.vy !== 0;
}

/**
 * Direzione dello sprite per una velocità. In diagonale si mantiene la direzione attuale se è una
 * delle due componenti (niente sfarfallio), altrimenti prevale quella verticale.
 */
export function facingFor(v: Velocity, current: Facing): Facing {
  const ax = Math.abs(v.vx);
  const ay = Math.abs(v.vy);
  if (ax === 0 && ay === 0) return current;
  const horizontal: Facing = v.vx > 0 ? "right" : "left";
  const vertical: Facing = v.vy > 0 ? "down" : "up";
  if (ax > 0 && ay > 0 && Math.abs(ax - ay) < 1e-6) {
    if (current === horizontal || current === vertical) return current;
    return vertical;
  }
  return ax > ay ? horizontal : vertical;
}

/** Movimento in corso verso un punto toccato. */
export interface TapMove {
  goal: Point;
  /** Bersaglio con cui interagire appena raggiunto, o null per un semplice spostamento. */
  targetId: string | null;
  /** Millisecondi consecutivi passati (quasi) fermi. */
  blockedMs: number;
}

export type TapStatus = "moving" | "arrived" | "blocked";

export function startTapMove(goal: Point, targetId: string | null = null): TapMove {
  return { goal: { ...goal }, targetId, blockedMs: 0 };
}

/** Velocità in linea retta verso la meta, rallentando per non superarla in questo passo. */
export function tapVelocity(from: Point, goal: Point, speed: number, dtMs: number): Velocity {
  const dx = goal.x - from.x;
  const dy = goal.y - from.y;
  const dist = Math.hypot(dx, dy);
  if (dist <= ARRIVE_DISTANCE || dtMs <= 0) return { vx: 0, vy: 0 };
  const v = Math.min(speed, dist / (dtMs / 1000));
  return { vx: (dx / dist) * v, vy: (dy / dist) * v };
}

/**
 * Aggiorna il movimento al tocco dopo un passo: `moved` è lo spostamento reale, `expected` quello
 * richiesto. Arrivo: entro ARRIVE_DISTANCE dalla meta. Blocco: fermo per più di `stopAfterMs`.
 */
export function updateTapMove(
  move: TapMove,
  feet: Point,
  moved: number,
  expected: number,
  dtMs: number,
  stopAfterMs = BLOCKED_STOP_MS,
): { move: TapMove; status: TapStatus } {
  if (distance(feet, move.goal) <= ARRIVE_DISTANCE) return { move, status: "arrived" };
  const stuck = expected > 0 && moved < expected * STUCK_RATIO;
  const blockedMs = stuck ? move.blockedMs + dtMs : 0;
  const next = { ...move, blockedMs };
  return { move: next, status: blockedMs > stopAfterMs ? "blocked" : "moving" };
}
