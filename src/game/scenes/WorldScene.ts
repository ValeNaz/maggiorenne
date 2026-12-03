/**
 * Base comune di città e interni: avatar, movimento (tastiera e tocco), collisioni, bersaglio più
 * vicino con prompt e indicatore, interazione, blocco dell'input, camera e oscuramento.
 *
 * Tastiera: nessun tasto viene "catturato" (niente preventDefault da parte di Phaser), così Spazio
 * e Invio continuano a funzionare sui pulsanti della UI DOM. I tasti di interazione passano dal
 * filtro `shouldInteractOnKey`, valutato quando Phaser elabora l'evento (dopo tutti i listener DOM).
 */
import * as Phaser from "phaser";
import type { ClockState } from "../../engine/state";
import { useGameStore } from "../../store/gameStore";
import { useWorldStore } from "../../store/worldStore";
import { type ActiveWorld, isWorldLocked, type WorldBridge } from "../bridge";
import { ART_SCALE, INTERACT_COOLDOWN_MS, INTERACT_RANGE, PLAYER_SPEED } from "../config";
import { createPlayerAnimations, Player } from "../entities/Player";
import type { ArtCatalog } from "../gfx/catalog";
import { KEY } from "../gfx/catalog";
import { cameraBounds, chooseZoom } from "../logic/camera";
import { type Collider, isBlocked, moveBox } from "../logic/collision";
import { distance, distancePointRect, type Point, type Rect } from "../logic/geometry";
import { isTypingTarget, shouldInteractOnKey } from "../logic/keys";
import {
  type Facing,
  facingFor,
  isMoving,
  keyboardVelocity,
  startTapMove,
  type TapMove,
  tapVelocity,
  updateTapMove,
  type Velocity,
} from "../logic/steering";
import { inRange, nearestTarget, promptLabel, targetAt, type WorldTarget } from "../logic/targets";
import { feetOfBox, playerBox } from "../maps/layout";

/** Ciò che ogni scena del mondo costruisce in `buildWorld`. */
export interface WorldSetup {
  bounds: Rect;
  solids: Rect[];
  targets: WorldTarget[];
  spawn: Point;
  facing: Facing;
}

const DEPTH_TOP = 1_000_000;
/** Il "passo indietro" dopo un ingresso rifiutato porta i piedi a questa distanza dalla porta. */
const NUDGE_CLEARANCE = INTERACT_RANGE + 6;
const DIM_ALPHA = 0.45;

type DirKeys = Record<
  "up" | "down" | "left" | "right" | "w" | "a" | "s" | "d",
  Phaser.Input.Keyboard.Key
>;

export abstract class WorldScene extends Phaser.Scene implements ActiveWorld {
  protected readonly bridge: WorldBridge;
  protected player!: Player;
  protected feet: Point = { x: 0, y: 0 };
  protected collider: Collider = { solids: [], bounds: { x: 0, y: 0, w: 0, h: 0 } };
  protected targets: WorldTarget[] = [];

  private keys: DirKeys | null = null;
  private tap: TapMove | null = null;
  /** Il puntatore premuto sta trascinando la meta (tieni premuto per camminare). */
  private dragging = false;
  private current: WorldTarget | null = null;
  private locked = true;
  private lastInteractAt = Number.NEGATIVE_INFINITY;
  private interactRequested = false;
  private marker!: Phaser.GameObjects.Image;
  private markerTag: Phaser.GameObjects.Image | null = null;
  private dim!: Phaser.GameObjects.Rectangle;
  private worldBounds: Rect = { x: 0, y: 0, w: 0, h: 0 };

  constructor(key: string, bridge: WorldBridge) {
    super({ key });
    this.bridge = bridge;
  }

  protected get catalog(): ArtCatalog {
    return this.bridge.catalog;
  }

  /** Disegna la scena e restituisce geometria, bersagli e punto di comparsa. */
  protected abstract buildWorld(data: unknown): WorldSetup;
  /** Esegue l'azione del bersaglio (già verificato a portata). */
  protected abstract perform(target: WorldTarget): void;

