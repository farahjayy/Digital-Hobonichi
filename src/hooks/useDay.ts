import { useCallback } from "react";
import { useJournalStore } from "../store/journalStore";
import type { DayEntry } from "../lib/model";
import { todayKey, tomorrowKey } from "../lib/dates";

const EMPTY_DAY: DayEntry = { updatedAt: "" };

export interface UseDayResult {
  day: DayEntry;
  /** Immutable partial update of this day's record. */
  patchDay: (patch: Partial<DayEntry>) => void;
  updateDay: (updater: (day: DayEntry) => DayEntry) => void;
}

export function useDay(dayKey: string): UseDayResult {
  const day = useJournalStore((s) => s.journal?.days[dayKey]) ?? EMPTY_DAY;
  const storeUpdateDay = useJournalStore((s) => s.updateDay);

  const updateDay = useCallback(
    (updater: (day: DayEntry) => DayEntry) => storeUpdateDay(dayKey, updater),
    [dayKey, storeUpdateDay],
  );

  const patchDay = useCallback(
    (patch: Partial<DayEntry>) => storeUpdateDay(dayKey, (d) => ({ ...d, ...patch })),
    [dayKey, storeUpdateDay],
  );

  return { day, patchDay, updateDay };
}

export function useToday(): UseDayResult {
  return useDay(todayKey());
}

export function useTomorrow(): UseDayResult {
  return useDay(tomorrowKey());
}
