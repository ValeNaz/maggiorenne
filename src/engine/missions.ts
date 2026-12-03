/**
 * Stato iniziale, missioni, fasi della partita e spostamenti tra i luoghi.
 * Funzioni pure: (state, content, ...) => nuovo state.
 */
import { formatHours, isPlaceOpen } from "./clock";
import { CITY_LOCATION, getPlace, HOME_LOCATION, own } from "./content";
import { applyEffects, notify, unlockAvailableMissions } from "./effects";
import type { Content, Mission, MissionStatus } from "./schema";
import {
  CLOSED_OFFICE_PATIENCE,
  DAY_START_MINUTES,
  type GameState,
  MAX_PATIENCE,
  type MissionProgress,
  SAVE_VERSION,
  TRAVEL_MINUTES,
} from "./state";

/* ------------------------------------------------------------------------------------------ */
/* Stato iniziale                                                                             */
/* ------------------------------------------------------------------------------------------ */

export function initialMissionStatus(mission: Mission): MissionStatus {
  return mission.requires.length === 0 ? "available" : "locked";
}

function freshProgress(mission: Mission): MissionProgress {
  return {
    status: initialMissionStatus(mission),
    startedDay: null,
    completedDay: null,
    doneSteps: [],
    deadlinePenaltyApplied: false,
  };
}

/**
 * Stato di una partita nuova, in fase "title". NON applica config.onNewGame: lo fa
 * submitQuiz("pre") quando il giocatore inizia davvero a giocare.
 */
export function createInitialState(content: Content): GameState {
  return {
    version: SAVE_VERSION,
    phase: "title",
    clock: { day: 1, minutes: DAY_START_MINUTES },
    money: content.config.startMoney,
    patience: MAX_PATIENCE,
    documents: [],
    flags: {},
    missions: Object.fromEntries(content.missions.map((m) => [m.id, freshProgress(m)])),
    unlockedCards: [],
    messages: [],
    errors: [],
    quiz: { pre: null, post: null },
    location: HOME_LOCATION,
    dialogue: null,
    notifications: [],
    nextNotificationId: 1,
  };
}

/** Azione "Nuova partita": stato iniziale in fase "preQuiz". */
export function startNewGame(content: Content): GameState {
  return { ...createInitialState(content), phase: "preQuiz" };
}

/**
 * Riallinea un salvataggio ai contenuti attuali (che possono essere cambiati senza cambiare
 * SAVE_VERSION): aggiunge le missioni nuove, scarta id non più esistenti, chiude un dialogo
 * il cui nodo non esiste più, ricalcola le missioni disponibili.
 */
export function syncWithContent(state: GameState, content: Content): GameState {
  const missions: Record<string, MissionProgress> = {};
  for (const m of content.missions) missions[m.id] = state.missions[m.id] ?? freshProgress(m);
  const dialogue =
    state.dialogue &&
    own(own(content.dialogues, state.dialogue.dialogueId)?.nodes ?? {}, state.dialogue.nodeId)
      ? state.dialogue
      : null;
  const knownLocation =
    state.location === CITY_LOCATION || content.places.some((p) => p.id === state.location);
  return unlockAvailableMissions(
    {
      ...state,
      missions,
      dialogue,
      documents: state.documents.filter((id) => Object.hasOwn(content.documents, id)),
      unlockedCards: state.unlockedCards.filter((id) => Object.hasOwn(content.cards, id)),
      messages: state.messages.filter((m) => Object.hasOwn(content.messages, m.id)),
      location: knownLocation ? state.location : HOME_LOCATION,
    },
    content,
  );
}

/* ------------------------------------------------------------------------------------------ */
/* Selettori                                                                                  */
/* ------------------------------------------------------------------------------------------ */

export function allMissionsCompleted(state: GameState, content: Content): boolean {
  return content.missions.every((m) => state.missions[m.id]?.status === "completed");
}

export function activeMissions(state: GameState, content: Content): Mission[] {
  return content.missions.filter((m) => state.missions[m.id]?.status === "active");
}

