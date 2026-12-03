/**
 * Dai dati delle mappe alla geometria del mondo (px di mondo): solidi, bersagli di interazione,
 * punti di comparsa. Funzioni pure, usate dalle scene, dalla validazione e dai test.
 */
import { ART_SCALE, PLAYER_BOX, TILE } from "../config";
import { gridSolids } from "../logic/collision";
import { expandRect, type Point, type Rect, tileRect, unionRect } from "../logic/geometry";
import type { WorldTarget } from "../logic/targets";
import { FURNITURE, furnitureCollision, furnitureSize } from "./furniture";
import { PROPS } from "./props";
import type { CityBuilding, CityMap, InteractablePlacement, InteriorMap, TilePoint } from "./types";

/** Sprite dei personaggi: 16×24 pixel della grafica. */
export const CHARACTER_ART = { w: 16, h: 24 } as const;
const CHARACTER_PX = { w: CHARACTER_ART.w * ART_SCALE, h: CHARACTER_ART.h * ART_SCALE };
/** I piedi stanno qualche px sopra il bordo inferiore della casella. */
const FEET_IN_TILE = 22;
/** Margine dell'area sensibile al tocco attorno alle porte. */
const DOOR_HIT_MARGIN = 8;

/** Punto dei piedi del giocatore quando sta al centro della casella. */
export function feetOnTile(tile: TilePoint): Point {
  return { x: (tile.x + 0.5) * TILE, y: tile.y * TILE + FEET_IN_TILE };
}

/** Riquadro di collisione del giocatore dati i piedi. */
export function playerBox(feet: Point): Rect {
  return {
    x: feet.x - PLAYER_BOX.w / 2,
    y: feet.y - PLAYER_BOX.h,
    w: PLAYER_BOX.w,
    h: PLAYER_BOX.h,
  };
}

/** Piedi dati il riquadro di collisione. */
export function feetOfBox(box: Rect): Point {
  return { x: box.x + box.w / 2, y: box.y + box.h };
}

/* -------------------------------------------------------------------------------------------- */
/* Città                                                                                        */
/* -------------------------------------------------------------------------------------------- */

export function buildingRect(b: CityBuilding): Rect {
  return tileRect(b.x, b.y, b.w, b.h);
}

/** Casella della porta (ultima riga dell'edificio). */
export function doorTile(b: CityBuilding): TilePoint {
  return { x: b.x + b.door, y: b.y + b.h - 1 };
}

/** Casella davanti alla porta, da cui si entra e su cui si ricompare uscendo. */
export function doorReach(b: CityBuilding): TilePoint {
  return { x: b.x + b.door, y: b.y + b.h };
}

export function cityBounds(city: CityMap): Rect {
  return tileRect(0, 0, city.width, city.height);
}

export function propRect(prop: { type: keyof typeof PROPS; x: number; y: number }): Rect {
  const def = PROPS[prop.type];
  return tileRect(prop.x, prop.y, def.w, def.h);
}

export function citySolids(city: CityMap): Rect[] {
  const solids = city.buildings.map(buildingRect);
  for (const prop of city.props) {
    const c = PROPS[prop.type].collide;
    solids.push({ x: prop.x * TILE + c.x, y: prop.y * TILE + c.y, w: c.w, h: c.h });
  }
  return solids;
}

/** Bersagli della città: una porta per ogni edificio con `placeId`. */
export function cityTargets(city: CityMap, placeName: (placeId: string) => string): WorldTarget[] {
  const targets: WorldTarget[] = [];
  for (const b of city.buildings) {
    if (!b.placeId) continue;
    const door = doorTile(b);
    const zone = tileRect(door.x, door.y);
    targets.push({
      id: b.placeId,
      kind: "door",
      name: placeName(b.placeId),
      zone,
      hit: expandRect(zone, DOOR_HIT_MARGIN),
      approach: feetOnTile(doorReach(b)),
      markerAt: { x: zone.x + zone.w / 2, y: zone.y - 14 },
    });
  }
  return targets;
}

/** Dove compare il giocatore in città: davanti alla porta da cui esce, altrimenti allo spawn. */
export function citySpawn(city: CityMap, fromPlaceId: string | null): Point {
  const building = city.buildings.find((b) => b.placeId !== undefined && b.placeId === fromPlaceId);
  return feetOnTile(building ? doorReach(building) : city.spawn);
}

/* -------------------------------------------------------------------------------------------- */
/* Interni                                                                                      */
/* -------------------------------------------------------------------------------------------- */

