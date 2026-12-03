import { useEffect, useRef, useState } from "react";
import { useGameStore } from "../store/gameStore";
import { Button } from "./primitives/Button";

/** Popover del menu: "Ricomincia da capo" con conferma in due passaggi (niente window.confirm). */
export function RestartMenu({ onClose }: { onClose: () => void }) {
  const newGame = useGameStore((s) => s.newGame);
  const [confirming, setConfirming] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.querySelector("button")?.focus();
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  return (
    <section
      ref={ref}
      aria-label="Menu di gioco"
      className="paper-sheet anim-sheet pointer-events-auto absolute top-0 left-14 z-10 w-64 p-3 sm:left-[calc(100%+0.5rem)]"
    >
      {confirming ? (
        <div className="flex flex-col gap-3">
          <p className="text-base font-bold">Ricominciare da capo?</p>
          <p className="text-sm text-ink-soft">I progressi di questa partita andranno persi.</p>
          <div className="flex gap-2">
            <Button variant="danger" onClick={newGame} className="flex-1">
              Sì, ricomincia
            </Button>
            <Button onClick={() => setConfirming(false)} className="flex-1">
              Annulla
            </Button>
          </div>
        </div>
      ) : (
        <Button block onClick={() => setConfirming(true)}>
          Ricomincia da capo
        </Button>
      )}
    </section>
  );
}
