/**
 * CONTRATTO DEI CONTENUTI — schemi Zod di tutti i file in src/content.
 * Condizioni ed effetti sono un insieme chiuso: per aggiungerne uno nuovo si modifica
 * questo file e il relativo interprete in engine/.
 */
import { z } from "zod";

const id = z.string().regex(/^[a-z0-9-]+$/, "id: solo minuscole, cifre e trattini");

export const MISSION_STATUSES = ["locked", "available", "active", "completed"] as const;
export const missionStatusSchema = z.enum(MISSION_STATUSES);

/** Tutte le condizioni di una lista devono essere vere (AND). */
export const conditionSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("hasDocument"), id }),
  z.strictObject({ type: z.literal("lacksDocument"), id }),
  /** value default true. Un flag mai impostato vale false. */
  z.strictObject({ type: z.literal("flag"), id, value: z.boolean().default(true) }),
  z.strictObject({ type: z.literal("moneyAtLeast"), amount: z.number().nonnegative() }),
  z.strictObject({ type: z.literal("missionStatus"), id, status: missionStatusSchema }),
  z.strictObject({ type: z.literal("stepDone"), missionId: id, stepId: id }),
  z.strictObject({ type: z.literal("stepNotDone"), missionId: id, stepId: id }),
]);

export const effectSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("giveDocument"), id }),
  z.strictObject({ type: z.literal("removeDocument"), id }),
  z.strictObject({ type: z.literal("setFlag"), id, value: z.boolean().default(true) }),
  /** Fa avanzare l'orologio. */
  z.strictObject({ type: z.literal("time"), minutes: z.number().int().positive() }),
  /** Importo con segno, in euro: negativo = spesa. */
  z.strictObject({ type: z.literal("money"), amount: z.number() }),
  /** Variazione con segno; la pazienza resta tra 0 e 100. */
  z.strictObject({ type: z.literal("patience"), amount: z.number().int() }),
  /** Sblocca una scheda del Vademecum. */
  z.strictObject({ type: z.literal("unlockCard"), id }),
  z.strictObject({ type: z.literal("startMission"), id }),
  z.strictObject({ type: z.literal("completeStep"), missionId: id, stepId: id }),
  /** Registra un errore del giocatore (riepilogo finale). cardId = scheda che lo spiega. */
  z.strictObject({ type: z.literal("recordError"), id, label: z.string(), cardId: id.optional() }),
  /** Recapita un messaggio sullo smartphone. */
  z.strictObject({ type: z.literal("phoneMessage"), id }),
  /** Termina la giornata: si riparte il giorno dopo alle 8:00 con pazienza piena. */
  z.strictObject({ type: z.literal("endDay") }),
]);

export const choiceSchema = z.strictObject({
  text: z.string().min(1),
  /** La scelta compare solo se le condizioni sono vere. */
  showIf: z.array(conditionSchema).optional(),
  effects: z.array(effectSchema).optional(),
  /** Nodo successivo; null = fine dialogo. */
  next: id.nullable(),
});

export const dialogueNodeSchema = z.strictObject({
  /** Nome di chi parla; assente = narratore. */
  speaker: z.string().optional(),
  text: z.string().min(1),
  /**
   * Valutati all'ingresso nel nodo, PRIMA di mostrarlo: il primo ramo con condizioni vere
   * reindirizza a `next` (il testo e gli effetti di questo nodo vengono saltati).
   * Serve per i controlli allo sportello ("ha portato la fototessera?").
   */
  branches: z.array(z.strictObject({ if: z.array(conditionSchema).min(1), next: id })).optional(),
  /** Applicati quando il nodo viene mostrato. */
  effects: z.array(effectSchema).optional(),
  /** Se presenti, il giocatore sceglie. Altrimenti si prosegue su `next`. */
  choices: z.array(choiceSchema).min(1).optional(),
  /** Usato solo senza `choices`. Assente o null = fine dialogo. */
  next: id.nullable().optional(),
});

export const dialogueSchema = z.strictObject({
  id,
  start: id,
  nodes: z.record(id, dialogueNodeSchema),
});

