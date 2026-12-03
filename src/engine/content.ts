/**
 * Caricamento e validazione dei contenuti.
 * `buildContent` valida tutto con Zod, poi controlla i riferimenti incrociati e lancia UN
 * solo Error che elenca tutti i problemi trovati (in italiano, con il percorso del problema).
 * Contiene anche le funzioni di ricerca per id usate dal motore (lanciano su id sconosciuti).
 */
import { type ZodType, z } from "zod";
import {
  type Card,
  type Condition,
  type Content,
  cardSchema,
  type Dialogue,
  type DocumentDef,
  dialogueSchema,
  documentSchema,
  type Effect,
  type GameConfig,
  gameConfigSchema,
  type Message,
  type Mission,
  messageSchema,
  missionSchema,
  type PhoneApp,
  type Place,
  phoneAppSchema,
  placeSchema,
  type Quiz,
  quizSchema,
} from "./schema";

/* ------------------------------------------------------------------------------------------ */
/* Ricerca per id                                                                             */
/* ------------------------------------------------------------------------------------------ */

/** Valore di una chiave PROPRIA del record (ignora il prototipo: "constructor" non è un id valido). */
export function own<T>(record: Record<string, T>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

export function getMission(content: Content, id: string): Mission {
  const mission = content.missions.find((m) => m.id === id);
  if (!mission) throw new Error(`Missione sconosciuta: "${id}"`);
  return mission;
}

export function getStep(mission: Mission, stepId: string): Mission["steps"][number] {
  const step = mission.steps.find((s) => s.id === stepId);
  if (!step) throw new Error(`Passo sconosciuto: "${stepId}" nella missione "${mission.id}"`);
  return step;
}

export function getDocument(content: Content, id: string): DocumentDef {
  const doc = own(content.documents, id);
  if (!doc) throw new Error(`Documento sconosciuto: "${id}"`);
  return doc;
}

export function getCard(content: Content, id: string): Card {
  const card = own(content.cards, id);
  if (!card) throw new Error(`Scheda del Vademecum sconosciuta: "${id}"`);
  return card;
}

export function getMessage(content: Content, id: string): Message {
  const message = own(content.messages, id);
  if (!message) throw new Error(`Messaggio sconosciuto: "${id}"`);
  return message;
}

export function getDialogue(content: Content, id: string): Dialogue {
  const dialogue = own(content.dialogues, id);
  if (!dialogue) throw new Error(`Dialogo sconosciuto: "${id}"`);
  return dialogue;
}

export function getPlace(content: Content, id: string): Place {
  const place = content.places.find((p) => p.id === id);
  if (!place) throw new Error(`Luogo sconosciuto: "${id}"`);
  return place;
}

export function getPhoneApp(content: Content, id: string): PhoneApp {
  const app = content.phoneApps.find((a) => a.id === id);
  if (!app) throw new Error(`App dello smartphone sconosciuta: "${id}"`);
  return app;
}

/* ------------------------------------------------------------------------------------------ */
/* Parsing                                                                                    */
/* ------------------------------------------------------------------------------------------ */

/** Contenuti grezzi (JSON importato). Le collezioni a file singolo sono array JSON. */
export interface RawContent {
  config: unknown;
  missions: unknown[];
  dialogues: unknown[];
  documents: unknown;
  places: unknown;
  cards: unknown;
  messages: unknown;
  phoneApps: unknown;
  quiz: unknown;
}

/** Luogo speciale: la mappa della città (non è un luogo dei contenuti). */
export const CITY_LOCATION = "citta";
/** Luogo in cui si inizia e si torna a fine giornata: deve esistere in places.json. */
export const HOME_LOCATION = "casa";

function indent(text: string): string {
  return text
    .split("\n")
    .map((line) => `    ${line}`)
    .join("\n");
}

function idHint(value: unknown): string {
  if (typeof value === "object" && value !== null && "id" in value) {
    const id = (value as { id: unknown }).id;
    if (typeof id === "string") return ` (id "${id}")`;
  }
  return "";
}

function parseOne<T>(
  label: string,
  schema: ZodType<T>,
  value: unknown,
  problems: string[],
): T | undefined {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  problems.push(`${label}: formato non valido\n${indent(z.prettifyError(result.error))}`);
  return undefined;
}

function parseList<T>(
  label: string,
  schema: ZodType<T>,
  value: unknown,
  problems: string[],
): T[] | undefined {
  if (!Array.isArray(value)) {
    problems.push(`${label}: deve essere un array JSON`);
    return undefined;
  }
  const items: T[] = [];
  let ok = true;
  value.forEach((item: unknown, index) => {
    const parsed = parseOne(`${label}[${index}]${idHint(item)}`, schema, item, problems);
    if (parsed === undefined) ok = false;
    else items.push(parsed);
  });
  return ok ? items : undefined;
}

interface ParsedContent {
  config: GameConfig;
  missions: Mission[];
  dialogues: Dialogue[];
  documents: DocumentDef[];
  places: Place[];
  cards: Card[];
  messages: Message[];
  phoneApps: PhoneApp[];
  quiz: Quiz;
}

function indexById<T extends { id: string }>(items: T[]): Record<string, T> {
  return Object.fromEntries(items.map((item) => [item.id, item]));
}

function contentError(problems: string[]): Error {
  const n = problems.length;
  return new Error(
    `Contenuti di gioco non validi (${n} ${n === 1 ? "problema" : "problemi"}):\n${problems
      .map((p) => `  • ${p}`)
      .join("\n")}`,
  );
}

/**
 * Valida (Zod + riferimenti incrociati) e indicizza i contenuti.
 * Se gli schemi Zod falliscono si riportano solo quegli errori (i controlli incrociati su
 * contenuti malformati produrrebbero solo rumore); altrimenti tutti i problemi incrociati.
 */
export function buildContent(raw: RawContent): Content {
  const problems: string[] = [];
  const config = parseOne("game.json", gameConfigSchema, raw.config, problems);
  const missions = parseList("missions/*.json", missionSchema, raw.missions, problems);
  const dialogues = parseList("dialogues/*.json", dialogueSchema, raw.dialogues, problems);
  const documents = parseList("documents.json", documentSchema, raw.documents, problems);
  const places = parseList("places.json", placeSchema, raw.places, problems);
  const cards = parseList("vademecum.json", cardSchema, raw.cards, problems);
  const messages = parseList("messages.json", messageSchema, raw.messages, problems);
  const phoneApps = parseList("phoneApps.json", phoneAppSchema, raw.phoneApps, problems);
  const quiz = parseOne("quiz.json", quizSchema, raw.quiz, problems);

  if (
    problems.length > 0 ||
    !config ||
    !missions ||
    !dialogues ||
    !documents ||
    !places ||
    !cards ||
    !messages ||
    !phoneApps ||
    !quiz
  ) {
    throw contentError(problems);
  }

  const parsed: ParsedContent = {
    config,
    missions,
    dialogues,
    documents,
    places,
    cards,
    messages,
    phoneApps,
    quiz,
  };
  const crossProblems = validateReferences(parsed);
  if (crossProblems.length > 0) throw contentError(crossProblems);

  return {
    config,
    missions,
    dialogues: indexById(dialogues),
    documents: indexById(documents),
    places,
    cards: indexById(cards),
    messages: indexById(messages),
    phoneApps,
    quiz,
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Riferimenti incrociati                                                                     */
/* ------------------------------------------------------------------------------------------ */

interface Located<T> {
  where: string;
  item: T;
}

const missionLabel = (id: string) => `missione "${id}"`;
const dialogueLabel = (id: string) => `dialogo "${id}"`;
const nodeLabel = (dialogueId: string, nodeId: string) =>
  `${dialogueLabel(dialogueId)} › nodo "${nodeId}"`;

/** Elenca tutte le liste di effetti e di condizioni dei contenuti, con il loro percorso. */
function collectRules(c: ParsedContent): {
  effects: Located<Effect>[];
  conditions: Located<Condition>[];
} {
  const effects: Located<Effect>[] = [];
  const conditions: Located<Condition>[] = [];
  const addEffects = (where: string, list: Effect[] | undefined) => {
    for (const [i, item] of (list ?? []).entries()) effects.push({ where: `${where}[${i}]`, item });
  };
  const addConditions = (where: string, list: Condition[] | undefined) => {
    for (const [i, item] of (list ?? []).entries())
      conditions.push({ where: `${where}[${i}]`, item });
  };

  addEffects("game.json › onNewGame", c.config.onNewGame);
  for (const m of c.missions) {
    addEffects(`${missionLabel(m.id)} › onStart`, m.onStart);
    addEffects(`${missionLabel(m.id)} › onComplete`, m.onComplete);
    addEffects(`${missionLabel(m.id)} › deadline.penalty`, m.deadline?.penalty);
  }
  for (const d of c.dialogues) {
    for (const [nodeId, node] of Object.entries(d.nodes)) {
      const at = nodeLabel(d.id, nodeId);
      addEffects(`${at} › effects`, node.effects);
      for (const [j, branch] of (node.branches ?? []).entries()) {
        addConditions(`${at} › branches[${j}].if`, branch.if);
      }
      for (const [j, choice] of (node.choices ?? []).entries()) {
        addConditions(`${at} › choices[${j}].showIf`, choice.showIf);
        addEffects(`${at} › choices[${j}].effects`, choice.effects);
      }
    }
  }
  for (const app of c.phoneApps)
    addConditions(`phoneApps.json › app "${app.id}" › showIf`, app.showIf);
  return { effects, conditions };
}

function validateReferences(c: ParsedContent): string[] {
  const problems: string[] = [];
  const add = (where: string, message: string) => problems.push(`${where}: ${message}`);

  // --- id duplicati ---------------------------------------------------------------------
  const checkDuplicates = (where: string, ids: string[]) => {
    const seen = new Set<string>();
    const reported = new Set<string>();
    for (const id of ids) {
      if (seen.has(id) && !reported.has(id)) {
        add(where, `id "${id}" duplicato`);
        reported.add(id);
      }
      seen.add(id);
    }
  };
  checkDuplicates(
    "missions/*.json",
    c.missions.map((m) => m.id),
  );
  checkDuplicates(
    "dialogues/*.json",
    c.dialogues.map((d) => d.id),
  );
  checkDuplicates(
    "documents.json",
    c.documents.map((d) => d.id),
  );
  checkDuplicates(
    "places.json",
    c.places.map((p) => p.id),
  );
  checkDuplicates(
    "places.json › interactables",
    c.places.flatMap((p) => p.interactables.map((i) => i.id)),
  );
  checkDuplicates(
    "vademecum.json",
    c.cards.map((card) => card.id),
  );
  checkDuplicates(
    "messages.json",
    c.messages.map((m) => m.id),
  );
  checkDuplicates(
    "phoneApps.json",
    c.phoneApps.map((a) => a.id),
  );
  checkDuplicates(
    "quiz.json › questions",
    c.quiz.questions.map((q) => q.id),
  );
  for (const m of c.missions) {
    checkDuplicates(
      `${missionLabel(m.id)} › steps`,
      m.steps.map((s) => s.id),
    );
  }

  const missionIds = new Map(c.missions.map((m) => [m.id, m]));
  const dialogueIds = new Set(c.dialogues.map((d) => d.id));
  const documentIds = new Set(c.documents.map((d) => d.id));
  const cardIds = new Set(c.cards.map((card) => card.id));
  const messageIds = new Set(c.messages.map((m) => m.id));

  const checkDocument = (where: string, id: string) => {
    if (!documentIds.has(id)) add(where, `il documento "${id}" non esiste in documents.json`);
  };
  const checkCard = (where: string, id: string) => {
    if (!cardIds.has(id)) add(where, `la scheda "${id}" non esiste in vademecum.json`);
  };
  const checkMission = (where: string, id: string): Mission | undefined => {
    const mission = missionIds.get(id);
    if (!mission) add(where, `la missione "${id}" non esiste`);
    return mission;
  };
  const checkStep = (where: string, missionId: string, stepId: string) => {
    const mission = checkMission(where, missionId);
    if (mission && !mission.steps.some((s) => s.id === stepId)) {
      add(where, `il passo "${stepId}" non esiste nella missione "${missionId}"`);
    }
  };
  const checkDialogue = (where: string, id: string) => {
    if (!dialogueIds.has(id)) add(where, `il dialogo "${id}" non esiste`);
  };

  // --- luoghi speciali --------------------------------------------------------------------
  if (!c.places.some((p) => p.id === HOME_LOCATION)) {
    add(
      "places.json",
      `manca il luogo "${HOME_LOCATION}" (si parte e si torna lì a fine giornata)`,
    );
  }
  if (c.places.some((p) => p.id === CITY_LOCATION)) {
    add("places.json", `l'id "${CITY_LOCATION}" è riservato alla mappa della città`);
  }

  // --- dialoghi: nodi, collegamenti, raggiungibilità ---------------------------------------
  for (const d of c.dialogues) {
    const nodeIds = new Set(Object.keys(d.nodes));
    const checkNext = (where: string, next: string | null | undefined) => {
      if (typeof next === "string" && !nodeIds.has(next)) {
        add(where, `next "${next}" non è un nodo del dialogo "${d.id}"`);
      }
    };
    if (!nodeIds.has(d.start)) {
      add(dialogueLabel(d.id), `start "${d.start}" non è un nodo del dialogo`);
    }
    for (const [nodeId, node] of Object.entries(d.nodes)) {
      const at = nodeLabel(d.id, nodeId);
      checkNext(`${at} › next`, node.next);
      if (node.choices && typeof node.next === "string") {
        add(`${at} › next`, "un nodo con choices non usa next (va messo nelle singole scelte)");
      }
      for (const [j, choice] of (node.choices ?? []).entries()) {
        checkNext(`${at} › choices[${j}].next`, choice.next);
      }
      for (const [j, branch] of (node.branches ?? []).entries()) {
        checkNext(`${at} › branches[${j}].next`, branch.next);
      }
    }
    if (nodeIds.has(d.start)) {
      const reachable = new Set<string>([d.start]);
      const queue = [d.start];
      for (let nodeId = queue.shift(); nodeId !== undefined; nodeId = queue.shift()) {
        const node = d.nodes[nodeId];
        if (!node) continue;
        const targets = [
          node.next,
          ...(node.choices ?? []).map((ch) => ch.next),
          ...(node.branches ?? []).map((b) => b.next),
        ];
        for (const t of targets) {
          if (typeof t === "string" && nodeIds.has(t) && !reachable.has(t)) {
            reachable.add(t);
            queue.push(t);
          }
        }
      }
      for (const nodeId of nodeIds) {
        if (!reachable.has(nodeId)) {
          add(nodeLabel(d.id, nodeId), `nodo irraggiungibile partendo da start "${d.start}"`);
        }
      }
    }
  }

  // --- riferimenti in effetti e condizioni ----------------------------------------------
  const { effects, conditions } = collectRules(c);
  const flagsSet = new Set<string>();
  for (const { where, item: e } of effects) {
    const at = `${where} (${e.type})`;
    switch (e.type) {
      case "giveDocument":
      case "removeDocument":
        checkDocument(at, e.id);
        break;
      case "setFlag":
        flagsSet.add(e.id);
        break;
      case "unlockCard":
        checkCard(at, e.id);
        break;
      case "startMission":
        checkMission(at, e.id);
        break;
      case "completeStep":
        checkStep(at, e.missionId, e.stepId);
        break;
      case "recordError":
        if (e.cardId !== undefined) checkCard(at, e.cardId);
        break;
      case "phoneMessage":
        if (!messageIds.has(e.id)) add(at, `il messaggio "${e.id}" non esiste in messages.json`);
        break;
      case "time":
      case "money":
      case "patience":
      case "endDay":
        break;
      default:
        add(at, `tipo di effetto non gestito ${JSON.stringify(e satisfies never)}`);
    }
  }
  const flagsRead = new Map<string, string[]>();
  for (const { where, item: cond } of conditions) {
    const at = `${where} (${cond.type})`;
    switch (cond.type) {
      case "hasDocument":
      case "lacksDocument":
        checkDocument(at, cond.id);
        break;
      case "flag":
        flagsRead.set(cond.id, [...(flagsRead.get(cond.id) ?? []), at]);
        break;
      case "missionStatus":
        checkMission(at, cond.id);
        break;
      case "stepDone":
      case "stepNotDone":
        checkStep(at, cond.missionId, cond.stepId);
        break;
      case "moneyAtLeast":
        break;
      default:
        add(at, `tipo di condizione non gestito ${JSON.stringify(cond satisfies never)}`);
    }
  }
  for (const [flag, places] of flagsRead) {
    if (flagsSet.has(flag)) continue;
    for (const where of places) {
      add(where, `il flag "${flag}" viene letto ma nessun effetto setFlag lo imposta (refuso?)`);
    }
  }

  // --- luoghi e app: dialoghi collegati ---------------------------------------------------
  for (const place of c.places) {
    for (const it of place.interactables) {
      checkDialogue(`places.json › luogo "${place.id}" › interactable "${it.id}"`, it.dialogueId);
    }
  }
  for (const app of c.phoneApps) checkDialogue(`phoneApps.json › app "${app.id}"`, app.dialogueId);

  // --- missioni: requires esistenti e senza cicli -----------------------------------------
  for (const m of c.missions) {
    for (const req of m.requires) {
      if (req === m.id)
        add(`${missionLabel(m.id)} › requires`, "una missione non può richiedere se stessa");
      else checkMission(`${missionLabel(m.id)} › requires`, req);
    }
  }
  const state = new Map<string, "visiting" | "done">();
  const reportedCycles = new Set<string>();
  const visit = (id: string, path: string[]) => {
    const mark = state.get(id);
    if (mark === "done") return;
    if (mark === "visiting") {
      const cycle = [...path.slice(path.indexOf(id)), id];
      const key = [...new Set(cycle)].sort().join(",");
      if (!reportedCycles.has(key)) {
        reportedCycles.add(key);
        add(missionLabel(id), `dipendenze circolari in requires (${cycle.join(" → ")})`);
      }
      return;
    }
    state.set(id, "visiting");
    for (const req of missionIds.get(id)?.requires ?? []) {
      if (req !== id && missionIds.has(req)) visit(req, [...path, id]);
    }
    state.set(id, "done");
  };
  for (const m of c.missions) visit(m.id, []);

  // --- quiz -------------------------------------------------------------------------------
  for (const q of c.quiz.questions) {
    const at = `quiz.json › domanda "${q.id}"`;
    if (q.correct >= q.options.length) {
      add(at, `correct = ${q.correct} ma ci sono solo ${q.options.length} opzioni (indici da 0)`);
    }
    if (q.cardId !== undefined) checkCard(at, q.cardId);
  }

  return problems;
}
