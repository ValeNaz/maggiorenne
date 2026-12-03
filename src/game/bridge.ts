/**
 * Ponte tra gli store (Zustand) e il mondo Phaser. È l'unico punto che si iscrive agli store:
 * `dispose()` annulla tutto in modo sincrono (StrictMode monta e smonta due volte).
 *
 * - `location` cambia (per qualsiasi motivo) → al prossimo passo del gioco si mostra la scena giusta;
 * - il blocco dell'input (fase ≠ playing, dialogo, pannello) viene tracciato per ignorare i tasti
 *   premuti prima dello sblocco;
 * - orologio → la scena aggiorna luce e cartelli "CHIUSO";
 * - `interactRequests` aumenta → la scena interagisce come col tasto E.
 */
import * as Phaser from "phaser";
import { CITY_LOCATION } from "../engine/content";
import type { ClockState } from "../engine/state";
import { useGameStore } from "../store/gameStore";
import type { GameStore } from "../store/types";
import { useWorldStore } from "../store/worldStore";
import { SCENE_CITY, SCENE_INTERIOR } from "./config";
import type { ArtCatalog } from "./gfx/catalog";
import { findInterior } from "./maps";

/** Ciò che il ponte chiede alla scena attiva. */
export interface ActiveWorld {
  onClockChange(clock: ClockState): void;
  requestInteract(): void;
}

/** L'input del mondo è bloccato? */
export function isWorldLocked(s: Pick<GameStore, "phase" | "dialogue" | "panel">): boolean {
  return s.phase !== "playing" || s.dialogue !== null || s.panel !== null;
}

export class WorldBridge {
  private game: Phaser.Game | null = null;
  private active: ActiveWorld | null = null;
  private pending: { location: string; from: string | null } | null = null;
  private readonly unsubscribers: (() => void)[] = [];
  private catalogRef: ArtCatalog | null = null;
  /** performance.now() dell'ultimo sblocco dell'input: i tasti premuti prima vanno ignorati. */
  unlockedAt = 0;

  constructor() {
    this.unsubscribers.push(
      useGameStore.subscribe((s, prev) => {
        if (s.location !== prev.location)
          this.pending = { location: s.location, from: prev.location };
        if (isWorldLocked(prev) && !isWorldLocked(s)) this.unlockedAt = performance.now();
        if (s.clock !== prev.clock) this.active?.onClockChange(s.clock);
      }),
      useWorldStore.subscribe((s, prev) => {
        if (s.interactRequests > prev.interactRequests) this.active?.requestInteract();
      }),
    );
  }

  get catalog(): ArtCatalog {
    if (!this.catalogRef) throw new Error("Texture del mondo non ancora generate");
    return this.catalogRef;
  }

  bind(game: Phaser.Game): void {
    this.game = game;
    game.events.on(Phaser.Core.Events.PRE_STEP, this.flush, this);
  }

  /** Chiamato dalla scena di avvio quando le texture sono pronte: mostra il luogo salvato. */
  ready(catalog: ArtCatalog): void {
    this.catalogRef = catalog;
    this.pending = { location: useGameStore.getState().location, from: null };
  }

  attach(world: ActiveWorld): void {
    this.active = world;
  }

  detach(world: ActiveWorld): void {
    if (this.active === world) this.active = null;
  }

  /** Cambio scena rimandato all'inizio del passo successivo: mai a metà di un update. */
  private flush(): void {
    const game = this.game;
    if (!game || !this.pending || !this.catalogRef) return;
    const { location, from } = this.pending;
    this.pending = null;
    const scenes = game.scene;
    const isInterior = location !== CITY_LOCATION && findInterior(location) !== null;
    if (location !== CITY_LOCATION && !isInterior) {
      console.error(`[mondo] Nessuna mappa per il luogo "${location}": mostro la città.`);
    }
    if (isInterior) {
      if (scenes.isActive(SCENE_CITY)) scenes.stop(SCENE_CITY);
      scenes.start(SCENE_INTERIOR, { placeId: location, from });
    } else {
      if (scenes.isActive(SCENE_INTERIOR)) scenes.stop(SCENE_INTERIOR);
      scenes.start(SCENE_CITY, { from });
    }
  }

  dispose(): void {
    for (const unsubscribe of this.unsubscribers.splice(0)) unsubscribe();
    this.game?.events.off(Phaser.Core.Events.PRE_STEP, this.flush, this);
    this.game = null;
    this.active = null;
    this.pending = null;
    useWorldStore.getState().setPrompt(null);
  }
}
