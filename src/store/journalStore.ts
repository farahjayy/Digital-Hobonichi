import { create } from "zustand";
import { loadJournal, saveJournal } from "../lib/db";
import {
  createSeedJournal,
  newId,
  type DayEntry,
  type FinanceEntry,
  type Journal,
  type Cover,
  type Profile,
  type Settings,
} from "../lib/model";
import { monthKeyOfDay } from "../lib/finance";

const PERSIST_DEBOUNCE_MS = 1000;

export interface JournalState {
  journal: Journal | null;
  /** True once IndexedDB has been read on boot. */
  loaded: boolean;
  init: () => Promise<void>;
  /** Immutable day update; stamps the day's updatedAt. */
  updateDay: (dayKey: string, updater: (day: DayEntry) => DayEntry) => void;
  addHabit: (name: string) => void;
  renameHabit: (id: string, name: string) => void;
  setHabitArchived: (id: string, archived: boolean) => void;
  setTheme: (theme: Settings["theme"]) => void;
  /** Immutable partial update of the profile section; stamps updatedAt. */
  updateProfile: (patch: Partial<Omit<Profile, "updatedAt">>) => void;
  /** Immutable partial update of the cover section; stamps updatedAt. */
  updateCover: (patch: Partial<Omit<Cover, "updatedAt">>) => void;
  /** Add a finance entry to the given "YYYY-MM" month bucket. */
  addFinanceEntry: (monthKey: string, entry: Omit<FinanceEntry, "id">) => void;
  updateFinanceEntry: (
    monthKey: string,
    id: string,
    patch: Partial<Omit<FinanceEntry, "id">>,
  ) => void;
  deleteFinanceEntry: (monthKey: string, id: string) => void;
  /** Bulk-add finance entries, grouped into their respective month buckets. */
  importFinanceEntries: (entries: Omit<FinanceEntry, "id">[]) => void;
  /** Replace the whole journal (sync merge / import). Persists immediately. */
  replaceJournal: (journal: Journal) => void;
}

let persistTimer: ReturnType<typeof setTimeout> | null = null;
let pendingPersist = false;

function schedulePersist(getJournal: () => Journal | null): void {
  pendingPersist = true;
  if (persistTimer) clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    void flushPersist(getJournal);
  }, PERSIST_DEBOUNCE_MS);
}

async function flushPersist(getJournal: () => Journal | null): Promise<void> {
  if (!pendingPersist) return;
  const journal = getJournal();
  if (!journal) return;
  pendingPersist = false;
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  try {
    await saveJournal(journal);
  } catch (error) {
    console.error("Failed to persist journal", error);
  }
}

