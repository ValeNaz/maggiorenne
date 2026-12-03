import { describe, expect, it } from "vitest";
import { buildContent } from "../../src/engine/content";
import {
  advanceDialogue,
  chooseOption,
  getDialogueView,
  startDialogue,
  startInteraction,
  startPhoneApp,
  visiblePhoneApps,
} from "../../src/engine/dialogue";
import { applyEffects } from "../../src/engine/effects";
import { DAY_START_MINUTES, type GameState } from "../../src/engine/state";
import {
  content,
  deepFreeze,
  initialState,
  makeRaw,
  playingState,
  rawNode,
  withState,
} from "./fixtures";

/** Giocatore al Comune, lunedì alle 10:00. */
const atComune = (patch: Partial<GameState> = {}) =>
  withState(playingState(), { location: "comune", clock: { day: 1, minutes: 600 }, ...patch });

const start = (s: GameState, id: string) => startDialogue(s, content, id);
const view = (s: GameState) => getDialogueView(s, content);

describe("startDialogue e ingresso nei nodi", () => {
  it("entra nel nodo start e ne applica gli effetti", () => {
    const s = start(atComune(), "sportello");
    expect(s.dialogue).toEqual({ dialogueId: "sportello", nodeId: "start" });
    expect(s.clock.minutes).toBe(630);
    expect(view(s)).toEqual({
      dialogueId: "sportello",
      speaker: "Impiegata",
      text: "Buongiorno, mi dica.",
      choices: [{ index: 1, text: "Foto? Quale foto?" }],
    });
  });

  it("speaker assente → null (narratore)", () => {
    expect(view(start(initialState(), "letto"))?.speaker).toBeNull();
  });

  it("branches: reindirizza e salta testo ed effetti del nodo di partenza", () => {
    const s = start(atComune({ documents: ["cie"] }), "sportello");
    expect(s.dialogue).toEqual({ dialogueId: "sportello", nodeId: "gia-fatto" });
    expect(s.clock.minutes).toBe(600); // il time del nodo start NON è stato applicato
    expect(s.flags["visto-gia-fatto"]).toBe(true); // gli effetti del nodo di arrivo sì
    expect(view(s)?.text).toBe("Ma lei ha già la CIE!");
  });

  it("branches a catena con ciclo → errore", () => {
    const raw = makeRaw();
    raw.dialogues.push({
      id: "loop",
      start: "a",
      nodes: {
        a: { text: "A", branches: [{ if: [{ type: "lacksDocument", id: "foto" }], next: "b" }] },
        b: { text: "B", branches: [{ if: [{ type: "lacksDocument", id: "foto" }], next: "a" }] },
      },
    });
    const looping = buildContent(raw);
    expect(() => startDialogue(initialState(), looping, "loop")).toThrow(/ciclo/);
    // con la foto i rami non scattano e si resta su "a"
    const ok = startDialogue(withState(initialState(), { documents: ["foto"] }), looping, "loop");
    expect(ok.dialogue).toEqual({ dialogueId: "loop", nodeId: "a" });
  });

  it("dialogo sconosciuto → errore che lo nomina", () => {
    expect(() => start(initialState(), "dialogo-fantasma")).toThrow(/dialogo-fantasma/);
  });

  it("non si avvia un dialogo se un altro è già aperto", () => {
    const s = start(initialState(), "letto");
    expect(() => start(s, "sportello")).toThrow(/già in corso/);
  });

  it("getDialogueView senza dialogo → null", () => {
    expect(view(initialState())).toBeNull();
  });
});