export const INTERIOR_SOLID_TILES = new Set(["T", "W", "D"]);

export function interiorSize(map: InteriorMap): { width: number; height: number } {
  return { width: Math.max(0, ...map.rows.map((r) => r.length)), height: map.rows.length };
}

export function interiorBounds(map: InteriorMap): Rect {
  const { width, height } = interiorSize(map);
  return tileRect(0, 0, width, height);
}

/** Casella della porta d'uscita ("D"), o null se manca. */
export function exitTile(map: InteriorMap): TilePoint | null {
  for (let y = 0; y < map.rows.length; y++) {
    const x = map.rows[y]?.indexOf("D") ?? -1;
    if (x >= 0) return { x, y };
  }
  return null;
}

/** Ingombro in caselle di un interagibile. */
export function placementSize(p: InteractablePlacement): { w: number; h: number } {
  return p.kind === "npc" ? { w: 1, h: 1 } : furnitureSize(p.furniture, p.w);
}

/** Casella da cui si interagisce: `reach` o quella sotto il centro dell'ingombro. */
export function placementReach(p: InteractablePlacement): TilePoint {
  if (p.reach) return p.reach;
  const size = placementSize(p);
  return { x: p.x + Math.floor((size.w - 1) / 2), y: p.y + size.h };
}

/** Rettangolo di collisione di un personaggio fermo sulla sua casella. */
export function npcCollision(tile: TilePoint): Rect {
  return { x: tile.x * TILE + 6, y: tile.y * TILE + 14, w: TILE - 12, h: 16 };
}

export function interiorSolids(map: InteriorMap): Rect[] {
  const solids = gridSolids(map.rows, (ch) => INTERIOR_SOLID_TILES.has(ch));
  for (const f of map.furniture) {
    const size = furnitureSize(f.type, f.w);
    const rect = furnitureCollision(f.type, { x: f.x * TILE, y: f.y * TILE }, size, TILE);
    if (rect) solids.push(rect);
  }
  for (const p of map.interactables) {
    if (p.kind === "npc") {
      solids.push(npcCollision(p));
      continue;
    }
    const size = placementSize(p);
    const rect = furnitureCollision(p.furniture, { x: p.x * TILE, y: p.y * TILE }, size, TILE);
    if (rect) solids.push(rect);
  }
  return solids;
}

export interface InteractableInfo {
  name: string;
}

/** Bersagli di un interno: gli interagibili e la porta d'uscita. */
export function interiorTargets(
  map: InteriorMap,
  info: (interactableId: string) => InteractableInfo,
): WorldTarget[] {
  const targets: WorldTarget[] = map.interactables.map((p) => {
    const size = placementSize(p);
    const footprint = tileRect(p.x, p.y, size.w, size.h);
    const reach = placementReach(p);
    const top =
      p.kind === "npc"
        ? footprint.y + footprint.h - CHARACTER_PX.h
        : footprint.y - FURNITURE[p.furniture].top * ART_SCALE;
    const hit: Rect =
      p.kind === "npc"
        ? { x: footprint.x, y: top, w: CHARACTER_PX.w, h: CHARACTER_PX.h }
        : { x: footprint.x, y: top, w: footprint.w, h: footprint.y + footprint.h - top };
    return {
      id: p.id,
      kind: p.kind,
      name: info(p.id).name,
      zone: unionRect(footprint, tileRect(reach.x, reach.y)),
      hit,
      approach: feetOnTile(reach),
      markerAt: { x: footprint.x + footprint.w / 2, y: top - 4 },
    };
  });
  const exit = exitTile(map);
  if (exit) {
    const zone = tileRect(exit.x, exit.y);
    targets.push({
      id: "exit",
      kind: "exit",
      name: "Uscita",
      zone,
      hit: expandRect(zone, DOOR_HIT_MARGIN),
      approach: feetOnTile({ x: exit.x, y: exit.y - 1 }),
      // Dentro la casella della porta, sotto i piedi di chi sta sulla soglia.
      markerAt: { x: zone.x + zone.w / 2, y: zone.y + zone.h - 2 },
    });
  }
  return targets;
}

/** Dove compare il giocatore entrando: la casella sopra la porta d'uscita. */
export function interiorSpawn(map: InteriorMap): Point {
  const exit = exitTile(map);
  return feetOnTile(exit ? { x: exit.x, y: exit.y - 1 } : { x: 1, y: 1 });
}