export const missionSchema = z.strictObject({
  id,
  title: z.string(),
  area: z.string(),
  summary: z.string(),
  /** Missioni che devono essere completate prima che questa diventi disponibile. */
  requires: z.array(id).default([]),
  /** Passi in ordine consigliato; la missione è completata quando tutti sono fatti. */
  steps: z
    .array(z.strictObject({ id, title: z.string(), hint: z.string().optional() }))
    .min(1),
  /** Giorni dall'avvio entro cui completarla; allo scadere si applica `penalty` una volta. */
  deadline: z
    .strictObject({ days: z.number().int().positive(), penalty: z.array(effectSchema) })
    .optional(),
  onStart: z.array(effectSchema).default([]),
  onComplete: z.array(effectSchema).default([]),
});

export const documentSchema = z.strictObject({
  id,
  name: z.string(),
  description: z.string(),
  icon: z.string(),
  kind: z.enum(["physical", "digital"]),
});

/** Minuti dalla mezzanotte; days: 0 = lunedì … 6 = domenica. */
export const openingSlotSchema = z.strictObject({
  days: z.array(z.number().int().min(0).max(6)).min(1),
  open: z.number().int().min(0).max(1440),
  close: z.number().int().min(0).max(1440),
});

export const placeSchema = z.strictObject({
  id,
  name: z.string(),
  description: z.string(),
  /** null = sempre aperto. */
  hours: z.array(openingSlotSchema).nullable(),
  interactables: z.array(
    z.strictObject({ id, name: z.string(), kind: z.enum(["npc", "object"]), dialogueId: id }),
  ),
});

export const cardSchema = z.strictObject({
  id,
  title: z.string(),
  area: z.string(),
  /** Testo semplice, paragrafi separati da \n\n. */
  body: z.string(),
  source: z.strictObject({ name: z.string(), url: z.url() }),
  /** Data di verifica della fonte, AAAA-MM-GG. */
  verifiedOn: z.iso.date(),
});

export const messageSchema = z.strictObject({
  id,
  from: z.string(),
  text: z.string(),
});

/** App dello smartphone: aprirla avvia un dialogo. */
export const phoneAppSchema = z.strictObject({
  id,
  name: z.string(),
  icon: z.string(),
  dialogueId: id,
  showIf: z.array(conditionSchema).optional(),
});

export const quizSchema = z.strictObject({
  questions: z
    .array(
      z.strictObject({
        id,
        text: z.string(),
        options: z.array(z.string()).min(2),
        correct: z.number().int().nonnegative(),
        cardId: id.optional(),
      }),
    )
    .min(1),
});

/** Parametri di partenza della partita (src/content/game.json). */
export const gameConfigSchema = z.strictObject({
  startMoney: z.number(),
  /** Effetti applicati a inizio partita (documenti iniziali, prima missione, messaggi). */
  onNewGame: z.array(effectSchema),
});

export type MissionStatus = z.infer<typeof missionStatusSchema>;
export type Condition = z.infer<typeof conditionSchema>;
export type Effect = z.infer<typeof effectSchema>;
export type Choice = z.infer<typeof choiceSchema>;
export type DialogueNode = z.infer<typeof dialogueNodeSchema>;
export type Dialogue = z.infer<typeof dialogueSchema>;
export type Mission = z.infer<typeof missionSchema>;
export type DocumentDef = z.infer<typeof documentSchema>;
export type OpeningSlot = z.infer<typeof openingSlotSchema>;
export type Place = z.infer<typeof placeSchema>;
export type Card = z.infer<typeof cardSchema>;
export type Message = z.infer<typeof messageSchema>;
export type PhoneApp = z.infer<typeof phoneAppSchema>;
export type Quiz = z.infer<typeof quizSchema>;
export type GameConfig = z.infer<typeof gameConfigSchema>;

/** Contenuti validati e indicizzati per id. Le missioni mantengono l'ordine dei file. */
export interface Content {
  config: GameConfig;
  missions: Mission[];
  dialogues: Record<string, Dialogue>;
  documents: Record<string, DocumentDef>;
  places: Place[];
  cards: Record<string, Card>;
  messages: Record<string, Message>;
  phoneApps: PhoneApp[];
  quiz: Quiz;
}
