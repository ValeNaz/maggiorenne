import { describe, expect, it } from "vitest";
import { distancePointRect } from "../../src/game/logic/geometry";
import {
  inRange,
  nearestTarget,
  promptLabel,
  targetAt,
  type WorldTarget,
} from "../../src/game/logic/targets";

function target(id: string, kind: WorldTarget["kind"], x: number, y: number): WorldTarget {
  const zone = { x, y, w: 32, h: 32 };
  return {
    id,
    kind,
    name: id.toUpperCase(),
    zone,
    hit: zone,
    approach: { x: x + 16, y: y + 48 },
    markerAt: { x: x + 16, y },
  };
}

describe("promptLabel", () => {
  it("usa le etichette italiane per ogni tipo", () => {
    expect(promptLabel({ kind: "npc", name: "Usciere" })).toBe("Parla con Usciere");
    expect(promptLabel({ kind: "object", name: "Letto" })).toBe("Usa: Letto");
    expect(promptLabel({ kind: "door", name: "Tabaccheria" })).toBe("Entra: Tabaccheria");
    expect(promptLabel({ kind: "exit", name: "Uscita" })).toBe("Esci");
  });
});

describe("distancePointRect", () => {
  it("vale 0 dentro e la distanza euclidea fuori", () => {
    const r = { x: 0, y: 0, w: 10, h: 10 };
    expect(distancePointRect({ x: 5, y: 5 }, r)).toBe(0);
    expect(distancePointRect({ x: 13, y: 14 }, r)).toBe(5);
    expect(distancePointRect({ x: -3, y: 5 }, r)).toBe(3);
  });
});

describe("nearestTarget", () => {
  const a = target("a", "npc", 0, 0);
  const b = target("b", "door", 100, 0);

  it("sceglie il più vicino entro il raggio", () => {
    expect(nearestTarget({ x: 60, y: 16 }, [a, b], 40)?.id).toBe("a");
    expect(nearestTarget({ x: 75, y: 16 }, [a, b], 40)?.id).toBe("b");
  });

  it("restituisce null se nessuno è abbastanza vicino", () => {
    expect(nearestTarget({ x: 300, y: 300 }, [a, b], 40)).toBeNull();
  });

  it("include il bordo del raggio", () => {
    expect(nearestTarget({ x: 72, y: 16 }, [a], 40)?.id).toBe("a");
    expect(inRange({ x: 72.5, y: 16 }, a, 40)).toBe(false);
  });
});

describe("targetAt", () => {
  it("trova il bersaglio toccato, preferendo l'area più piccola", () => {
    const big = { ...target("big", "door", 0, 0), hit: { x: 0, y: 0, w: 100, h: 100 } };
    const small = target("small", "npc", 10, 10);
    expect(targetAt({ x: 20, y: 20 }, [big, small])?.id).toBe("small");
    expect(targetAt({ x: 80, y: 80 }, [big, small])?.id).toBe("big");
    expect(targetAt({ x: 200, y: 200 }, [big, small])).toBeNull();
  });
});
