/**
 * Contenuti finti per i test del motore. NON usare i contenuti reali (src/content): i test
 * devono restare stabili mentre i contenuti cambiano.
 */
import type { z } from "zod";
import { buildContent } from "../../src/engine/content";
import { createInitialState, startNewGame, submitQuiz } from "../../src/engine/missions";
import type {
  Content,
  cardSchema,
  dialogueSchema,
  documentSchema,
  gameConfigSchema,
  messageSchema,
  missionSchema,
  phoneAppSchema,
  placeSchema,
  quizSchema,
} from "../../src/engine/schema";
import type { GameState } from "../../src/engine/state";

export interface RawFixture {
  config: z.input<typeof gameConfigSchema>;
  missions: z.input<typeof missionSchema>[];
  dialogues: z.input<typeof dialogueSchema>[];
  documents: z.input<typeof documentSchema>[];
  places: z.input<typeof placeSchema>[];
  cards: z.input<typeof cardSchema>[];
  messages: z.input<typeof messageSchema>[];
  phoneApps: z.input<typeof phoneAppSchema>[];
  quiz: z.input<typeof quizSchema>;
}

const BASE: RawFixture = {
  config: {
    startMoney: 50,
    onNewGame: [
      { type: "startMission", id: "identita" },
      { type: "phoneMessage", id: "benvenuto" },
    ],
  },
  missions: [
    {
      id: "identita",
      title: "Chi sei, online?",
      area: "Identità digitale",
      summary: "Fai la carta d'identità elettronica.",
      steps: [
        { id: "foto", title: "Fare le fototessere" },
        { id: "cie", title: "Richiedere la CIE", hint: "Serve la foto." },
      ],
      deadline: {
        days: 2,
        penalty: [
          { type: "money", amount: -10 },
          {
            type: "recordError",
            id: "ritardo-cie",
            label: "CIE richiesta in ritardo",
            cardId: "card-scadenze",
          },
        ],
      },
      onStart: [{ type: "phoneMessage", id: "promemoria" }],
      onComplete: [{ type: "unlockCard", id: "card-cie" }],
    },
    {
      id: "sanita",
      title: "Il medico non è per sempre",
      area: "Sanità",
      summary: "Scegli il medico di base.",
      requires: ["identita"],
      steps: [{ id: "medico", title: "Scegliere il medico" }],
    },
  ],
  dialogues: [
    {
      id: "sportello",
      start: "start",
      nodes: {
        start: {
          speaker: "Impiegata",
          text: "Buongiorno, mi dica.",
          branches: [{ if: [{ type: "hasDocument", id: "cie" }], next: "gia-fatto" }],
          effects: [{ type: "time", minutes: 30 }],
          choices: [
            {
              text: "Ecco la mia fototessera",
              showIf: [{ type: "hasDocument", id: "foto" }],
              effects: [
                { type: "removeDocument", id: "foto" },
                { type: "giveDocument", id: "cie" },
                { type: "money", amount: -16.79 },
                { type: "completeStep", missionId: "identita", stepId: "cie" },
              ],
              next: "fatto",
            },
            {
              text: "Foto? Quale foto?",
              effects: [
                {
                  type: "recordError",
                  id: "senza-foto",
                  label: "Allo sportello senza fototessera",
                  cardId: "card-foto",
                },
              ],
              next: "torni-domani",
            },
            {
              text: "Pago in contanti, subito",
              showIf: [{ type: "moneyAtLeast", amount: 1000 }],
              next: null,
            },
          ],
        },
        "gia-fatto": {
          speaker: "Impiegata",
          text: "Ma lei ha già la CIE!",
          effects: [{ type: "setFlag", id: "visto-gia-fatto" }],
          next: null,
        },
        fatto: { speaker: "Impiegata", text: "Ecco la ricevuta.", next: "saluti" },
        saluti: { text: "Esci soddisfatto." },
        "torni-domani": {
          speaker: "Impiegata",
          text: "Senza foto non si può. Torni domani.",
          effects: [{ type: "endDay" }],
          next: null,
        },
      },
    },
    {
      id: "letto",
      start: "start",
      nodes: {
        start: {
          text: "Vuoi dormire fino a domani?",
          choices: [
            { text: "Sì, dormi", effects: [{ type: "endDay" }], next: "sveglia" },
            { text: "No", next: null },
          ],
        },
        sveglia: { text: "Ti svegli riposato.", next: null },
      },
    },
    {
      id: "app-spid",
      start: "start",
      nodes: {
        start: {
          speaker: "App SPID",
          text: "Benvenuto su SPID.",
          branches: [{ if: [{ type: "flag", id: "spid-attivo" }], next: "attivo" }],
          choices: [
            {
              text: "Attiva SPID con la CIE",
              showIf: [
                { type: "hasDocument", id: "cie" },
                { type: "flag", id: "spid-attivo", value: false },
              ],
              effects: [
                { type: "giveDocument", id: "spid" },
                { type: "setFlag", id: "spid-attivo" },
              ],
              next: "attivo",
            },
          ],
        },
        attivo: { speaker: "App SPID", text: "Il tuo SPID è attivo.", next: null },
      },
    },
    {
      id: "cabina",
      start: "start",
      nodes: {
        start: {
          text: "Cabina fototessere: 8 euro.",
          choices: [
            {
              text: "Fai le foto",
              showIf: [{ type: "moneyAtLeast", amount: 8 }],
              effects: [
                { type: "money", amount: -8 },
                { type: "giveDocument", id: "foto" },
                { type: "completeStep", missionId: "identita", stepId: "foto" },
                { type: "time", minutes: 10 },
              ],
              next: "fatto",
            },
            { text: "Lascia stare", next: null },
          ],
        },
        fatto: { text: "Quattro foto identiche, tutte venute male.", next: null },
      },
    },
  ],
  documents: [
    {
      id: "foto",
      name: "Fototessera",
      description: "Quattro foto.",
      icon: "foto",
      kind: "physical",
    },
    {
      id: "cie",
      name: "Carta d'identità elettronica",
      description: "CIE.",
      icon: "cie",
      kind: "physical",
    },
    { id: "spid", name: "SPID", description: "Identità digitale.", icon: "spid", kind: "digital" },
  ],
  places: [
    {
      id: "casa",
      name: "Casa",
      description: "Casa tua.",
      hours: null,
      interactables: [{ id: "letto", name: "Letto", kind: "object", dialogueId: "letto" }],
    },
    {
      id: "comune",
      name: "Comune — Anagrafe",
      description: "Ufficio anagrafe.",
      hours: [
        { days: [0, 1, 2, 3, 4], open: 540, close: 780 },
        { days: [1, 3], open: 900, close: 1020 },
      ],
      interactables: [
        { id: "sportello", name: "Sportello", kind: "npc", dialogueId: "sportello" },
        { id: "cabina", name: "Cabina foto", kind: "object", dialogueId: "cabina" },
      ],
    },
  ],
  cards: [
    {
      id: "card-foto",
      title: "La fototessera",
      area: "Identità",
      body: "Serve una foto recente.\n\nFormato 35×45 mm.",
      source: { name: "Ministero dell'Interno", url: "https://www.cartaidentita.interno.gov.it/" },
      verifiedOn: "2026-11-30",
    },
    {
      id: "card-cie",
      title: "La CIE",
      area: "Identità",
      body: "La carta d'identità elettronica.",
      source: { name: "Ministero dell'Interno", url: "https://www.cartaidentita.interno.gov.it/" },
      verifiedOn: "2026-11-30",
    },
    {
      id: "card-scadenze",
      title: "Le scadenze",
      area: "Generale",
      body: "Le scadenze contano.",
      source: { name: "Esempio", url: "https://example.org/scadenze" },
      verifiedOn: "2026-11-30",
    },
  ],
  messages: [
    { id: "benvenuto", from: "Mamma", text: "Benvenuto nella vita adulta!" },
    { id: "promemoria", from: "Comune", text: "Ricorda la CIE." },
  ],
  phoneApps: [
    {
      id: "spid",
      name: "SPID",
      icon: "spid",
      dialogueId: "app-spid",
      showIf: [{ type: "missionStatus", id: "identita", status: "active" }],
    },
  ],
  quiz: {
    questions: [
      {
        id: "q1",
        text: "Cos'è la CIE?",
        options: ["Un bonus", "Un documento", "Un'app"],
        correct: 1,
        cardId: "card-cie",
      },
      { id: "q2", text: "Lo SPID serve per…", options: ["Accedere alla PA", "Pagare"], correct: 0 },
    ],
  },
};

