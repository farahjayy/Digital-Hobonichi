import { useJournalStore } from "../store/journalStore";
import type { Habit } from "../lib/model";

export interface UseHabitsResult {
  habits: Habit[];
  activeHabits: Habit[];
  addHabit: (name: string) => void;
  renameHabit: (id: string, name: string) => void;
  setHabitArchived: (id: string, archived: boolean) => void;
}

export function useHabits(): UseHabitsResult {
  const habits = useJournalStore((s) => s.journal?.habits) ?? [];
  const addHabit = useJournalStore((s) => s.addHabit);
  const renameHabit = useJournalStore((s) => s.renameHabit);
  const setHabitArchived = useJournalStore((s) => s.setHabitArchived);

  return {
    habits,
    activeHabits: habits.filter((h) => !h.archived),
    addHabit,
    renameHabit,
    setHabitArchived,
  };
}
