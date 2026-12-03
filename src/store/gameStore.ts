/**
 * Store Zustand del gioco: unico ponte tra motore puro, mondo Phaser e UI React.
 * Ogni azione delega al motore (src/engine) con i contenuti reali; la logica sta lì ed è
 * testata in tests/engine. Salvataggio automatico su localStorage (middleware persist).
 */
import { useMemo } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { content } from "../content";
import {
  advanceDialogue,
  chooseOption,
  getDialogueView,
  startInteraction,
  startPhoneApp,
} from "../engine/dialogue";
import { dismissNotification, markMessageRead } from "../engine/effects";
import {
  createInitialState,
  enterPlace,
  exitPlace,
  finishGame,
  startNewGame,
  submitQuiz,
  syncWithContent,
} from "../engine/missions";
import { type DialogueView, type GameState, SAVE_VERSION } from "../engine/state";
import type { DialogueViewSelector, GameStore } from "./types";

/** Ciò che viene salvato: lo stato di gioco senza le notifiche (transitorie). */
type SavedGame = Omit<GameState, "notifications">;

function toSaved(s: GameState): SavedGame {
  return {
    version: s.version,
    phase: s.phase,
    clock: s.clock,
    money: s.money,
    patience: s.patience,
    documents: s.documents,
    flags: s.flags,
    missions: s.missions,
    unlockedCards: s.unlockedCards,
    messages: s.messages,
    errors: s.errors,
    quiz: s.quiz,
    location: s.location,
    dialogue: s.dialogue,
    nextNotificationId: s.nextNotificationId,
  };
}

/** Estrae il solo GameState (senza azioni né panel) da passare al motore. */
function toGameState(s: GameState): GameState {
  return { ...toSaved(s), notifications: s.notifications };
}

function isSavedGame(value: unknown): value is SavedGame {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Partial<Record<keyof SavedGame, unknown>>;
  return (
    v.version === SAVE_VERSION &&
    typeof v.clock === "object" &&
    v.clock !== null &&
    typeof v.missions === "object" &&
    v.missions !== null &&
    typeof v.flags === "object" &&
    v.flags !== null &&
    Array.isArray(v.documents) &&
    Array.isArray(v.unlockedCards) &&
    Array.isArray(v.messages) &&
    Array.isArray(v.errors) &&
    typeof v.money === "number" &&
    typeof v.patience === "number" &&
    typeof v.location === "string"
  );
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => {
      /** Applica una funzione pura del motore; non aggiorna lo store se il motore non cambia nulla. */
      const update = (fn: (state: GameState) => GameState): void => {
        const prev = toGameState(get());
        const next = fn(prev);
        if (next !== prev) set(next);
      };

      return {
        ...createInitialState(content),
        panel: null,

        newGame: () => set({ ...startNewGame(content), panel: null }),
        submitQuiz: (kind, answers) => update((s) => submitQuiz(s, content, kind, answers)),
        finishGame: () => update((s) => finishGame(s, content)),

        tryEnterPlace: (placeId) => {
          const prev = toGameState(get());
          const result = enterPlace(prev, content, placeId);
          if (result.state !== prev) set(result.state);
          return { ok: result.ok };
        },
        exitPlace: () => update(exitPlace),
        interact: (interactableId) => update((s) => startInteraction(s, content, interactableId)),
        openPhoneApp: (appId) => {
          const next = startPhoneApp(toGameState(get()), content, appId);
          set({ ...next, panel: null });
        },

        choose: (index) => update((s) => chooseOption(s, content, index)),
        advance: () => update((s) => advanceDialogue(s, content)),

        markMessageRead: (id) => update((s) => markMessageRead(s, id)),
        dismissNotification: (id) => update((s) => dismissNotification(s, id)),
        setPanel: (panel) => set({ panel }),
      };
    },
    {
      name: "maggiorenne-save",
      version: SAVE_VERSION,
      // Si salvano solo i dati di gioco: niente azioni, niente panel, niente notifiche.
      partialize: (s) => toSaved(s),
      // Salvataggio di un'altra versione: lo si scarta e si riparte da una partita nuova.
      migrate: () => toSaved(createInitialState(content)),
      merge: (persisted, current) => {
        if (!isSavedGame(persisted)) return { ...current, notifications: [], panel: null };
        try {
          const loaded = syncWithContent(
            { ...toGameState(current), ...persisted, notifications: [] },
            content,
          );
          return { ...current, ...loaded, notifications: [], panel: null };
        } catch (error) {
          console.warn("[maggiorenne] Salvataggio non compatibile, scartato.", error);
          return { ...current, notifications: [], panel: null };
        }
      },
    },
  ),
);

/**
 * Vista del dialogo corrente, o null.
 * ATTENZIONE: restituisce un oggetto NUOVO a ogni chiamata. Con Zustand 5,
 * `useGameStore(selectDialogueView)` in un componente React causerebbe un ciclo infinito di
 * render (e `useShallow` non basta, perché `choices` è un array di oggetti nuovi).
 * Nei componenti usare `useDialogueView()`; questo selettore va bene fuori da React
 * (es. `selectDialogueView(useGameStore.getState())` nei test o in Phaser).
 */
export const selectDialogueView: DialogueViewSelector = (s) => getDialogueView(s, content);

/**
 * Hook React per la vista del dialogo corrente: ricalcolata solo quando cambiano le parti di
 * stato da cui dipende (dialogo corrente e input delle condizioni showIf/branches).
 */
export function useDialogueView(): DialogueView | null {
  const dialogue = useGameStore((s) => s.dialogue);
  const documents = useGameStore((s) => s.documents);
  const flags = useGameStore((s) => s.flags);
  const missions = useGameStore((s) => s.missions);
  const money = useGameStore((s) => s.money);
  return useMemo(
    () =>
      getDialogueView(
        { ...toGameState(useGameStore.getState()), dialogue, documents, flags, missions, money },
        content,
      ),
    [dialogue, documents, flags, missions, money],
  );
}
