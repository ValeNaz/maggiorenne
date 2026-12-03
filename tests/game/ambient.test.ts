import { describe, expect, it } from "vitest";
import { cameraBounds, chooseZoom } from "../../src/game/logic/camera";
import { ambientColor, lerpColor, nightness } from "../../src/game/logic/tint";

const r = (c: number) => (c >> 16) & 0xff;
const b = (c: number) => c & 0xff;

describe("ambientColor", () => {
  it("è neutra di mattina e a mezzogiorno", () => {
    expect(ambientColor(9 * 60)).toBe(0xffffff);
    expect(ambientColor(12 * 60)).toBe(0xffffff);
  });

  it("è calda nel tardo pomeriggio", () => {
    const c = ambientColor(18 * 60);
    expect(c).not.toBe(0xffffff);
    expect(r(c)).toBeGreaterThan(b(c));
  });

  it("è bluastra la sera", () => {
    const c = ambientColor(20 * 60 + 30);
    expect(b(c)).toBeGreaterThan(r(c));
    expect(ambientColor(21 * 60 + 59)).not.toBe(0xffffff);
  });

  it("interpola i canali", () => {
    expect(lerpColor(0x000000, 0xffffff, 0.5)).toBe(0x808080);
    expect(lerpColor(0x102030, 0x102030, 0.3)).toBe(0x102030);
  });
});

describe("nightness", () => {
  it("cresce la sera ed è nulla di giorno", () => {
    expect(nightness(12 * 60)).toBe(0);
    expect(nightness(19 * 60 + 30)).toBeGreaterThan(0);
    expect(nightness(19 * 60 + 30)).toBeLessThan(1);
    expect(nightness(21 * 60)).toBe(1);
    let prev = 0;
    for (let m = 18 * 60; m <= 22 * 60; m += 5) {
      expect(nightness(m)).toBeGreaterThanOrEqual(prev);
      prev = nightness(m);
    }
  });
});

describe("chooseZoom", () => {
  it("mostra circa 12–16 caselle sul lato corto con zoom a passi di 0,5", () => {
    for (const [w, h] of [
      [390, 844],
      [844, 390],
      [1280, 720],
      [1440, 900],
      [1920, 1080],
      [2560, 1440],
      [768, 1024],
    ] as const) {
      const z = chooseZoom(w, h);
      expect(z * 2).toBe(Math.round(z * 2));
      const tiles = Math.min(w, h) / (32 * z);
      expect(tiles).toBeGreaterThanOrEqual(11.5);
      expect(tiles).toBeLessThanOrEqual(16.5);
    }
  });

  it("non scende sotto 1", () => {
    expect(chooseZoom(200, 200)).toBe(1);
    expect(chooseZoom(0, 0)).toBe(1);
  });
});

describe("cameraBounds", () => {
  it("lascia invariato un mondo più grande della vista", () => {
    const world = { x: 0, y: 0, w: 1280, h: 1024 };
    expect(cameraBounds(world, 800, 600, 2)).toEqual(world);
  });

  it("centra una stanza più piccola della vista", () => {
    const room = { x: 0, y: 0, w: 416, h: 320 };
    const out = cameraBounds(room, 1600, 900, 2);
    expect(out.w).toBe(800);
    expect(out.x).toBe(-192);
    expect(out.h).toBe(450);
    expect(out.y + out.h / 2).toBe(160);
  });
});
