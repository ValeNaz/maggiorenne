import { useMemo } from "react";
import { content } from "../content";
import {
  allMissionsCompleted,
  formatMoney,
  formatTime,
  MAX_PATIENCE,
  weekdayName,
} from "../engine";
import { useGameStore } from "../store/gameStore";
import { closingTime, locationName, patienceLevel } from "./hudLogic";
import { Button } from "./primitives/Button";

const METER_COLOR = { ok: "bg-sage", warn: "bg-ochre", low: "bg-brick anim-pulse-low" } as const;

export function Hud() {
  const clock = useGameStore((s) => s.clock);
  const money = useGameStore((s) => s.money);
  const patience = useGameStore((s) => s.patience);
  const location = useGameStore((s) => s.location);
  const finishGame = useGameStore((s) => s.finishGame);

  const place = useMemo(() => content.places.find((p) => p.id === location) ?? null, [location]);
  const closes = place ? closingTime(place, clock) : null;
  const level = patienceLevel(patience);
  const pct = Math.max(0, Math.min(100, (patience / MAX_PATIENCE) * 100));
  const done = useGameStore((s) => allMissionsCompleted(s, content));

  return (
    <header className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-start gap-2 p-2 pt-[max(0.5rem,env(safe-area-inset-top))] pl-[max(0.5rem,env(safe-area-inset-left))]">
      <div className="paper-sheet pointer-events-auto flex w-full max-w-xl items-stretch gap-0 overflow-hidden">
        <div className="flex flex-col justify-center border-r-2 border-dashed border-ink/50 px-2 py-1.5 sm:px-3">
          <span className="label-typed leading-none">
            {weekdayName(clock.day)} · G{clock.day}
          </span>
          <span className="typed text-2xl leading-none font-bold tabular-nums">
            {formatTime(clock.minutes)}
          </span>
        </div>
        <div className="flex flex-col justify-center border-r-2 border-dashed border-ink/50 px-2 py-1.5 sm:px-3">
          <span className="label-typed leading-none">Cassa</span>
          <span className="typed text-base leading-tight font-bold whitespace-nowrap sm:text-lg tabular-nums">
            {formatMoney(money)}
          </span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 px-2 py-1.5 sm:px-3">
          <span className="label-typed flex justify-between leading-none">
            <span>Pazienza</span>
            <span className="hidden tabular-nums sm:inline">{Math.round(patience)}</span>
          </span>
          <div
            role="progressbar"
            aria-label="Pazienza"
            aria-valuemin={0}
            aria-valuemax={MAX_PATIENCE}
            aria-valuenow={Math.round(patience)}
            className="h-3.5 border-2 border-ink bg-paper-light"
          >
            <div
              className={`h-full origin-left transition-[width] duration-200 ${METER_COLOR[level]}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      <div className="pointer-events-auto flex max-w-full items-center gap-2">
        <p className="paper-sheet typed truncate px-2.5 py-1 text-sm font-bold">
          {locationName(location, content.places)}
          {closes !== null && (
            <span className="font-normal text-ink-soft"> · chiude alle {formatTime(closes)}</span>
          )}
        </p>
        {done && (
          <Button variant="primary" onClick={finishGame} className="shrink-0 !bg-terracotta">
            Concludi la partita
          </Button>
        )}
      </div>
    </header>
  );
}
