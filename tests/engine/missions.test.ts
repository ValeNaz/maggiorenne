import { describe, expect, it } from "vitest";
import { applyEffects } from "../../src/engine/effects";
import {
  activeMissions,
  allMissionsCompleted,
  createInitialState,
  enterPlace,
  exitPlace,
  finishGame,
  missionDeadlineDay,
  quizScore,
  startNewGame,
  submitQuiz,
  syncWithContent,
  visibleMissions,
} from "../../src/engine/missions";
import {
  CLOSED_OFFICE_PATIENCE,
  DAY_END_MINUTES,
  DAY_START_MINUTES,
  type GameState,
  MAX_PATIENCE,
  SAVE_VERSION,
  TRAVEL_MINUTES,
} from "../../src/engine/state";
import { content, deepFreeze, findById, initialState, playingState, withState } from "./fixtures";

function completeAll(s: GameState): GameState {
  return applyEffects(s, content, [
    { type: "completeStep", missionId: "identita", stepId: "foto" },
    { type: "completeStep", missionId: "identita", stepId: "cie" },
    { type: "startMission", id: "sanita" },
    { type: "completeStep", missionId: "sanita", stepId: "medico" },
  ]);
}

describe("createInitialState", () => {
  it("stato iniziale secondo il contratto", () => {
    const s = createInitialState(content);
    expect(s).toEqual({
      version: SAVE_VERSION,
      phase: "title",
      clock: { day: 1, minutes: DAY_START_MINUTES },
      money: 50,
      patience: MAX_PATIENCE,
      documents: [],
      flags: {},
      missions: {
        identita: {
          status: "available",
          startedDay: null,
          completedDay: null,
          doneSteps: [],
          deadlinePenaltyApplied: false,
        },
        sanita: {
          status: "locked",
          startedDay: null,
          completedDay: null,
          doneSteps: [],
          deadlinePenaltyApplied: false,
        },
      },
      unlockedCards: [],
      messages: [],
      errors: [],
      quiz: { pre: null, post: null },
      location: "casa",
      dialogue: null,
      notifications: [],
      nextNotificationId: 1,
    } satisfies GameState);
  });

  it("startNewGame = stato iniziale in fase preQuiz", () => {
    expect(startNewGame(content)).toEqual({ ...createInitialState(content), phase: "preQuiz" });
  });
});

describe("submitQuiz", () => {
  it("pre: salva le risposte, fase playing, applica onNewGame", () => {
    const s = submitQuiz(startNewGame(content), content, "pre", [1, 1]);
    expect(s.phase).toBe("playing");
    expect(s.quiz).toEqual({ pre: [1, 1], post: null });
    expect(s.missions.identita?.status).toBe("active");
    expect(s.messages.map((m) => m.id)).toEqual(["promemoria", "benvenuto"]);
  });

  it("pre fuori dalla fase preQuiz è un no-op (doppio invio)", () => {
    const s = playingState();
    expect(submitQuiz(s, content, "pre", [0, 0])).toBe(s);
  });

  it("post: solo in fase postQuiz → recap", () => {
    const playing = playingState();
    expect(submitQuiz(playing, content, "post", [1, 0])).toBe(playing);
    const post = withState(playing, { phase: "postQuiz" });
    const recap = submitQuiz(post, content, "post", [1, 0]);
    expect(recap.phase).toBe("recap");
    expect(recap.quiz).toEqual({ pre: [1, 0], post: [1, 0] });
  });

  it("numero di risposte sbagliato → errore", () => {
    expect(() => submitQuiz(startNewGame(content), content, "pre", [1])).toThrow(/2 risposte/);
  });
});

describe("finishGame / allMissionsCompleted", () => {
  it("no-op finché ci sono missioni da completare", () => {
    const s = playingState();
    expect(allMissionsCompleted(s, content)).toBe(false);
    expect(finishGame(s, content)).toBe(s);
  });

  it("postQuiz quando tutte le missioni sono completate", () => {
    const s = completeAll(playingState());
    expect(allMissionsCompleted(s, content)).toBe(true);
    expect(finishGame(s, content).phase).toBe("postQuiz");
  });

  it("no-op se non si sta giocando", () => {
    const s = withState(completeAll(playingState()), { phase: "recap" });
    expect(finishGame(s, content)).toBe(s);
  });
});

describe("quizScore", () => {
  it("conta le risposte corrette", () => {
    expect(quizScore(content, null)).toBe(0);
    expect(quizScore(content, [1, 0])).toBe(2);
    expect(quizScore(content, [0, 0])).toBe(1);
    expect(quizScore(content, [2, 1])).toBe(0);
    expect(quizScore(content, [1])).toBe(1);
  });
});

describe("selettori missioni", () => {
  it("activeMissions / visibleMissions", () => {
    expect(activeMissions(initialState(), content)).toEqual([]);
    expect(activeMissions(playingState(), content).map((m) => m.id)).toEqual(["identita"]);
    expect(visibleMissions(playingState(), content).map((m) => m.id)).toEqual(["identita"]);
  });

  it("missionDeadlineDay = startedDay + deadline.days", () => {
    const identita = findById(content.missions, "identita");
    const sanita = findById(content.missions, "sanita");
    expect(missionDeadlineDay(initialState(), identita)).toBeNull();
    expect(missionDeadlineDay(playingState(), identita)).toBe(3);
    expect(missionDeadlineDay(playingState(), sanita)).toBeNull();
  });
});

