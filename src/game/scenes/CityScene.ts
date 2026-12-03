/**
 * La città di Borgo Timbro: terreno, edifici con insegne e porte, oggetti, cartelli "CHIUSO" sui
 * luoghi chiusi, luce ambiente secondo l'ora (tinta MULTIPLY + finestre e lampioni accesi di sera).
 */
import * as Phaser from "phaser";
import { content } from "../../content";
import { isPlaceOpen } from "../../engine/clock";
import type { ClockState } from "../../engine/state";
import { useGameStore } from "../../store/gameStore";
import type { WorldBridge } from "../bridge";
import { ART_SCALE, SCENE_CITY, TILE } from "../config";
import { KEY, propVariant } from "../gfx/catalog";
import type { WorldTarget } from "../logic/targets";
import { ambientColor, nightness } from "../logic/tint";
import { cityMap } from "../maps";
import { cityBounds, citySolids, citySpawn, cityTargets, doorTile } from "../maps/layout";
import { PROPS } from "../maps/props";
import { WorldScene, type WorldSetup } from "./WorldScene";

interface CityData {
  from?: string | null;
}

const DEPTH_GROUND = -100_000;
const DEPTH_TINT = 900_000;

export class CityScene extends WorldScene {
  private tint: Phaser.GameObjects.Rectangle | null = null;
  private nightLights: Phaser.GameObjects.Image[] = [];
  private closedTags = new Map<string, Phaser.GameObjects.Image>();

  constructor(bridge: WorldBridge) {
    super(SCENE_CITY, bridge);
  }

  protected buildWorld(data: unknown): WorldSetup {
    const from = (data as CityData | undefined)?.from ?? null;
    const city = cityMap;
    const catalog = this.catalog;
    this.nightLights = [];
    this.closedTags = new Map();

    this.add.image(0, 0, KEY.cityGround).setOrigin(0).setScale(ART_SCALE).setDepth(DEPTH_GROUND);

    const signMarkers = new Map<string, { x: number; y: number }>();
    city.buildings.forEach((b, i) => {
      const x = b.x * TILE;
      const y = b.y * TILE;
      const depth = (b.y + b.h) * TILE;
      catalog.image(this, KEY.building(i), x, y).setDepth(depth);
      const glow = catalog.image(this, KEY.buildingGlow(i), x, y).setDepth(depth + 0.1);
      glow.setBlendMode(Phaser.BlendModes.ADD);
      this.nightLights.push(glow);

      const art = catalog.building(i);
      if (art?.flagAt) {
        const fx = x + art.flagAt.x * ART_SCALE;
        const fy = y + (art.flagAt.y - art.extraTop) * ART_SCALE;
        catalog
          .sprite(this, KEY.flag, fx, fy, "0")
          .setDepth(depth + 0.2)
          .play("flag-wave");
      }
      if (b.placeId) {
        // Cartello "CHIUSO" appeso sotto l'insegna (o in cima alla porta se non c'è insegna).
        const door = doorTile(b);
        const sign = art?.signRect;
        const top = y - (art?.extraTop ?? 0) * ART_SCALE;
        const tagX = sign ? x + (sign.x + sign.w / 2) * ART_SCALE : (door.x + 0.5) * TILE;
        const tagY = sign ? top + (sign.y + sign.h - 3) * ART_SCALE : door.y * TILE + 2;
        const tag = catalog.image(this, KEY.closed, tagX, tagY);
        tag
          .setOrigin(0.5, 0)
          .setDepth(depth + 0.3)
          .setVisible(false);
        this.closedTags.set(b.placeId, tag);
        // L'indicatore delle porte sta sopra l'insegna, per non coprirne il testo.
        if (sign) signMarkers.set(b.placeId, { x: tagX, y: top + sign.y * ART_SCALE - 2 });
      }
    });

    for (const prop of city.props) {
      const def = PROPS[prop.type];
      const key = KEY.prop(prop.type, propVariant(prop));
      const x = prop.x * TILE;
      const y = prop.y * TILE;
      const depth = y + def.collide.y + def.collide.h;
      if (prop.type === "fountain") {
        catalog.sprite(this, key, x, y, "0").setDepth(depth).play("fountain-flow");
      } else {
        catalog.image(this, key, x, y).setDepth(depth);
      }
      if (prop.type === "lamp") {
        const top = y - catalog.anchor(key).oy * ART_SCALE;
        const glow = this.add.image(x + TILE / 2, top + 10, KEY.glow).setScale(ART_SCALE * 1.2);
        glow.setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH_TINT + 1);
        this.nightLights.push(glow);
      }
    }

    const bounds = cityBounds(city);
    this.tint = this.add.rectangle(bounds.x, bounds.y, bounds.w, bounds.h, 0xffffff).setOrigin(0);
    this.tint.setBlendMode(Phaser.BlendModes.MULTIPLY).setDepth(DEPTH_TINT);

    this.onClockChange(useGameStore.getState().clock);

    const names = new Map(content.places.map((p) => [p.id, p.name]));
    return {
      bounds,
      solids: citySolids(city),
      targets: cityTargets(city, (id) => names.get(id) ?? id).map((t) => {
        const markerAt = signMarkers.get(t.id);
        return markerAt ? { ...t, markerAt } : t;
      }),
      spawn: citySpawn(city, from),
      facing: "down",
    };
  }

  protected perform(target: WorldTarget): void {
    if (target.kind !== "door") return;
    const result = useGameStore.getState().tryEnterPlace(target.id);
    if (!result.ok) this.stepBack(target);
  }

  override onClockChange(clock: ClockState): void {
    if (!this.tint) return;
    this.tint.setFillStyle(ambientColor(clock.minutes));
    const night = nightness(clock.minutes);
    for (const light of this.nightLights) light.setAlpha(night).setVisible(night > 0.01);
    for (const place of content.places) {
      this.closedTags.get(place.id)?.setVisible(!isPlaceOpen(place, clock));
    }
  }

  override create(data: unknown): void {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.tint = null;
      this.nightLights = [];
      this.closedTags.clear();
    });
    super.create(data);
  }
}
