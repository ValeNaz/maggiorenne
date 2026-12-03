/** Avvio: genera tutte le texture e le animazioni comuni, poi passa la mano al ponte con gli store. */
import * as Phaser from "phaser";
import type { WorldBridge } from "../bridge";
import { SCENE_BOOT } from "../config";
import { ArtCatalog, KEY } from "../gfx/catalog";
import { cityMap, interiorEntries } from "../maps";

export class BootScene extends Phaser.Scene {
  constructor(private readonly bridge: WorldBridge) {
    super({ key: SCENE_BOOT });
  }

  create(): void {
    const catalog = new ArtCatalog(this.textures);
    catalog.generate(cityMap, interiorEntries);
    if (!this.anims.exists("flag-wave")) {
      this.anims.create({
        key: "flag-wave",
        frames: [
          { key: KEY.flag, frame: "0" },
          { key: KEY.flag, frame: "1" },
        ],
        frameRate: 3,
        repeat: -1,
      });
    }
    const fountain = KEY.prop("fountain", 0);
    if (this.textures.exists(fountain) && !this.anims.exists("fountain-flow")) {
      this.anims.create({
        key: "fountain-flow",
        frames: [
          { key: fountain, frame: "0" },
          { key: fountain, frame: "1" },
        ],
        frameRate: 4,
        repeat: -1,
      });
    }
    this.bridge.ready(catalog);
  }
}
