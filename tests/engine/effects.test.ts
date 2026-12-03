import { describe, expect, it } from "vitest";
import { buildContent } from "../../src/engine/content";
import {
  applyEffects,
  dismissNotification,
  formatMoney,
  formatMoneyDelta,
  markMessageRead,
  notify,
} from "../../src/engine/effects";
import { createInitialState, startNewGame, submitQuiz } from "../../src/engine/missions";
import type { Content, Effect } from "../../src/engine/schema";
import {
  DAY_END_MINUTES,
  DAY_START_MINUTES,
  type GameState,
  MAX_PATIENCE,
  type MissionProgress,
} from "../../src/engine/state";
import {
  content,
  deepFreeze,
  findById,
  initialState,
  makeRaw,
  playingState,
  withState,
} from "./fixtures";

const apply = (s: GameState, ...effects: Effect[]) => applyEffects(s, content, effects);
const endDay: Effect = { type: "endDay" };

function progress(s: GameState, id: string): MissionProgress {
  const p = s.missions[id];
  if (!p) throw new Error(`missione ${id} assente`);
  return p;
}

const texts = (s: GameState) => s.notifications.map((n) => n.text);
const lastNotification = (s: GameState) => s.notifications.at(-1);

describe("notifiche", () => {
  it("id = nextNotificationId, poi incrementato", () => {
    const s0 = withState(initialState(), { nextNotificationId: 7 });
    const s1 = notify(notify(s0, "info", "a"), "good", "b");
    expect(s1.notifications).toEqual([
      { id: 7, kind: "info", text: "a" },
      { id: 8, kind: "good", text: "b" },
    ]);
    expect(s1.nextNotificationId).toBe(9);
  });

  it("dismissNotification rimuove per id; id assente = stesso stato", () => {
    const s = notify(notify(initialState(), "info", "a"), "info", "b");
    const first = s.notifications[0];
    if (!first) throw new Error("fixture");
    expect(dismissNotification(s, first.id).notifications.map((n) => n.text)).toEqual(["b"]);
    expect(dismissNotification(s, 999)).toBe(s);
  });

  it("markMessageRead", () => {
    const s = playingState();
    const read = markMessageRead(s, "benvenuto");
    expect(read.messages.find((m) => m.id === "benvenuto")?.read).toBe(true);
    expect(read.messages.find((m) => m.id === "promemoria")?.read).toBe(false);
    expect(markMessageRead(read, "benvenuto")).toBe(read);
  });
});

describe("documenti", () => {
  it("giveDocument aggiunge e notifica; se già presente non fa nulla", () => {
    const s1 = apply(initialState(), { type: "giveDocument", id: "foto" });
    expect(s1.documents).toEqual(["foto"]);
    expect(lastNotification(s1)).toMatchObject({
      kind: "document",
      text: "Nuovo documento: Fototessera",
    });
    const s2 = apply(s1, { type: "giveDocument", id: "foto" });
    expect(s2.documents).toEqual(["foto"]);
    expect(s2.notifications).toHaveLength(1);
  });

  it("removeDocument rimuove; se assente non fa nulla", () => {
    const s = withState(initialState(), { documents: ["foto", "cie"] });
    expect(apply(s, { type: "removeDocument", id: "foto" }).documents).toEqual(["cie"]);
    expect(apply(s, { type: "removeDocument", id: "spid" })).toBe(s);
  });
});

describe("setFlag", () => {
  it("imposta true e false", () => {
    const s1 = apply(initialState(), { type: "setFlag", id: "x", value: true });
    expect(s1.flags).toEqual({ x: true });
    const s2 = apply(s1, { type: "setFlag", id: "x", value: false });
    expect(s2.flags).toEqual({ x: false });
  });
});

describe("time", () => {
  it("fa avanzare l'orologio", () => {
    const s = apply(initialState(), { type: "time", minutes: 45 });
    expect(s.clock).toEqual({ day: 1, minutes: DAY_START_MINUTES + 45 });
    expect(s.notifications).toEqual([]);
  });

  it("fino a 21:59 la giornata continua", () => {
    const s0 = withState(initialState(), { clock: { day: 1, minutes: DAY_END_MINUTES - 10 } });
    const s = apply(s0, { type: "time", minutes: 9 });
    expect(s.clock).toEqual({ day: 1, minutes: DAY_END_MINUTES - 1 });
  });

  it("alle 22:00 la giornata finisce da sola, con notifica info", () => {
    const s0 = withState(initialState(), {
      clock: { day: 1, minutes: DAY_END_MINUTES - 10 },
      patience: 30,
      location: "comune",
    });
    const s = apply(s0, { type: "time", minutes: 10 });
    expect(s.clock).toEqual({ day: 2, minutes: DAY_START_MINUTES });
    expect(s.patience).toBe(MAX_PATIENCE);
    expect(s.location).toBe("casa");
    expect(lastNotification(s)?.kind).toBe("info");
    expect(lastNotification(s)?.text).toMatch(/tardi/);
  });
});

