import { describe, expect, it } from "vitest";
import type { Content, GameState } from "../../src/engine";
import { buildExport, buildQuestionRows, groupErrors } from "../../src/ui/recapData";

const content = {
  quiz: {
    questions: [
      { id: "q1", text: "Uno?", options: ["a", "b"], correct: 1, cardId: "c1" },
      { id: "q2", text: "Due?", options: ["x", "y", "z"], correct: 0 },
    ],
  },
  cards: {
    c1: {
      id: "c1",
      title: "Scheda 1",
      area: "A",
      body: "t",
      source: { name: "n", url: "https://example.com" },
      verifiedOn: "2025-01-01",
    },
  },
} as unknown as Content;

const state = {
  quiz: { pre: [0, 0], post: [1, 2] },
  errors: [
    { id: "e1", label: "Errore 1", cardId: "c1", day: 1 },
    { id: "e1", label: "Errore 1", cardId: "c1", day: 2 },
    { id: "e2", label: "Errore 2", cardId: null, day: 2 },
  ],
  clock: { day: 4, minutes: 600 },
  money: 12.5,
  unlockedCards: ["c1"],
} as unknown as GameState;

describe("recapData", () => {
  it("costruisce le righe pre/post", () => {
    const rows = buildQuestionRows(content, state.quiz);
    expect(rows[0]).toMatchObject({
      before: "a",
      after: "b",
      correct: "b",
      beforeOk: false,
      afterOk: true,
    });
    expect(rows[1]).toMatchObject({ beforeOk: true, afterOk: false });
  });

  it("raggruppa gli errori per id", () => {
    const groups = groupErrors(content, state.errors);
    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({ id: "e1", count: 2, cardTitle: "Scheda 1" });
    expect(groups[1]).toMatchObject({ id: "e2", count: 1, cardTitle: null });
  });

  it("esporta senza dati personali", () => {
    const out = buildExport(state, content, new Date("2026-01-02T03:04:05Z"));
    expect(out.exportedAt).toBe("2026-01-02T03:04:05.000Z");
    expect(out.quiz).toMatchObject({ preScore: 1, postScore: 1, total: 2 });
    expect(out.daysTaken).toBe(4);
    expect(out.unlockedCards).toEqual(["c1"]);
  });
});
