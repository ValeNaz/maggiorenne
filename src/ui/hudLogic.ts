import { CITY_LOCATION, type ClockState, type Place, weekdayOf } from "../engine";

export const CITY_NAME = "Borgo Timbro";

/** Minuti di chiusura dell'orario attualmente in corso, oppure null (sempre aperto / chiuso). */
export function closingTime(place: Place, clock: ClockState): number | null {
  if (place.hours === null) return null;
  const weekday = weekdayOf(clock.day);
  const slot = place.hours.find(
    (s) => s.days.includes(weekday) && s.open <= clock.minutes && clock.minutes < s.close,
  );
  return slot ? slot.close : null;
}

/** Nome da mostrare per la posizione corrente. */
export function locationName(location: string, places: Place[]): string {
  if (location === CITY_LOCATION) return CITY_NAME;
  return places.find((p) => p.id === location)?.name ?? location;
}

export type PatienceLevel = "ok" | "warn" | "low";

export function patienceLevel(patience: number): PatienceLevel {
  if (patience <= 25) return "low";
  if (patience <= 50) return "warn";
  return "ok";
}
