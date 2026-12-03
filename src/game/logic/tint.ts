/**
 * Luce ambiente della città in base all'ora: mattino neutro → pomeriggio caldo → sera bluastra.
 * Il colore va usato in modalità MULTIPLY (0xffffff = nessun effetto). Funzioni pure.
 */

/** [minuti dalla mezzanotte, colore 0xRRGGBB]; tra due chiavi si interpola linearmente. */
const KEYS: readonly (readonly [number, number])[] = [
  [0, 0x7480b8],
  [6 * 60, 0x7a86bb],
  [7 * 60 + 30, 0xfff1e2],
  [8 * 60 + 30, 0xffffff],
  [16 * 60, 0xffffff],
  [17 * 60 + 30, 0xffe6c8],
  [18 * 60 + 30, 0xf6c9a4],
  [19 * 60 + 15, 0xc0a9c6],
  [20 * 60 + 15, 0x8d97c6],
  [22 * 60, 0x7a86bb],
  [24 * 60, 0x7480b8],
];

/** Inizio e fine della transizione verso la notte (per lampioni e finestre accese). */
const NIGHT_FROM = 18 * 60 + 45;
const NIGHT_FULL = 20 * 60;
const DAWN_FROM = 6 * 60;
const DAWN_FULL = 7 * 60 + 30;

function channel(color: number, shift: number): number {
  return (color >> shift) & 0xff;
}

export function lerpColor(a: number, b: number, t: number): number {
  const k = Math.min(1, Math.max(0, t));
  let out = 0;
  for (const shift of [16, 8, 0]) {
    const v = Math.round(channel(a, shift) + (channel(b, shift) - channel(a, shift)) * k);
    out |= v << shift;
  }
  return out;
}

function normalize(minutes: number): number {
  return ((minutes % 1440) + 1440) % 1440;
}

/** Colore MULTIPLY della luce ambiente alle `minutes` dalla mezzanotte. */
export function ambientColor(minutes: number): number {
  const m = normalize(minutes);
  for (let i = 1; i < KEYS.length; i++) {
    const prev = KEYS[i - 1];
    const next = KEYS[i];
    if (!prev || !next) continue;
    if (m <= next[0]) return lerpColor(prev[1], next[1], (m - prev[0]) / (next[0] - prev[0]));
  }
  return KEYS[KEYS.length - 1]?.[1] ?? 0xffffff;
}

/** 0 = giorno pieno, 1 = notte: quanto devono brillare lampioni e finestre. */
export function nightness(minutes: number): number {
  const m = normalize(minutes);
  if (m >= NIGHT_FULL || m <= DAWN_FROM) return 1;
  if (m >= NIGHT_FROM) return (m - NIGHT_FROM) / (NIGHT_FULL - NIGHT_FROM);
  if (m < DAWN_FULL) return 1 - (m - DAWN_FROM) / (DAWN_FULL - DAWN_FROM);
  return 0;
}