  onClockChange(_clock: ClockState): void {}

  requestInteract(): void {
    this.interactRequested = true;
  }

  create(data: unknown): void {
    this.tap = null;
    this.dragging = false;
    this.current = null;
    this.interactRequested = false;
    this.lastInteractAt = Number.NEGATIVE_INFINITY;

    const setup = this.buildWorld(data);
    this.worldBounds = setup.bounds;
    this.collider = { solids: setup.solids, bounds: setup.bounds };
    this.targets = setup.targets;
    this.feet = { ...setup.spawn };

    createPlayerAnimations(this.anims);
    this.player = new Player(this, this.feet, setup.facing);

    this.marker = this.add.image(0, 0, KEY.marker).setOrigin(0.5, 1).setScale(ART_SCALE);
    this.marker.setDepth(DEPTH_TOP).setVisible(false);

    this.dim = this.add
      .rectangle(0, 0, 1, 1, 0x15141b, DIM_ALPHA)
      .setOrigin(0)
      .setDepth(DEPTH_TOP + 10);

    this.setupInput();
    this.setupCamera();

    const s = useGameStore.getState();
    this.locked = isWorldLocked(s);
    this.dim.setVisible(s.phase !== "playing");
    this.updateTarget();

    this.bridge.attach(this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    this.cameras.main.fadeIn(220, 21, 20, 27);
  }

  /* ------------------------------------------------------------------------------------------ */
  /* Input                                                                                      */
  /* ------------------------------------------------------------------------------------------ */

  private setupInput(): void {
    const keyboard = this.input.keyboard;
    if (keyboard) {
      // Niente cattura: Phaser non deve chiamare preventDefault sui tasti (UI DOM sopra al canvas).
      keyboard.disableGlobalCapture();
      keyboard.clearCaptures();
      const K = Phaser.Input.Keyboard.KeyCodes;
      const add = (code: number) => keyboard.addKey(code, false, false);
      this.keys = {
        up: add(K.UP),
        down: add(K.DOWN),
        left: add(K.LEFT),
        right: add(K.RIGHT),
        w: add(K.W),
        a: add(K.A),
        s: add(K.S),
        d: add(K.D),
      };
      keyboard.on("keydown", this.onKeyDown, this);
    }
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown, this);
    this.input.on(Phaser.Input.Events.POINTER_MOVE, this.onPointerMove, this);
    this.input.on(Phaser.Input.Events.POINTER_UP, this.onPointerUp, this);
    this.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.onPointerUp, this);
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (this.locked) return;
    if (shouldInteractOnKey(event, this.bridge.unlockedAt)) this.interactRequested = true;
  }

  private worldPoint(pointer: Phaser.Input.Pointer): Point {
    const p = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return { x: p.x, y: p.y };
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.locked) return;
    const p = this.worldPoint(pointer);
    const target = targetAt(p, this.targets);
    if (target) {
      this.dragging = false;
      if (inRange(this.feet, target)) {
        this.tap = null;
        this.tryInteract(target);
      } else {
        this.tap = startTapMove(target.approach, target.id);
      }
      return;
    }
    this.dragging = true;
    this.tap = startTapMove(p);
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.locked || !this.dragging || !pointer.isDown || !this.tap) return;
    this.tap = { ...this.tap, goal: this.worldPoint(pointer), blockedMs: 0 };
  }

  private onPointerUp(): void {
    this.dragging = false;
  }

  private readDirections(): Velocity {
    const k = this.keys;
    if (!k || isTypingTarget(document.activeElement)) return { vx: 0, vy: 0 };
    return keyboardVelocity(
      {
        up: k.up.isDown || k.w.isDown,
        down: k.down.isDown || k.s.isDown,
        left: k.left.isDown || k.a.isDown,
        right: k.right.isDown || k.d.isDown,
      },
      PLAYER_SPEED,
    );
  }

  /* ------------------------------------------------------------------------------------------ */
  /* Ciclo                                                                                      */
  /* ------------------------------------------------------------------------------------------ */

  update(_time: number, delta: number): void {
    const state = useGameStore.getState();
    const locked = isWorldLocked(state);
    this.dim.setVisible(state.phase !== "playing");
    if (locked !== this.locked) this.onLockChange(locked);
    if (locked) {
      this.interactRequested = false;
      return;
    }

    const dt = Math.min(delta, 50);
    let velocity = this.readDirections();
    if (isMoving(velocity)) {
      // La tastiera annulla il movimento al tocco.
      this.tap = null;
      this.dragging = false;
    } else if (this.tap) {
      velocity = tapVelocity(this.feet, this.tap.goal, PLAYER_SPEED, dt);
    }

    const before = this.feet;
    if (isMoving(velocity)) {
      const box = playerBox(this.feet);
      const r = moveBox(box, (velocity.vx * dt) / 1000, (velocity.vy * dt) / 1000, this.collider);
      this.feet = feetOfBox({ ...box, x: r.x, y: r.y });
      this.player.place(this.feet);
    }
    const moved = distance(before, this.feet);
    this.player.animate(
      moved > 0.01 ? velocity : { vx: 0, vy: 0 },
      facingFor(velocity, this.player.facing),
    );

    if (this.tap) this.advanceTap(moved, (Math.hypot(velocity.vx, velocity.vy) * dt) / 1000, dt);

    this.updateTarget();
    if (this.interactRequested) {
      this.interactRequested = false;
      if (this.current) this.tryInteract(this.current);
    }
  }

  private advanceTap(moved: number, expected: number, dt: number): void {
    if (!this.tap) return;
    const { move, status } = updateTapMove(this.tap, this.feet, moved, expected, dt);
    if (status === "moving") {
      this.tap = move;
      return;
    }
    const targetId = move.targetId;
    // Tenendo premuto si continua a seguire il dito anche contro un ostacolo.
    this.tap = status === "blocked" && this.dragging ? { ...move, blockedMs: 0 } : null;
    if (this.tap) return;
    this.player.stop();
    if (targetId === null) return;
    const target = this.targets.find((t) => t.id === targetId);
    if (target && inRange(this.feet, target)) this.tryInteract(target);
  }

  private onLockChange(locked: boolean): void {
    this.locked = locked;
    this.tap = null;
    this.dragging = false;
    this.interactRequested = false;
    this.input.keyboard?.resetKeys();
    this.player.stop();
    if (locked) {
      this.marker.setVisible(false);
      this.markerTag?.setVisible(false);
      useWorldStore.getState().setPrompt(null);
    } else {
      this.current = null;
      this.updateTarget();
    }
  }

  /** Aggiorna il bersaglio più vicino, il prompt della UI e l'indicatore. */
  private updateTarget(): void {
    if (this.locked) return;
    const next = nearestTarget(this.feet, this.targets);
    if (next !== this.current) {
      this.current = next;
      useWorldStore.getState().setPrompt(next ? { label: promptLabel(next) } : null);
      this.markerTag?.destroy();
      this.markerTag = null;
      if (next && (next.kind === "npc" || next.kind === "object")) {
        const key = this.catalog.tag(next.name);
        this.markerTag = this.add
          .image(next.markerAt.x, next.markerAt.y - 22, key)
          .setOrigin(0.5, 1);
        this.markerTag.setScale(ART_SCALE).setDepth(DEPTH_TOP + 1);
      }
    }
    if (next) {
      this.marker.setVisible(true);
      this.marker.x = next.markerAt.x;
      if (!this.marker.getData("at") || this.marker.getData("at") !== next.id) {
        this.marker.setData("at", next.id);
        this.tweens.killTweensOf(this.marker);
        this.marker.y = next.markerAt.y;
        this.tweens.add({
          targets: this.marker,
          y: next.markerAt.y - 4,
          duration: 420,
          yoyo: true,
          repeat: -1,
          ease: "Sine.easeInOut",
        });
      }
      this.markerTag?.setVisible(true);
    } else {
      this.marker.setVisible(false).setData("at", null);
    }
  }

  /* ------------------------------------------------------------------------------------------ */
  /* Interazione                                                                                */
  /* ------------------------------------------------------------------------------------------ */

  private tryInteract(target: WorldTarget): void {
    if (this.locked) return;
    const now = this.time.now;
    if (now - this.lastInteractAt < INTERACT_COOLDOWN_MS) return;
    if (!inRange(this.feet, target)) return;
    this.lastInteractAt = now;
    this.tap = null;
    this.dragging = false;
    this.faceTowards(target);
    this.perform(target);
  }

  /** Gira il giocatore verso il bersaglio (centro della sua area sensibile, cioè lo sprite). */
  private faceTowards(target: WorldTarget): void {
    const h = target.hit;
    const v = { vx: h.x + h.w / 2 - this.feet.x, vy: h.y + h.h / 2 - this.feet.y };
    if (isMoving(v)) this.player.face(facingFor(v, this.player.facing));
  }

  /**
   * Fa arretrare il giocatore lontano dalla zona del bersaglio (es. porta chiusa), così il prompt
   * non resta lì a invitare a riprovare.
   */
  protected stepBack(target: WorldTarget): void {
    const z = target.zone;
    const cx = z.x + z.w / 2;
    const cy = z.y + z.h / 2;
    let dx = this.feet.x - cx;
    let dy = this.feet.y - cy;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    let goal = this.feet;
    for (let step = 4; step <= 96; step += 4) {
      const candidate = { x: this.feet.x + dx * step, y: this.feet.y + dy * step };
      if (isBlocked(playerBox(candidate), this.collider)) break;
      goal = candidate;
      if (distancePointRect(candidate, z) >= NUDGE_CLEARANCE) break;
    }
    if (goal !== this.feet) this.tap = startTapMove(goal);
  }

  /* ------------------------------------------------------------------------------------------ */
  /* Camera                                                                                     */
  /* ------------------------------------------------------------------------------------------ */

  private setupCamera(): void {
    const cam = this.cameras.main;
    cam.setRoundPixels(true);
    cam.startFollow(this.player.sprite, true, 0.2, 0.2);
    cam.setFollowOffset(0, 20);
    this.fitCamera();
    cam.centerOn(this.feet.x, this.feet.y - 20);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.fitCamera, this);
  }

  private fitCamera(): void {
    const cam = this.cameras.main;
    const { width, height } = this.scale.gameSize;
    cam.setSize(width, height);
    const zoom = chooseZoom(width, height);
    cam.setZoom(zoom);
    const b = cameraBounds(this.worldBounds, width, height, zoom);
    cam.setBounds(b.x, b.y, b.w, b.h);
    this.dim.setPosition(b.x - 64, b.y - 64).setSize(b.w + 128, b.h + 128);
    this.onViewChange(b);
  }

  /** Per le sottoclassi: la parte di mondo inquadrabile è cambiata (es. per la tinta). */
  protected onViewChange(_view: Rect): void {}

  private teardown(): void {
    this.bridge.detach(this);
    useWorldStore.getState().setPrompt(null);
    this.scale.off(Phaser.Scale.Events.RESIZE, this.fitCamera, this);
    this.input.keyboard?.off("keydown", this.onKeyDown, this);
    this.input.keyboard?.removeAllKeys(true, false);
    this.input.off(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown, this);
    this.input.off(Phaser.Input.Events.POINTER_MOVE, this.onPointerMove, this);
    this.input.off(Phaser.Input.Events.POINTER_UP, this.onPointerUp, this);
    this.input.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.onPointerUp, this);
    this.keys = null;
    this.markerTag = null;
    this.tap = null;
    this.current = null;
  }
}
