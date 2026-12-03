/** Interprete delle condizioni dei contenuti (insieme chiuso, vedi schema.ts). */
import { own } from "./content";
import type { Condition } from "./schema";
import type { GameState, MissionProgress } from "./state";

function progressFor(state: GameState, missionId: string): MissionProgress {
  const progress = own(state.missions, missionId);
  if (!progress) throw new Error(`Condizione su una missione sconosciuta: "${missionId}"`);
  return progress;
}

export function evalCondition(state: GameState, c: Condition): boolean {
  switch (c.type) {
    case "hasDocument":
      return state.documents.includes(c.id);
    case "lacksDocument":
      return !state.documents.includes(c.id);
    case "flag":
      // Un flag mai impostato vale false; `value` è true per default (anche se assente a runtime).
      return (own(state.flags, c.id) ?? false) === (c.value ?? true);
    case "moneyAtLeast":
      return state.money >= c.amount;
    case "missionStatus":
      return progressFor(state, c.id).status === c.status;
    case "stepDone":
      return progressFor(state, c.missionId).doneSteps.includes(c.stepId);
    case "stepNotDone":
      return !progressFor(state, c.missionId).doneSteps.includes(c.stepId);
    default:
      throw new Error(`Condizione sconosciuta: ${JSON.stringify(c satisfies never)}`);
  }
}

/** AND di tutte le condizioni; lista assente o vuota → true. */
export function evalConditions(state: GameState, cs?: Condition[]): boolean {
  if (!cs) return true;
  return cs.every((c) => evalCondition(state, c));
}
