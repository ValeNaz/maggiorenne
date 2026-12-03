import { describe, expect, it } from "vitest";
import {
  facingFor,
  keyboardVelocity,
  startTapMove,
  tapVelocity,
  updateTapMove,
} from "../../src/game/logic/steering";

describe("keyboardVelocity", () => {
  it("è ferma senza tasti e con tasti opposti", () => {
    expect(keyboardVelocity({ left: false, right: false, up: false, down: false }, 150)).toEqual({
      vx: 0,
      vy: 0,
    });
    expect(keyboardVelocity({ left: true, right: true, up: false, down: false }, 150)).toEqual({
      vx: 0,
      vy: 0,
    });
  });

  it("ha modulo costante anche in diagonale", () => {
    const v = keyboardVelocity({ left: false, right: true, up: true, down: false }, 150);
    expect(Math.hypot(v.vx, v.vy)).toBeCloseTo(150);
    expect(v.vx).toBeGreaterThan(0);
    expect(v.vy).toBeLessThan(0);
  });
});

describe("facingFor", () => {
  it("segue l'asse dominante", () => {
    expect(facingFor({ vx: 10, vy: 2 }, "down")).toBe("right");
    expect(facingFor({ vx: -1, vy: -10 }, "down")).toBe("up");
  });

  it("in diagonale mantiene la direzione corrente se compatibile", () => {
    expect(facingFor({ vx: 5, vy: 5 }, "right")).toBe("right");
    expect(facingFor({ vx: 5, vy: 5 }, "down")).toBe("down");
    expect(facingFor({ vx: 5, vy: 5 }, "up")).toBe("down");
  });

  it("da fermo non cambia", () => {
    expect(facingFor({ vx: 0, vy: 0 }, "left")).toBe("left");
  });
});

describe("tapVelocity", () => {
  it("punta alla meta alla velocità richiesta", () => {
    const v = tapVelocity({ x: 0, y: 0 }, { x: 300, y: 400 }, 150, 16);
    expect(v.vx).toBeCloseTo(90);
    expect(v.vy).toBeCloseTo(120);
  });

  it("rallenta per non superare la meta", () => {
    const v = tapVelocity({ x: 0, y: 0 }, { x: 1.6 + 3, y: 0 }, 150, 16);
    expect(v.vx * 0.016).toBeLessThanOrEqual(4.6 + 1e-9);
  });

  it("è nulla una volta arrivati", () => {
    expect(tapVelocity({ x: 0, y: 0 }, { x: 2, y: 0 }, 150, 16)).toEqual({ vx: 0, vy: 0 });
  });
});

describe("updateTapMove", () => {
  it("segnala l'arrivo", () => {
    const move = startTapMove({ x: 10, y: 10 });
    expect(updateTapMove(move, { x: 9, y: 10 }, 2, 2, 16).status).toBe("arrived");
  });

  it("si ferma dopo più di 400 ms bloccato", () => {
    let move = startTapMove({ x: 500, y: 0 });
    let status = "moving";
    let elapsed = 0;
    while (status === "moving" && elapsed < 2000) {
      const r = updateTapMove(move, { x: 0, y: 0 }, 0, 2.4, 16);
      move = r.move;
      status = r.status;
      elapsed += 16;
    }
    expect(status).toBe("blocked");
    expect(elapsed).toBeGreaterThan(400);
    expect(elapsed).toBeLessThan(450);
  });

  it("azzera il contatore quando torna a muoversi", () => {
    let move = startTapMove({ x: 500, y: 0 });
    move = updateTapMove(move, { x: 0, y: 0 }, 0, 2.4, 300).move;
    move = updateTapMove(move, { x: 0, y: 0 }, 2.4, 2.4, 16).move;
    expect(move.blockedMs).toBe(0);
  });
});
