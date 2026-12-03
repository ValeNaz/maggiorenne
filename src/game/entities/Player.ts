/** Avatar del giocatore: sprite, direzione, animazione di camminata, profondità. */
import type * as Phaser from "phaser";
import { ART_SCALE } from "../config";
import { KEY } from "../gfx/catalog";
import type { Point } from "../logic/geometry";
import { type Facing, isMoving, type Velocity } from "../logic/steering";

/** Fotogrammi al secondo della camminata (4 fotogrammi: passo, fermo, passo, fermo). */
const WALK_FPS = 9;
/** I piedi disegnati (centro dell'ombra) stanno 2 pixel della grafica sopra il bordo dello sprite. */
const FEET_OFFSET = 2 * ART_SCALE;

export function createPlayerAnimations(anims: Phaser.Animations.AnimationManager): void {
  for (const dir of ["down", "up", "right"] as const) {
    const key = `walk-${dir}`;
    if (anims.exists(key)) continue;
    anims.create({
      key,
      frames: [1, 0, 2, 0].map((n) => ({ key: KEY.player, frame: `${dir}-${n}` })),
      frameRate: WALK_FPS,
      repeat: -1,
    });
  }
}

export class Player {
  readonly sprite: Phaser.GameObjects.Sprite;
  facing: Facing;
  private walking = false;

  constructor(scene: Phaser.Scene, feet: Point, facing: Facing = "down") {
    this.facing = facing;
    this.sprite = scene.add
      .sprite(feet.x, feet.y + FEET_OFFSET, KEY.player, "down-0")
      .setOrigin(0.5, 1)
      .setScale(ART_SCALE);
    this.place(feet);
    this.applyIdle();
  }

  /** Sposta lo sprite sui piedi indicati e aggiorna la profondità (ordinamento per y). */
  place(feet: Point): void {
    this.sprite.setPosition(feet.x, feet.y + FEET_OFFSET);
    this.sprite.setDepth(feet.y);
  }

  /** Aggiorna direzione e animazione in base alla velocità di questo passo. */
  animate(velocity: Velocity, facing: Facing): void {
    const moving = isMoving(velocity);
    const changed = facing !== this.facing;
    this.facing = facing;
    if (!moving) {
      if (this.walking || changed) this.applyIdle();
      return;
    }
    const dir = facing === "left" ? "right" : facing;
    this.sprite.setFlipX(facing === "left");
    this.sprite.play(`walk-${dir}`, true);
    this.walking = true;
  }

  face(facing: Facing): void {
    this.facing = facing;
    this.applyIdle();
  }

  stop(): void {
    this.applyIdle();
  }

  private applyIdle(): void {
    this.walking = false;
    this.sprite.stop();
    const dir = this.facing === "left" ? "right" : this.facing;
    this.sprite.setFlipX(this.facing === "left");
    this.sprite.setFrame(`${dir}-0`);
  }
}
