import { useEffect, useRef } from "react";
import type { DialogueView } from "../engine";
import { useDialogueView, useGameStore } from "../store/gameStore";
import { isTypingTarget, useReducedMotion, useTypewriter } from "./hooks";
import { Button } from "./primitives/Button";

/** Millisecondi durante i quali un nuovo nodo ignora gli input (evita doppie attivazioni). */
const INPUT_GUARD_MS = 150;

interface NodeProps {
  view: DialogueView;
}

function DialogueNode({ view }: NodeProps) {
  const choose = useGameStore((s) => s.choose);
  const advance = useGameStore((s) => s.advance);
  const reduced = useReducedMotion();
  const { shown, done, complete } = useTypewriter(view.text, reduced);
  const boxRef = useRef<HTMLDivElement>(null);
  const readyAt = useRef(0);
  const state = useRef({ done, view, complete, choose, advance });
  state.current = { done, view, complete, choose, advance };

  // Nuovo nodo: porta il focus nel riquadro e avvia la guardia anti doppio input.
  useEffect(() => {
    readyAt.current = performance.now() + INPUT_GUARD_MS;
    boxRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      const current = state.current;
      const onButton = event.target instanceof HTMLButtonElement;
      const confirmKey = event.key === "Enter" || event.key === " ";
      if (performance.now() < readyAt.current) {
        if (confirmKey || /^[1-9]$/.test(event.key)) event.preventDefault();
        return;
      }
      if (!current.done) {
        if (confirmKey) {
          event.preventDefault();
          current.complete();
        }
        return;
      }
      if (current.view.choices.length === 0) {
        // Su un pulsante focalizzato ci pensa il click nativo.
        if (confirmKey && !onButton) {
          event.preventDefault();
          current.advance();
        }
        return;
      }
      if (/^[1-9]$/.test(event.key)) {
        const choice = current.view.choices[Number(event.key) - 1];
        if (choice) {
          event.preventDefault();
          current.choose(choice.index);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const guarded = (action: () => void) => () => {
    if (performance.now() < readyAt.current) return;
    action();
  };

  const speaker = view.speaker;

  return (
    <section
      ref={boxRef}
      tabIndex={-1}
      aria-label={speaker ? `Dialogo: ${speaker}` : "Dialogo"}
      className="anim-sheet paper-sheet pointer-events-auto relative mx-auto flex max-h-[min(30rem,72dvh)] w-full max-w-3xl flex-col overflow-hidden bg-paper-light outline-none"
    >
      <div className="flex items-center gap-3 px-4 pt-2.5">
        {speaker ? (
          <span className="typed rounded-[3px] border-2 border-ink bg-ochre px-2.5 py-0.5 text-base font-bold shadow-hard-sm">
            {speaker}
          </span>
        ) : (
          <span className="label-typed italic">Narratore</span>
        )}
      </div>
      <div className="perforation mt-1.5" aria-hidden="true" />
      <div className="scroll-paper min-h-0 flex-1 overflow-y-auto px-4 pt-1 pb-3">
        <button
          type="button"
          onClick={guarded(complete)}
          disabled={done}
          aria-hidden="true"
          tabIndex={-1}
          className={`block w-full text-left text-lg leading-snug whitespace-pre-line sm:text-xl ${
            speaker ? "" : "italic"
          } disabled:cursor-default`}
        >
          {shown}
          {!done && <span className="opacity-0">{view.text.slice(shown.length)}</span>}
        </button>
        <p className="sr-only" aria-live="polite">
          {view.text}
        </p>
        {done && (
          <div className="anim-fade mt-3 flex flex-col gap-2">
            {view.choices.length === 0 ? (
              <Button variant="primary" block onClick={guarded(advance)}>
                Continua
                <span aria-hidden="true" className="typed hidden text-sm opacity-80 sm:inline">
                  ↵
                </span>
              </Button>
            ) : (
              view.choices.map((choice, position) => (
                <Button
                  key={choice.index}
                  block
                  onClick={guarded(() => choose(choice.index))}
                  className="!justify-start gap-3 !text-left !font-semibold"
                >
                  <span className="typed shrink-0 rounded-[2px] bg-ink px-1.5 py-0.5 text-sm text-paper">
                    {position + 1}
                  </span>
                  <span className="min-w-0 flex-1">{choice.text}</span>
                </Button>
              ))
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export function DialogueBox() {
  const view = useDialogueView();
  const nodeId = useGameStore((s) => s.dialogue?.nodeId);
  if (!view) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-4">
      <DialogueNode key={`${view.dialogueId}:${nodeId}`} view={view} />
    </div>
  );
}
