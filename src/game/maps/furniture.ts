/**
 * Catalogo degli arredi degli interni: ingombro in caselle e collisione. La grafica di ogni tipo è
 * in src/game/gfx/furniture.ts. Dati puri.
 */
import type { Rect } from "../logic/geometry";
import type { FurnitureType } from "./types";

export interface FurnitureDef {
  /** Ingombro in caselle; per gli arredi `variable` la larghezza viene da `Furniture.w`. */
  w: number;
  h: number;
  variable?: boolean;
  /** Appeso alla parete di fondo: va su caselle "W" e non ha collisione. */
  wall?: boolean;
  /** Steso sul pavimento (tappeti): disegnato sotto a tutto e attraversabile. */
  floor?: boolean;
  /**
   * Collisione in px di mondo relativa all'angolo in alto a sinistra dell'ingombro; "full" = tutto
   * l'ingombro, null = attraversabile. Con `w` omesso la collisione copre tutta la larghezza meno
   * `x` per lato.
   */
  collide: "full" | { x: number; y: number; w?: number; h: number } | null;
  /** Pixel della grafica di cui lo sprite sporge sopra l'ingombro (per l'indicatore e il tocco). */
  top: number;
}

export const FURNITURE: Record<FurnitureType, FurnitureDef> = {
  counter: { w: 1, h: 1, variable: true, collide: "full", top: 6 },
  glassCounter: { w: 1, h: 1, variable: true, collide: "full", top: 20 },
  shopCounter: { w: 1, h: 1, variable: true, collide: "full", top: 10 },
  desk: { w: 2, h: 1, collide: { x: 0, y: 4, h: 28 }, top: 4 },
  deskComputer: { w: 2, h: 1, collide: { x: 0, y: 4, h: 28 }, top: 12 },
  officeChair: { w: 1, h: 1, collide: { x: 7, y: 12, h: 16 }, top: 6 },
  waitingChairs: { w: 1, h: 1, variable: true, collide: { x: 0, y: 8, h: 22 }, top: 6 },
  rope: { w: 1, h: 1, variable: true, collide: { x: 0, y: 18, h: 8 }, top: 4 },
  ticketMachine: { w: 1, h: 1, collide: { x: 6, y: 12, h: 18 }, top: 10 },
  cabinet: { w: 1, h: 1, collide: { x: 2, y: 4, h: 28 }, top: 10 },
  bookcase: { w: 2, h: 1, collide: { x: 0, y: 2, h: 30 }, top: 16 },
  plant: { w: 1, h: 1, collide: { x: 8, y: 16, h: 14 }, top: 10 },
  cooler: { w: 1, h: 1, collide: { x: 8, y: 12, h: 18 }, top: 12 },
  flags: { w: 1, h: 1, collide: { x: 4, y: 20, h: 10 }, top: 22 },
  bed: { w: 2, h: 2, collide: { x: 0, y: 4, h: 58 }, top: 4 },
  table: { w: 2, h: 1, collide: { x: 2, y: 4, h: 26 }, top: 6 },
  sofa: { w: 3, h: 1, collide: { x: 0, y: 2, h: 30 }, top: 4 },
  tv: { w: 2, h: 1, collide: { x: 0, y: 6, h: 26 }, top: 10 },
  rug: { w: 1, h: 1, variable: true, floor: true, collide: null, top: 0 },
  kitchen: { w: 3, h: 1, collide: "full", top: 12 },
  fridge: { w: 1, h: 1, collide: "full", top: 12 },
  photoBooth: { w: 2, h: 2, collide: { x: 0, y: 8, h: 56 }, top: 14 },
  tobaccoShelf: { w: 1, h: 1, variable: true, collide: "full", top: 14 },
  magazineRack: { w: 1, h: 1, collide: { x: 3, y: 10, h: 20 }, top: 6 },
  boxes: { w: 1, h: 1, collide: { x: 2, y: 8, h: 24 }, top: 4 },
  printer: { w: 1, h: 1, collide: { x: 2, y: 8, h: 22 }, top: 4 },
  coatRack: { w: 1, h: 1, collide: { x: 10, y: 20, h: 10 }, top: 16 },
  window: { w: 2, h: 1, wall: true, collide: null, top: 0 },
  noticeBoard: { w: 2, h: 1, wall: true, collide: null, top: 0 },
  clock: { w: 1, h: 1, wall: true, collide: null, top: 0 },
  poster: { w: 1, h: 1, wall: true, collide: null, top: 0 },
  queueDisplay: { w: 1, h: 1, wall: true, collide: null, top: 0 },
  whiteboard: { w: 2, h: 1, wall: true, collide: null, top: 0 },
  portrait: { w: 1, h: 1, wall: true, collide: null, top: 0 },
};

/** Ingombro in caselle di un arredo piazzato. */
export function furnitureSize(type: FurnitureType, w?: number): { w: number; h: number } {
  const def = FURNITURE[type];
  return { w: def.variable ? Math.max(1, w ?? def.w) : def.w, h: def.h };
}

/** Rettangolo di collisione (px di mondo) di un arredo con ingombro in `origin` (px), o null. */
export function furnitureCollision(
  type: FurnitureType,
  origin: { x: number; y: number },
  size: { w: number; h: number },
  tile: number,
): Rect | null {
  const def = FURNITURE[type];
  if (def.collide === null) return null;
  const fullW = size.w * tile;
  if (def.collide === "full") return { x: origin.x, y: origin.y, w: fullW, h: size.h * tile };
  const c = def.collide;
  return { x: origin.x + c.x, y: origin.y + c.y, w: c.w ?? fullW - c.x * 2, h: c.h };
}
