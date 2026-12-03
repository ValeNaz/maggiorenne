import { useEffect, useRef, useState } from "react";
import { weekdayName } from "../engine";
import { useGameStore } from "../store/gameStore";
import { useReducedMotion } from "./hooks";

const DURATION_MS = 1500;

/** Cartello a tutto schermo "Giorno N — Lunedì" quando il giorno avanza. Cliccabile per saltarlo. */
export function DayInterstitial() {
  const day = useGameStore((s) => s.clock.day);
  const reduced = useReducedMotion();
  const previous = useRef(day);
  const [shownDay, setShownDay] = useState<number | null>(null);

  useEffect(() => {
    if (day > previous.current && !reduced) setShownDay(day);
    previous.current = day;
  }, [day, reduced]);

  useEffect(() => {
    if (shownDay === null) return;
    const timer = window.setTimeout(() => setShownDay(null), DURATION_MS);
    const skip = () => setShownDay(null);
    window.addEventListener("keydown", skip);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", skip);
    };
  }, [shownDay]);

  if (shownDay === null) return null;
  return (
    <button
      type="button"
      onClick={() => setShownDay(null)}
      aria-label={`Giorno ${shownDay}, ${weekdayName(shownDay)}. Tocca per continuare.`}
      className="anim-day paper-desk pointer-events-auto absolute inset-0 z-50 flex cursor-default flex-col items-center justify-center gap-3 text-ink"
    >
      <span className="label-typed">Un nuovo giorno di pratiche</span>
      <span className="text-6xl leading-none font-extrabold sm:text-7xl">Giorno {shownDay}</span>
      <span className="typed rounded-[3px] border-2 border-ink bg-ochre px-4 py-1 text-2xl font-bold uppercase shadow-hard">
        {weekdayName(shownDay)}
      </span>
    </button>
  );
}
