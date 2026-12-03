/**
 * CONTRATTO — stato transitorio condiviso tra mondo Phaser e UI React (non salvato).
 * Phaser scrive `prompt`; la UI mostra un pulsante che chiama `requestInteract()`;
 * Phaser osserva `interactRequests` e reagisce come alla pressione del tasto di interazione.
 */
import { create } from "zustand";

export interface WorldPrompt {
  /** Testo dell'azione disponibile, es. "Parla con Usciere", "Entra: Tabaccheria", "Esci". */
  label: string;
}

export interface WorldStore {
  /** Azione disponibile vicino al giocatore; null = nessuna. */
  prompt: WorldPrompt | null;
  /** Contatore incrementato a ogni richiesta di interazione dalla UI. */
  interactRequests: number;
  setPrompt(prompt: WorldPrompt | null): void;
  requestInteract(): void;
}

export const useWorldStore = create<WorldStore>()((set) => ({
  prompt: null,
  interactRequests: 0,
  setPrompt: (prompt) => set((s) => (s.prompt?.label === prompt?.label ? s : { prompt })),
  requestInteract: () => set((s) => ({ interactRequests: s.interactRequests + 1 })),
}));