describe("money", () => {
  it("spesa: notifica bad con importo all'italiana", () => {
    const s = apply(initialState(), { type: "money", amount: -16.79 });
    expect(s.money).toBe(33.21);
    expect(lastNotification(s)).toMatchObject({ kind: "bad", text: "−16,79 €" });
  });

  it("entrata: notifica good", () => {
    const s = apply(initialState(), { type: "money", amount: 20 });
    expect(s.money).toBe(70);
    expect(lastNotification(s)).toMatchObject({ kind: "good", text: "+20,00 €" });
  });

  it("può andare in negativo e arrotonda ai centesimi", () => {
    const s = apply(withState(initialState(), { money: 0.1 }), { type: "money", amount: 0.2 });
    expect(s.money).toBe(0.3);
    expect(apply(initialState(), { type: "money", amount: -80 }).money).toBe(-30);
  });

  it("importo zero = nessun cambiamento", () => {
    const s = initialState();
    expect(apply(s, { type: "money", amount: 0 })).toBe(s);
  });

  it("formatMoney / formatMoneyDelta", () => {
    expect(formatMoney(16)).toBe("16,00 €");
    expect(formatMoney(1234.5)).toBe("1.234,50 €");
    expect(formatMoney(-0.5)).toBe("−0,50 €");
    expect(formatMoney(1234567)).toBe("1.234.567,00 €");
    expect(formatMoneyDelta(3)).toBe("+3,00 €");
    expect(formatMoneyDelta(-3)).toBe("−3,00 €");
  });
});

describe("patience", () => {
  it("resta tra 0 e MAX_PATIENCE", () => {
    expect(apply(initialState(), { type: "patience", amount: 30 }).patience).toBe(MAX_PATIENCE);
    expect(apply(initialState(), { type: "patience", amount: -30 }).patience).toBe(70);
  });

  it("a 0 la giornata finisce con notifica bad", () => {
    const s0 = withState(initialState(), { patience: 15, location: "comune" });
    const s = apply(s0, { type: "patience", amount: -40 });
    expect(s.clock).toEqual({ day: 2, minutes: DAY_START_MINUTES });
    expect(s.patience).toBe(MAX_PATIENCE);
    expect(s.location).toBe("casa");
    expect(
      s.notifications.some((n) => n.kind === "bad" && n.text.startsWith("Hai finito la pazienza")),
    ).toBe(true);
  });
});

describe("unlockCard", () => {
  it("notifica solo la prima volta", () => {
    const s1 = apply(initialState(), { type: "unlockCard", id: "card-cie" });
    expect(s1.unlockedCards).toEqual(["card-cie"]);
    expect(lastNotification(s1)).toMatchObject({
      kind: "card",
      text: "Nuova scheda nel Vademecum: La CIE",
    });
    const s2 = apply(s1, { type: "unlockCard", id: "card-cie" });
    expect(s2).toBe(s1);
  });
});

describe("startMission", () => {
  it("available → active, startedDay, onStart applicato, notifica mission", () => {
    const s0 = withState(initialState(), { clock: { day: 3, minutes: 600 } });
    const s = apply(s0, { type: "startMission", id: "identita" });
    expect(progress(s, "identita")).toMatchObject({ status: "active", startedDay: 3 });
    expect(s.messages.map((m) => m.id)).toEqual(["promemoria"]);
    expect(s.notifications.map((n) => n.kind)).toEqual(["mission", "message"]);
    expect(texts(s)[0]).toBe("Nuova missione: Chi sei, online?");
  });

  it("anche una missione locked può essere avviata", () => {
    const s = apply(initialState(), { type: "startMission", id: "sanita" });
    expect(progress(s, "sanita").status).toBe("active");
  });

  it("no-op se già attiva o completata", () => {
    const s1 = apply(initialState(), { type: "startMission", id: "identita" });
    expect(apply(s1, { type: "startMission", id: "identita" })).toBe(s1);
    const done = withState(s1, {
      missions: { ...s1.missions, identita: { ...progress(s1, "identita"), status: "completed" } },
    });
    expect(apply(done, { type: "startMission", id: "identita" })).toBe(done);
  });
});

