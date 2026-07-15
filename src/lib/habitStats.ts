import type { DayEntry } from "./model";
import { lastNDayKeys, mondayIndex, shiftDayKey } from "./dates";

type Days = Record<string, DayEntry>;

function isDone(days: Days, habitId: string, dayKey: string): boolean {
  return days[dayKey]?.habits?.[habitId] === true;
}

/**
 * Consecutive done-days ending today. A miss today doesn't break the streak
 * yet — if today is unchecked, the count ends at yesterday instead.
 */
export function currentStreak(days: Days, habitId: string, todayKey: string): number {
  let cursor = isDone(days, habitId, todayKey) ? todayKey : shiftDayKey(todayKey, -1);
  let streak = 0;
  while (isDone(days, habitId, cursor)) {
    streak += 1;
    cursor = shiftDayKey(cursor, -1);
  }
  return streak;
}

/** How many of the last `n` days (ending at endKey inclusive) were done. */
export function doneInLastNDays(
  days: Days,
  habitId: string,
  n: number,
  endKey: string,
): number {
  return lastNDayKeys(n, endKey).filter((key) => isDone(days, habitId, key)).length;
}

/** Done-count per weekday, index 0 = Monday … 6 = Sunday, across all history. */
export function weekdayFrequency(days: Days, habitId: string): number[] {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const [key, entry] of Object.entries(days)) {
    if (entry.habits?.[habitId] === true) {
      counts[mondayIndex(key)] += 1;
    }
  }
  return counts;
}

/** Indices (0=Mon…6=Sun) of the most frequent weekday(s); empty when never done. */
export function topWeekdays(counts: number[]): number[] {
  const max = Math.max(...counts);
  if (max <= 0) return [];
  return counts.flatMap((c, i) => (c === max ? [i] : []));
}
