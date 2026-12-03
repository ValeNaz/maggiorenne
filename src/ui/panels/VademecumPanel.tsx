import { useEffect, useMemo, useState } from "react";
import { content } from "../../content";
import type { Card } from "../../engine";
import { useGameStore } from "../../store/gameStore";
import { CardBody } from "../CardBody";
import { Sheet } from "../primitives/Sheet";
import { Stamp } from "../primitives/Stamp";
import { useSeenCards } from "../seenCards";

export function VademecumPanel() {
  const setPanel = useGameStore((s) => s.setPanel);
  const unlocked = useGameStore((s) => s.unlockedCards);
  const markSeen = useSeenCards((s) => s.markSeen);
  // Istantanea delle schede già viste all'apertura: serve a marcare le nuove con il timbro.
  const [seenAtOpen] = useState(() => useSeenCards.getState().seen);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    markSeen(unlocked);
  }, [unlocked, markSeen]);

  const all = useMemo(() => Object.values(content.cards), []);
  const groups = useMemo(() => {
    const byArea = new Map<string, Card[]>();
    for (const card of all) {
      const list = byArea.get(card.area) ?? [];
      list.push(card);
      byArea.set(card.area, list);
    }
    return [...byArea.entries()];
  }, [all]);

  const open = openId ? all.find((c) => c.id === openId) : undefined;

  return (
    <Sheet
      title={open ? open.title : "Vademecum"}
      kicker={open ? `Scheda · ${open.area}` : `${unlocked.length} di ${all.length} schede`}
      onClose={() => setPanel(null)}
      onBack={open ? () => setOpenId(null) : undefined}
    >
      {open ? (
        <CardBody card={open} />
      ) : (
        <div className="flex flex-col gap-6">
          {groups.map(([area, cards]) => (
            <section key={area}>
              <h3 className="label-typed mb-2">{area}</h3>
              <ul className="flex flex-col gap-2">
                {cards.map((card) => {
                  const isOpen = unlocked.includes(card.id);
                  if (!isOpen) {
                    return (
                      <li
                        key={card.id}
                        className="flex min-h-12 items-center border-2 border-dashed border-ink/50 px-3 text-ink-soft"
                      >
                        <span aria-hidden="true" className="typed tracking-[0.3em]">
                          ???
                        </span>
                        <span className="sr-only">Scheda ancora da scoprire</span>
                      </li>
                    );
                  }
                  return (
                    <li key={card.id}>
                      <button
                        type="button"
                        onClick={() => setOpenId(card.id)}
                        className="flex min-h-12 w-full items-center justify-between gap-3 border-2 border-ink bg-paper-light px-3 py-2 text-left font-bold shadow-hard-sm"
                      >
                        <span>{card.title}</span>
                        {!seenAtOpen.includes(card.id) && (
                          <Stamp rotate={5} animate>
                            nuovo
                          </Stamp>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          {all.length === 0 && <p className="text-ink-soft">Nessuna scheda disponibile.</p>}
        </div>
      )}
    </Sheet>
  );
}
