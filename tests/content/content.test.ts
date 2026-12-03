/**
 * Validazione dei contenuti reali (src/content) e prova di completabilità.
 * I JSON vengono letti dal disco come testo grezzo e validati con gli schemi di
 * src/engine/schema.ts; poi un piccolo simulatore indipendente (e, in aggiunta, il motore vero)
 * gioca un "percorso d'oro" scritto a mano attraverso le tre missioni.
 *
 * Nota: si usa import.meta.glob(?raw) di Vite invece di node:fs perché il progetto non ha
 * @types/node e `tsc --noEmit` deve restare pulito.
 */
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  type Choice,
  type Condition,
  cardSchema,
  type Dialogue,
  type DialogueNode,
  dialogueSchema,
  documentSchema,
  type Effect,
  gameConfigSchema,
  type Mission,
  messageSchema,
  missionSchema,
  phoneAppSchema,
  placeSchema,
  quizSchema,
} from "../../src/engine/schema";

/* ------------------------------------------------------------------------------------------ */
/* Caricamento                                                                                */
/* ------------------------------------------------------------------------------------------ */

const PREFIX = "../../src/content/";
const rawFiles = import.meta.glob<string>("../../src/content/**/*.json", {
  eager: true,
  query: "?raw",
  import: "default",
});
const readJson = (rel: string): unknown => {
  const raw = rawFiles[PREFIX + rel];
  if (raw === undefined) throw new Error(`File mancante: src/content/${rel}`);
  return JSON.parse(raw);
};
/** Nomi dei file .json direttamente dentro src/content/<dir>/, in ordine alfabetico. */
const jsonFiles = (dir: string) =>
  Object.keys(rawFiles)
    .filter((path) => path.startsWith(`${PREFIX}${dir}/`))
    .map((path) => path.slice(`${PREFIX}${dir}/`.length))
    .filter((name) => !name.includes("/"))
    .sort();

const config = gameConfigSchema.parse(readJson("game.json"));
const documents = z.array(documentSchema).parse(readJson("documents.json"));
const places = z.array(placeSchema).parse(readJson("places.json"));
const cards = z.array(cardSchema).parse(readJson("vademecum.json"));
const messages = z.array(messageSchema).parse(readJson("messages.json"));
const phoneApps = z.array(phoneAppSchema).parse(readJson("phoneApps.json"));
const quiz = quizSchema.parse(readJson("quiz.json"));
const missions = jsonFiles("missions").map((f) => missionSchema.parse(readJson(`missions/${f}`)));
const dialogueFiles = jsonFiles("dialogues").map((file) => ({
  file,
  dialogue: dialogueSchema.parse(readJson(`dialogues/${file}`)),
}));
const dialogues = new Map(
  dialogueFiles.map(({ dialogue }): [string, Dialogue] => [dialogue.id, dialogue]),
);
const missionById = new Map(missions.map((m): [string, Mission] => [m.id, m]));

interface Located<T> {
  where: string;
  item: T;
}
const effects: Located<Effect>[] = [];
const conditions: Located<Condition>[] = [];
const addEffects = (where: string, list?: Effect[]) => {
  for (const item of list ?? []) effects.push({ where, item });
};
const addConditions = (where: string, list?: Condition[]) => {
  for (const item of list ?? []) conditions.push({ where, item });
};
addEffects("game.json", config.onNewGame);
for (const m of missions) {
  addEffects(`missione ${m.id}`, [...m.onStart, ...m.onComplete, ...(m.deadline?.penalty ?? [])]);
}
for (const d of dialogues.values()) {
  for (const [nodeId, node] of Object.entries(d.nodes)) {
    const where = `${d.id}/${nodeId}`;
    addEffects(where, node.effects);
    for (const b of node.branches ?? []) addConditions(where, b.if);
    for (const c of node.choices ?? []) {
      addConditions(where, c.showIf);
      addEffects(where, c.effects);
    }
  }
}
for (const app of phoneApps) addConditions(`app ${app.id}`, app.showIf);

/** Successori di un nodo (next, scelte, rami); null = fine dialogo. */
function successors(d: Dialogue, nodeId: string): (string | null)[] {
  const node = d.nodes[nodeId];
  if (!node) return [];
  const own = node.choices ? node.choices.map((c) => c.next) : [node.next ?? null];
  return [...own, ...(node.branches ?? []).map((b) => b.next)];
}

