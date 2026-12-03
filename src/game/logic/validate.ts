/**
 * Controllo di coerenza tra i luoghi dei contenuti (places.json) e le mappe del mondo, eseguito
 * all'avvio: ogni errore viene descritto in italiano e l'avvio fallisce subito. Funzione pura.
 */
import { FURNITURE, furnitureSize } from "../maps/furniture";
import type { InteriorEntry } from "../maps/index";
import {
  buildingRect,
  citySolids,
  doorReach,
  exitTile,
  feetOnTile,
  interiorSolids,
  placementReach,
  placementSize,
  playerBox,
} from "../maps/layout";
import type { CityMap, InteriorMap, TilePoint } from "../maps/types";
import { type Collider, isBlocked } from "./collision";
import { rectsOverlap, tileRect } from "./geometry";

/** Ciò che serve sapere di un luogo dei contenuti (sottoinsieme di `Place`). */
export interface PlaceInfo {
  id: string;
  name: string;
  interactables: readonly { id: string; name: string; kind: "npc" | "object" }[];
}

export const CITY_GROUND = new Set([".", "=", "#", "z", "o", ":"]);
const INTERIOR_TILES = new Set(["T", "W", ".", "D"]);

function checkGrid(
  label: string,
  rows: readonly string[],
  width: number,
  height: number,
  allowed: Set<string>,
  errors: string[],
): void {
  if (rows.length !== height) {
    errors.push(`${label}: attese ${height} righe, trovate ${rows.length}.`);
  }
  rows.forEach((row, y) => {
    if (row.length !== width) {
      errors.push(`${label}: la riga ${y} è lunga ${row.length} invece di ${width}.`);
    }
    for (const ch of row) {
      if (!allowed.has(ch)) {
        errors.push(`${label}: carattere "${ch}" non previsto nella riga ${y}.`);
        break;
      }
    }
  });
}

function tileAt(rows: readonly string[], p: TilePoint): string {
  return rows[p.y]?.charAt(p.x) ?? "";
}

function validateCity(city: CityMap, placeIds: Set<string>, errors: string[]): void {
  const label = "Mappa della città (src/game/maps/city.ts)";
  checkGrid(label, city.rows, city.width, city.height, CITY_GROUND, errors);
  const bounds = tileRect(0, 0, city.width, city.height);
  const world: Collider = { solids: citySolids(city), bounds };
  const seen = new Set<string>();

  city.buildings.forEach((b, i) => {
    const name = b.placeId ? `l'edificio di "${b.placeId}"` : `l'edificio decorativo n. ${i + 1}`;
    if (b.x < 0 || b.y < 0 || b.x + b.w > city.width || b.y + b.h > city.height) {
      errors.push(`${label}: ${name} esce dai bordi della mappa.`);
    }
    if (b.door < 0 || b.door >= b.w) {
      errors.push(`${label}: ${name} ha la porta fuori dalla facciata (door = ${b.door}).`);
    }
    city.buildings.forEach((other, j) => {
      if (j > i && rectsOverlap(buildingRect(b), buildingRect(other))) {
        errors.push(`${label}: ${name} si sovrappone a un altro edificio.`);
      }
    });
    if (!b.placeId) return;
    if (!placeIds.has(b.placeId)) {
      errors.push(
        `${label}: c'è un edificio per il luogo "${b.placeId}", che non esiste in places.json.`,
      );
    }
    if (seen.has(b.placeId)) {
      errors.push(`${label}: il luogo "${b.placeId}" ha più di un edificio.`);
    }
    seen.add(b.placeId);
    if (isBlocked(playerBox(feetOnTile(doorReach(b))), world)) {
      errors.push(`${label}: davanti alla porta di "${b.placeId}" non c'è spazio libero.`);
    }
  });

  const spawn = playerBox(feetOnTile(city.spawn));
  if (isBlocked(spawn, world)) errors.push(`${label}: il punto di partenza (spawn) è occupato.`);

  for (const id of placeIds) {
    if (!seen.has(id)) {
      errors.push(
        `Il luogo "${id}" non ha una porta in città: aggiungi un edificio con placeId "${id}" in src/game/maps/city.ts.`,
      );
    }
  }
}

