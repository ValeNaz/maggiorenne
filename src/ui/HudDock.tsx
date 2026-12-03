import { type ReactNode, useState } from "react";
import { useGameStore } from "../store/gameStore";
import type { UiPanel } from "../store/types";
import { Badge } from "./primitives/Badge";
import { BookIcon, FolderIcon, ListIcon, MenuIcon, PhoneIcon } from "./primitives/icons";
import { RestartMenu } from "./RestartMenu";
import { useSeenCards } from "./seenCards";

interface DockButtonProps {
  label: string;
  hotkey?: string;
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  children?: ReactNode;
  expanded?: boolean;
}

function DockButton({ label, hotkey, active, onClick, icon, children, expanded }: DockButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={hotkey ? `${label} (${hotkey})` : label}
      aria-expanded={expanded}
      aria-pressed={expanded === undefined ? active : undefined}
      title={hotkey ? `${label} (${hotkey})` : label}
      className={`pointer-events-auto relative flex size-12 items-center justify-center gap-2 rounded-[3px] border-2 border-ink text-ink shadow-hard transition-transform duration-75 active:translate-x-[3px] active:translate-y-[3px] active:shadow-none sm:h-12 sm:w-auto sm:min-w-12 sm:justify-start sm:px-3 ${
        active ? "bg-ochre" : "bg-paper hover:bg-paper-light"
      }`}
    >
      {icon}
      <span className="hidden text-sm font-bold sm:inline">{label}</span>
      {hotkey && (
        <span className="typed hidden rounded-[2px] border border-ink/60 px-1 text-xs font-bold text-ink-soft sm:inline">
          {hotkey}
        </span>
      )}
      {children}
    </button>
  );
}

/** Rubrica di linguette sul bordo sinistro: telefono, cartellina, vademecum, missioni, menu. */
export function HudDock() {
  const panel = useGameStore((s) => s.panel);
  const setPanel = useGameStore((s) => s.setPanel);
  const unread = useGameStore((s) => s.messages.filter((m) => !m.read).length);
  const unlocked = useGameStore((s) => s.unlockedCards);
  const seen = useSeenCards((s) => s.seen);
  const dialogueOpen = useGameStore((s) => s.dialogue !== null);
  const [menuOpen, setMenuOpen] = useState(false);

  const newCards = unlocked.filter((id) => !seen.includes(id)).length;
  const toggle = (target: Exclude<UiPanel, null>) => {
    setMenuOpen(false);
    setPanel(panel === target ? null : target);
  };

  return (
    <nav
      aria-label="Strumenti"
      className={`pointer-events-none absolute top-[7.25rem] left-[max(0.5rem,env(safe-area-inset-left))] flex flex-col items-start gap-2.5 ${dialogueOpen ? "max-sm:hidden" : ""}`}
    >
      <DockButton
        label="Telefono"
        hotkey="T"
        active={panel === "phone"}
        onClick={() => toggle("phone")}
        icon={<PhoneIcon />}
      >
        <Badge count={unread} label={`${unread} messaggi non letti`} />
      </DockButton>
      <DockButton
        label="Cartellina"
        hotkey="C"
        active={panel === "folder"}
        onClick={() => toggle("folder")}
        icon={<FolderIcon />}
      />
      <DockButton
        label="Vademecum"
        hotkey="V"
        active={panel === "vademecum"}
        onClick={() => toggle("vademecum")}
        icon={<BookIcon />}
      >
        {newCards > 0 && (
          <span className="stamp pointer-events-none absolute -top-2.5 -right-3 bg-paper-light px-1 py-0.5 text-[0.65rem] text-terracotta [--stamp-rot:6deg]">
            nuovo
          </span>
        )}
      </DockButton>
      <DockButton
        label="Missioni"
        hotkey="M"
        active={panel === "missions"}
        onClick={() => toggle("missions")}
        icon={<ListIcon />}
      />
      <div className="relative">
        <DockButton
          label="Menu"
          active={menuOpen}
          expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
          icon={<MenuIcon />}
        />
        {menuOpen && <RestartMenu onClose={() => setMenuOpen(false)} />}
      </div>
    </nav>
  );
}
