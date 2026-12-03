import { type ReactNode, useEffect, useId, useRef } from "react";
import { BackIcon, CloseIcon } from "./icons";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])';

interface SheetProps {
  title: string;
  /** Piccolo codice "da modulo" sopra il titolo, es. "Mod. 02 — Cartellina". */
  kicker?: string;
  variant?: "paper" | "phone";
  onClose: () => void;
  /** Se presente mostra un pulsante "indietro" accanto al titolo (vista di dettaglio). */
  onBack?: () => void;
  children: ReactNode;
}

/**
 * Pannello modale: foglio a tutto schermo su mobile, foglio centrato su desktop.
 * Dialog con aria-modal, focus intrappolato e ripristinato alla chiusura.
 * L'Esc è gestito da PlayingScreen (scorciatoie globali).
 */
export function Sheet({ title, kicker, variant = "paper", onClose, onBack, children }: SheetProps) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    ref.current?.focus();
    return () => {
      if (previous?.isConnected) previous.focus();
    };
  }, []);

  const trapTab = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab" || !ref.current) return;
    const items = Array.from(ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (el) => el.offsetParent !== null,
    );
    const first = items[0];
    const last = items.at(-1);
    if (!first || !last) {
      event.preventDefault();
      return;
    }
    const active = document.activeElement;
    if (event.shiftKey && (active === first || active === ref.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const isPhone = variant === "phone";

  return (
    <div className="anim-fade pointer-events-auto absolute inset-0 z-30 flex items-stretch justify-center bg-ink/45 sm:items-center sm:p-6">
      <button
        type="button"
        aria-label="Chiudi pannello"
        tabIndex={-1}
        className="absolute inset-0 hidden cursor-default sm:block"
        onClick={onClose}
      />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={trapTab}
        className={`anim-sheet relative flex h-full w-full flex-col overflow-hidden outline-none sm:h-auto sm:max-h-[min(46rem,calc(100dvh-3rem))] ${
          isPhone
            ? "bg-device p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:max-w-[23rem] sm:rounded-[2.25rem] sm:border-[3px] sm:border-ink sm:p-3.5 sm:shadow-hard-lg"
            : "paper-sheet pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] sm:max-w-[36rem] sm:shadow-hard-lg"
        }`}
      >
        {isPhone && (
          <div aria-hidden="true" className="mx-auto mb-2 h-1.5 w-16 rounded-full bg-paper/30" />
        )}
        <div
          className={`flex min-h-0 flex-1 flex-col ${
            isPhone ? "overflow-hidden rounded-[1.5rem] bg-paper-light sm:rounded-[1.6rem]" : ""
          }`}
        >
          <header
            className={`flex items-center gap-2 px-4 pt-3 pb-2 ${isPhone ? "bg-teal text-paper-light" : ""}`}
          >
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Indietro"
                className="flex size-11 shrink-0 items-center justify-center rounded-[3px] border-2 border-current"
              >
                <BackIcon />
              </button>
            )}
            <div className="min-w-0 flex-1">
              {kicker && (
                <p className={`label-typed ${isPhone ? "!text-paper-light/80" : ""}`}>{kicker}</p>
              )}
              <h2 id={titleId} className="text-2xl leading-tight font-extrabold break-words">
                {title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Chiudi"
              className="flex size-11 shrink-0 items-center justify-center rounded-[3px] border-2 border-current"
            >
              <CloseIcon />
            </button>
          </header>
          <div aria-hidden="true" className={isPhone ? "h-0.5 bg-ink" : "rule-dashed mx-4"} />
          <div className="scroll-paper min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
        </div>
      </div>
    </div>
  );
}
