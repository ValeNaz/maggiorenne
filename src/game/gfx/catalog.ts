/**
 * Registro delle texture generate: le dipinge su <canvas> e le aggiunge al TextureManager di
 * Phaser (addCanvas), ricordando per ognuna il punto di aggancio all'ingombro.
 */
import type * as Phaser from "phaser";
import { ART_SCALE } from "../config";
import type { InteriorEntry } from "../maps/index";
import type { CharacterLook, CityMap, FurnitureType, PropType } from "../maps/types";
import { type BuildingArt, paintBuilding, paintFlag } from "./buildings";
import { PLAYER_FRAMES, PLAYER_LOOK, paintCharacter } from "./characters";
import { paintFurniture } from "./furniture";
import { paintCityGround, paintRoom } from "./ground";
import type { Pix } from "./pix";
import { paintGlow, paintProp, type SpriteArt } from "./props";
import { paintClosedTag, paintMarker, paintTag } from "./ui";

export interface Anchor {
  /** Punto della tela (pixel della grafica) che va messo sull'angolo dell'ingombro. */
  ox: number;
  oy: number;
  /** Dimensioni di un fotogramma in pixel della grafica. */
  w: number;
  h: number;
}

export const KEY = {
  player: "player",
  cityGround: "city-ground",
  marker: "ui-marker",
  closed: "ui-closed",
  glow: "fx-glow",
  flag: "flag",
  room: (placeId: string) => `room:${placeId}`,
  npc: (id: string) => `npc:${id}`,
  building: (index: number) => `building:${index}`,
  buildingGlow: (index: number) => `building-glow:${index}`,
  prop: (type: PropType, variant = 0) => `prop:${type}:${variant}`,
  furniture: (type: FurnitureType, w?: number, variant?: string) =>
    `furniture:${type}:${w ?? ""}:${variant ?? ""}`,
  tag: (text: string) => `tag:${text}`,
};

/** Variante grafica effettiva di un oggetto della città (gli alberi variano con la posizione). */
export function propVariant(prop: {
  type: PropType;
  x: number;
  y: number;
  variant?: number;
}): number {
  if (prop.variant !== undefined) return prop.variant;
  return prop.type === "tree" ? (prop.x * 7 + prop.y) % 5 : 0;
}

export class ArtCatalog {
  private readonly anchors = new Map<string, Anchor>();
  private readonly buildingArt = new Map<number, BuildingArt>();

  constructor(private readonly textures: Phaser.Textures.TextureManager) {}

  anchor(key: string): Anchor {
    return this.anchors.get(key) ?? { ox: 0, oy: 0, w: 1, h: 1 };
  }

  /** Origine (frazione del fotogramma) per Image.setOrigin. */
  origin(key: string): { x: number; y: number } {
    const a = this.anchor(key);
    return { x: a.ox / a.w, y: a.oy / a.h };
  }

  building(index: number): BuildingArt | undefined {
    return this.buildingArt.get(index);
  }

  private add(key: string, pix: Pix, ox = 0, oy = 0): void {
    if (this.textures.exists(key)) return;
    this.textures.addCanvas(key, pix.canvas);
    this.anchors.set(key, { ox, oy, w: pix.w, h: pix.h });
  }

  /** Più fotogrammi della stessa misura affiancati in un'unica texture. */
  private addSheet(key: string, frames: { name: string; art: SpriteArt }[]): void {
    if (this.textures.exists(key) || frames.length === 0) return;
    const first = frames[0];
    if (!first) return;
    const { w, h } = first.art.pix;
    const sheet = document.createElement("canvas");
    sheet.width = w * frames.length;
    sheet.height = h;
    const ctx = sheet.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D non disponibile");
    frames.forEach((f, i) => {
      ctx.drawImage(f.art.pix.canvas, i * w, 0);
    });
    const texture = this.textures.addCanvas(key, sheet);
    frames.forEach((f, i) => {
      texture?.add(f.name, 0, i * w, 0, w, h);
    });
    this.anchors.set(key, { ox: first.art.ox, oy: first.art.oy, w, h });
  }

