/**
 * Collisioni AABB fatte in casa, senza Phaser.
 *
 * Perché non Arcade Physics: il mondo è fatto solo di rettangoli statici (muri, edifici, arredi,
 * personaggi fermi) e di un unico corpo mobile, il giocatore. Uno spostamento per assi separati
 * (prima X poi Y) basta a ottenere lo scivolamento lungo i muri, resta deterministico e, soprattutto,
 * è una funzione pura testabile in Node senza avviare Phaser.
 */
import { TILE } from "../config";
import type { Rect } from "./geometry";

export interface Collider {
  /** Rettangoli solidi in pixel di mondo. */
  solids: readonly Rect[];
  /** Il riquadro mobile non può uscire da qui. */
  bounds: Rect;
}

export interface MoveResult {
  x: number;
  y: number;
  blockedX: boolean;
  blockedY: boolean;
}

type Axis = "x" | "y";

const EPS = 1e-6;
/**
 * Se un movimento in una sola direzione viene fermato dallo spigolo di un ostacolo che sporge di
 * al massimo questi px, il giocatore viene spinto di lato: entrare in porte e corridoi larghi una
 * casella non richiede un allineamento al pixel.
 */
export const CORNER_TOLERANCE = 10;

function other(axis: Axis): Axis {
  return axis === "x" ? "y" : "x";
}

function size(r: Rect, axis: Axis): number {
  return axis === "x" ? r.w : r.h;
}

function withPos(r: Rect, axis: Axis, value: number): Rect {
  return axis === "x" ? { ...r, x: value } : { ...r, y: value };
}

/** Sposta `box` di `delta` lungo un asse fermandosi al primo ostacolo e ai bordi. */
function sweep(
  box: Rect,
  delta: number,
  axis: Axis,
  world: Collider,
): { pos: number; blocker: Rect | null; blocked: boolean } {
  const o = other(axis);
  const boxSize = size(box, axis);
  let pos = box[axis] + delta;
  let blocker: Rect | null = null;
  for (const solid of world.solids) {
    const overlapsOther =
      box[o] < solid[o] + size(solid, o) - EPS && box[o] + size(box, o) > solid[o] + EPS;
    if (!overlapsOther) continue;
    const start = solid[axis];
    const end = start + size(solid, axis);
    if (delta > 0 && box[axis] + boxSize <= start + EPS && pos + boxSize > start) {
      pos = start - boxSize;
      blocker = solid;
    } else if (delta < 0 && box[axis] >= end - EPS && pos < end) {
      pos = end;
      blocker = solid;
    }
  }
  let blocked = blocker !== null;
  const min = world.bounds[axis];
  const max = min + size(world.bounds, axis) - boxSize;
  if (pos < min) {
    pos = min;
    blocked = true;
  } else if (pos > max) {
    pos = max;
    blocked = true;
  }
  return { pos, blocker, blocked };
}

/** Spinta laterale quando si urta di poco lo spigolo di `blocker` (vedi CORNER_TOLERANCE). */
function cornerSlide(
  box: Rect,
  blocker: Rect,
  amount: number,
  axis: Axis,
  world: Collider,
  tolerance: number,
): Rect {
  const before = box[axis] + size(box, axis) - blocker[axis];
  const after = blocker[axis] + size(blocker, axis) - box[axis];
  let nudge = 0;
  if (before > 0 && before <= tolerance && (before <= after || after > tolerance)) {
    nudge = -Math.min(before, amount);
  } else if (after > 0 && after <= tolerance) {
    nudge = Math.min(after, amount);
  }
  if (nudge === 0) return box;
  return withPos(box, axis, sweep(box, nudge, axis, world).pos);
}

/**
 * Sposta il riquadro di (dx, dy) risolvendo le collisioni per assi separati: un movimento
 * diagonale contro un muro scivola lungo il muro. Un riquadro che parte già sovrapposto a un
 * solido non ne viene bloccato (così può sempre uscirne).
 */
export function moveBox(
  box: Rect,
  dx: number,
  dy: number,
  world: Collider,
  tolerance = CORNER_TOLERANCE,
): MoveResult {
  let current: Rect = { ...box };
  let blockedX = false;
  let blockedY = false;
  if (dx !== 0) {
    const r = sweep(current, dx, "x", world);
    current = withPos(current, "x", r.pos);
    blockedX = r.blocked;
    if (r.blocker && dy === 0) {
      current = cornerSlide(current, r.blocker, Math.abs(dx), "y", world, tolerance);
    }
  }
  if (dy !== 0) {
    const r = sweep(current, dy, "y", world);
    current = withPos(current, "y", r.pos);
    blockedY = r.blocked;
    if (r.blocker && dx === 0) {
      current = cornerSlide(current, r.blocker, Math.abs(dy), "x", world, tolerance);
    }
  }
  return { x: current.x, y: current.y, blockedX, blockedY };
}

/** Il riquadro si sovrappone a qualche solido o esce dai bordi? */
export function isBlocked(box: Rect, world: Collider): boolean {
  const b = world.bounds;
  if (box.x < b.x || box.y < b.y || box.x + box.w > b.x + b.w || box.y + box.h > b.y + b.h) {
    return true;
  }
  return world.solids.some(
    (s) => box.x < s.x + s.w && box.x + box.w > s.x && box.y < s.y + s.h && box.y + box.h > s.y,
  );
}

/**
 * Converte una griglia di caratteri in rettangoli solidi, unendo le caselle solide consecutive
 * di ogni riga (meno rettangoli da controllare a ogni passo).
 */
export function gridSolids(
  rows: readonly string[],
  isSolid: (ch: string) => boolean,
  tile = TILE,
): Rect[] {
  const rects: Rect[] = [];
  rows.forEach((row, y) => {
    let start = -1;
    for (let x = 0; x <= row.length; x++) {
      const solid = x < row.length && isSolid(row.charAt(x));
      if (solid && start < 0) start = x;
      if (!solid && start >= 0) {
        rects.push({ x: start * tile, y: y * tile, w: (x - start) * tile, h: tile });
        start = -1;
      }
    }
  });
  return rects;
}
