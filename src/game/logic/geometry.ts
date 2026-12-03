/** Geometria minima del mondo (pixel di mondo). Funzioni pure, senza Phaser. */
import { TILE } from "../config";

export interface Point {
  x: number;
  y: number;
}

/** Rettangolo allineato agli assi: (x, y) è l'angolo in alto a sinistra. */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Sovrapposizione stretta: rettangoli che si toccano solo sul bordo non si sovrappongono. */
export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function rectContains(r: Rect, p: Point): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

/** Distanza da un punto al rettangolo (0 se il punto è dentro). */
export function distancePointRect(p: Point, r: Rect): number {
  const dx = Math.max(r.x - p.x, 0, p.x - (r.x + r.w));
  const dy = Math.max(r.y - p.y, 0, p.y - (r.y + r.h));
  return Math.hypot(dx, dy);
}

/** Il più piccolo rettangolo che contiene entrambi. */
export function unionRect(a: Rect, b: Rect): Rect {
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    w: Math.max(a.x + a.w, b.x + b.w) - x,
    h: Math.max(a.y + a.h, b.y + b.h) - y,
  };
}

export function expandRect(r: Rect, by: number): Rect {
  return { x: r.x - by, y: r.y - by, w: r.w + by * 2, h: r.h + by * 2 };
}

/** Rettangolo in pixel di mondo di un blocco di caselle. */
export function tileRect(tx: number, ty: number, tw = 1, th = 1): Rect {
  return { x: tx * TILE, y: ty * TILE, w: tw * TILE, h: th * TILE };
}

/** Centro in pixel di mondo di una casella. */
export function tileCenter(tx: number, ty: number): Point {
  return { x: (tx + 0.5) * TILE, y: (ty + 0.5) * TILE };
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