function validateInterior(
  entry: InteriorEntry,
  place: PlaceInfo | undefined,
  errors: string[],
): void {
  const map: InteriorMap = entry.map;
  const label = `Mappa interna di "${map.placeId}" (src/game/maps/interiors/${entry.file}.ts)`;
  if (entry.file !== map.placeId) {
    errors.push(`${label}: il nome del file deve coincidere con il placeId "${map.placeId}".`);
  }
  if (!place) {
    errors.push(`${label}: il luogo "${map.placeId}" non esiste in places.json.`);
  }
  const width = map.rows[0]?.length ?? 0;
  checkGrid(label, map.rows, width, map.rows.length, INTERIOR_TILES, errors);

  const doors = map.rows.reduce((n, row) => n + [...row].filter((ch) => ch === "D").length, 0);
  const exit = exitTile(map);
  if (doors !== 1 || !exit) {
    errors.push(`${label}: serve esattamente una porta d'uscita "D" (trovate ${doors}).`);
  } else if (tileAt(map.rows, { x: exit.x, y: exit.y - 1 }) !== ".") {
    errors.push(`${label}: sopra la porta d'uscita deve esserci pavimento.`);
  }

  const world: Collider = {
    solids: interiorSolids(map),
    bounds: tileRect(0, 0, width, map.rows.length),
  };
  if (exit && isBlocked(playerBox(feetOnTile({ x: exit.x, y: exit.y - 1 })), world)) {
    errors.push(`${label}: l'ingresso (la casella sopra la porta) è occupato da un arredo.`);
  }

  for (const f of map.furniture) {
    const def = FURNITURE[f.type];
    const size = furnitureSize(f.type, f.w);
    const wanted = def.wall ? "W" : ".";
    for (let y = f.y; y < f.y + size.h; y++) {
      for (let x = f.x; x < f.x + size.w; x++) {
        if (tileAt(map.rows, { x, y }) !== wanted) {
          errors.push(
            `${label}: l'arredo "${f.type}" in (${f.x}, ${f.y}) deve stare ${def.wall ? "sulla parete (W)" : "sul pavimento (.)"}.`,
          );
          y = Number.POSITIVE_INFINITY;
          break;
        }
      }
    }
  }

  const placed = new Set<string>();
  for (const p of map.interactables) {
    if (placed.has(p.id))
      errors.push(`${label}: l'interagibile "${p.id}" è posizionato due volte.`);
    placed.add(p.id);
    const def = place?.interactables.find((i) => i.id === p.id);
    if (place && !def) {
      errors.push(
        `${label}: posiziona "${p.id}", che non è un interagibile di "${map.placeId}" in places.json.`,
      );
    }
    if (def && def.kind !== p.kind) {
      errors.push(
        `${label}: "${p.id}" in places.json è di tipo "${def.kind}" ma nella mappa è "${p.kind}".`,
      );
    }
    const size = placementSize(p);
    for (let y = p.y; y < p.y + size.h; y++) {
      for (let x = p.x; x < p.x + size.w; x++) {
        if (tileAt(map.rows, { x, y }) !== ".") {
          errors.push(`${label}: "${p.id}" deve stare sul pavimento, non in (${x}, ${y}).`);
          y = Number.POSITIVE_INFINITY;
          break;
        }
      }
    }
    const reach = placementReach(p);
    if (tileAt(map.rows, reach) !== "." || isBlocked(playerBox(feetOnTile(reach)), world)) {
      errors.push(
        `${label}: la casella da cui si parla con "${p.id}" (${reach.x}, ${reach.y}) non è libera.`,
      );
    }
  }

  for (const i of place?.interactables ?? []) {
    if (!placed.has(i.id)) {
      errors.push(
        `L'interagibile "${i.id}" (${i.name}) del luogo "${map.placeId}" non ha una posizione: aggiungilo agli interactables di src/game/maps/interiors/${map.placeId}.ts.`,
      );
    }
  }
}

/** Elenco degli errori di coerenza tra luoghi e mappe; vuoto se è tutto a posto. */
export function validateWorld(
  places: readonly PlaceInfo[],
  city: CityMap,
  interiors: readonly InteriorEntry[],
): string[] {
  const errors: string[] = [];
  const placeIds = new Set(places.map((p) => p.id));
  validateCity(city, placeIds, errors);

  const byPlace = new Map<string, InteriorEntry>();
  for (const entry of interiors) {
    if (byPlace.has(entry.map.placeId)) {
      errors.push(`Il luogo "${entry.map.placeId}" ha più di una mappa interna.`);
    }
    byPlace.set(entry.map.placeId, entry);
    validateInterior(
      entry,
      places.find((p) => p.id === entry.map.placeId),
      errors,
    );
  }
  for (const place of places) {
    if (!byPlace.has(place.id)) {
      errors.push(
        `Il luogo "${place.id}" (${place.name}) non ha una mappa interna: crea src/game/maps/interiors/${place.id}.ts.`,
      );
    }
  }
  return errors;
}

/** Come validateWorld, ma lancia un errore leggibile se qualcosa non va. */
export function assertValidWorld(
  places: readonly PlaceInfo[],
  city: CityMap,
  interiors: readonly InteriorEntry[],
): void {
  const errors = validateWorld(places, city, interiors);
  if (errors.length > 0) {
    throw new Error(`Mappe del mondo non coerenti con i luoghi:\n- ${errors.join("\n- ")}`);
  }
}
