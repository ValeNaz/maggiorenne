/**
 * Bersagli di interazione (personaggi, oggetti, porte della città, uscita degli interni):
 * scelta del più vicino, testo del prompt, selezione al tocco. Funzioni pure, senza Phaser.
 */
import { INTERACT_RANGE } from "../config";
import { distancePointRect, type Point, type Rect, rectContains } from "./geometry";

export type TargetKind = "npc" | "object" | "door" | "exit";

export interface WorldTarget {
  /** Id dell'interagibile (places.json), id del luogo per le porte, "exit" per l'uscita. */
  id: string;
  kind: TargetKind;
  /** Nome mostrato: nome dell'interagibile o del luogo. */
  name: string;
  /** Zona di interazione: il giocatore deve avere i piedi entro INTERACT_RANGE da qui. */
  zone: Rect;
  /** Area sensibile al tocco (di solito lo sprite). */
  hit: Rect;
  /** Punto verso cui camminare dopo un tocco sul bersaglio. */
  approach: Point;
  /** Punto (in basso al centro) sopra cui appare l'indicatore. */
  markerAt: Point;
}

/** Testo del prompt in italiano. */
export function promptLabel(target: Pick<WorldTarget, "kind" | "name">): string {
  switch (target.kind) {
    case "npc":
      return `Parla con ${target.name}`;
    case "object":
      return `Usa: ${target.name}`;
    case "door":
      return `Entra: ${target.name}`;
    case "exit":
      return "Esci";
  }
}

export function targetDistance(feet: Point, target: WorldTarget): number {
  return distancePointRect(feet, target.zone);
}

export function inRange(feet: Point, target: WorldTarget, range = INTERACT_RANGE): boolean {
  return targetDistance(feet, target) <= range;
}

/** Il bersaglio più vicino ai piedi del giocatore entro `range`, o null. A parità vince il primo. */
export function nearestTarget(
  feet: Point,
  targets: readonly WorldTarget[],
  range = INTERACT_RANGE,
): WorldTarget | null {
  let best: WorldTarget | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const target of targets) {
    const d = targetDistance(feet, target);
    if (d <= range && d < bestDistance) {
      best = target;
      bestDistance = d;
    }
  }
  return best;
}

/**
 * Bersaglio toccato nel punto `p` (coordinate di mondo), o null. Se più aree sensibili si
 * sovrappongono vince la più piccola, cioè la più specifica.
 */
export function targetAt(p: Point, targets: readonly WorldTarget[]): WorldTarget | null {
  let best: WorldTarget | null = null;
  for (const target of targets) {
    if (!rectContains(target.hit, p)) continue;
    if (!best || target.hit.w * target.hit.h < best.hit.w * best.hit.h) best = target;
  }
  return best;
}