/** Copia profonda e modificabile dei contenuti grezzi di test. */
export function makeRaw(): RawFixture {
  return structuredClone(BASE);
}

export const content: Content = buildContent(makeRaw());

/** Stato iniziale (fase "title", nessun onNewGame applicato). */
export function initialState(): GameState {
  return createInitialState(content);
}

/** Partita avviata: pre-quiz inviato, onNewGame applicato (missione "identita" attiva). */
export function playingState(): GameState {
  return submitQuiz(startNewGame(content), content, "pre", [1, 0]);
}

/** Stato con alcuni campi sovrascritti (copia superficiale). */
export function withState(base: GameState, patch: Partial<GameState>): GameState {
  return { ...base, ...patch };
}

/** Accesso a un array che deve avere quell'elemento (evita `!` con noUncheckedIndexedAccess). */
export function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) throw new Error(`Elemento ${index} mancante`);
  return item;
}

export function findById<T extends { id: string }>(items: readonly T[], id: string): T {
  const item = items.find((i) => i.id === id);
  if (!item) throw new Error(`Id "${id}" mancante nella fixture`);
  return item;
}

/** Nodo di un dialogo della fixture grezza, per modificarlo nei test di validazione. */
export function rawNode(raw: RawFixture, dialogueId: string, nodeId: string) {
  const node = findById(raw.dialogues, dialogueId).nodes[nodeId];
  if (!node) throw new Error(`Nodo "${nodeId}" mancante nella fixture`);
  return node;
}

/** Congela ricorsivamente un oggetto: qualunque mutazione lancia (i moduli ESM sono strict). */
export function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value)) deepFreeze(child);
  }
  return value;
}