  generate(city: CityMap, interiors: readonly InteriorEntry[]): void {
    // Giocatore: 3 direzioni × 3 fotogrammi (la sinistra è la destra specchiata).
    this.addSheet(
      KEY.player,
      PLAYER_FRAMES.map((f) => ({
        name: f.name,
        art: { pix: paintCharacter(PLAYER_LOOK, f.facing, f.frame), ox: 8, oy: 24 },
      })),
    );
    this.add(KEY.cityGround, paintCityGround(city));
    this.add(KEY.marker, paintMarker());
    this.add(KEY.closed, paintClosedTag());
    this.add(KEY.glow, paintGlow());
    this.addSheet(KEY.flag, [
      { name: "0", art: { pix: paintFlag(0), ox: 1, oy: 20 } },
      { name: "1", art: { pix: paintFlag(1), ox: 1, oy: 20 } },
    ]);

    city.buildings.forEach((b, i) => {
      const art = paintBuilding(b);
      this.buildingArt.set(i, art);
      this.add(KEY.building(i), art.pix, 0, art.extraTop);
      this.add(KEY.buildingGlow(i), art.glow, 0, art.extraTop);
    });
    for (const prop of city.props) {
      const variant = propVariant(prop);
      const key = KEY.prop(prop.type, variant);
      if (prop.type === "fountain") {
        this.addSheet(key, [
          { name: "0", art: paintProp("fountain", 0, 0) },
          { name: "1", art: paintProp("fountain", 0, 1) },
        ]);
      } else {
        const art = paintProp(prop.type, variant);
        this.add(key, art.pix, art.ox, art.oy);
      }
    }

    for (const { map } of interiors) {
      this.add(KEY.room(map.placeId), paintRoom(map));
      for (const f of map.furniture) this.furniture(f.type, f.w, f.variant);
      for (const p of map.interactables) {
        if (p.kind === "npc") this.npc(p.id, p.look);
        else this.furniture(p.furniture, p.w, p.variant);
      }
    }
  }

  furniture(type: FurnitureType, w?: number, variant?: string): string {
    const key = KEY.furniture(type, w, variant);
    if (!this.textures.exists(key)) {
      const art = paintFurniture(type, w, variant);
      this.add(key, art.pix, art.ox, art.oy);
    }
    return key;
  }

  npc(id: string, look: CharacterLook): string {
    const key = KEY.npc(id);
    this.addSheet(key, [
      { name: "idle-0", art: { pix: paintCharacter(look, "down", 0, 0), ox: 8, oy: 24 } },
      { name: "idle-1", art: { pix: paintCharacter(look, "down", 0, 1), ox: 8, oy: 24 } },
    ]);
    return key;
  }

  tag(text: string): string {
    const key = KEY.tag(text);
    if (!this.textures.exists(key)) {
      const pix = paintTag(text);
      this.add(key, pix, pix.w / 2, pix.h);
    }
    return key;
  }

  /** Aggiunge un'immagine della texture `key` con il suo aggancio in (x, y) di mondo. */
  image(
    scene: Phaser.Scene,
    key: string,
    x: number,
    y: number,
    frame?: string,
  ): Phaser.GameObjects.Image {
    const o = this.origin(key);
    return scene.add.image(x, y, key, frame).setOrigin(o.x, o.y).setScale(ART_SCALE);
  }

  /** Come `image`, ma uno Sprite (per i fotogrammi animati). */
  sprite(
    scene: Phaser.Scene,
    key: string,
    x: number,
    y: number,
    frame?: string,
  ): Phaser.GameObjects.Sprite {
    const o = this.origin(key);
    return scene.add.sprite(x, y, key, frame).setOrigin(o.x, o.y).setScale(ART_SCALE);
  }
}
