import type { Card } from "../engine";
import { ExternalIcon } from "./primitives/icons";

/** "2025-03-14" → "14/03/2025". */
export function formatVerifiedDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Testo di una scheda del Vademecum: paragrafi, fonte e data di verifica. */
export function CardBody({ card }: { card: Card }) {
  const paragraphs = card.body.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
  return (
    <div>
      <div className="space-y-3 text-base leading-relaxed">
        {paragraphs.map((p) => (
          <p key={p} className="whitespace-pre-line">
            {p}
          </p>
        ))}
      </div>
      <p className="rule-dashed mt-4 mb-3" aria-hidden="true" />
      <p className="typed text-sm">
        Fonte:{" "}
        <a
          href={card.source.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-bold text-teal underline underline-offset-2"
        >
          {card.source.name}
          <ExternalIcon />
          <span className="sr-only">(si apre in una nuova scheda)</span>
        </a>
      </p>
      <p className="typed mt-1 text-sm text-ink-soft">
        verificato il {formatVerifiedDate(card.verifiedOn)}
      </p>
    </div>
  );
}