/* ------------------------------------------------------------------------------------------ */
/* Validazione statica                                                                        */
/* ------------------------------------------------------------------------------------------ */

describe("contenuti: struttura", () => {
  it("tutti i file sono validi e la configurazione è sensata", () => {
    expect(config.startMoney).toBeGreaterThanOrEqual(100);
    expect(missions.map((m) => m.id)).toEqual(["identita-digitale", "sanita", "lavoro"]);
    expect(cards.length).toBeGreaterThanOrEqual(14);
    expect(cards.length).toBeLessThanOrEqual(18);
    for (const m of missions) {
      expect(m.steps.length, m.id).toBeGreaterThanOrEqual(3);
      expect(m.steps.length, m.id).toBeLessThanOrEqual(5);
      for (const s of m.steps) expect(s.hint, `${m.id}/${s.id}`).toBeTruthy();
    }
    expect(missionById.get("sanita")?.requires).toEqual(["identita-digitale"]);
    expect(missionById.get("lavoro")?.requires).toEqual(["sanita"]);
    expect(missionById.get("lavoro")?.deadline?.penalty.length).toBeGreaterThan(0);
  });

  it("il nome del file di ogni dialogo coincide con il suo id", () => {
    for (const { file, dialogue } of dialogueFiles) expect(file).toBe(`${dialogue.id}.json`);
  });

  it("esiste un dialogo per ogni dialogueId di luoghi e app, e nessun dialogo è orfano", () => {
    const used = new Set([
      ...places.flatMap((p) => p.interactables.map((i) => i.dialogueId)),
      ...phoneApps.map((a) => a.dialogueId),
    ]);
    for (const id of used) expect(dialogues.has(id), id).toBe(true);
    for (const id of dialogues.keys()) expect(used.has(id), id).toBe(true);
  });

  it("collegamenti validi, nessun nodo irraggiungibile, ogni nodo può arrivare alla fine", () => {
    const problems: string[] = [];
    for (const d of dialogues.values()) {
      const ids = Object.keys(d.nodes);
      if (!d.nodes[d.start]) problems.push(`${d.id}: start "${d.start}" inesistente`);
      for (const id of ids) {
        const node = d.nodes[id];
        if (node?.choices && node.next) problems.push(`${d.id}/${id}: choices e next insieme`);
        for (const t of successors(d, id)) {
          if (t !== null && !d.nodes[t]) problems.push(`${d.id}/${id}: next "${t}" inesistente`);
        }
      }
      const reachable = new Set([d.start]);
      const queue = [d.start];
      for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
        for (const t of successors(d, id)) {
          if (t !== null && !reachable.has(t)) reachable.add(t) && queue.push(t);
        }
      }
      for (const id of ids) if (!reachable.has(id)) problems.push(`${d.id}/${id}: irraggiungibile`);
      const canEnd = new Set<string>();
      for (let changed = true; changed; ) {
        changed = false;
        for (const id of ids) {
          if (canEnd.has(id)) continue;
          if (successors(d, id).some((t) => t === null || canEnd.has(t))) {
            canEnd.add(id);
            changed = true;
          }
        }
      }
      for (const id of ids) if (!canEnd.has(id)) problems.push(`${d.id}/${id}: non termina mai`);
    }
    expect(problems).toEqual([]);
  });

  it("ogni nodo con scelte ha almeno una scelta sempre visibile; testi brevi", () => {
    const problems: string[] = [];
    for (const d of dialogues.values()) {
      for (const [id, node] of Object.entries(d.nodes)) {
        if (node.choices?.every((c) => c.showIf?.length)) {
          problems.push(`${d.id}/${id}: tutte le scelte hanno showIf`);
        }
        if (node.text.length > 280) problems.push(`${d.id}/${id}: ${node.text.length} caratteri`);
      }
    }
    expect(problems).toEqual([]);
  });
});

