import { useMemo } from "react";
import { content } from "../../content";
import { type DocumentDef, own } from "../../engine";
import { useGameStore } from "../../store/gameStore";
import { ClipIcon } from "../primitives/icons";
import { Sheet } from "../primitives/Sheet";

function DocumentCard({ doc }: { doc: DocumentDef }) {
  const digital = doc.kind === "digital";
  return (
    <li
      className={`relative border-2 border-ink p-3 pl-4 shadow-hard-sm ${
        digital ? "bg-[#dcebe8]" : "bg-paper-light"
      }`}
    >
      <ClipIcon
        aria-hidden="true"
        className="absolute -top-3 left-3 size-7 rotate-[-12deg] text-ink-soft"
      />
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="text-3xl leading-none">
          {doc.icon}
        </span>
        <div className="min-w-0">
          <p className="typed text-base leading-tight font-bold">{doc.name}</p>
          <p className="mt-1 text-sm leading-snug text-ink-soft">{doc.description}</p>
        </div>
      </div>
    </li>
  );
}

function Group({ title, docs, tone }: { title: string; docs: DocumentDef[]; tone: string }) {
  if (docs.length === 0) return null;
  return (
    <section className="mb-6">
      <h3 className={`label-typed mb-3 flex items-center gap-2 ${tone}`}>
        {title}
        <span className="typed rounded-full bg-ink px-2 text-paper-light">{docs.length}</span>
      </h3>
      <ul className="flex flex-col gap-4 pt-1">
        {docs.map((d) => (
          <DocumentCard key={d.id} doc={d} />
        ))}
      </ul>
    </section>
  );
}

export function FolderPanel() {
  const setPanel = useGameStore((s) => s.setPanel);
  const documents = useGameStore((s) => s.documents);

  const { physical, digital } = useMemo(() => {
    const defs = documents.flatMap((id) => {
      const d = own(content.documents, id);
      return d ? [d] : [];
    });
    return {
      physical: defs.filter((d) => d.kind === "physical"),
      digital: defs.filter((d) => d.kind === "digital"),
    };
  }, [documents]);

  return (
    <Sheet title="Cartellina" kicker="Mod. 02 · I tuoi documenti" onClose={() => setPanel(null)}>
      {physical.length + digital.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-lg font-bold">La cartellina è vuota.</p>
          <p className="mt-1 text-ink-soft">I documenti che ottieni finiscono qui.</p>
        </div>
      ) : (
        <>
          <Group title="Documenti fisici" docs={physical} tone="" />
          <Group title="Documenti digitali" docs={digital} tone="!text-teal" />
        </>
      )}
    </Sheet>
  );
}
