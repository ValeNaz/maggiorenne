/** Interno di un luogo: stanza, arredi, personaggi e oggetti interagibili, porta d'uscita. */
import { content } from "../../content";
import { useGameStore } from "../../store/gameStore";
import type { WorldBridge } from "../bridge";
import { ART_SCALE, SCENE_INTERIOR, TILE } from "../config";
import { KEY } from "../gfx/catalog";
import type { WorldTarget } from "../logic/targets";
import { findInterior } from "../maps";
import { FURNITURE, furnitureCollision, furnitureSize } from "../maps/furniture";
import {
  feetOnTile,
  interiorBounds,
  interiorSolids,
  interiorSpawn,
  interiorTargets,
} from "../maps/layout";
import type { FurnitureType, InteriorMap } from "../maps/types";
import { WorldScene, type WorldSetup } from "./WorldScene";

interface InteriorData {
  placeId?: string;
}

const DEPTH_ROOM = -100_000;
const DEPTH_FLOOR_ITEMS = -90_000;
const DEPTH_WALL_ITEMS = -80_000;
/** Distanza tra i piedi disegnati e il bordo inferiore dello sprite (2 pixel della grafica). */
const FEET_TO_BOTTOM = 2 * ART_SCALE;

export class InteriorScene extends WorldScene {
  constructor(bridge: WorldBridge) {
    super(SCENE_INTERIOR, bridge);
  }

  protected buildWorld(data: unknown): WorldSetup {
    const placeId = (data as InteriorData | undefined)?.placeId ?? "";
    const map = findInterior(placeId);
    const place = content.places.find((p) => p.id === placeId);
    if (!map || !place) throw new Error(`Nessun interno per il luogo "${placeId}"`);

    this.cameras.main.setBackgroundColor(0x1b1a21);
    this.add
      .image(0, 0, KEY.room(map.placeId))
      .setOrigin(0)
      .setScale(ART_SCALE)
      .setDepth(DEPTH_ROOM);

    for (const f of map.furniture) this.addFurniture(f.type, f.x, f.y, f.w, f.variant);
    this.addInteractables(map);

    const names = new Map(place.interactables.map((i) => [i.id, i.name]));
    return {
      bounds: interiorBounds(map),
      solids: interiorSolids(map),
      targets: interiorTargets(map, (id) => ({ name: names.get(id) ?? id })),
      spawn: interiorSpawn(map),
      facing: "up",
    };
  }

  private addFurniture(
    type: FurnitureType,
    x: number,
    y: number,
    w?: number,
    variant?: string,
  ): void {
    const def = FURNITURE[type];
    const size = furnitureSize(type, w);
    const key = this.catalog.furniture(type, w, variant);
    const image = this.catalog.image(this, key, x * TILE, y * TILE);
    if (def.wall) {
      image.setDepth(DEPTH_WALL_ITEMS + y);
      return;
    }
    if (def.floor) {
      image.setDepth(DEPTH_FLOOR_ITEMS + y);
      return;
    }
    // Ordinamento per y sul bordo inferiore della collisione (o dell'ingombro).
    const collision = furnitureCollision(type, { x: x * TILE, y: y * TILE }, size, TILE);
    image.setDepth(collision ? collision.y + collision.h : (y + size.h) * TILE);
  }

  private addInteractables(map: InteriorMap): void {
    for (const p of map.interactables) {
      if (p.kind === "object") {
        this.addFurniture(p.furniture, p.x, p.y, p.w, p.variant);
        continue;
      }
      const key = this.catalog.npc(p.id, p.look);
      const feet = feetOnTile(p);
      const sprite = this.add
        .sprite(feet.x, feet.y + FEET_TO_BOTTOM, key, "idle-0")
        .setOrigin(0.5, 1)
        .setScale(ART_SCALE)
        .setDepth(feet.y);
      const anim = `idle:${p.id}`;
      if (!this.anims.exists(anim)) {
        this.anims.create({
          key: anim,
          frames: [
            { key, frame: "idle-0", duration: 900 + ((p.x * 131 + p.y * 71) % 500) },
            { key, frame: "idle-1", duration: 260 },
          ],
          repeat: -1,
        });
      }
      this.time.delayedCall((p.x * 97 + p.y * 53) % 700, () => {
        if (sprite.active) sprite.play(anim);
      });
    }
  }

  protected perform(target: WorldTarget): void {
    const store = useGameStore.getState();
    if (target.kind === "exit") store.exitPlace();
    else if (target.kind === "npc" || target.kind === "object") store.interact(target.id);
  }
}
