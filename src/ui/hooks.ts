import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void): () => void {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/** true se l'utente chiede meno movimento. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}

/** true se l'evento arriva da un campo di testo (le scorciatoie vanno ignorate). */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
}

/**
 * Rivela `text` un po' per volta. Con `instant` (movimento ridotto) il testo è subito completo.
 * `complete()` termina subito la rivelazione.
 */
export function useTypewriter(text: string, instant: boolean) {
  const [count, setCount] = useState(instant ? text.length : 0);
  const textRef = useRef(text);
  textRef.current = text;

  useEffect(() => {
    if (instant) {
      setCount(textRef.current.length);
      return;
    }
    setCount(0);
    const step = textRef.current.length > 160 ? 3 : 2;
    const id = window.setInterval(() => {
      setCount((c) => {
        const next = Math.min(c + step, textRef.current.length);
        if (next >= textRef.current.length) window.clearInterval(id);
        return next;
      });
    }, 16);
    return () => window.clearInterval(id);
  }, [instant]);

  return {
    shown: text.slice(0, count),
    done: count >= text.length,
    complete: () => setCount(text.length),
  };
}
