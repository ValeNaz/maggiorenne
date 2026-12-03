/**
 * CONTRATTO — punto d'ingresso del mondo Phaser, usato dalla UI React (GameCanvas).
 *
 * Il mondo è una vista dello store: `location` decide la scena (città o interno), il giocatore si
 * muove e interagisce solo in fase "playing" senza dialoghi o pannelli aperti. Tutte le texture
 * sono generate al volo (src/game/gfx); le mappe stanno in src/game/maps.
 */
import * as Phaser from "phaser";
import { content } from "../content";
import { WorldBridge } from "./bridge";
import { assertValidWorld } from "./logic/validate";
import { cityMap, interiorEntries } from "./maps";
import { BootScene } from "./scenes/BootScene";
import { CityScene } from "./scenes/CityScene";
import { InteriorScene } from "./scenes/InteriorScene";

export interface GameHandle {
  destroy(): void;
}

export function createGame(parent: HTMLElement): GameHandle {
  // Mappe e contenuti devono combaciare: meglio fermarsi subito con un errore chiaro.
  assertValidWorld(content.places, cityMap, interiorEntries);

  const bridge = new WorldBridge();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    pixelArt: true,
    banner: false,
    autoFocus: false,
    backgroundColor: "#1b1a21",
    canvasStyle: "display:block",
    scale: {
      mode: Phaser.Scale.RESIZE,
      width: "100%",
      height: "100%",
      expandParent: false,
    },
    // Nessun tasto catturato: Spazio/Invio/frecce restano utilizzabili dalla UI DOM.
    input: { keyboard: { capture: [] }, gamepad: false },
    scene: [new BootScene(bridge), new CityScene(bridge), new InteriorScene(bridge)],
  });
  bridge.bind(game);

  let destroyed = false;
  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      bridge.dispose();
      const canvas = game.canvas as HTMLCanvasElement | undefined;
      // game.destroy è differito al passo successivo: il canvas va tolto subito, così un nuovo
      // createGame (StrictMode) non ne mostra due.
      game.destroy(true);
      canvas?.remove();
    },
  };
}