describe("scelte (showIf e indici originali)", () => {
  it("con la foto compaiono le scelte 0 e 1", () => {
    const s = start(atComune({ documents: ["foto"] }), "sportello");
    expect(view(s)?.choices.map((c) => c.index)).toEqual([0, 1]);
  });

  it("la scelta nascosta in mezzo non sposta gli indici", () => {
    const s = start(atComune({ money: 5000 }), "sportello");
    expect(view(s)?.choices).toEqual([
      { index: 1, text: "Foto? Quale foto?" },
      { index: 2, text: "Pago in contanti, subito" },
    ]);
    const ended = chooseOption(s, content, 2);
    expect(ended.dialogue).toBeNull();
  });

  it("scegliere un'opzione nascosta → errore", () => {
    const s = start(atComune(), "sportello");
    expect(() => chooseOption(s, content, 0)).toThrow(/non è disponibile/);
    expect(() => chooseOption(s, content, 2)).toThrow(/non è disponibile/);
  });

  it("indice fuori intervallo, nessun dialogo, nodo senza scelte → errore", () => {
    const s = start(atComune(), "sportello");
    expect(() => chooseOption(s, content, 3)).toThrow(/inesistente/);
    expect(() => chooseOption(s, content, -1)).toThrow(/inesistente/);
    expect(() => chooseOption(initialState(), content, 0)).toThrow(/Nessun dialogo/);
    const noChoices = start(atComune({ documents: ["cie"] }), "sportello");
    expect(() => chooseOption(noChoices, content, 0)).toThrow(/non ha scelte/);
  });

  it("la scelta applica i suoi effetti e poi entra nel nodo next", () => {
    const s0 = start(atComune({ documents: ["foto"] }), "sportello");
    const s = chooseOption(s0, content, 0);
    expect(s.documents).toEqual(["cie"]);
    expect(s.money).toBe(33.21);
    expect(s.missions.identita?.doneSteps).toEqual(["cie"]);
    expect(s.dialogue).toEqual({ dialogueId: "sportello", nodeId: "fatto" });
    expect(view(s)?.choices).toEqual([]);
  });
});

describe("advanceDialogue e fine del dialogo", () => {
  it("segue next, poi chiude quando next è assente o null", () => {
    const s0 = chooseOption(start(atComune({ documents: ["foto"] }), "sportello"), content, 0);
    const s1 = advanceDialogue(s0, content);
    expect(s1.dialogue).toEqual({ dialogueId: "sportello", nodeId: "saluti" });
    const s2 = advanceDialogue(s1, content);
    expect(s2.dialogue).toBeNull();
  });

  it("scelta con next null chiude il dialogo", () => {
    const s = chooseOption(start(initialState(), "letto"), content, 1);
    expect(s.dialogue).toBeNull();
    expect(s.clock.day).toBe(1);
  });

  it("advance su un nodo con scelte visibili → errore", () => {
    const s = start(atComune(), "sportello");
    expect(() => advanceDialogue(s, content)).toThrow(/richiede una scelta/);
  });

  it("advance senza dialogo → errore", () => {
    expect(() => advanceDialogue(initialState(), content)).toThrow(/Nessun dialogo/);
  });

  it("scelte tutte nascoste: vista con choices vuoto e advance chiude", () => {
    const s = start(playingState(), "app-spid");
    expect(view(s)?.choices).toEqual([]);
    expect(advanceDialogue(s, content).dialogue).toBeNull();
  });

  it("app SPID: attivazione e poi branch diretto al nodo attivo", () => {
    const s0 = start(withState(playingState(), { documents: ["cie"] }), "app-spid");
    expect(view(s0)?.choices).toEqual([{ index: 0, text: "Attiva SPID con la CIE" }]);
    const s1 = chooseOption(s0, content, 0);
    expect(s1.documents).toContain("spid");
    expect(s1.dialogue?.nodeId).toBe("attivo");
    const closed = advanceDialogue(s1, content);
    const again = start(closed, "app-spid");
    expect(again.dialogue?.nodeId).toBe("attivo");
  });
});

