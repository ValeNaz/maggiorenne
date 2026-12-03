import { useMemo, useState } from "react";
import { content } from "../../content";
import { formatMoney, own, quizScore } from "../../engine";
import { useGameStore } from "../../store/gameStore";
import { CardBody } from "../CardBody";
import { Button } from "../primitives/Button";
import { Stamp } from "../primitives/Stamp";
import { buildExport, buildQuestionRows, groupErrors, type QuestionRow } from "../recapData";

function ScoreTile({
  label,
  score,
  total,
  accent,
}: {
  label: string;
  score: number;
  total: number;
  accent: string;
}) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center border-2 border-ink bg-paper-light p-2 shadow-hard-sm sm:p-3">
      <p className="label-typed">{label}</p>
      <p className="typed my-1 text-5xl leading-none font-bold tabular-nums">
        {score}
        <span className="text-2xl text-ink-soft">/{total}</span>
      </p>
      <div className="mt-1 flex gap-0.5 sm:gap-1" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: segmenti decorativi a lunghezza fissa
            key={i}
            className={`h-3 w-2.5 border-2 sm:w-4 border-ink ${i < score ? accent : "bg-white"}`}
          />
        ))}
      </div>
    </div>
  );
}

function InlineCard({ cardId }: { cardId: string }) {
  const [open, setOpen] = useState(false);
  const card = own(content.cards, cardId);
  if (!card) return null;
  return (
    <div className="mt-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="min-h-11 text-left text-sm font-bold text-teal underline underline-offset-4"
      >
        {open ? "Chiudi la scheda" : `Leggi la scheda: ${card.title}`}
      </button>
      {open && (
        <div className="anim-fade mt-2 border-2 border-ink bg-white p-3">
          <CardBody card={card} />
        </div>
      )}
    </div>
  );
}

function QuestionItem({ row, index }: { row: QuestionRow; index: number }) {
  const cell = (label: string, value: string | null, ok: boolean | null) => (
    <div className="grid grid-cols-[4.5rem_1fr] gap-2 py-1 text-sm sm:text-base">
      <dt className="label-typed pt-0.5">{label}</dt>
      <dd className={ok === null ? "" : ok ? "font-bold text-[#3f6a45]" : "font-bold text-brick"}>
        {value ?? "—"}
        {ok !== null && <span className="sr-only">{ok ? " (corretta)" : " (sbagliata)"}</span>}
        {ok !== null && (
          <span aria-hidden="true" className="ml-1.5">
            {ok ? "✓" : "✗"}
          </span>
        )}
      </dd>
    </div>
  );
  return (
    <li className="border-2 border-ink bg-paper-light p-3">
      <p className="font-extrabold">
        <span className="typed mr-2 text-ink-soft">{index + 1}.</span>
        {row.text}
      </p>
      <dl className="mt-1">
        {cell("Prima", row.before, row.beforeOk)}
        {cell("Dopo", row.after, row.afterOk)}
        {cell("Giusta", row.correct, null)}
      </dl>
      {row.cardId && <InlineCard cardId={row.cardId} />}
    </li>
  );
}

function closingMessage(pre: number, post: number): string {
  if (post > pre) return "Hai imparato giocando: le pratiche non fanno più così paura.";
  if (post === pre)
    return "Il risultato è lo stesso, ma ora conosci sportelli e documenti. Rileggi le schede e riprova!";
  return "Capita: gli errori sono il modo migliore per ricordarsi le regole. Rileggi le schede e riprova!";
}

export function RecapScreen() {
  const newGame = useGameStore((s) => s.newGame);
  const quiz = useGameStore((s) => s.quiz);
  const clock = useGameStore((s) => s.clock);
  const money = useGameStore((s) => s.money);
  const errors = useGameStore((s) => s.errors);
  const unlocked = useGameStore((s) => s.unlockedCards);

  const total = content.quiz.questions.length;
  const pre = quizScore(content, quiz.pre);
  const post = quizScore(content, quiz.post);
  const delta = post - pre;
  const rows = useMemo(() => buildQuestionRows(content, quiz), [quiz]);
  const groups = useMemo(() => groupErrors(content, errors), [errors]);
  const totalCards = Object.keys(content.cards).length;

  const exportJson = () => {
    const data = buildExport(useGameStore.getState(), content, new Date());
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "maggiorenne-risultati.json";
    document.body.append(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <main className="paper-desk scroll-paper h-full overflow-y-auto">
      <div className="mx-auto flex max-w-2xl flex-col gap-5 p-4 pb-10">
        <header className="paper-sheet relative p-5 shadow-hard-lg">
          <p className="label-typed">Pratica conclusa · Riepilogo finale</p>
          <h1 className="mt-1 text-4xl leading-none font-extrabold">Sei maggiorenne!</h1>
          <p className="mt-3 text-lg">{closingMessage(pre, post)}</p>
          <div className="mt-3 sm:absolute sm:top-4 sm:right-4 sm:mt-0">
            <Stamp tone="sage" rotate={7} animate>
              Archiviata
            </Stamp>
          </div>
        </header>

        <section aria-labelledby="quiz-h" className="paper-sheet p-4">
          <h2 id="quiz-h" className="mb-3 text-2xl font-extrabold">
            Prima e dopo
          </h2>
          <div className="flex items-stretch gap-2">
            <ScoreTile label="Prima" score={pre} total={total} accent="bg-ochre" />
            <div aria-hidden="true" className="flex items-center text-3xl font-bold">
              →
            </div>
            <ScoreTile label="Dopo" score={post} total={total} accent="bg-sage" />
          </div>
          <p className="typed mt-3 text-center text-lg font-bold">
            {delta > 0
              ? `+${delta} risposte giuste`
              : delta === 0
                ? "Stesso punteggio"
                : `${delta} risposte giuste`}
          </p>
          <ol className="mt-4 flex flex-col gap-3">
            {rows.map((row, i) => (
              <QuestionItem key={row.id} row={row} index={i} />
            ))}
          </ol>
        </section>

        <section aria-labelledby="num-h" className="paper-sheet p-4">
          <h2 id="num-h" className="mb-3 text-2xl font-extrabold">
            La tua pratica in numeri
          </h2>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {[
              ["Giorni", String(clock.day)],
              ["In cassa", formatMoney(money)],
              ["Schede", `${unlocked.length}/${totalCards}`],
            ].map(([label, value]) => (
              <div key={label} className="border-2 border-ink bg-paper-light p-2">
                <dt className="label-typed">{label}</dt>
                <dd className="typed text-xl font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="err-h" className="paper-sheet p-4">
          <h2 id="err-h" className="mb-3 text-2xl font-extrabold">
            Gli errori da cui hai imparato
          </h2>
          {groups.length === 0 ? (
            <p className="text-lg">Nessun errore: pratica perfetta al primo colpo.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {groups.map((g) => (
                <li key={g.id} className="border-2 border-ink bg-paper-light p-3">
                  <p className="font-bold">
                    {g.label}
                    {g.count > 1 && (
                      <span className="typed ml-2 rounded-full bg-brick px-2 py-0.5 text-sm text-white">
                        ×{g.count}
                      </span>
                    )}
                  </p>
                  {g.cardId && g.cardTitle && <InlineCard cardId={g.cardId} />}
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button size="lg" className="flex-1" onClick={exportJson}>
            Esporta risultati (JSON)
          </Button>
          <Button variant="primary" size="lg" className="flex-1" onClick={newGame}>
            Gioca di nuovo
          </Button>
        </div>
      </div>
    </main>
  );
}