export const useJournalStore = create<JournalState>((set, get) => ({
  journal: null,
  loaded: false,

  init: async () => {
    if (get().loaded) return;
    let journal: Journal | null = null;
    try {
      journal = await loadJournal();
    } catch (error) {
      console.error("Failed to load journal from IndexedDB", error);
    }
    if (!journal) {
      journal = createSeedJournal();
      try {
        await saveJournal(journal);
      } catch (error) {
        console.error("Failed to seed journal", error);
      }
    }
    set({ journal, loaded: true });
  },

  updateDay: (dayKey, updater) => {
    const { journal } = get();
    if (!journal) return;
    const existing = journal.days[dayKey] ?? { updatedAt: "" };
    const updated: DayEntry = {
      ...updater(existing),
      updatedAt: new Date().toISOString(),
    };
    set({
      journal: {
        ...journal,
        days: { ...journal.days, [dayKey]: updated },
      },
    });
    schedulePersist(() => get().journal);
  },

  addHabit: (name) => {
    const { journal } = get();
    if (!journal || !name.trim()) return;
    const now = new Date().toISOString();
    set({
      journal: {
        ...journal,
        habits: [
          ...journal.habits,
          { id: newId(), name: name.trim(), archived: false, createdAt: now },
        ],
        habitsUpdatedAt: now,
      },
    });
    schedulePersist(() => get().journal);
  },

  renameHabit: (id, name) => {
    const { journal } = get();
    if (!journal || !name.trim()) return;
    const now = new Date().toISOString();
    set({
      journal: {
        ...journal,
        habits: journal.habits.map((h) =>
          h.id === id ? { ...h, name: name.trim() } : h,
        ),
        habitsUpdatedAt: now,
      },
    });
    schedulePersist(() => get().journal);
  },

  setHabitArchived: (id, archived) => {
    const { journal } = get();
    if (!journal) return;
    const now = new Date().toISOString();
    set({
      journal: {
        ...journal,
        habits: journal.habits.map((h) => (h.id === id ? { ...h, archived } : h)),
        habitsUpdatedAt: now,
      },
    });
    schedulePersist(() => get().journal);
  },

  setTheme: (theme) => {
    const { journal } = get();
    if (!journal) return;
    set({
      journal: {
        ...journal,
        settings: { theme, updatedAt: new Date().toISOString() },
      },
    });
    schedulePersist(() => get().journal);
  },

  updateProfile: (patch) => {
    const { journal } = get();
    if (!journal) return;
    set({
      journal: {
        ...journal,
        profile: { ...journal.profile, ...patch, updatedAt: new Date().toISOString() },
      },
    });
    schedulePersist(() => get().journal);
  },

  updateCover: (patch) => {
    const { journal } = get();
    if (!journal) return;
    set({
      journal: {
        ...journal,
        cover: { ...journal.cover, ...patch, updatedAt: new Date().toISOString() },
      },
    });
    schedulePersist(() => get().journal);
  },

  addFinanceEntry: (monthKey, entry) => {
    const { journal } = get();
    if (!journal) return;
    const now = new Date().toISOString();
    const month = journal.finance[monthKey] ?? { entries: [], updatedAt: now };
    set({
      journal: {
        ...journal,
        finance: {
          ...journal.finance,
          [monthKey]: {
            entries: [...month.entries, { ...entry, id: newId() }],
            updatedAt: now,
          },
        },
      },
    });
    schedulePersist(() => get().journal);
  },

  updateFinanceEntry: (monthKey, id, patch) => {
    const { journal } = get();
    const month = journal?.finance[monthKey];
    if (!journal || !month) return;
    const now = new Date().toISOString();
    set({
      journal: {
        ...journal,
        finance: {
          ...journal.finance,
          [monthKey]: {
            entries: month.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)),
            updatedAt: now,
          },
        },
      },
    });
    schedulePersist(() => get().journal);
  },

  deleteFinanceEntry: (monthKey, id) => {
    const { journal } = get();
    const month = journal?.finance[monthKey];
    if (!journal || !month) return;
    const now = new Date().toISOString();
    set({
      journal: {
        ...journal,
        finance: {
          ...journal.finance,
          [monthKey]: {
            entries: month.entries.filter((e) => e.id !== id),
            updatedAt: now,
          },
        },
      },
    });
    schedulePersist(() => get().journal);
  },

  importFinanceEntries: (entries) => {
    const { journal } = get();
    if (!journal || entries.length === 0) return;
    const now = new Date().toISOString();
    const finance = { ...journal.finance };
    for (const entry of entries) {
      const key = monthKeyOfDay(entry.date);
      const month = finance[key] ?? { entries: [], updatedAt: now };
      finance[key] = {
        entries: [...month.entries, { ...entry, id: newId() }],
        updatedAt: now,
      };
    }
    set({ journal: { ...journal, finance } });
    schedulePersist(() => get().journal);
  },

  replaceJournal: (journal) => {
    set({ journal, loaded: true });
    pendingPersist = true;
    void flushPersist(() => get().journal);
  },
}));

/** Persist any pending changes right away (e.g. when the tab is hidden). */
export function flushJournalPersist(): Promise<void> {
  return flushPersist(() => useJournalStore.getState().journal);
}

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      void flushJournalPersist();
    }
  });
  // Covers reloads/navigations where visibilitychange doesn't fire in time.
  window.addEventListener("pagehide", () => {
    void flushJournalPersist();
  });
}
