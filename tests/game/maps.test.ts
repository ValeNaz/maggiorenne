import { describe, expect, it } from "vitest";
import places from "../../src/content/places.json";
import { INTERACT_RANGE, TILE } from "../../src/game/config";
import { isBlocked } from "../../src/game/logic/collision";
import { nearestTarget, promptLabel } from "../../src/game/logic/targets";
import { assertValidWorld, type PlaceInfo, validateWorld } from "../../src/game/logic/validate";
import { cityMap, findInterior, interiorEntries } from "../../src/game/maps";
import {
  cityBounds,
  citySolids,
  citySpawn,
  cityTargets,
  interiorBounds,
  interiorSolids,
  interiorSpawn,
  interiorTargets,
  playerBox,
} from "../../src/game/maps/layout";
import type { CityMap, InteriorMap } from "../../src/game/maps/types";

const placeInfos = places as PlaceInfo[];

function nameOf(placeId: string): string {
  return placeInfos.find((p) => p.id === placeId)?.name ?? placeId;
}

function interior(placeId: string): InteriorMap {
  const map = findInterior(placeId);
  if (!map) throw new Error(`manca ${placeId}`);
  return map;
}

describe("mappe reali", () => {
  it("sono coerenti con places.json", () => {
    expect(validateWorld(placeInfos, cityMap, interiorEntries)).toEqual([]);
    expect(() => assertValidWorld(placeInfos, cityMap, interiorEntries)).not.toThrow();
  });

  it("ogni porta della città mostra il suo prompt appena usciti dal luogo", () => {
    const targets = cityTargets(cityMap, nameOf);
    const world = { solids: citySolids(cityMap), bounds: cityBounds(cityMap) };
    for (const place of placeInfos) {
      const feet = citySpawn(cityMap, place.id);
      expect(isBlocked(playerBox(feet), world)).toBe(false);
      const target = nearestTarget(feet, targets);
      expect(target?.id).toBe(place.id);
      expect(target && promptLabel(target)).toBe(`Entra: ${place.name}`);
      // Un passo indietro (una casella) basta per uscire dal raggio della porta.
      const back = { x: feet.x, y: feet.y + TILE };
      expect(nearestTarget(back, targets)?.id).not.toBe(place.id);
    }
  });

  it("il punto di partenza in città è libero", () => {
    const world = { solids: citySolids(cityMap), bounds: cityBounds(cityMap) };
    expect(isBlocked(playerBox(citySpawn(cityMap, null)), world)).toBe(false);
  });

  it("negli interni si può raggiungere ogni interagibile e l'uscita", () => {
    for (const place of placeInfos) {
      const map = interior(place.id);
      const targets = interiorTargets(map, (id) => ({
        name: place.interactables.find((i) => i.id === id)?.name ?? id,
      }));
      const world = { solids: interiorSolids(map), bounds: interiorBounds(map) };
      for (const i of place.interactables) {
        const target = targets.find((t) => t.id === i.id);
        expect(target, `${place.id}/${i.id}`).toBeDefined();
        if (!target) continue;
        expect(isBlocked(playerBox(target.approach), world)).toBe(false);
        expect(nearestTarget(target.approach, targets, INTERACT_RANGE)?.id).toBe(i.id);
        expect(promptLabel(target)).toBe(
          i.kind === "npc" ? `Parla con ${i.name}` : `Usa: ${i.name}`,
        );
      }
      const spawn = interiorSpawn(map);
      expect(isBlocked(playerBox(spawn), world)).toBe(false);
      expect(nearestTarget(spawn, targets)?.kind).toBe("exit");
    }
  });
});

describe("validateWorld", () => {
  const base = () => structuredClone(interiorEntries);

  it("segnala un luogo senza mappa interna", () => {
    const entries = base().filter((e) => e.map.placeId !== "asl");
    const errors = validateWorld(placeInfos, cityMap, entries);
    expect(errors.some((e) => e.includes('"asl"') && e.includes("mappa interna"))).toBe(true);
    expect(() => assertValidWorld(placeInfos, cityMap, entries)).toThrow(/asl/);
  });

  it("segnala un luogo senza porta in città", () => {
    const city: CityMap = {
      ...cityMap,
      buildings: cityMap.buildings.filter((b) => b.placeId !== "caf"),
    };
    const errors = validateWorld(placeInfos, city, interiorEntries);
    expect(errors.some((e) => e.includes('"caf"') && e.includes("porta in città"))).toBe(true);
  });

  it("segnala un interagibile senza posizione e uno sconosciuto", () => {
    const entries = base();
    const comune = entries.find((e) => e.map.placeId === "comune");
    if (!comune) throw new Error("manca comune");
    comune.map.interactables = comune.map.interactables.filter((i) => i.id !== "comune-usciere");
    comune.map.interactables.push({
      id: "fantasma",
      kind: "npc",
      x: 3,
      y: 6,
      look: { skin: "#fff", hair: "#000", hairStyle: "short", top: "#000", bottom: "#000" },
    });
    const errors = validateWorld(placeInfos, cityMap, entries);
    expect(errors.some((e) => e.includes('"comune-usciere"') && e.includes("posizione"))).toBe(
      true,
    );
    expect(errors.some((e) => e.includes('"fantasma"'))).toBe(true);
  });

  it("segnala un tipo diverso da places.json", () => {
    const entries = base();
    const casa = entries.find((e) => e.map.placeId === "casa");
    const letto = casa?.map.interactables.find((i) => i.id === "letto");
    if (!casa || !letto) throw new Error("manca il letto");
    casa.map.interactables = casa.map.interactables.map((i) =>
      i.id === "letto"
        ? {
            id: "letto",
            kind: "npc",
            x: 1,
            y: 3,
            look: { skin: "#fff", hair: "#000", hairStyle: "short", top: "#000", bottom: "#000" },
          }
        : i,
    );
    const errors = validateWorld(placeInfos, cityMap, entries);
    expect(errors.some((e) => e.includes('"letto"') && e.includes("object"))).toBe(true);
  });

  it("segnala un edificio per un luogo inesistente e un interno senza porta", () => {
    const city: CityMap = {
      ...cityMap,
      buildings: [
        ...cityMap.buildings,
        {
          ...(cityMap.buildings[0] as CityMap["buildings"][number]),
          placeId: "poste",
          x: 0,
          y: 31,
          h: 1,
          w: 1,
          door: 0,
        },
      ],
    };
    const entries = base();
    const caf = entries.find((e) => e.map.placeId === "caf");
    if (!caf) throw new Error("manca caf");
    caf.map.rows = caf.map.rows.map((r) => r.replace("D", "T"));
    const errors = validateWorld(placeInfos, city, entries);
    expect(errors.some((e) => e.includes('"poste"'))).toBe(true);
    expect(errors.some((e) => e.includes("caf") && e.includes('porta d\'uscita "D"'))).toBe(true);
  });

  it("segnala arredi fuori posto e righe di lunghezza diversa", () => {
    const entries = base();
    const asl = entries.find((e) => e.map.placeId === "asl");
    if (!asl) throw new Error("manca asl");
    asl.map.furniture.push({ type: "window", x: 3, y: 5 });
    asl.map.rows[4] = `${asl.map.rows[4]}.`;
    const errors = validateWorld(placeInfos, cityMap, entries);
    expect(errors.some((e) => e.includes('"window"') && e.includes("parete"))).toBe(true);
    expect(errors.some((e) => e.includes("riga 4"))).toBe(true);
  });
});
