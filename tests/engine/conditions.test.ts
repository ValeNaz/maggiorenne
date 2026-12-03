import { describe, expect, it } from "vitest";
import { evalCondition, evalConditions } from "../../src/engine/conditions";
import type { Condition } from "../../src/engine/schema";
import { initialState, playingState, withState } from "./fixtures";

describe("evalCondition", () => {
  it("hasDocument / lacksDocument", () => {
    const s = withState(initialState(), { documents: ["foto"] });
    expect(evalCondition(s, { type: "hasDocument", id: "foto" })).toBe(true);
    expect(evalCondition(s, { type: "hasDocument", id: "cie" })).toBe(false);
    expect(evalCondition(s, { type: "lacksDocument", id: "foto" })).toBe(false);
    expect(evalCondition(s, { type: "lacksDocument", id: "cie" })).toBe(true);
  });

  it("flag mai impostato vale false", () => {
    const s = initialState();
    expect(evalCondition(s, { type: "flag", id: "mai", value: true })).toBe(false);
    expect(evalCondition(s, { type: "flag", id: "mai", value: false })).toBe(true);
  });

  it("flag impostato a true / false", () => {
    const s = withState(initialState(), { flags: { si: true, no: false } });
    expect(evalCondition(s, { type: "flag", id: "si", value: true })).toBe(true);
    expect(evalCondition(s, { type: "flag", id: "si", value: false })).toBe(false);
    expect(evalCondition(s, { type: "flag", id: "no", value: true })).toBe(false);
    expect(evalCondition(s, { type: "flag", id: "no", value: false })).toBe(true);
  });

  it("flag senza value (difensivo) equivale a value true", () => {
    const s = withState(initialState(), { flags: { si: true } });
    const noValue = { type: "flag", id: "si" } as Condition;
    const unset = { type: "flag", id: "mai" } as Condition;
    expect(evalCondition(s, noValue)).toBe(true);
    expect(evalCondition(s, unset)).toBe(false);
  });

  it("flag con id uguale a una proprietà di Object.prototype vale false", () => {
    expect(evalCondition(initialState(), { type: "flag", id: "constructor", value: true })).toBe(
      false,
    );
  });

  it("moneyAtLeast: soglia inclusa", () => {
    const s = withState(initialState(), { money: 16 });
    expect(evalCondition(s, { type: "moneyAtLeast", amount: 16 })).toBe(true);
    expect(evalCondition(s, { type: "moneyAtLeast", amount: 16.01 })).toBe(false);
    expect(evalCondition(s, { type: "moneyAtLeast", amount: 0 })).toBe(true);
  });

  it("missionStatus", () => {
    const s = playingState();
    expect(evalCondition(s, { type: "missionStatus", id: "identita", status: "active" })).toBe(
      true,
    );
    expect(evalCondition(s, { type: "missionStatus", id: "sanita", status: "locked" })).toBe(true);
    expect(evalCondition(s, { type: "missionStatus", id: "sanita", status: "available" })).toBe(
      false,
    );
  });

  it("stepDone / stepNotDone", () => {
    const base = playingState();
    const identita = base.missions.identita;
    if (!identita) throw new Error("fixture");
    const s = withState(base, {
      missions: { ...base.missions, identita: { ...identita, doneSteps: ["foto"] } },
    });
    expect(evalCondition(s, { type: "stepDone", missionId: "identita", stepId: "foto" })).toBe(
      true,
    );
    expect(evalCondition(s, { type: "stepDone", missionId: "identita", stepId: "cie" })).toBe(
      false,
    );
    expect(evalCondition(s, { type: "stepNotDone", missionId: "identita", stepId: "cie" })).toBe(
      true,
    );
    expect(evalCondition(s, { type: "stepNotDone", missionId: "identita", stepId: "foto" })).toBe(
      false,
    );
  });

  it("missione assente dallo stato → errore che la nomina", () => {
    expect(() =>
      evalCondition(initialState(), { type: "missionStatus", id: "fantasma", status: "active" }),
    ).toThrow(/fantasma/);
  });
});

describe("evalConditions", () => {
  it("lista assente o vuota → true", () => {
    expect(evalConditions(initialState())).toBe(true);
    expect(evalConditions(initialState(), [])).toBe(true);
  });

  it("AND di tutte le condizioni", () => {
    const s = withState(initialState(), { documents: ["foto"], money: 10 });
    expect(
      evalConditions(s, [
        { type: "hasDocument", id: "foto" },
        { type: "moneyAtLeast", amount: 5 },
      ]),
    ).toBe(true);
    expect(
      evalConditions(s, [
        { type: "hasDocument", id: "foto" },
        { type: "moneyAtLeast", amount: 50 },
      ]),
    ).toBe(false);
  });
});
