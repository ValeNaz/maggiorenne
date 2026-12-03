/**
 * Catalogo degli oggetti della città: ingombro in caselle e collisione (px di mondo relativi
 * all'angolo in alto a sinistra dell'ingombro). La grafica è in src/game/gfx/props.ts. Dati puri.
 */
import type { Rect } from "../logic/geometry";
import type { PropType } from "./types";

export interface PropDef {
  w: number;
  h: number;
  collide: Rect;
}

export const PROPS: Record<PropType, PropDef> = {
  tree: { w: 1, h: 1, collide: { x: 9, y: 16, w: 14, h: 12 } },
  cypress: { w: 1, h: 1, collide: { x: 9, y: 16, w: 14, h: 12 } },
  pine: { w: 1, h: 1, collide: { x: 11, y: 18, w: 10, h: 10 } },
  bench: { w: 2, h: 1, collide: { x: 2, y: 12, w: 60, h: 16 } },
  lamp: { w: 1, h: 1, collide: { x: 11, y: 20, w: 10, h: 8 } },
  fountain: { w: 3, h: 3, collide: { x: 6, y: 10, w: 84, h: 80 } },
  planter: { w: 1, h: 1, collide: { x: 2, y: 10, w: 28, h: 20 } },
  pottedTree: { w: 1, h: 1, collide: { x: 6, y: 14, w: 20, h: 16 } },
  car: { w: 2, h: 1, collide: { x: 2, y: 8, w: 60, h: 22 } },
  scooter: { w: 1, h: 1, collide: { x: 2, y: 16, w: 28, h: 12 } },
  cafeTable: { w: 1, h: 1, collide: { x: 6, y: 16, w: 20, h: 14 } },
  bin: { w: 1, h: 1, collide: { x: 9, y: 16, w: 14, h: 12 } },
  hedge: { w: 1, h: 1, collide: { x: 0, y: 6, w: 32, h: 26 } },
};