describe("contenuti: riferimenti", () => {
  const docIds = new Set(documents.map((d) => d.id));
  const cardIds = new Set(cards.map((c) => c.id));
  const messageIds = new Set(messages.map((m) => m.id));
  const stepOk = (missionId: string, stepId: string) =>
    missionById.get(missionId)?.steps.some((s) => s.id === stepId) ?? false;

  it("documenti, schede, missioni, passi e messaggi citati esistono", () => {
    const problems: string[] = [];
    const bad = (where: string, what: string) => problems.push(`${where}: ${what}`);
    for (const { where, item: e } of effects) {
      if ((e.type === "giveDocument" || e.type === "removeDocument") && !docIds.has(e.id))
        bad(where, `documento ${e.id}`);
      if (e.type === "unlockCard" && !cardIds.has(e.id)) bad(where, `scheda ${e.id}`);
      if (e.type === "recordError" && e.cardId && !cardIds.has(e.cardId))
        bad(where, `scheda ${e.cardId}`);
      if (e.type === "startMission" && !missionById.has(e.id)) bad(where, `missione ${e.id}`);
      if (e.type === "completeStep" && !stepOk(e.missionId, e.stepId))
        bad(where, `passo ${e.missionId}/${e.stepId}`);
      if (e.type === "phoneMessage" && !messageIds.has(e.id)) bad(where, `messaggio ${e.id}`);
    }
    for (const { where, item: c } of conditions) {
      if ((c.type === "hasDocument" || c.type === "lacksDocument") && !docIds.has(c.id))
        bad(where, `documento ${c.id}`);
      if (c.type === "missionStatus" && !missionById.has(c.id)) bad(where, `missione ${c.id}`);
      if ((c.type === "stepDone" || c.type === "stepNotDone") && !stepOk(c.missionId, c.stepId))
        bad(where, `passo ${c.missionId}/${c.stepId}`);
    }
    for (const m of missions)
      for (const r of m.requires) if (!missionById.has(r)) bad(m.id, `requires ${r}`);
    expect(problems).toEqual([]);
  });

  it("ogni flag letto viene impostato da qualche setFlag", () => {
    const set = new Set(effects.flatMap(({ item: e }) => (e.type === "setFlag" ? [e.id] : [])));
    const read = conditions.flatMap(({ where, item: c }) =>
      c.type === "flag" ? [[c.id, where]] : [],
    );
    expect(read.filter(([id]) => !set.has(id ?? ""))).toEqual([]);
  });

  it("errori: almeno 8 id distinti, tutti con una scheda", () => {
    const errors = effects.flatMap(({ item: e }) => (e.type === "recordError" ? [e] : []));
    expect(new Set(errors.map((e) => e.id)).size).toBeGreaterThanOrEqual(8);
    for (const e of errors) expect(e.cardId, e.id).toBeDefined();
  });

  it("schede: tutte sbloccabili, 60-120 parole, fonte e data", () => {
    const unlocked = new Set(
      effects.flatMap(({ item: e }) =>
        e.type === "unlockCard" ? [e.id] : e.type === "recordError" && e.cardId ? [e.cardId] : [],
      ),
    );
    for (const card of cards) {
      expect(unlocked.has(card.id), card.id).toBe(true);
      const words = card.body.split(/\s+/).filter(Boolean).length;
      expect(words, `${card.id}: ${words} parole`).toBeGreaterThanOrEqual(60);
      expect(words, `${card.id}: ${words} parole`).toBeLessThanOrEqual(120);
      expect(card.verifiedOn).toBe("2026-12-03");
    }
  });

  it("quiz: 6 domande, 3-4 opzioni, risposta valida e scheda esistente", () => {
    expect(quiz.questions).toHaveLength(6);
    for (const q of quiz.questions) {
      expect(q.options.length).toBeGreaterThanOrEqual(3);
      expect(q.options.length).toBeLessThanOrEqual(4);
      expect(q.correct).toBeLessThan(q.options.length);
      expect(cardIds.has(q.cardId ?? ""), q.id).toBe(true);
    }
  });

  it("src/content/index.ts carica e valida i contenuti con il motore", async () => {
    await expect(import("../../src/content/index")).resolves.toHaveProperty("content");
  });
});

/* ------------------------------------------------------------------------------------------ */
/* Simulatore minimo (indipendente dal motore)                                                */
/* ------------------------------------------------------------------------------------------ */

interface Snapshot {
  day: number;
  money: number;
  missions: Record<string, string>;
  errors: string[];
  messages: string[];
}
interface Driver {
  go(placeId: string): void;
  talk(interactableId: string, picks: string[]): void;
  app(appId: string, picks: string[]): void;
  snapshot(): Snapshot;
}

interface Progress {
  status: string;
  started: number;
  done: Set<string>;
  fined: boolean;
}

