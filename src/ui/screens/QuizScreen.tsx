import { useState } from "react";
import { content } from "../../content";
import { useGameStore } from "../../store/gameStore";
import { Button } from "../primitives/Button";

const INTRO = {
  pre: {
    kicker: "Prima di iniziare",
    text: "Prima di iniziare: 6 domande veloci. Non è un esame, serve a capire quanto impari giocando.",
  },
  post: {
    kicker: "Dopo la partita",
    text: "Stesse domande, vediamo cos'è cambiato.",
  },
} as const;

export function QuizScreen({ kind }: { kind: "pre" | "post" }) {
  const submitQuiz = useGameStore((s) => s.submitQuiz);
  const questions = content.quiz.questions;
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<(number | undefined)[]>([]);

  const question = questions[step];
  const intro = INTRO[kind];

  const wrap = (children: React.ReactNode) => (
    <main className="paper-desk scroll-paper h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full max-w-xl items-center p-4 py-8">
        <div className="paper-sheet w-full shadow-hard-lg">{children}</div>
      </div>
    </main>
  );

  if (!started || !question) {
    return wrap(
      <div className="p-5 pb-6">
        <p className="label-typed">{intro.kicker}</p>
        <h1 className="mt-1 text-3xl leading-tight font-extrabold">{intro.text}</h1>
        <Button variant="primary" size="lg" block className="mt-6" onClick={() => setStarted(true)}>
          Cominciamo
        </Button>
      </div>,
    );
  }

  const selected = answers[step];
  const last = step === questions.length - 1;

  const next = () => {
    if (selected === undefined) return;
    if (!last) {
      setStep(step + 1);
      return;
    }
    submitQuiz(
      kind,
      questions.map((_, i) => answers[i] ?? 0),
    );
  };

  return wrap(
    <form
      onSubmit={(e) => {
        e.preventDefault();
        next();
      }}
    >
      <div className="flex items-center justify-between gap-3 px-5 pt-4">
        <p className="label-typed">
          Domanda {step + 1} di {questions.length}
        </p>
        <div
          role="progressbar"
          aria-label="Avanzamento"
          aria-valuemin={1}
          aria-valuemax={questions.length}
          aria-valuenow={step + 1}
          className="flex gap-1"
        >
          {questions.map((q, i) => (
            <span
              key={q.id}
              className={`h-3 w-5 border-2 border-ink ${i < step ? "bg-sage" : i === step ? "bg-ochre" : "bg-paper-light"}`}
            />
          ))}
        </div>
      </div>
      <div className="perforation mt-3" aria-hidden="true" />
      <fieldset className="m-0 border-0 px-5 pt-3 pb-2" key={question.id}>
        <legend className="mb-4 text-2xl leading-tight font-extrabold">{question.text}</legend>
        <div className="flex flex-col gap-2.5">
          {question.options.map((option, i) => (
            <label
              key={option}
              className="flex min-h-12 cursor-pointer items-start gap-3 border-2 border-ink bg-paper-light px-3 py-2.5 text-lg shadow-hard-sm has-[:checked]:translate-x-[2px] has-[:checked]:translate-y-[2px] has-[:checked]:bg-ochre has-[:checked]:shadow-none has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ink"
            >
              <input
                type="radio"
                name={`q-${question.id}`}
                className="peer sr-only"
                checked={selected === i}
                onChange={() => {
                  const copy = [...answers];
                  copy[step] = i;
                  setAnswers(copy);
                }}
              />
              <span
                aria-hidden="true"
                className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-white peer-checked:bg-ink"
              >
                <span className="size-1.5 rounded-full bg-white" />
              </span>
              <span>{option}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex gap-3 px-5 pt-3 pb-5">
        {step > 0 && <Button onClick={() => setStep(step - 1)}>Indietro</Button>}
        <Button
          type="submit"
          variant="primary"
          disabled={selected === undefined}
          className="flex-1"
        >
          {last ? "Fine" : "Avanti"}
        </Button>
      </div>
    </form>,
  );
}