describe("enterPlace", () => {
  const at = (day: number, minutes: number, patch: Partial<GameState> = {}) =>
    withState(playingState(), { clock: { day, minutes }, location: "citta", ...patch });

  it("luogo aperto: consuma il viaggio ed entra", () => {
    const { state, ok } = enterPlace(at(1, 9 * 60), content, "comune");
    expect(ok).toBe(true);
    expect(state.location).toBe("comune");
    expect(state.clock).toEqual({ day: 1, minutes: 9 * 60 + TRAVEL_MINUTES });
    expect(state.patience).toBe(MAX_PATIENCE);
  });

  it("l'apertura si verifica all'arrivo (dopo il viaggio)", () => {
    const { state, ok } = enterPlace(at(1, 9 * 60 - TRAVEL_MINUTES), content, "comune");
    expect(ok).toBe(true);
    expect(state.clock.minutes).toBe(9 * 60);
  });

  it("luogo chiuso: niente ingresso, pazienza persa, notifica con gli orari", () => {
    const s0 = at(1, DAY_START_MINUTES);
    const { state, ok } = enterPlace(s0, content, "comune");
    expect(ok).toBe(false);
    expect(state.location).toBe("citta");
    expect(state.clock.minutes).toBe(DAY_START_MINUTES + TRAVEL_MINUTES);
    expect(state.patience).toBe(MAX_PATIENCE - CLOSED_OFFICE_PATIENCE);
    expect(state.notifications.at(-1)).toMatchObject({
      kind: "bad",
      text: "Comune — Anagrafe è chiuso. Orari: Lun–Ven 9:00–13:00; Mar, Gio 15:00–17:00",
    });
  });

  it("chiuso nel weekend", () => {
    expect(enterPlace(at(6, 10 * 60), content, "comune").ok).toBe(false);
  });

  it("luogo chiuso con poca pazienza: la giornata finisce", () => {
    const { state, ok } = enterPlace(at(1, 14 * 60, { patience: 5 }), content, "comune");
    expect(ok).toBe(false);
    expect(state.clock).toEqual({ day: 2, minutes: DAY_START_MINUTES });
    expect(state.location).toBe("casa");
  });

  it("se il viaggio porta oltre le 22:00 la giornata finisce e non si entra", () => {
    const { state, ok } = enterPlace(at(1, DAY_END_MINUTES - 5), content, "casa");
    expect(ok).toBe(false);
    expect(state.clock).toEqual({ day: 2, minutes: DAY_START_MINUTES });
    expect(state.location).toBe("casa");
  });

  it("casa (hours null) è sempre aperta", () => {
    const { state, ok } = enterPlace(at(7, 21 * 60), content, "casa");
    expect(ok).toBe(true);
    expect(state.location).toBe("casa");
  });

  it("con un dialogo aperto non succede nulla", () => {
    const s0 = at(1, 600, { dialogue: { dialogueId: "letto", nodeId: "start" } });
    const result = enterPlace(s0, content, "comune");
    expect(result).toEqual({ state: s0, ok: false });
    expect(result.state).toBe(s0);
  });

  it("se si è già lì non si consuma tempo", () => {
    const s0 = at(1, 600, { location: "comune" });
    expect(enterPlace(s0, content, "comune")).toEqual({ state: s0, ok: true });
  });

  it("luogo sconosciuto → errore che lo nomina", () => {
    expect(() => enterPlace(at(1, 600), content, "luogo-fantasma")).toThrow(/luogo-fantasma/);
  });

  it("non muta lo stato in ingresso", () => {
    const s0 = deepFreeze(at(1, DAY_START_MINUTES));
    const snapshot = structuredClone(s0);
    enterPlace(s0, content, "comune");
    enterPlace(s0, content, "casa");
    expect(s0).toEqual(snapshot);
  });
});

describe("exitPlace", () => {
  it("torna in città", () => {
    const s = withState(playingState(), { location: "comune" });
    expect(exitPlace(s).location).toBe("citta");
  });

  it("no-op durante un dialogo", () => {
    const s = withState(playingState(), {
      location: "comune",
      dialogue: { dialogueId: "sportello", nodeId: "start" },
    });
    expect(exitPlace(s)).toBe(s);
  });
});

describe("syncWithContent", () => {
  it("aggiunge missioni mancanti, scarta id sconosciuti e dialoghi non più esistenti", () => {
    const base = playingState();
    const { sanita: _removed, ...onlyIdentita } = base.missions;
    const old = withState(base, {
      missions: { ...onlyIdentita, vecchia: { ...(base.missions.identita ?? fail()) } },
      documents: ["foto", "doc-rimosso"],
      unlockedCards: ["card-cie", "card-rimossa"],
      messages: [...base.messages, { id: "msg-rimosso", day: 1, read: false }],
      dialogue: { dialogueId: "sportello", nodeId: "nodo-rimosso" },
      location: "luogo-rimosso",
    });
    const s = syncWithContent(old, content);
    expect(Object.keys(s.missions)).toEqual(["identita", "sanita"]);
    expect(s.missions.sanita?.status).toBe("locked");
    expect(s.documents).toEqual(["foto"]);
    expect(s.unlockedCards).toEqual(["card-cie"]);
    expect(s.messages.map((m) => m.id)).toEqual(["promemoria", "benvenuto"]);
    expect(s.dialogue).toBeNull();
    expect(s.location).toBe("casa");
  });

  it("mantiene un dialogo valido e la città", () => {
    const s0 = withState(playingState(), {
      dialogue: { dialogueId: "sportello", nodeId: "fatto" },
      location: "citta",
    });
    const s = syncWithContent(s0, content);
    expect(s.dialogue).toEqual({ dialogueId: "sportello", nodeId: "fatto" });
    expect(s.location).toBe("citta");
  });
});

function fail(): never {
  throw new Error("fixture");
}
