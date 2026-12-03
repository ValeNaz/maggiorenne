/**
 * Interprete degli effetti dei contenuti (insieme chiuso, vedi schema.ts).
 * Funzioni pure: ogni effetto restituisce un nuovo stato (copia superficiale dei soli rami
 * modificati), l'input non viene mai mutato.
 */
import { getCard, getDocument, getMessage, getMission, getStep, HOME_LOCATION } from "./content";
import type { Content, Effect } from "./schema";
import {
  DAY_END_MINUTES,
  DAY_START_MINUTES,
  type GameState,
  MAX_PATIENCE,
  type MissionProgress,
  type NotificationKind,
} from "./state";

/**
 * Profondità massima di effetti annidati (onStart / onComplete / penalità di scadenza /
 * fine giornata a catena). Oltre, i contenuti contengono quasi certamente un ciclo.
 */
const MAX_EFFECT_DEPTH = 32;

/* ------------------------------------------------------------------------------------------ */
/* Notifiche e formattazione                                                                  */
/* ------------------------------------------------------------------------------------------ */

/** Accoda una notifica con id = nextNotificationId e incrementa il contatore. */
export function notify(state: GameState, kind: NotificationKind, text: string): GameState {
  return {
    ...state,
    notifications: [...state.notifications, { id: state.nextNotificationId, kind, text }],
    nextNotificationId: state.nextNotificationId + 1,
  };
}

export function dismissNotification(state: GameState, id: number): GameState {
  if (!state.notifications.some((n) => n.id === id)) return state;
  return { ...state, notifications: state.notifications.filter((n) => n.id !== id) };
}

export function markMessageRead(state: GameState, id: string): GameState {
  if (!state.messages.some((m) => m.id === id && !m.read)) return state;
  return {
    ...state,
    messages: state.messages.map((m) => (m.id === id ? { ...m, read: true } : m)),
  };
}

