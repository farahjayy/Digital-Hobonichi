import { useJournalStore } from "../store/journalStore";
import type { Journal } from "../lib/model";

/** The loaded journal. Only call from screens rendered after boot completes. */
export function useJournal(): Journal {
  const journal = useJournalStore((s) => s.journal);
  if (!journal) {
    throw new Error("useJournal called before the journal finished loading");
  }
  return journal;
}

export function useJournalLoaded(): boolean {
  return useJournalStore((s) => s.loaded);
}
