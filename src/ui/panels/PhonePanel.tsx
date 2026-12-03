import { useMemo, useState } from "react";
import { content } from "../../content";
import { own, visiblePhoneApps, weekdayName } from "../../engine";
import { useGameStore } from "../../store/gameStore";
import { Sheet } from "../primitives/Sheet";

type Tab = "messages" | "apps";

function MessagesTab() {
  const messages = useGameStore((s) => s.messages);
  const markMessageRead = useGameStore((s) => s.markMessageRead);
  const [openId, setOpenId] = useState<string | null>(null);

  const list = useMemo(() => [...messages].reverse(), [messages]);
  const open = openId ? own(content.messages, openId) : undefined;
  const openMeta = openId ? messages.find((m) => m.id === openId) : undefined;

  if (open && openMeta) {
    return (
      <div className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => setOpenId(null)}
          className="min-h-11 self-start text-sm font-bold text-teal underline underline-offset-4"
        >
          ← Tutti i messaggi
        </button>
        <article className="rounded-[1.25rem] rounded-tl-sm border-2 border-ink bg-white p-4 shadow-hard-sm">
          <p className="label-typed">
            {open.from} · {weekdayName(openMeta.day)}, giorno {openMeta.day}
          </p>
          <p className="mt-2 text-lg leading-snug whitespace-pre-line">{open.text}</p>
        </article>
      </div>
    );
  }

  if (list.length === 0) {
    return <p className="py-8 text-center text-ink-soft">Nessun messaggio, per ora.</p>;
  }

  return (
    <ul className="flex flex-col gap-2">
      {list.map((m) => {
        const def = own(content.messages, m.id);
        if (!def) return null;
        return (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => {
                setOpenId(m.id);
                if (!m.read) markMessageRead(m.id);
              }}
              className="flex min-h-14 w-full items-start gap-3 rounded-[3px] border-2 border-ink bg-white p-3 text-left shadow-hard-sm"
            >
              <span
                role="img"
                aria-label={m.read ? "Letto" : "Non letto"}
                className={`mt-1.5 size-3 shrink-0 rounded-full border-2 border-ink ${m.read ? "bg-transparent" : "bg-terracotta"}`}
              />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={`truncate ${m.read ? "font-semibold" : "font-extrabold"}`}>
                    {def.from}
                  </span>
                  <span className="typed shrink-0 text-xs text-ink-soft">Giorno {m.day}</span>
                </span>
                <span className="line-clamp-2 text-sm text-ink-soft">{def.text}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function AppsTab() {
  const documents = useGameStore((s) => s.documents);
  const flags = useGameStore((s) => s.flags);
  const missions = useGameStore((s) => s.missions);
  const money = useGameStore((s) => s.money);
  const openPhoneApp = useGameStore((s) => s.openPhoneApp);
  const dialogue = useGameStore((s) => s.dialogue);

  const apps = useMemo(
    () =>
      visiblePhoneApps({ ...useGameStore.getState(), documents, flags, missions, money }, content),
    [documents, flags, missions, money],
  );

  if (apps.length === 0) return <p className="py-8 text-center text-ink-soft">Nessuna app.</p>;
  return (
    <ul className="grid grid-cols-3 gap-x-2 gap-y-4">
      {apps.map((app) => (
        <li key={app.id}>
          <button
            type="button"
            disabled={dialogue !== null}
            onClick={() => openPhoneApp(app.id)}
            className="flex w-full flex-col items-center gap-1.5 rounded-[3px] p-1 disabled:opacity-50"
          >
            <span
              aria-hidden="true"
              className="flex size-16 items-center justify-center rounded-[1.1rem] border-2 border-ink bg-paper text-3xl shadow-hard-sm"
            >
              {app.icon}
            </span>
            <span className="text-center text-sm leading-tight font-bold">{app.name}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function PhonePanel() {
  const setPanel = useGameStore((s) => s.setPanel);
  const unread = useGameStore((s) => s.messages.filter((m) => !m.read).length);
  const [tab, setTab] = useState<Tab>("messages");

  const tabs: { id: Tab; label: string }[] = [
    { id: "messages", label: unread > 0 ? `Messaggi (${unread})` : "Messaggi" },
    { id: "apps", label: "App" },
  ];

  return (
    <Sheet
      title="Telefono"
      kicker="Rete: Borgo Timbro"
      variant="phone"
      onClose={() => setPanel(null)}
    >
      <div
        role="tablist"
        aria-label="Sezioni del telefono"
        className="mb-4 flex border-2 border-ink"
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`phone-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="phone-tabpanel"
            onClick={() => setTab(t.id)}
            className={`min-h-11 flex-1 px-3 font-bold ${
              tab === t.id ? "bg-ink text-paper-light" : "bg-paper-light"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id="phone-tabpanel" aria-labelledby={`phone-tab-${tab}`}>
        {tab === "messages" ? <MessagesTab /> : <AppsTab />}
      </div>
    </Sheet>
  );
}
