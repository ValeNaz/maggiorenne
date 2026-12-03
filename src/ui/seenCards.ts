import { create } from "zustand";

/** Schede del Vademecum già viste in questa sessione (stato solo-UI, non salvato). */
interface SeenCardsStore {
  seen: string[];
  seed(ids: string[]): void;
  markSeen(ids: string[]): void;
}

export const useSeenCards = create<SeenCardsStore>()((set) => ({
  seen: [],
  seed: (ids) => set({ seen: ids }),
  markSeen: (ids) =>
    set((s) => {
      const missing = ids.filter((id) => !s.seen.includes(id));
      return missing.length === 0 ? s : { seen: [...s.seen, ...missing] };
    }),
}));