describe("fine giornata durante un dialogo", () => {
  it("un nodo con endDay resta aperto e il nuovo giorno è già applicato", () => {
    const s0 = start(atComune(), "sportello");
    const s = chooseOption(s0, content, 1);
    expect(s.dialogue).toEqual({ dialogueId: "sportello", nodeId: "torni-domani" });
    expect(view(s)?.text).toBe("Senza foto non si può. Torni domani.");
    expect(s.clock).toEqual({ day: 2, minutes: DAY_START_MINUTES });
    expect(s.location).toBe("casa");
    expect(s.errors.map((e) => e.id)).toEqual(["senza-foto"]);
    expect(s.unlockedCards).toContain("card-foto");
    expect(advanceDialogue(s, content).dialogue).toBeNull();
  });

  it("endDay negli effetti della scelta: si entra comunque nel nodo successivo", () => {
    const s = chooseOption(start(initialState(), "letto"), content, 0);
    expect(s.clock.day).toBe(2);
    expect(s.dialogue).toEqual({ dialogueId: "letto", nodeId: "sveglia" });
  });

  it("orologio oltre le 22:00 per gli effetti di un nodo: il dialogo resta aperto", () => {
    const s0 = atComune({ clock: { day: 1, minutes: 21 * 60 + 45 } });
    const s = start(s0, "sportello"); // il nodo start costa 30 minuti
    expect(s.clock).toEqual({ day: 2, minutes: DAY_START_MINUTES });
    expect(s.dialogue).toEqual({ dialogueId: "sportello", nodeId: "start" });
    expect(view(s)?.choices.length).toBeGreaterThan(0);
  });
});

describe("interazioni e app", () => {
  it("startInteraction avvia il dialogo dell'elemento nel luogo corrente", () => {
    const s = startInteraction(atComune(), content, "sportello");
    expect(s.dialogue?.dialogueId).toBe("sportello");
  });

  it("elemento non presente nel luogo corrente → errore", () => {
    expect(() => startInteraction(playingState(), content, "sportello")).toThrow(/sportello/);
    expect(() =>
      startInteraction(withState(playingState(), { location: "citta" }), content, "letto"),
    ).toThrow(/letto/);
  });

  it("startInteraction con un dialogo aperto è un no-op", () => {
    const s = start(atComune(), "sportello");
    expect(startInteraction(s, content, "cabina")).toBe(s);
  });

  it("startPhoneApp rispetta showIf", () => {
    expect(() => startPhoneApp(initialState(), content, "spid")).toThrow(
      /non è ancora disponibile/,
    );
    expect(visiblePhoneApps(initialState(), content)).toEqual([]);
    const s = startPhoneApp(playingState(), content, "spid");
    expect(s.dialogue?.dialogueId).toBe("app-spid");
    expect(visiblePhoneApps(playingState(), content).map((a) => a.id)).toEqual(["spid"]);
  });

  it("app sconosciuta → errore che la nomina", () => {
    expect(() => startPhoneApp(playingState(), content, "app-fantasma")).toThrow(/app-fantasma/);
  });
});

describe("purezza", () => {
  it("start/choose/advance non mutano lo stato in ingresso", () => {
    const s0 = deepFreeze(atComune({ documents: ["foto"] }));
    const snap0 = structuredClone(s0);
    const s1 = deepFreeze(start(s0, "sportello"));
    const snap1 = structuredClone(s1);
    const s2 = deepFreeze(chooseOption(s1, content, 0));
    const snap2 = structuredClone(s2);
    advanceDialogue(s2, content);
    chooseOption(s1, content, 1);
    getDialogueView(s1, content);
    expect(s0).toEqual(snap0);
    expect(s1).toEqual(snap1);
    expect(s2).toEqual(snap2);
  });

  it("le funzioni del motore restituiscono stato serializzabile in JSON", () => {
    const s = chooseOption(start(atComune(), "sportello"), content, 1);
    const roundTrip = JSON.parse(JSON.stringify(s)) as GameState;
    expect(roundTrip).toEqual(s);
    expect(applyEffects(roundTrip, content, [{ type: "endDay" }]).clock.day).toBe(3);
  });

  it("modificare il nodo dei contenuti grezzi non tocca i contenuti già costruiti", () => {
    const raw = makeRaw();
    rawNode(raw, "letto", "sveglia").text = "Cambiato";
    expect(view(chooseOption(start(initialState(), "letto"), content, 0))?.text).toBe(
      "Ti svegli riposato.",
    );
  });
});
