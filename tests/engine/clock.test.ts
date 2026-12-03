import { describe, expect, it } from "vitest";
import {
  formatClock,
  formatHours,
  formatTime,
  isPlaceOpen,
  weekdayName,
  weekdayOf,
} from "../../src/engine/clock";
import type { Place } from "../../src/engine/schema";
import { content, findById } from "./fixtures";

const comune = findById(content.places, "comune");
const casa = findById(content.places, "casa");

function place(hours: Place["hours"]): Place {
  return { id: "test", name: "Test", description: "", hours, interactables: [] };
}

describe("weekdayOf / weekdayName", () => {
  it("il giorno 1 è lunedì e la settimana si ripete", () => {
    expect(weekdayOf(1)).toBe(0);
    expect(weekdayOf(2)).toBe(1);
    expect(weekdayOf(6)).toBe(5);
    expect(weekdayOf(7)).toBe(6);
    expect(weekdayOf(8)).toBe(0);
    expect(weekdayOf(15)).toBe(0);
    expect(weekdayOf(23)).toBe(1);
  });

  it("nomi italiani", () => {
    expect(weekdayName(1)).toBe("Lunedì");
    expect(weekdayName(3)).toBe("Mercoledì");
    expect(weekdayName(6)).toBe("Sabato");
    expect(weekdayName(7)).toBe("Domenica");
    expect(weekdayName(8)).toBe("Lunedì");
  });
});

describe("isPlaceOpen", () => {
  it("hours null = sempre aperto, anche di domenica a notte fonda", () => {
    expect(isPlaceOpen(casa, { day: 7, minutes: 23 * 60 })).toBe(true);
    expect(isPlaceOpen(casa, { day: 1, minutes: 0 })).toBe(true);
  });

  it("confini della fascia: open incluso, close escluso", () => {
    expect(isPlaceOpen(comune, { day: 1, minutes: 539 })).toBe(false);
    expect(isPlaceOpen(comune, { day: 1, minutes: 540 })).toBe(true);
    expect(isPlaceOpen(comune, { day: 1, minutes: 779 })).toBe(true);
    expect(isPlaceOpen(comune, { day: 1, minutes: 780 })).toBe(false);
  });

  it("fascia pomeridiana solo martedì e giovedì", () => {
    expect(isPlaceOpen(comune, { day: 1, minutes: 950 })).toBe(false); // lunedì
    expect(isPlaceOpen(comune, { day: 2, minutes: 899 })).toBe(false); // martedì
    expect(isPlaceOpen(comune, { day: 2, minutes: 900 })).toBe(true);
    expect(isPlaceOpen(comune, { day: 2, minutes: 1019 })).toBe(true);
    expect(isPlaceOpen(comune, { day: 2, minutes: 1020 })).toBe(false);
    expect(isPlaceOpen(comune, { day: 4, minutes: 950 })).toBe(true); // giovedì
    expect(isPlaceOpen(comune, { day: 11, minutes: 950 })).toBe(true); // giovedì sett. 2
  });

  it("chiuso nel weekend", () => {
    expect(isPlaceOpen(comune, { day: 6, minutes: 600 })).toBe(false);
    expect(isPlaceOpen(comune, { day: 7, minutes: 600 })).toBe(false);
    expect(isPlaceOpen(comune, { day: 8, minutes: 600 })).toBe(true); // lunedì dopo
  });

  it("lista di orari vuota = sempre chiuso", () => {
    expect(isPlaceOpen(place([]), { day: 1, minutes: 600 })).toBe(false);
  });
});

describe("formatTime / formatClock", () => {
  it("formatta con due cifre", () => {
    expect(formatTime(545)).toBe("09:05");
    expect(formatTime(0)).toBe("00:00");
    expect(formatTime(22 * 60)).toBe("22:00");
    expect(formatTime(13 * 60 + 30)).toBe("13:30");
  });

  it("formatClock = giorno della settimana + ora", () => {
    expect(formatClock({ day: 2, minutes: 600 })).toBe("Martedì 10:00");
  });
});

describe("formatHours", () => {
  it("esempio del contratto", () => {
    expect(formatHours(comune)).toBe("Lun–Ven 9:00–13:00; Mar, Gio 15:00–17:00");
  });

  it("sempre aperto / sempre chiuso", () => {
    expect(formatHours(casa)).toBe("Sempre aperto");
    expect(formatHours(place([]))).toBe("Sempre chiuso");
  });

  it("raggruppa le fasce con gli stessi giorni, ordinandole", () => {
    const caf = place([
      { days: [0, 1, 2, 3, 4], open: 870, close: 1080 },
      { days: [4, 3, 2, 1, 0], open: 540, close: 780 },
    ]);
    expect(formatHours(caf)).toBe("Lun–Ven 9:00–13:00, 14:30–18:00");
  });

  it("giorni singoli, coppie consecutive e più intervalli", () => {
    expect(formatHours(place([{ days: [5], open: 480, close: 750 }]))).toBe("Sab 8:00–12:30");
    expect(formatHours(place([{ days: [0, 1], open: 540, close: 600 }]))).toBe(
      "Lun, Mar 9:00–10:00",
    );
    expect(formatHours(place([{ days: [0, 1, 2, 4, 5, 6], open: 450, close: 1170 }]))).toBe(
      "Lun–Mer, Ven–Dom 7:30–19:30",
    );
    expect(formatHours(place([{ days: [0, 1, 2, 3, 4, 5, 6], open: 0, close: 1440 }]))).toBe(
      "Lun–Dom 0:00–24:00",
    );
  });
});