describe("completeStep", () => {
  const step = (stepId: string): Effect => ({
    type: "completeStep",
    missionId: "identita",
    stepId,
  });

  it("no-op se la missione non è attiva", () => {
    const s = initialState();
    expect(apply(s, step("foto"))).toBe(s);
  });

  it("segna il passo con notifica good; ripeterlo non fa nulla", () => {
    const s1 = apply(playingState(), step("foto"));
    expect(progress(s1, "identita").doneSteps).toEqual(["foto"]);
    expect(lastNotification(s1)).toMatchObject({
      kind: "good",
      text: "Fatto: Fare le fototessere",
    });
    expect(apply(s1, step("foto"))).toBe(s1);
  });

  it("completare tutti i passi completa la missione, applica onComplete e sblocca la successiva", () => {
    const s0 = withState(playingState(), { clock: { day: 2, minutes: 600 } });
    const s = apply(s0, step("foto"), step("cie"));
    expect(progress(s, "identita")).toMatchObject({
      status: "completed",
      completedDay: 2,
      doneSteps: ["foto", "cie"],
    });
    expect(s.unlockedCards).toContain("card-cie");
    expect(progress(s, "sanita").status).toBe("available");
    const after = texts(s).slice(texts(s0).length);
    expect(after).toEqual([
      "Fatto: Fare le fototessere",
      "Fatto: Richiedere la CIE",
      "Missione completata: Chi sei, online?",
      "Nuova scheda nel Vademecum: La CIE",
      "Nuova missione disponibile: Il medico non è per sempre",
    ]);
  });

  it("la missione successiva resta locked finché i requisiti non sono completati", () => {
    const s = apply(playingState(), step("foto"));
    expect(progress(s, "sanita").status).toBe("locked");
  });
});

describe("recordError", () => {
  it("registra ogni occorrenza e sblocca la scheda una volta sola", () => {
    const e: Effect = { type: "recordError", id: "err", label: "Sbaglio", cardId: "card-foto" };
    const s0 = withState(initialState(), { clock: { day: 2, minutes: 600 } });
    const s = apply(s0, e, e);
    expect(s.errors).toEqual([
      { id: "err", label: "Sbaglio", cardId: "card-foto", day: 2 },
      { id: "err", label: "Sbaglio", cardId: "card-foto", day: 2 },
    ]);
    expect(s.unlockedCards).toEqual(["card-foto"]);
    expect(s.notifications.filter((n) => n.kind === "card")).toHaveLength(1);
  });

  it("senza cardId → cardId null, nessuna scheda", () => {
    const s = apply(initialState(), { type: "recordError", id: "err", label: "Sbaglio" });
    expect(s.errors).toEqual([{ id: "err", label: "Sbaglio", cardId: null, day: 1 }]);
    expect(s.unlockedCards).toEqual([]);
  });
});

describe("phoneMessage", () => {
  it("recapita una volta sola con notifica message", () => {
    const s1 = apply(initialState(), { type: "phoneMessage", id: "promemoria" });
    expect(s1.messages).toEqual([{ id: "promemoria", day: 1, read: false }]);
    expect(lastNotification(s1)).toMatchObject({
      kind: "message",
      text: "Nuovo messaggio da Comune",
    });
    expect(apply(s1, { type: "phoneMessage", id: "promemoria" })).toBe(s1);
  });
});

describe("endDay", () => {
  it("giorno successivo alle 8:00, pazienza piena, a casa", () => {
    const s0 = withState(initialState(), {
      clock: { day: 4, minutes: 900 },
      patience: 12,
      location: "comune",
    });
    const s = apply(s0, endDay);
    expect(s.clock).toEqual({ day: 5, minutes: DAY_START_MINUTES });
    expect(s.patience).toBe(MAX_PATIENCE);
    expect(s.location).toBe("casa");
  });

  it("non chiude un dialogo aperto", () => {
    const s0 = withState(initialState(), { dialogue: { dialogueId: "letto", nodeId: "sveglia" } });
    expect(apply(s0, endDay).dialogue).toEqual({ dialogueId: "letto", nodeId: "sveglia" });
  });
});

