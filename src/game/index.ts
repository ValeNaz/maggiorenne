/**
 * CONTRATTO — punto d'ingresso del mondo Phaser, usato dalla UI React (GameCanvas).
 * STUB: verrà sostituito dall'implementazione reale mantenendo la stessa firma.
 */
export interface GameHandle {
  destroy(): void;
}

export function createGame(parent: HTMLElement): GameHandle {
  parent.textContent = "";
  return { destroy() {} };
}