function miniDriver(): Driver {
  const s = {
    day: 1,
    minutes: 480,
    money: config.startMoney,
    patience: 100,
    location: "casa",
    docs: new Set<string>(),
    flags: new Map<string, boolean>(),
    errors: [] as string[],
    messages: [] as string[],
    missions: new Map(
      missions.map((m): [string, Progress] => [
        m.id,
        {
          status: m.requires.length ? "locked" : "available",
          started: 0,
          done: new Set<string>(),
          fined: false,
        },
      ]),
    ),
  };
  const progress = (id: string) => {
    const p = s.missions.get(id);
    if (!p) throw new Error(`missione ${id}`);
    return p;
  };
  const test = (c: Condition): boolean => {
    switch (c.type) {
      case "hasDocument":
        return s.docs.has(c.id);
      case "lacksDocument":
        return !s.docs.has(c.id);
      case "flag":
        return (s.flags.get(c.id) ?? false) === c.value;
      case "moneyAtLeast":
        return s.money >= c.amount;
      case "missionStatus":
        return progress(c.id).status === c.status;
      case "stepDone":
        return progress(c.missionId).done.has(c.stepId);
      case "stepNotDone":
        return !progress(c.missionId).done.has(c.stepId);
    }
  };
  const all = (cs?: Condition[]) => (cs ?? []).every(test);
  const rollDay = () => {
    Object.assign(s, { day: s.day + 1, minutes: 480, patience: 100, location: "casa" });
    for (const m of missions) {
      const p = progress(m.id);
      if (m.deadline && p.status === "active" && !p.fined && s.day > p.started + m.deadline.days) {
        p.fined = true;
        applyAll(m.deadline.penalty);
      }
    }
  };
  const apply = (e: Effect) => {
    switch (e.type) {
      case "giveDocument":
        return void s.docs.add(e.id);
      case "removeDocument":
        return void s.docs.delete(e.id);
      case "setFlag":
        return void s.flags.set(e.id, e.value);
      case "time":
        s.minutes += e.minutes;
        return s.minutes >= 1320 ? rollDay() : undefined;
      case "money":
        s.money = Math.round((s.money + e.amount) * 100) / 100;
        return;
      case "patience":
        s.patience = Math.min(100, Math.max(0, s.patience + e.amount));
        return s.patience === 0 && e.amount < 0 ? rollDay() : undefined;
      case "startMission": {
        const p = progress(e.id);
        if (p.status !== "locked" && p.status !== "available") return;
        Object.assign(p, { status: "active", started: s.day });
        return applyAll(missionById.get(e.id)?.onStart);
      }
      case "completeStep": {
        const p = progress(e.missionId);
        const m = missionById.get(e.missionId);
        if (p.status !== "active" || !m) return;
        p.done.add(e.stepId);
        if (!m.steps.every((st) => p.done.has(st.id))) return;
        p.status = "completed";
        return applyAll(m.onComplete);
      }
      case "recordError":
        return void s.errors.push(e.id);
      case "phoneMessage":
        return void s.messages.push(e.id);
      case "endDay":
        return rollDay();
      case "unlockCard":
        return;
    }
  };
  function applyAll(list?: Effect[]) {
    for (const e of list ?? []) apply(e);
  }
  const enter = (d: Dialogue, nodeId: string): string => {
    let id = nodeId;
    for (let hops = 0; hops < 50; hops++) {
      const branch = d.nodes[id]?.branches?.find((b) => all(b.if));
      if (!branch) break;
      id = branch.next;
    }
    applyAll(d.nodes[id]?.effects);
    return id;
  };
  const run = (dialogueId: string, picks: string[]) => {
    const d = dialogues.get(dialogueId);
    if (!d) throw new Error(`dialogo ${dialogueId}`);
    const queue = [...picks];
    let nodeId: string | null = enter(d, d.start);
    for (let steps = 0; nodeId !== null; steps++) {
      const node: DialogueNode | undefined = d.nodes[nodeId];
      if (!node || steps > 200) throw new Error(`${dialogueId}/${nodeId}: nodo o ciclo`);
      if (!node.choices) {
        nodeId = node.next ? enter(d, node.next) : null;
        continue;
      }
      const choice: Choice = pickChoice(
        `${dialogueId}/${nodeId}`,
        node.choices.filter((c) => all(c.showIf)),
        queue,
      );
      applyAll(choice.effects);
      nodeId = choice.next === null ? null : enter(d, choice.next);
    }
    if (queue.length > 0) throw new Error(`${dialogueId}: scelte non usate ${queue.join(", ")}`);
  };
  applyAll(config.onNewGame);
  return {
    go(placeId) {
      if (s.location === placeId) return;
      const day = s.day;
      apply({ type: "time", minutes: 15 });
      const place = places.find((p) => p.id === placeId);
      const weekday = (s.day - 1) % 7;
      const open =
        place?.hours === null ||
        place?.hours.some(
          (h) => h.days.includes(weekday) && h.open <= s.minutes && s.minutes < h.close,
        );
      if (!open || s.day !== day)
        throw new Error(`${placeId} chiuso: giorno ${s.day}, minuto ${s.minutes}`);
      s.location = placeId;
    },
    talk(interactableId, picks) {
      const it = places
        .find((p) => p.id === s.location)
        ?.interactables.find((i) => i.id === interactableId);
      if (!it) throw new Error(`${interactableId} non è in ${s.location}`);
      run(it.dialogueId, picks);
    },
    app(appId, picks) {
      const app = phoneApps.find((a) => a.id === appId);
      if (!app || !all(app.showIf)) throw new Error(`app ${appId} non disponibile`);
      run(app.dialogueId, picks);
    },
    snapshot: () => ({
      day: s.day,
      money: s.money,
      missions: Object.fromEntries([...s.missions].map(([id, p]) => [id, p.status])),
      errors: [...s.errors],
      messages: [...s.messages],
    }),
  };
}

