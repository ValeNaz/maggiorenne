import { useMemo } from "react";
import { content } from "../../content";
import {
  allMissionsCompleted,
  type Mission,
  type MissionProgress,
  missionDeadlineDay,
  visibleMissions,
} from "../../engine";
import { useGameStore } from "../../store/gameStore";
import { Button } from "../primitives/Button";
import { CheckIcon } from "../primitives/icons";
import { Sheet } from "../primitives/Sheet";
import { Stamp } from "../primitives/Stamp";

interface MissionCardProps {
  mission: Mission;
  progress: MissionProgress | undefined;
  day: number;
  deadlineDay: number | null;
}

function MissionCard({ mission, progress, day, deadlineDay }: MissionCardProps) {
  const done = progress?.doneSteps ?? [];
  const completed = progress?.status === "completed";
  const nextStep = mission.steps.find((s) => !done.includes(s.id));
  const late = deadlineDay !== null && !completed && day > deadlineDay;

  return (
    <article className="relative border-2 border-ink bg-paper-light p-4 shadow-hard-sm">
      {completed && (
        <div className="absolute top-3 right-3">
          <Stamp tone="sage" animate>
            Fatto
          </Stamp>
        </div>
      )}
      <p className="label-typed">{mission.area}</p>
      <h3 className="pr-20 text-xl leading-tight font-extrabold">{mission.title}</h3>
      <p className="mt-1 text-base text-ink-soft">{mission.summary}</p>
      {deadlineDay !== null && !completed && (
        <p className={`typed mt-2 text-sm font-bold ${late ? "text-brick" : "text-ink"}`}>
          {late ? `Scaduta il giorno ${deadlineDay}` : `Entro giorno ${deadlineDay}`}
        </p>
      )}
      <ol className="mt-3 flex flex-col">
        {mission.steps.map((step) => {
          const isDone = done.includes(step.id);
          return (
            <li key={step.id} className="rule-dashed py-2 last:border-b-0">
              <div className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex size-6 shrink-0 items-center justify-center border-2 border-ink ${
                    isDone ? "bg-sage" : "bg-white"
                  }`}
                >
                  {isDone && <CheckIcon />}
                </span>
                <div className="min-w-0">
                  <p className={isDone ? "text-ink-soft line-through" : "font-semibold"}>
                    <span className="sr-only">{isDone ? "Fatto: " : "Da fare: "}</span>
                    {step.title}
                  </p>
                  {!completed && step === nextStep && step.hint && (
                    <p className="mt-1 text-sm text-teal">Suggerimento: {step.hint}</p>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </article>
  );
}

export function MissionsPanel() {
  const setPanel = useGameStore((s) => s.setPanel);
  const finishGame = useGameStore((s) => s.finishGame);
  const missions = useGameStore((s) => s.missions);
  const day = useGameStore((s) => s.clock.day);
  const allDone = useGameStore((s) => allMissionsCompleted(s, content));

  const { current, completed } = useMemo(() => {
    const visible = visibleMissions({ ...useGameStore.getState(), missions }, content);
    return {
      current: visible.filter((m) => missions[m.id]?.status !== "completed"),
      completed: visible.filter((m) => missions[m.id]?.status === "completed"),
    };
  }, [missions]);

  const deadline = (m: Mission) => missionDeadlineDay({ ...useGameStore.getState(), missions }, m);

  return (
    <Sheet title="Missioni" kicker="Mod. 03 · Pratiche da sbrigare" onClose={() => setPanel(null)}>
      {allDone && (
        <div className="mb-5 border-2 border-ink bg-ochre p-4 shadow-hard">
          <p className="text-xl font-extrabold">Hai fatto tutto!</p>
          <p className="mb-3">Ora puoi chiudere la partita e vedere com'è andata.</p>
          <Button variant="primary" size="lg" block onClick={finishGame}>
            Concludi la partita
          </Button>
        </div>
      )}
      <div className="flex flex-col gap-5">
        {current.length === 0 && !allDone && (
          <p className="py-6 text-center text-ink-soft">Nessuna missione attiva al momento.</p>
        )}
        {current.map((m) => (
          <MissionCard
            key={m.id}
            mission={m}
            progress={missions[m.id]}
            day={day}
            deadlineDay={deadline(m)}
          />
        ))}
        {completed.length > 0 && (
          <details className="border-2 border-ink bg-paper-dark/60">
            <summary className="flex min-h-12 cursor-pointer items-center px-3 font-bold">
              Completate ({completed.length})
            </summary>
            <div className="flex flex-col gap-4 p-3">
              {completed.map((m) => (
                <MissionCard
                  key={m.id}
                  mission={m}
                  progress={missions[m.id]}
                  day={day}
                  deadlineDay={null}
                />
              ))}
            </div>
          </details>
        )}
      </div>
    </Sheet>
  );
}
