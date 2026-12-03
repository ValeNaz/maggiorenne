/** Zoom e limiti della camera. Funzioni pure, senza Phaser. */
import { ART_SCALE, TARGET_VISIBLE_TILES, TILE } from "../config";
import type { Rect } from "./geometry";

/** Passo dello zoom: con ART_SCALE = 2, multipli di 0,5 danno pixel art interi a schermo. */
export const ZOOM_STEP = 1 / ART_SCALE;
const MIN_ZOOM = 1;
const MAX_ZOOM = 8;

/**
 * Zoom della camera per una vista di `width`×`height` px (CSS): circa TARGET_VISIBLE_TILES
 * caselle sul lato corto, arrotondato a multipli di ZOOM_STEP così ogni pixel della grafica
 * occupa un numero intero di pixel dello schermo.
 */
export function chooseZoom(width: number, height: number, tiles = TARGET_VISIBLE_TILES): number {
  const short = Math.min(width, height);
  if (!(short > 0)) return MIN_ZOOM;
  const ideal = short / (TILE * tiles);
  const stepped = Math.round(ideal / ZOOM_STEP) * ZOOM_STEP;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, stepped));
}

/**
 * Limiti della camera per un mondo `world`: se il mondo è più piccolo della vista lungo un asse,
 * i limiti vengono allargati in modo simmetrico così la stanza resta centrata sullo schermo.
 */
export function cameraBounds(
  world: Rect,
  viewWidth: number,
  viewHeight: number,
  zoom: number,
): Rect {
  const visibleW = viewWidth / zoom;
  const visibleH = viewHeight / zoom;
  const out = { ...world };
  if (world.w < visibleW) {
    out.x = world.x + world.w / 2 - visibleW / 2;
    out.w = visibleW;
  }
  if (world.h < visibleH) {
    out.y = world.y + world.h / 2 - visibleH / 2;
    out.h = visibleH;
  }
  return out;
}