/** Sceglie l'unica opzione visibile il cui testo inizia con la prossima scelta del copione. */
function pickChoice<T extends { text: string }>(where: string, visible: T[], queue: string[]): T {
  const pick = queue.shift();
  const found = visible.filter((c) => pick !== undefined && c.text.startsWith(pick));
  const only = found[0];
  if (found.length !== 1 || !only) {
    throw new Error(
      `${where}: scelta "${pick}" non univoca tra: ${visible.map((c) => c.text).join(" | ")}`,
    );
  }
  return only;
}

/* ------------------------------------------------------------------------------------------ */
/* Lo stesso copione giocato dal motore vero                                                  */
/* ------------------------------------------------------------------------------------------ */

async function engineDriver(): Promise<Driver> {
  const { content } = await import("../../src/content/index");
  const engine = await import("../../src/engine");
  let state = engine.submitQuiz(
    engine.startNewGame(content),
    content,
    "pre",
    content.quiz.questions.map(() => 0),
  );
  const play = (picks: string[]) => {
    const queue = [...picks];
    for (
      let view = engine.getDialogueView(state, content);
      view;
      view = engine.getDialogueView(state, content)
    ) {
      if (view.choices.length === 0) state = engine.advanceDialogue(state, content);
      else
        state = engine.chooseOption(
          state,
          content,
          pickChoice(view.dialogueId, view.choices, queue).index,
        );
    }
    if (queue.length > 0) throw new Error(`scelte non usate: ${queue.join(", ")}`);
  };
  return {
    go(placeId) {
      const result = engine.enterPlace(state, content, placeId);
      if (!result.ok) throw new Error(`${placeId}: ingresso fallito (giorno ${state.clock.day})`);
      state = result.state;
    },
    talk(interactableId, picks) {
      state = engine.startInteraction(state, content, interactableId);
      play(picks);
    },
    app(appId, picks) {
      state = engine.startPhoneApp(state, content, appId);
      play(picks);
    },
    snapshot: () => ({
      day: state.clock.day,
      money: state.money,
      missions: Object.fromEntries(Object.entries(state.missions).map(([id, p]) => [id, p.status])),
      errors: state.errors.map((e) => e.id),
      messages: state.messages.map((m) => m.id),
    }),
  };
}

/* ------------------------------------------------------------------------------------------ */
/* Copioni                                                                                    */
/* ------------------------------------------------------------------------------------------ */

type Action = [kind: "go" | "talk" | "app", target: string, ...picks: string[]];

