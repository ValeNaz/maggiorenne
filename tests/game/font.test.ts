import { describe, expect, it } from "vitest";
import places from "../../src/content/places.json";
import {
  fontHeight,
  glyphTable,
  hasGlyphs,
  normalizeText,
  textWidth,
} from "../../src/game/gfx/font";
import { cityMap } from "../../src/game/maps/city";

describe("caratteri pixel", () => {
  it("ogni glifo ha l'altezza del suo carattere e righe di uguale larghezza", () => {
    for (const font of ["big", "small"] as const) {
      for (const [ch, rows] of Object.entries(glyphTable(font))) {
        expect(rows.length, `${font} ${ch}`).toBe(fontHeight(font));
        expect(new Set(rows.map((r) => r.length)).size, `${font} ${ch}`).toBe(1);
      }
    }
  });

  it("normalizza accenti e trattini lunghi", () => {
    expect(normalizeText("Città — è")).toBe("CITTA - E");
  });

  it("le insegne della città sono scrivibili e stanno sulla facciata", () => {
    for (const b of cityMap.buildings) {
      if (!b.sign) continue;
      expect(hasGlyphs(b.sign, "big"), b.sign).toBe(true);
      expect(textWidth(b.sign, "big") + 6, b.sign).toBeLessThanOrEqual(b.w * 16 - 4);
    }
  });

  it("i nomi degli interagibili (targhette) sono scrivibili", () => {
    for (const place of places) {
      for (const i of place.interactables) expect(hasGlyphs(i.name, "small"), i.name).toBe(true);
    }
  });
});
