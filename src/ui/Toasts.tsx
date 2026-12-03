import { useEffect, useState } from "react";
import type { GameNotification, NotificationKind } from "../engine";
import { useGameStore } from "../store/gameStore";
import { CloseIcon } from "./primitives/icons";

const MAX_VISIBLE = 4;
const LIFETIME_MS = 4000;

const KIND: Record<NotificationKind, { label: string; bar: string }> = {
  info: { label: "Avviso", bar: "bg-ink" },
  good: { label: "Bene", bar: "bg-sage" },
  bad: { label: "Attenzione", bar: "bg-brick" },
  document: { label: "Documento", bar: "bg-teal" },
  card: { label: "Nuova scheda", bar: "bg-ochre" },
  mission: { label: "Missione", bar: "bg-terracotta" },
  message: { label: "Messaggio", bar: "bg-teal" },
};

function Toast({ notification }: { notification: GameNotification }) {
  const dismiss = useGameStore((s) => s.dismissNotification);
  const [paused, setPaused] = useState(false);
  const { id } = notification;

  useEffect(() => {
    if (paused) return;
    const timer = window.setTimeout(() => dismiss(id), LIFETIME_MS);
    return () => window.clearTimeout(timer);
  }, [paused, dismiss, id]);

  const kind = KIND[notification.kind];
  return (
    <li
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="anim-slip pointer-events-auto relative flex border-2 border-ink bg-paper-light shadow-hard-sm"
    >
      <span aria-hidden="true" className={`w-2 shrink-0 ${kind.bar}`} />
      <div className="min-w-0 flex-1 py-1.5 pr-1 pl-3">
        <p className="typed text-[0.7rem] leading-none font-bold tracking-wider text-ink-soft uppercase">
          Prot. n. {String(id).padStart(4, "0")} · {kind.label}
        </p>
        <p className="mt-1 text-base leading-snug">{notification.text}</p>
      </div>
      <button
        type="button"
        onClick={() => dismiss(id)}
        aria-label="Chiudi avviso"
        className="flex size-11 shrink-0 items-center justify-center self-start text-ink-soft"
      >
        <CloseIcon />
      </button>
    </li>
  );
}

/** Avvisi come "ricevute di protocollo", in alto a destra (mai sopra le scelte del dialogo). */
export function Toasts() {
  const notifications = useGameStore((s) => s.notifications);
  const dismiss = useGameStore((s) => s.dismissNotification);

  const overflow = notifications.length - MAX_VISIBLE;
  useEffect(() => {
    if (overflow > 0) for (const n of notifications.slice(0, overflow)) dismiss(n.id);
  }, [overflow, notifications, dismiss]);

  const visible = notifications.slice(-MAX_VISIBLE);
  return (
    <ul
      aria-live="polite"
      aria-label="Avvisi"
      className="pointer-events-none absolute top-[5.25rem] right-[max(0.5rem,env(safe-area-inset-right))] z-20 flex w-[min(20rem,calc(100%-4.5rem))] flex-col gap-2 sm:top-2 sm:w-80"
    >
      {visible.map((n) => (
        <Toast key={n.id} notification={n} />
      ))}
    </ul>
  );
}