describe("scadenze", () => {
  // identita: avviata il giorno 1 (onNewGame), deadline 2 giorni → penalità all'inizio del giorno 4.
  it("la penalità scatta quando day > startedDay + days, una volta sola", () => {
    const s0 = playingState();
    const day3 = apply(s0, endDay, endDay);
    expect(day3.clock.day).toBe(3);
    expect(day3.money).toBe(50);
    expect(progress(day3, "identita").deadlinePenaltyApplied).toBe(false);

    const day4 = apply(day3, endDay);
    expect(day4.money).toBe(40);
    expect(day4.errors.map((e) => e.id)).toEqual(["ritardo-cie"]);
    expect(day4.unlockedCards).toContain("card-scadenze");
    expect(progress(day4, "identita").deadlinePenaltyApplied).toBe(true);
    expect(texts(day4)).toContain("Scadenza superata: Chi sei, online?");

    const day8 = apply(day4, endDay, endDay, endDay, endDay);
    expect(day8.money).toBe(40);
    expect(day8.errors).toHaveLength(1);
  });

  it("anche il cambio di giorno per orario (time) controlla le scadenze", () => {
    const s0 = withState(playingState(), { clock: { day: 3, minutes: DAY_END_MINUTES - 5 } });
    const s = apply(s0, { type: "time", minutes: 60 });
    expect(s.clock.day).toBe(4);
    expect(progress(s, "identita").deadlinePenaltyApplied).toBe(true);
  });

  it("nessuna penalità per una missione completata in tempo", () => {
    const s0 = apply(
      playingState(),
      { type: "completeStep", missionId: "identita", stepId: "foto" },
      { type: "completeStep", missionId: "identita", stepId: "cie" },
    );
    const s = apply(s0, endDay, endDay, endDay, endDay);
    expect(s.money).toBe(50);
    expect(s.errors).toEqual([]);
  });

  it("una penalità che fa finire la giornata non va in loop e si applica una volta", () => {
    const raw = makeRaw();
    const identita = findById(raw.missions, "identita");
    identita.deadline = {
      days: 1,
      penalty: [
        { type: "endDay" },
        { type: "money", amount: -5 },
        { type: "patience", amount: -100 },
      ],
    };
    const looping: Content = buildContent(raw);
    const s0 = submitQuiz(startNewGame(looping), looping, "pre", [1, 0]);
    // giorno 2 ok; giorno 3 > 1+1 → penalità: endDay (giorno 4), −5 €, pazienza 0 (giorno 5).
    const s = applyEffects(s0, looping, [endDay, endDay]);
    expect(s.clock.day).toBe(5);
    expect(s.money).toBe(45);
    expect(progress(s, "identita").deadlinePenaltyApplied).toBe(true);
    const later = applyEffects(s, looping, [endDay]);
    expect(later.money).toBe(45);
  });
});

describe("id sconosciuti", () => {
  const cases: [string, Effect][] = [
    ["giveDocument", { type: "giveDocument", id: "doc-fantasma" }],
    ["removeDocument", { type: "removeDocument", id: "doc-fantasma" }],
    ["unlockCard", { type: "unlockCard", id: "card-fantasma" }],
    ["startMission", { type: "startMission", id: "missione-fantasma" }],
    [
      "completeStep (missione)",
      { type: "completeStep", missionId: "missione-fantasma", stepId: "foto" },
    ],
    [
      "completeStep (passo)",
      { type: "completeStep", missionId: "identita", stepId: "passo-fantasma" },
    ],
    ["recordError cardId", { type: "recordError", id: "e", label: "E", cardId: "card-fantasma" }],
    ["phoneMessage", { type: "phoneMessage", id: "msg-fantasma" }],
  ];
  for (const [name, effect] of cases) {
    it(`${name}: errore che nomina l'id`, () => {
      expect(() => apply(playingState(), effect)).toThrow(/fantasma/);
    });
  }

  it("recordError con cardId sconosciuto non registra nulla a metà", () => {
    const s = deepFreeze(initialState());
    expect(() =>
      apply(s, { type: "recordError", id: "e", label: "E", cardId: "card-fantasma" }),
    ).toThrow(/Scheda del Vademecum sconosciuta: "card-fantasma"/);
  });
});

describe("purezza", () => {
  it("applyEffects non muta lo stato in ingresso", () => {
    const s0 = deepFreeze(playingState());
    const snapshot = structuredClone(s0);
    const all: Effect[] = [
      { type: "giveDocument", id: "foto" },
      { type: "removeDocument", id: "foto" },
      { type: "setFlag", id: "f", value: true },
      { type: "time", minutes: 30 },
      { type: "money", amount: -5 },
      { type: "patience", amount: -5 },
      { type: "unlockCard", id: "card-foto" },
      { type: "startMission", id: "sanita" },
      { type: "completeStep", missionId: "identita", stepId: "foto" },
      { type: "recordError", id: "e", label: "E", cardId: "card-cie" },
      { type: "phoneMessage", id: "promemoria" },
      { type: "endDay" },
      { type: "endDay" },
      { type: "endDay" },
    ];
    const s1 = applyEffects(s0, content, all);
    expect(s0).toEqual(snapshot);
    expect(s1).not.toEqual(snapshot);
    expect(JSON.parse(JSON.stringify(s1))).toEqual(s1);
  });

  it("createInitialState restituisce sempre un oggetto nuovo", () => {
    const a = createInitialState(content);
    const b = createInitialState(content);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(a.missions).not.toBe(b.missions);
  });
});
