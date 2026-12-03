/**
 * Registro delle mappe. Gli interni sono raccolti automaticamente da ./interiors/*.ts (export
 * default di tipo InteriorMap): per un nuovo luogo basta aggiungere il file e l'edificio in city.ts.
 */
import { cityMap } from "./city";
import type { InteriorMap } from "./types";

export interface InteriorEntry {
  /** Nome del file senza estensione: deve coincidere con `map.placeId`. */
  file: string;
  map: InteriorMap;
}

const files = import.meta.glob<InteriorMap>("./interiors/*.ts", { eager: true, import: "default" });

export const interiorEntries: InteriorEntry[] = Object.keys(files)
  .sort()
  .flatMap((path) => {
    const map = files[path];
    const file = path.replace(/^.*\/([^/]+)\.ts$/, "$1");
    return map ? [{ file, map }] : [];
  });

export function findInterior(placeId: string): InteriorMap | null {
  return interiorEntries.find((e) => e.map.placeId === placeId)?.map ?? null;
}

export { cityMap };