/** Importo in stile italiano: 1234.5 → "1.234,50 €"; negativo con il segno meno "−". */
export function formatMoney(amount: number): string {
  const cents = Math.round(Math.abs(amount) * 100);
  const euros = String(Math.floor(cents / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const sign = amount < 0 && cents > 0 ? "−" : "";
  return `${sign}${euros},${String(cents % 100).padStart(2, "0")} €`;
}

/** Come formatMoney ma con il segno sempre esplicito: "+16,00 €" / "−16,00 €". */
export function formatMoneyDelta(amount: number): string {
  return amount < 0 ? formatMoney(amount) : `+${formatMoney(amount)}`;
}

const roundCents = (value: number) => Math.round(value * 100) / 100;

/* ------------------------------------------------------------------------------------------ */
/* Missioni                                                                                   */
/* ------------------------------------------------------------------------------------------ */

function progressOf(state: GameState, missionId: string): MissionProgress {
  const progress = state.missions[missionId];
  if (!progress) throw new Error(`Stato della missione "${missionId}" mancante nel salvataggio`);
  return progress;
}

function setProgress(state: GameState, missionId: string, progress: MissionProgress): GameState {
  return { ...state, missions: { ...state.missions, [missionId]: progress } };
}

/** Ogni missione "locked" i cui `requires` sono tutti completati diventa "available". */
export function unlockAvailableMissions(state: GameState, content: Content): GameState {
  let s = state;
  for (const mission of content.missions) {
    const progress = s.missions[mission.id];
    if (progress?.status !== "locked") continue;
    if (mission.requires.every((req) => s.missions[req]?.status === "completed")) {
      s = setProgress(s, mission.id, { ...progress, status: "available" });
      s = notify(s, "mission", `Nuova missione disponibile: ${mission.title}`);
    }
  }
  return s;
}

/* ------------------------------------------------------------------------------------------ */
/* Interprete                                                                                 */
/* ------------------------------------------------------------------------------------------ */

/** Applica gli effetti in ordine e restituisce il nuovo stato. */
export function applyEffects(state: GameState, content: Content, effects: Effect[]): GameState {
  return runEffects(state, content, effects, 0);
}

function runEffects(
  state: GameState,
  content: Content,
  effects: Effect[],
  depth: number,
): GameState {
  if (depth > MAX_EFFECT_DEPTH) {
    throw new Error(
      `Catena di effetti troppo profonda (>${MAX_EFFECT_DEPTH} livelli): controlla onStart/onComplete/penalty dei contenuti, probabilmente c'è un ciclo`,
    );
  }
  let s = state;
  for (const effect of effects) s = applyEffect(s, content, effect, depth);
  return s;
}

function unlockCard(state: GameState, content: Content, cardId: string): GameState {
  const card = getCard(content, cardId);
  if (state.unlockedCards.includes(card.id)) return state;
  return notify(
    { ...state, unlockedCards: [...state.unlockedCards, card.id] },
    "card",
    `Nuova scheda nel Vademecum: ${card.title}`,
  );
}

/**
 * Passa al giorno successivo (8:00, pazienza piena, a casa) e controlla le scadenze.
 * Non tocca `dialogue`: un dialogo aperto resta aperto sul nodo corrente.
 */
function rollDay(state: GameState, content: Content, depth: number): GameState {
  const next: GameState = {
    ...state,
    clock: { day: state.clock.day + 1, minutes: DAY_START_MINUTES },
    patience: MAX_PATIENCE,
    location: HOME_LOCATION,
  };
  return checkDeadlines(next, content, depth);
}

/**
 * Per ogni missione attiva con scadenza non ancora sanzionata: se oggi è oltre
 * startedDay + deadline.days, segna la penalità come applicata (PRIMA di applicarla, così una
 * penalità che fa finire la giornata non può riapplicarsi) e applica `deadline.penalty`.
 */
function checkDeadlines(state: GameState, content: Content, depth: number): GameState {
  let s = state;
  for (const mission of content.missions) {
    const progress = s.missions[mission.id];
    if (
      !mission.deadline ||
      !progress ||
      progress.status !== "active" ||
      progress.deadlinePenaltyApplied ||
      progress.startedDay === null
    ) {
      continue;
    }
    if (s.clock.day > progress.startedDay + mission.deadline.days) {
      s = setProgress(s, mission.id, { ...progress, deadlinePenaltyApplied: true });
      s = notify(s, "bad", `Scadenza superata: ${mission.title}`);
      s = runEffects(s, content, mission.deadline.penalty, depth + 1);
    }
  }
  return s;
}

function applyEffect(state: GameState, content: Content, e: Effect, depth: number): GameState {
  const s = state;
  switch (e.type) {
    case "giveDocument": {
      const doc = getDocument(content, e.id);
      if (s.documents.includes(doc.id)) return s;
      return notify(
        { ...s, documents: [...s.documents, doc.id] },
        "document",
        `Nuovo documento: ${doc.name}`,
      );
    }

    case "removeDocument": {
      const doc = getDocument(content, e.id);
      if (!s.documents.includes(doc.id)) return s;
      return { ...s, documents: s.documents.filter((d) => d !== doc.id) };
    }

    case "setFlag":
      return { ...s, flags: { ...s.flags, [e.id]: e.value ?? true } };

    case "time": {
      const minutes = s.clock.minutes + e.minutes;
      const next: GameState = { ...s, clock: { ...s.clock, minutes } };
      if (minutes < DAY_END_MINUTES) return next;
      return rollDay(
        notify(next, "info", "Si è fatto tardi: gli uffici sono chiusi e torni a casa. A domani!"),
        content,
        depth,
      );
    }

    case "money": {
      if (e.amount === 0) return s;
      return notify(
        { ...s, money: roundCents(s.money + e.amount) },
        e.amount < 0 ? "bad" : "good",
        formatMoneyDelta(e.amount),
      );
    }

    case "patience": {
      const patience = Math.min(MAX_PATIENCE, Math.max(0, s.patience + e.amount));
      const next: GameState = { ...s, patience };
      if (patience > 0 || e.amount >= 0) return next;
      return rollDay(
        notify(next, "bad", "Hai finito la pazienza… Per oggi basta: torni a casa a riposare."),
        content,
        depth,
      );
    }

    case "unlockCard":
      return unlockCard(s, content, e.id);

    case "startMission": {
      const mission = getMission(content, e.id);
      const progress = progressOf(s, mission.id);
      if (progress.status !== "available" && progress.status !== "locked") return s;
      const started = notify(
        setProgress(s, mission.id, { ...progress, status: "active", startedDay: s.clock.day }),
        "mission",
        `Nuova missione: ${mission.title}`,
      );
      return runEffects(started, content, mission.onStart, depth + 1);
    }

    case "completeStep": {
      const mission = getMission(content, e.missionId);
      const step = getStep(mission, e.stepId);
      const progress = progressOf(s, mission.id);
      if (progress.status !== "active" || progress.doneSteps.includes(step.id)) return s;
      const doneSteps = [...progress.doneSteps, step.id];
      let next = notify(
        setProgress(s, mission.id, { ...progress, doneSteps }),
        "good",
        `Fatto: ${step.title}`,
      );
      if (!mission.steps.every((st) => doneSteps.includes(st.id))) return next;
      next = setProgress(next, mission.id, {
        ...progressOf(next, mission.id),
        status: "completed",
        completedDay: next.clock.day,
      });
      next = notify(next, "mission", `Missione completata: ${mission.title}`);
      next = runEffects(next, content, mission.onComplete, depth + 1);
      return unlockAvailableMissions(next, content);
    }

    case "recordError": {
      if (e.cardId !== undefined) getCard(content, e.cardId);
      const next: GameState = {
        ...s,
        errors: [
          ...s.errors,
          { id: e.id, label: e.label, cardId: e.cardId ?? null, day: s.clock.day },
        ],
      };
      return e.cardId === undefined ? next : unlockCard(next, content, e.cardId);
    }

    case "phoneMessage": {
      const message = getMessage(content, e.id);
      if (s.messages.some((m) => m.id === message.id)) return s;
      return notify(
        { ...s, messages: [...s.messages, { id: message.id, day: s.clock.day, read: false }] },
        "message",
        `Nuovo messaggio da ${message.from}`,
      );
    }

    case "endDay":
      return rollDay(s, content, depth);

    default:
      throw new Error(`Effetto sconosciuto: ${JSON.stringify(e satisfies never)}`);
  }
}