const GOLDEN_PATH: Action[] = [
  // Missione 1 — giorno 1 (lunedì)
  ["talk", "letto", "Riposati"],
  ["go", "tabaccheria"],
  ["talk", "cabina-foto", "Inserisci 6", "Viso scoperto"],
  ["go", "comune"],
  ["talk", "comune-usciere", "Devo fare la carta"],
  ["go", "casa"],
  ["talk", "letto", "Dormi fino a domani"],
  // giorno 2: appuntamento
  ["talk", "letto", "Riposati"],
  ["go", "comune"],
  ["talk", "comune-anagrafe", "Vorrei la carta", "Pago", "Sì, acconsento"],
  ["go", "casa"],
  ["talk", "letto", "Dormi e lascia"],
  // giorno 3: CIE, SPID, IO
  ["talk", "coinquilino"],
  ["app", "spid", "Iniziamo", "Con la CIE", "Inserisco i dati"],
  ["app", "io", "Entra con SPID", "Chiudi"],
  // Missione 2
  ["app", "fascicolo", "SPID", "Esci"],
  ["go", "asl"],
  ["talk", "asl-sportello", "Vorrei scegliere", "Perfetto, vediamo", "La Dott.ssa Esposito"],
  ["go", "casa"],
  ["talk", "coinquilino", "Avrei chiamato la guardia medica"],
  // Missione 3
  ["app", "banca", "Apri un conto", "Conto Zero"],
  ["go", "azienda"],
  [
    "talk",
    "azienda-hr",
    "Ecco i miei documenti",
    "Prima lo leggo",
    "Che tipo di contratto",
    "C'è un periodo di prova",
    "Ho capito tutto",
    "Apprendistato",
  ],
  ["go", "caf"],
  ["talk", "caf-operatore", "Che cos'è l'ISEE", "Il diploma"],
  ["go", "casa"],
  ["talk", "letto", "Dormi fino al giorno di paga"],
  ["app", "portale", "Apri il cedolino", "Il netto"],
];

/** Missione 1 con errori tipici: si sbaglia, si recupera e si arriva comunque alla CIE. */
const MISSION_1_WITH_ERRORS: Action[] = [
  ["talk", "letto", "Riposati"],
  ["go", "comune"],
  ["talk", "comune-anagrafe", "Vorrei la carta"],
  ["talk", "comune-usciere", "Devo fare la carta"],
  ["app", "spid", "Iniziamo", "Via webcam"],
  ["go", "tabaccheria"],
  ["talk", "tabaccaio", "Mi serve una marca", "Sì, meglio abbondare"],
  ["talk", "cabina-foto", "Inserisci 6", "Cappellino"],
  ["go", "casa"],
  ["talk", "letto", "Dormi fino a domani"],
  ["talk", "letto", "Riposati"],
  ["go", "comune"],
  ["talk", "comune-anagrafe", "Vorrei la carta"],
  ["go", "tabaccheria"],
  ["talk", "cabina-foto", "Inserisci 6", "Viso scoperto"],
  ["go", "casa"],
  ["talk", "letto", "Dormi fino a domani"],
  ["talk", "letto", "Riposati"],
  ["go", "comune"],
  ["talk", "comune-anagrafe", "Vorrei la carta", "Pago", "Preferisco pensarci"],
];

function play(driver: Driver, script: Action[]): Snapshot {
  for (const [i, [kind, target, ...picks]] of script.entries()) {
    try {
      if (kind === "go") driver.go(target);
      else if (kind === "talk") driver.talk(target, picks);
      else driver.app(target, picks);
    } catch (error) {
      throw new Error(`Azione ${i} (${kind} ${target}): ${(error as Error).message}`);
    }
  }
  return driver.snapshot();
}

const drivers: [string, () => Driver | Promise<Driver>][] = [
  ["simulatore minimo", miniDriver],
  ["motore vero", engineDriver],
];

describe.each(drivers)("percorso d'oro (%s)", (_name, makeDriver) => {
  it("completa le tre missioni senza errori e con soldi >= 0", async () => {
    const end = play(await makeDriver(), GOLDEN_PATH);
    expect(end.missions).toEqual({
      "identita-digitale": "completed",
      sanita: "completed",
      lavoro: "completed",
    });
    expect(end.errors).toEqual([]);
    expect(end.money).toBeGreaterThanOrEqual(0);
    expect(end.money).toBeCloseTo(150 - 6 - 22.21 + 681.28, 2);
    expect(end.day).toBe(4);
    expect(end.messages).toContain("msg-finale");
  });

  it("dagli errori della missione 1 si recupera", async () => {
    const end = play(await makeDriver(), MISSION_1_WITH_ERRORS);
    expect(end.errors).toEqual([
      "cie-senza-appuntamento",
      "spid-documento-scaduto",
      "foto-non-conforme",
      "marca-da-bollo-inutile",
    ]);
    expect(end.money).toBeCloseTo(150 - 16 - 6 - 6 - 22.21, 2);
    expect(end.missions["identita-digitale"]).toBe("active");
  });
});
