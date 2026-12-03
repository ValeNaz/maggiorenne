/**
 * CONTRATTO DELLO STATO — stato di gioco serializzabile (JSON puro, niente classi).
 * Le funzioni del motore sono pure: (state, content, ...) => nuovo state, senza mutare l'input.
 */
import type { MissionStatus } from "./schema";

export const SAVE_VERSION = 1;
/** La giornata inizia alle 8:00 e finisce forzatamente alle 22:00. */
export const DAY_START_MINUTES = 8 * 60;
export const DAY_END_MINUTES = 22 * 60;
export const MAX_PATIENCE = 100;
/** Costo in minuti dello spostamento verso un luogo. */
export const TRAVEL_MINUTES = 15;
/** Pazienza persa trovando un ufficio chiuso. */
export const CLOSED_OFFICE_PATIENCE = 10;

export type GamePhase = "title" | "preQuiz" | "playing" | "postQuiz" | "recap";

export interface ClockState {
  /** 1 = primo giorno di gioco, che è un lunedì. */
  day: number;
  /** Minuti dalla mezzanotte. */
  minutes: number;
}

export interface MissionProgress {
  status: MissionStatus;
  startedDay: number | null;
  completedDay: number | null;
  doneSteps: string[];
  deadlinePenaltyApplied: boolean;
}

export interface DeliveredMessage {
  id: string;
  day: number;
  read: boolean;
}

export interface PlayerError {
  id: string;
  label: string;
  cardId: string | null;
  day: number;
}

export type NotificationKind =
  | "info"
  | "good"
  | "bad"
  | "document"
  | "card"
  | "mission"
  | "message";

/** Avviso transitorio per la UI (toast). Generato dal motore, non salvato. */
export interface GameNotification {
  /** Univoco e crescente. */
  id: number;
  kind: NotificationKind;
  text: string;
}

export interface GameState {
  version: number;
  phase: GamePhase;
  clock: ClockState;
  money: number;
  patience: number;
  documents: string[];
  flags: Record<string, boolean>;
  /** Una voce per ogni missione dei contenuti. */
  missions: Record<string, MissionProgress>;
  unlockedCards: string[];
  messages: DeliveredMessage[];
  errors: PlayerError[];
  /** Indice dell'opzione scelta per ogni domanda, nell'ordine di quiz.json. */
  quiz: { pre: number[] | null; post: number[] | null };
  /** Id del luogo in cui si trova il giocatore, oppure "citta". */
  location: string;
  /** Dialogo in corso; null = nessuno. */
  dialogue: { dialogueId: string; nodeId: string } | null;
  notifications: GameNotification[];
  nextNotificationId: number;
}

/** Ciò che la UI mostra del nodo corrente. `index` è la posizione nell'array choices del nodo. */
export interface DialogueView {
  dialogueId: string;
  speaker: string | null;
  text: string;
  /** Vuoto se il nodo non ha scelte: la UI mostra "Continua" e chiama advance(). */
  choices: { index: number; text: string }[];
}
