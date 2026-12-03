import { describe, expect, it } from "vitest";
import { type Collider, gridSolids, isBlocked, moveBox } from "../../src/game/logic/collision";

const bounds = { x: 0, y: 0, w: 320, h: 320 };

function world(...solids: { x: number; y: number; w: number; h: number }[]): Collider {
  return { solids, bounds };
}

describe("moveBox", () => {
  const box = { x: 100, y: 100, w: 18, h: 10 };

  it("si muove liberamente senza ostacoli", () => {
    expect(moveBox(box, 5, -3, world())).toEqual({
      x: 105,
      y: 97,
      blockedX: false,
      blockedY: false,
    });
  });

  it("si ferma a contatto con un muro", () => {
    const wall = { x: 120, y: 0, w: 32, h: 320 };
    const r = moveBox(box, 10, 0, world(wall));
    expect(r.x).toBe(102);
    expect(r.blockedX).toBe(true);
  });

  it("scivola lungo il muro in diagonale", () => {
    const wall = { x: 120, y: 0, w: 32, h: 320 };
    const r = moveBox(box, 10, 6, world(wall));
    expect(r.x).toBe(102);
    expect(r.y).toBe(106);
    expect(r.blockedX).toBe(true);
    expect(r.blockedY).toBe(false);
  });

  it("non attraversa un ostacolo sottile anche con passi lunghi", () => {
    const post = { x: 0, y: 115, w: 320, h: 4 };
    const r = moveBox(box, 0, 20, world(post));
    expect(r.y).toBe(105);
    expect(r.blockedY).toBe(true);
  });

  it("resta nei bordi del mondo", () => {
    const r = moveBox({ x: 2, y: 2, w: 18, h: 10 }, -10, -10, world());
    expect(r).toEqual({ x: 0, y: 0, blockedX: true, blockedY: true });
  });

  it("un riquadro già sovrapposto a un solido può uscirne", () => {
    const solid = { x: 90, y: 90, w: 40, h: 40 };
    const r = moveBox(box, -5, 0, world(solid));
    expect(r.x).toBe(95);
  });

  it("spinge di lato quando si urta di poco uno spigolo (porte larghe una casella)", () => {
    // Varco tra due muri da x=128 a x=160; il riquadro è spostato di 6 px a sinistra.
    const left = { x: 0, y: 64, w: 128, h: 32 };
    const right = { x: 160, y: 64, w: 160, h: 32 };
    let b = { x: 122, y: 100, w: 18, h: 10 };
    for (let i = 0; i < 20; i++) {
      const r = moveBox(b, 0, -4, world(left, right));
      b = { ...b, x: r.x, y: r.y };
    }
    expect(b.x).toBeGreaterThanOrEqual(128);
    expect(b.y).toBeLessThan(64);
  });

  it("non spinge di lato se l'ostacolo è largo e centrato", () => {
    const wall = { x: 80, y: 64, w: 60, h: 32 };
    const r = moveBox({ x: 100, y: 100, w: 18, h: 10 }, 0, -8, world(wall));
    expect(r.x).toBe(100);
    expect(r.y).toBe(96);
  });
});

describe("isBlocked", () => {
  it("rileva sovrapposizioni e uscite dai bordi", () => {
    const w = world({ x: 50, y: 50, w: 10, h: 10 });
    expect(isBlocked({ x: 55, y: 55, w: 5, h: 5 }, w)).toBe(true);
    expect(isBlocked({ x: 60, y: 60, w: 5, h: 5 }, w)).toBe(false);
    expect(isBlocked({ x: -1, y: 0, w: 5, h: 5 }, w)).toBe(true);
  });
});

describe("gridSolids", () => {
  it("unisce le caselle solide consecutive di una riga", () => {
    const rects = gridSolids(["TTT", "T.T", "TDT"], (ch) => ch !== ".", 32);
    expect(rects).toEqual([
      { x: 0, y: 0, w: 96, h: 32 },
      { x: 0, y: 32, w: 32, h: 32 },
      { x: 64, y: 32, w: 32, h: 32 },
      { x: 0, y: 64, w: 96, h: 32 },
    ]);
  });
});