/** Missioni da mostrare al giocatore (non bloccate), nell'ordine dei contenuti. */
export function visibleMissions(state: GameState, content: Content): Mission[] {
  return content.missions.filter((m) => {
    const status = state.missions[m.id]?.status;
    return status !== undefined && status !== "locked";
  });
}

/**
 * Ultimo giorno utile per completare la missione (startedDay + deadline.days): la penalità
 * scatta all'inizio del giorno successivo. null se senza scadenza o non ancora avviata.
 */
export function missionDeadlineDay(state: GameState, mission: Mission): number | null {
  const startedDay = state.missions[mission.id]?.startedDay ?? null;
  if (!mission.deadline || startedDay === null) return null;
  return startedDay + mission.deadline.days;
}

/** Numero di risposte corrette; null (quiz non svolto) → 0. */
export function quizScore(content: Content, answers: number[] | null): number {
  if (!answers) return 0;
  return content.quiz.questions.filter((q, i) => answers[i] === q.correct).length;
}

/* ------------------------------------------------------------------------------------------ */
/* Fasi della partita                                                                         */
/* ------------------------------------------------------------------------------------------ */

/**
 * "pre" (solo in fase preQuiz): salva le risposte, fase "playing", applica config.onNewGame.
 * "post" (solo in fase postQuiz): salva le risposte, fase "recap".
 * In una fase diversa è un no-op (protegge da doppi invii della UI).
 */
export function submitQuiz(
  state: GameState,
  content: Content,
  kind: "pre" | "post",
  answers: number[],
): GameState {
  if (answers.length !== content.quiz.questions.length) {
    throw new Error(
      `Quiz: attese ${content.quiz.questions.length} risposte, ricevute ${answers.length}`,
    );
  }
  if (kind === "pre") {
    if (state.phase !== "preQuiz") return state;
    return applyEffects(
      { ...state, phase: "playing", quiz: { ...state.quiz, pre: [...answers] } },
      content,
      content.config.onNewGame,
    );
  }
  if (state.phase !== "postQuiz") return state;
  return { ...state, phase: "recap", quiz: { ...state.quiz, post: [...answers] } };
}

/** Fase "postQuiz", solo se si sta giocando e tutte le missioni sono completate; altrimenti no-op. */
export function finishGame(state: GameState, content: Content): GameState {
  if (state.phase !== "playing" || !allMissionsCompleted(state, content)) return state;
  return { ...state, phase: "postQuiz" };
}

/* ------------------------------------------------------------------------------------------ */
/* Spostamenti                                                                                */
/* ------------------------------------------------------------------------------------------ */

/**
 * Il giocatore prova a entrare in un luogo dalla città.
 * - dialogo aperto → nulla cambia, ok=false;
 * - già dentro quel luogo → nulla cambia, ok=true;
 * - si spendono TRAVEL_MINUTES; se così la giornata finisce (si è a casa, giorno dopo) → ok=false;
 * - luogo chiuso → notifica "bad" con gli orari, −CLOSED_OFFICE_PATIENCE pazienza, ok=false;
 * - altrimenti location = placeId, ok=true.
 */
export function enterPlace(
  state: GameState,
  content: Content,
  placeId: string,
): { state: GameState; ok: boolean } {
  const place = getPlace(content, placeId);
  if (state.dialogue) return { state, ok: false };
  if (state.location === place.id) return { state, ok: true };

  const travelled = applyEffects(state, content, [{ type: "time", minutes: TRAVEL_MINUTES }]);
  if (travelled.clock.day !== state.clock.day) return { state: travelled, ok: false };

  if (!isPlaceOpen(place, travelled.clock)) {
    const warned = notify(travelled, "bad", `${place.name} è chiuso. Orari: ${formatHours(place)}`);
    return {
      state: applyEffects(warned, content, [{ type: "patience", amount: -CLOSED_OFFICE_PATIENCE }]),
      ok: false,
    };
  }
  return { state: { ...travelled, location: place.id }, ok: true };
}

/** Torna in città. No-op con un dialogo aperto. */
export function exitPlace(state: GameState): GameState {
  if (state.dialogue || state.location === CITY_LOCATION) return state;
  return { ...state, location: CITY_LOCATION };
}
