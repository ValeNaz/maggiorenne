import { useGameStore } from "../store/gameStore";
import { useWorldStore } from "../store/worldStore";
import { Button } from "./primitives/Button";

/** Pulsante grande in basso al centro: azione disponibile vicino al giocatore. */
export function InteractPrompt() {
  const prompt = useWorldStore((s) => s.prompt);
  const requestInteract = useWorldStore((s) => s.requestInteract);
  const blocked = useGameStore((s) => s.dialogue !== null || s.panel !== null);
  if (!prompt || blocked) return null;

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <Button
        variant="primary"
        size="lg"
        onClick={requestInteract}
        className="anim-sheet min-w-56 max-w-full !shadow-hard-lg"
      >
        <span className="truncate">{prompt.label}</span>
        <span
          aria-hidden="true"
          className="typed hidden rounded-[2px] border-2 border-white/80 px-1.5 text-sm sm:inline"
        >
          E
        </span>
      </Button>
    </div>
  );
}
