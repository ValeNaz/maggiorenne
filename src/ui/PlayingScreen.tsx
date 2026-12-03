import { useEffect } from "react";
import { useGameStore } from "../store/gameStore";
import type { UiPanel } from "../store/types";
import { DayInterstitial } from "./DayInterstitial";
import { DialogueBox } from "./DialogueBox";
import { GameCanvas } from "./GameCanvas";
import { Hud } from "./Hud";
import { HudDock } from "./HudDock";
import { isTypingTarget } from "./hooks";
import { InteractPrompt } from "./InteractPrompt";
import { FolderPanel } from "./panels/FolderPanel";
import { MissionsPanel } from "./panels/MissionsPanel";
import { PhonePanel } from "./panels/PhonePanel";
import { VademecumPanel } from "./panels/VademecumPanel";
import { useSeenCards } from "./seenCards";
import { Toasts } from "./Toasts";

const HOTKEYS: Record<string, Exclude<UiPanel, null>> = {
  t: "phone",
  c: "folder",
  v: "vademecum",
  m: "missions",
};

/** Scorciatoie T/C/V/M e Esc; disattivate durante un dialogo. */
function useHotkeys() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || isTypingTarget(event.target)) return;
      const { dialogue, panel, setPanel } = useGameStore.getState();
      if (dialogue) return;
      if (event.key === "Escape") {
        if (panel) setPanel(null);
        return;
      }
      const target = HOTKEYS[event.key.toLowerCase()];
      if (!target || event.repeat) return;
      setPanel(panel === target ? null : target);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

export function PlayingScreen() {
  const panel = useGameStore((s) => s.panel);
  const dialogueOpen = useGameStore((s) => s.dialogue !== null);
  useHotkeys();

  useEffect(() => {
    useSeenCards.getState().seed(useGameStore.getState().unlockedCards);
  }, []);

  // Dialogo e pannelli non convivono: se un dialogo è aperto il pannello si chiude.
  useEffect(() => {
    if (dialogueOpen && panel) useGameStore.getState().setPanel(null);
  }, [dialogueOpen, panel]);

  return (
    <div className="relative h-full w-full overflow-hidden">
      <GameCanvas />
      <div className="pointer-events-none absolute inset-0">
        <Hud />
        <HudDock />
        <InteractPrompt />
        <DialogueBox />
        <Toasts />
        {panel === "phone" && <PhonePanel />}
        {panel === "folder" && <FolderPanel />}
        {panel === "vademecum" && <VademecumPanel />}
        {panel === "missions" && <MissionsPanel />}
        <DayInterstitial />
      </div>
    </div>
  );
}
