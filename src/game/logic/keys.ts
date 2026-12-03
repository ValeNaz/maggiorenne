/**
 * Filtri sugli eventi tastiera, per non rubare tasti alla UI DOM sovrapposta al canvas.
 * Lavorano su oggetti "simili a eventi/elementi" così sono testabili in Node senza DOM.
 */

interface ElementLike {
  tagName?: unknown;
  isContentEditable?: unknown;
  getAttribute?: (name: string) => string | null;
}

export interface KeyEventLike {
  key: string;
  repeat: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
  defaultPrevented: boolean;
  target: unknown;
  /** Stessa origine di performance.now(). */
  timeStamp: number;
}

function tagOf(target: unknown): string | null {
  const el = target as ElementLike | null;
  if (!el || typeof el !== "object" || typeof el.tagName !== "string") return null;
  return el.tagName.toUpperCase();
}

/** Campo di testo o elemento modificabile: lì la tastiera serve per scrivere. */
export function isTypingTarget(target: unknown): boolean {
  const tag = tagOf(target);
  if (!tag) return false;
  if ((target as ElementLike).isContentEditable === true) return true;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/** Elemento che reagisce nativamente a Spazio/Invio (pulsanti, link, controlli). */
export function isActivatableTarget(target: unknown): boolean {
  const tag = tagOf(target);
  if (!tag) return false;
  if (isTypingTarget(target)) return true;
  if (tag === "BUTTON" || tag === "A" || tag === "SUMMARY") return true;
  const role = (target as ElementLike).getAttribute?.("role");
  return role === "button" || role === "link" || role === "menuitem" || role === "tab";
}

export const INTERACT_KEYS: readonly string[] = ["e", "E", " ", "Enter"];

/**
 * Un keydown deve far interagire il giocatore? No se: è una ripetizione, ha modificatori, la UI
 * l'ha già gestito (preventDefault), è avvenuto prima che il mondo tornasse attivo (es. l'Invio
 * che ha chiuso il dialogo), oppure è Spazio/Invio su un pulsante o E in un campo di testo.
 */
export function shouldInteractOnKey(event: KeyEventLike, unlockedAt: number): boolean {
  if (!INTERACT_KEYS.includes(event.key)) return false;
  if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return false;
  if (event.defaultPrevented) return false;
  if (event.timeStamp <= unlockedAt) return false;
  if (event.key === "e" || event.key === "E") return !isTypingTarget(event.target);
  return !isActivatableTarget(event.target);
}
