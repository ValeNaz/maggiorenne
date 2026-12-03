import { useEffect, useRef } from "react";
import { createGame } from "../game";

/** Contenitore del mondo Phaser. Crea il gioco una volta per mount (sicuro con StrictMode). */
export function GameCanvas() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const parent = ref.current;
    if (!parent) return;
    const handle = createGame(parent);
    return () => handle.destroy();
  }, []);

  return <div ref={ref} className="absolute inset-0 bg-paper-dark" />;
}
