/**
 * Orologio di gioco: giorni della settimana, orari degli uffici, formattazione.
 * Funzioni pure, nessuna dipendenza esterna.
 */
import type { OpeningSlot, Place } from "./schema";
import type { ClockState } from "./state";

const WEEKDAY_NAMES = [
  "Lunedì",
  "Martedì",
  "Mercoledì",
  "Giovedì",
  "Venerdì",
  "Sabato",
  "Domenica",
] as const;
const WEEKDAY_SHORT = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"] as const;

/** Giorno della settimana del giorno di gioco: il giorno 1 è un lunedì → 0 (0 = lun … 6 = dom). */
export function weekdayOf(day: number): number {
  return (((day - 1) % 7) + 7) % 7;
}

/** Nome italiano del giorno della settimana del giorno di gioco ("Lunedì" …). */
export function weekdayName(day: number): string {
  return WEEKDAY_NAMES[weekdayOf(day)] ?? "";
}

/** Un luogo è aperto se un suo orario copre il giorno della settimana e open <= minuti < close. */
export function isPlaceOpen(place: Place, clock: ClockState): boolean {
  if (place.hours === null) return true;
  const weekday = weekdayOf(clock.day);
  return place.hours.some(
    (slot) =>
      slot.days.includes(weekday) && slot.open <= clock.minutes && clock.minutes < slot.close,
  );
}

/** Minuti dalla mezzanotte → "09:05". */
export function formatTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** "Lunedì 09:05". */
export function formatClock(clock: ClockState): string {
  return `${weekdayName(clock.day)} ${formatTime(clock.minutes)}`;
}

/** Orario compatto senza zero iniziale nelle ore: 540 → "9:00". */
function compactTime(minutes: number): string {
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

function shortDay(weekday: number): string {
  return WEEKDAY_SHORT[weekday] ?? "?";
}

/** [0,1,2,3,4] → "Lun–Ven"; [1,3] → "Mar, Gio"; [0,1] → "Lun, Mar". */
function formatDays(days: number[]): string {
  const sorted = [...new Set(days)].sort((a, b) => a - b);
  const runs: { from: number; to: number }[] = [];
  for (const day of sorted) {
    const last = runs.at(-1);
    if (last && day === last.to + 1) last.to = day;
    else runs.push({ from: day, to: day });
  }
  return runs
    .map(({ from, to }) => {
      if (from === to) return shortDay(from);
      if (to === from + 1) return `${shortDay(from)}, ${shortDay(to)}`;
      return `${shortDay(from)}–${shortDay(to)}`;
    })
    .join(", ");
}

/**
 * Orari leggibili, es. "Lun–Ven 9:00–13:00; Mar, Gio 15:00–17:00".
 * Le fasce con gli stessi giorni vengono raggruppate: "Lun–Ven 9:00–13:00, 14:30–18:00".
 */
export function formatHours(place: Place): string {
  if (place.hours === null) return "Sempre aperto";
  if (place.hours.length === 0) return "Sempre chiuso";
  const groups = new Map<string, { days: number[]; slots: OpeningSlot[] }>();
  for (const slot of place.hours) {
    const key = [...new Set(slot.days)].sort((a, b) => a - b).join(",");
    const group = groups.get(key);
    if (group) group.slots.push(slot);
    else groups.set(key, { days: slot.days, slots: [slot] });
  }
  return [...groups.values()]
    .map(({ days, slots }) => {
      const ranges = [...slots]
        .sort((a, b) => a.open - b.open)
        .map((s) => `${compactTime(s.open)}–${compactTime(s.close)}`);
      return `${formatDays(days)} ${ranges.join(", ")}`;
    })
    .join("; ");
}
