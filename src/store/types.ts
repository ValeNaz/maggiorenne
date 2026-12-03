/**
 * CONTRATTO DELLO STORE — unica interfaccia tra motore, mondo Phaser e UI React.
 * Implementazione: src/store/gameStore.ts (`useGameStore`, Zustand + persist).
 */
import type { DialogueView, GameState } from "../engine/state";

export type UiPanel = "phone" | "folder" | "vademecum" | "missions" | null;

export interface GameActions {
  /** Azzera tutto e porta alla fase "preQuiz". */
  newGame(): void;
  /** Salva le risposte. "pre" → fase "playing" (applica config.onNewGame); "post" → fase "recap". */
  submitQuiz(kind: "pre" | "post", answers: number[]): void;
  /** Chiamata quando tutte le missioni sono completate e il giocatore conferma: fase "postQuiz". */
  finishGame(): void;

  /**
   * Il giocatore prova a entrare in un luogo dalla città: consuma TRAVEL_MINUTES.
   * Se è chiuso: ok=false, perde CLOSED_OFFICE_PATIENCE, notifica con gli orari. Se aperto: location = placeId.
   */
  tryEnterPlace(placeId: string): { ok: boolean };
  /** Torna in città (location = "citta"). */
  exitPlace(): void;
  /** Avvia il dialogo dell'interactable (id da places.json) del luogo corrente. */
  interact(interactableId: string): void;
  /** Avvia il dialogo di un'app dello smartphone e chiude il pannello. */
  openPhoneApp(appId: string): void;

  /** Sceglie un'opzione del nodo corrente (index da DialogueView.choices). */
  choose(index: number): void;
  /** Prosegue da un nodo senza scelte. */
  advance(): void;

  markMessageRead(id: string): void;
  dismissNotification(id: number): void;
  setPanel(panel: UiPanel): void;
}

export interface GameStore extends GameState, GameActions {
  /** Pannello UI aperto (non salvato). */
  panel: UiPanel;
}

/** Selettore: vista del dialogo corrente o null. Implementato in gameStore.ts come `selectDialogueView`. */
export type DialogueViewSelector = (state: GameStore) => DialogueView | null;
