import { useGameStore } from "../../store/gameStore";
import { Button } from "../primitives/Button";
import { Stamp } from "../primitives/Stamp";

export function TitleScreen() {
  const newGame = useGameStore((s) => s.newGame);
  return (
    <main className="paper-desk scroll-paper h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full max-w-xl items-center p-4 py-8">
        <div className="paper-sheet relative w-full shadow-hard-lg">
          <div className="flex items-center justify-between gap-2 px-5 pt-4">
            <p className="label-typed">Modulo 18 · Domanda di maggiore età</p>
            <Stamp tone="terracotta" rotate={6} animate className="shrink-0">
              Urgente
            </Stamp>
          </div>
          <div className="perforation mt-3" aria-hidden="true" />
          <div className="px-5 pt-4 pb-6">
            <h1 className="text-[clamp(2.5rem,12.5vw,4.5rem)] leading-[0.9] font-extrabold tracking-tight text-ink">
              Maggiorenne
              <span className="text-terracotta">!</span>
            </h1>
            <p className="mt-4 text-xl leading-snug font-medium">
              Hai appena compiuto 18 anni. Una città nuova, una lista di cose da adulto e sportelli
              che chiudono alle 13.
            </p>
            <p className="mt-2 text-base text-ink-soft">
              Impara la burocrazia italiana sbagliando senza conseguenze vere. Borgo Timbro è una
              città inventata; le procedure sono ispirate a quelle reali.
            </p>
            <div className="mt-6 space-y-1" aria-hidden="true">
              <p className="rule-dashed typed pb-1 text-sm text-ink-soft">
                Cognome e nome: _______
              </p>
              <p className="rule-dashed typed pb-1 text-sm text-ink-soft">
                Documento: da procurare
              </p>
            </div>
            <Button
              variant="primary"
              size="lg"
              block
              className="mt-6 !shadow-hard-lg"
              onClick={newGame}
            >
              Nuova partita
            </Button>
          </div>
        </div>
      </div>
    </main>
  );
}
