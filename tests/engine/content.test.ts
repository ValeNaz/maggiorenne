import { describe, expect, it } from "vitest";
import { buildContent, getDocument } from "../../src/engine/content";
import { at, content, findById, makeRaw, type RawFixture, rawNode } from "./fixtures";

/** Esegue buildContent e restituisce il messaggio d'errore (fallisce se non lancia). */
function errorOf(raw: unknown): string {
  try {
    buildContent(raw as RawFixture);
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error("buildContent avrebbe dovuto lanciare");
}

function invalid(mutate: (raw: RawFixture) => void): string {
  const raw = makeRaw();
  mutate(raw);
  return errorOf(raw);
}

const choice = (raw: RawFixture, dialogueId: string, nodeId: string, index: number) =>
  at(rawNode(raw, dialogueId, nodeId).choices ?? [], index);

describe("buildContent: contenuti validi", () => {
  it("indicizza per id e mantiene l'ordine delle missioni", () => {
    expect(content.missions.map((m) => m.id)).toEqual(["identita", "sanita"]);
    expect(Object.keys(content.dialogues).sort()).toEqual([
      "app-spid",
      "cabina",
      "letto",
      "sportello",
    ]);
    expect(content.documents.foto?.name).toBe("Fototessera");
    expect(content.cards["card-cie"]?.title).toBe("La CIE");
    expect(content.messages.benvenuto?.from).toBe("Mamma");
    expect(content.places.map((p) => p.id)).toEqual(["casa", "comune"]);
  });

  it("applica i default degli schemi", () => {
    const identita = findById(content.missions, "identita");
    expect(identita.requires).toEqual([]);
    const sanita = findById(content.missions, "sanita");
    expect(sanita.onStart).toEqual([]);
    expect(sanita.onComplete).toEqual([]);
    const spidChoice = content.dialogues["app-spid"]?.nodes.start?.choices?.[0];
    expect(spidChoice?.effects?.[1]).toEqual({ type: "setFlag", id: "spid-attivo", value: true });
  });

  it("le ricerche per id ignorano le proprietà del prototipo", () => {
    expect(() => getDocument(content, "constructor")).toThrow(
      /Documento sconosciuto: "constructor"/,
    );
  });
});

describe("buildContent: errori di schema (Zod)", () => {
  it("collezione che non è un array", () => {
    const raw = { ...makeRaw(), documents: { foto: {} } };
    expect(errorOf(raw)).toMatch(/documents\.json: deve essere un array JSON/);
  });

  it("elemento non valido: nomina file, indice, id e campo", () => {
    const message = invalid((raw) => {
      at(raw.documents, 1).kind = "cartaceo" as "physical";
    });
    expect(message).toContain('documents.json[1] (id "cie")');
    expect(message).toContain("kind");
  });

  it("missione con campo mancante e chiave sconosciuta", () => {
    const message = errorOf({
      ...makeRaw(),
      missions: [
        makeRaw().missions[0],
        { id: "sanita", title: "S", area: "A", summary: "", steps: [], extra: 1 },
      ],
    });
    expect(message).toContain('missions/*.json[1] (id "sanita")');
    expect(message).toContain("steps");
    expect(message).toContain('"extra"');
  });

  it("id con caratteri non ammessi", () => {
    const message = invalid((raw) => {
      at(raw.messages, 0).id = "Benvenuto!";
    });
    expect(message).toContain("messages.json[0]");
    expect(message).toContain("solo minuscole");
  });

  it("riporta insieme gli errori di più collezioni", () => {
    const message = errorOf({
      ...makeRaw(),
      config: { startMoney: "tanti" },
      quiz: { questions: [] },
    });
    expect(message).toContain("game.json");
    expect(message).toContain("quiz.json");
    expect(message).toMatch(/\(2 problemi\)/);
  });
});

describe("buildContent: id duplicati", () => {
  it("documenti", () => {
    const message = invalid((raw) => {
      raw.documents.push({ ...at(raw.documents, 0) });
    });
    expect(message).toContain('documents.json: id "foto" duplicato');
  });

  it("missioni, dialoghi, schede, messaggi, app, domande del quiz", () => {
    const message = invalid((raw) => {
      raw.missions.push(structuredClone(at(raw.missions, 1)));
      raw.dialogues.push(structuredClone(findById(raw.dialogues, "letto")));
      raw.cards.push({ ...at(raw.cards, 0) });
      raw.messages.push({ ...at(raw.messages, 0) });
      raw.phoneApps.push({ ...at(raw.phoneApps, 0) });
      raw.quiz.questions.push({ ...at(raw.quiz.questions, 0) });
    });
    expect(message).toContain('missions/*.json: id "sanita" duplicato');
    expect(message).toContain('dialogues/*.json: id "letto" duplicato');
    expect(message).toContain('vademecum.json: id "card-foto" duplicato');
    expect(message).toContain('messages.json: id "benvenuto" duplicato');
    expect(message).toContain('phoneApps.json: id "spid" duplicato');
    expect(message).toContain('quiz.json › questions: id "q1" duplicato');
  });

  it("luoghi, elementi interattivi e passi di una missione", () => {
    const message = invalid((raw) => {
      raw.places.push(structuredClone(at(raw.places, 0)));
      at(findById(raw.missions, "identita").steps, 1).id = "foto";
    });
    expect(message).toContain('places.json: id "casa" duplicato');
    expect(message).toContain('places.json › interactables: id "letto" duplicato');
    expect(message).toContain('missione "identita" › steps: id "foto" duplicato');
  });
});

describe("buildContent: dialoghi", () => {
  it("start inesistente", () => {
    const message = invalid((raw) => {
      findById(raw.dialogues, "letto").start = "inizio";
    });
    expect(message).toContain('dialogo "letto": start "inizio" non è un nodo del dialogo');
  });

  it("next di un nodo inesistente", () => {
    const message = invalid((raw) => {
      rawNode(raw, "sportello", "fatto").next = "nodo-fantasma";
    });
    expect(message).toContain('dialogo "sportello" › nodo "fatto" › next');
    expect(message).toContain('"nodo-fantasma"');
  });

  it("next di una scelta inesistente", () => {
    const message = invalid((raw) => {
      choice(raw, "letto", "start", 1).next = "nodo-fantasma";
    });
    expect(message).toContain('dialogo "letto" › nodo "start" › choices[1].next');
    expect(message).toContain('"nodo-fantasma"');
  });

  it("next di un ramo inesistente", () => {
    const message = invalid((raw) => {
      const branch = at(rawNode(raw, "sportello", "start").branches ?? [], 0);
      branch.next = "nodo-fantasma";
    });
    expect(message).toContain('dialogo "sportello" › nodo "start" › branches[0].next');
    expect(message).toContain('"nodo-fantasma"');
  });

  it("nodo irraggiungibile", () => {
    const message = invalid((raw) => {
      findById(raw.dialogues, "letto").nodes.orfano = { text: "Nessuno arriva qui." };
    });
    expect(message).toContain('dialogo "letto" › nodo "orfano": nodo irraggiungibile');
  });

  it("nodo con choices e next insieme", () => {
    const message = invalid((raw) => {
      rawNode(raw, "letto", "start").next = "sveglia";
    });
    expect(message).toContain(
      'dialogo "letto" › nodo "start" › next: un nodo con choices non usa next',
    );
  });
});

describe("buildContent: riferimenti negli effetti", () => {
  it("documento inesistente in un effetto di una scelta", () => {
    const message = invalid((raw) => {
      choice(raw, "sportello", "start", 0).effects?.push({
        type: "giveDocument",
        id: "passaporto",
      });
    });
    expect(message).toContain(
      'dialogo "sportello" › nodo "start" › choices[0].effects[4] (giveDocument)',
    );
    expect(message).toContain('il documento "passaporto" non esiste');
  });

  it("scheda inesistente in onComplete", () => {
    const message = invalid((raw) => {
      findById(raw.missions, "identita").onComplete = [{ type: "unlockCard", id: "card-fantasma" }];
    });
    expect(message).toContain('missione "identita" › onComplete[0] (unlockCard)');
    expect(message).toContain('"card-fantasma"');
  });

  it("missione inesistente in onNewGame", () => {
    const message = invalid((raw) => {
      raw.config.onNewGame.push({ type: "startMission", id: "missione-fantasma" });
    });
    expect(message).toContain("game.json › onNewGame[2] (startMission)");
    expect(message).toContain('la missione "missione-fantasma" non esiste');
  });

  it("passo inesistente in completeStep", () => {
    const message = invalid((raw) => {
      rawNode(raw, "letto", "sveglia").effects = [
        { type: "completeStep", missionId: "identita", stepId: "passo-fantasma" },
      ];
    });
    expect(message).toContain('dialogo "letto" › nodo "sveglia" › effects[0] (completeStep)');
    expect(message).toContain('il passo "passo-fantasma" non esiste nella missione "identita"');
  });

  it("messaggio inesistente", () => {
    const message = invalid((raw) => {
      findById(raw.missions, "identita").onStart = [{ type: "phoneMessage", id: "msg-fantasma" }];
    });
    expect(message).toContain('missione "identita" › onStart[0] (phoneMessage)');
    expect(message).toContain('il messaggio "msg-fantasma" non esiste');
  });

  it("cardId inesistente in recordError (anche nelle penalità)", () => {
    const message = invalid((raw) => {
      const deadline = findById(raw.missions, "identita").deadline;
      if (deadline)
        deadline.penalty = [{ type: "recordError", id: "e", label: "E", cardId: "card-fantasma" }];
    });
    expect(message).toContain('missione "identita" › deadline.penalty[0] (recordError)');
    expect(message).toContain('"card-fantasma"');
  });
});

describe("buildContent: riferimenti nelle condizioni", () => {
  it("documento inesistente in showIf", () => {
    const message = invalid((raw) => {
      choice(raw, "sportello", "start", 0).showIf = [{ type: "hasDocument", id: "passaporto" }];
    });
    expect(message).toContain(
      'dialogo "sportello" › nodo "start" › choices[0].showIf[0] (hasDocument)',
    );
    expect(message).toContain('"passaporto"');
  });

  it("missione inesistente in missionStatus (showIf di un'app)", () => {
    const message = invalid((raw) => {
      at(raw.phoneApps, 0).showIf = [
        { type: "missionStatus", id: "missione-fantasma", status: "active" },
      ];
    });
    expect(message).toContain('phoneApps.json › app "spid" › showIf[0] (missionStatus)');
    expect(message).toContain('"missione-fantasma"');
  });

  it("passo inesistente in stepDone (branches)", () => {
    const message = invalid((raw) => {
      const branch = at(rawNode(raw, "sportello", "start").branches ?? [], 0);
      branch.if = [{ type: "stepDone", missionId: "sanita", stepId: "passo-fantasma" }];
    });
    expect(message).toContain('dialogo "sportello" › nodo "start" › branches[0].if[0] (stepDone)');
    expect(message).toContain('il passo "passo-fantasma" non esiste nella missione "sanita"');
  });

  it("flag letto ma mai impostato (refuso)", () => {
    const message = invalid((raw) => {
      const attiva = choice(raw, "app-spid", "start", 0);
      attiva.effects = [
        { type: "giveDocument", id: "spid" },
        { type: "setFlag", id: "spid-attiv" },
      ];
    });
    expect(message).toContain(
      'il flag "spid-attivo" viene letto ma nessun effetto setFlag lo imposta',
    );
    expect(message).toContain('dialogo "app-spid" › nodo "start" › branches[0].if[0] (flag)');
    expect(message).toContain('dialogo "app-spid" › nodo "start" › choices[0].showIf[1] (flag)');
  });
});

describe("buildContent: luoghi e app", () => {
  it("dialogo inesistente per un elemento interattivo", () => {
    const message = invalid((raw) => {
      at(at(raw.places, 1).interactables, 0).dialogueId = "dialogo-fantasma";
    });
    expect(message).toContain('places.json › luogo "comune" › interactable "sportello"');
    expect(message).toContain('il dialogo "dialogo-fantasma" non esiste');
  });

  it("dialogo inesistente per un'app", () => {
    const message = invalid((raw) => {
      at(raw.phoneApps, 0).dialogueId = "dialogo-fantasma";
    });
    expect(message).toContain(
      'phoneApps.json › app "spid": il dialogo "dialogo-fantasma" non esiste',
    );
  });

  it("manca casa / id città riservato", () => {
    const message = invalid((raw) => {
      at(raw.places, 0).id = "citta";
    });
    expect(message).toContain('manca il luogo "casa"');
    expect(message).toContain('l\'id "citta" è riservato');
  });
});

describe("buildContent: missioni", () => {
  it("requires di una missione inesistente", () => {
    const message = invalid((raw) => {
      findById(raw.missions, "sanita").requires = ["missione-fantasma"];
    });
    expect(message).toContain(
      'missione "sanita" › requires: la missione "missione-fantasma" non esiste',
    );
  });

  it("dipendenze circolari", () => {
    const message = invalid((raw) => {
      findById(raw.missions, "identita").requires = ["sanita"];
    });
    expect(message).toMatch(
      /dipendenze circolari in requires \((identita → sanita → identita|sanita → identita → sanita)\)/,
    );
    expect(message.match(/dipendenze circolari/g)).toHaveLength(1);
  });

  it("missione che richiede se stessa", () => {
    const message = invalid((raw) => {
      findById(raw.missions, "sanita").requires = ["sanita"];
    });
    expect(message).toContain(
      'missione "sanita" › requires: una missione non può richiedere se stessa',
    );
  });
});

describe("buildContent: quiz", () => {
  it("correct fuori dalle opzioni", () => {
    const message = invalid((raw) => {
      at(raw.quiz.questions, 1).correct = 2;
    });
    expect(message).toContain('quiz.json › domanda "q2": correct = 2 ma ci sono solo 2 opzioni');
  });

  it("cardId inesistente", () => {
    const message = invalid((raw) => {
      at(raw.quiz.questions, 0).cardId = "card-fantasma";
    });
    expect(message).toContain('quiz.json › domanda "q1": la scheda "card-fantasma" non esiste');
  });
});

describe("buildContent: più problemi insieme", () => {
  it("un solo Error che li elenca tutti", () => {
    const message = invalid((raw) => {
      findById(raw.dialogues, "letto").start = "inizio";
      raw.config.onNewGame.push({ type: "phoneMessage", id: "msg-fantasma" });
      at(raw.quiz.questions, 0).correct = 9;
      at(raw.phoneApps, 0).dialogueId = "dialogo-fantasma";
    });
    expect(message).toMatch(/^Contenuti di gioco non validi \(\d+ problemi\):/);
    expect(message).toContain('start "inizio"');
    expect(message).toContain('"msg-fantasma"');
    expect(message).toContain("correct = 9");
    expect(message).toContain('"dialogo-fantasma"');
  });
});
