import { describe, expect, test } from "vitest";
import {
  currentStreak,
  doneInLastNDays,
  topWeekdays,
  weekdayFrequency,
} from "../src/lib/habitStats";
import type { DayEntry } from "../src/lib/model";

const H = "habit-1";

function daysFrom(done: string[], notDone: string[] = []): Record<string, DayEntry> {
  const days: Record<string, DayEntry> = {};
  for (const key of done) {
    days[key] = { habits: { [H]: true }, updatedAt: "" };
  }
  for (const key of notDone) {
    days[key] = { habits: { [H]: false }, updatedAt: "" };
  }
  return days;
}

describe("currentStreak", () => {
  test("counts consecutive done days ending today", () => {
    const days = daysFrom(["2026-07-13", "2026-07-14", "2026-07-15"]);
    expect(currentStreak(days, H, "2026-07-15")).toBe(3);
  });

  test("an unchecked today falls back to a streak ending yesterday", () => {
    const days = daysFrom(["2026-07-13", "2026-07-14"]);
    expect(currentStreak(days, H, "2026-07-15")).toBe(2);
  });

  test("a gap two days ago breaks the streak", () => {
    const days = daysFrom(["2026-07-11", "2026-07-12", "2026-07-15"]);
    expect(currentStreak(days, H, "2026-07-15")).toBe(1);
  });

  test("zero when never done", () => {
    expect(currentStreak({}, H, "2026-07-15")).toBe(0);
  });

  test("explicit false does not extend the streak", () => {
    const days = daysFrom(["2026-07-15"], ["2026-07-14"]);
    expect(currentStreak(days, H, "2026-07-15")).toBe(1);
  });
});

describe("doneInLastNDays", () => {
  test("counts only days inside the window", () => {
    const days = daysFrom(["2026-06-14", "2026-06-16", "2026-07-15"]);
    // window = 2026-06-16 .. 2026-07-15
    expect(doneInLastNDays(days, H, 30, "2026-07-15")).toBe(2);
  });

  test("zero for empty history", () => {
    expect(doneInLastNDays({}, H, 30, "2026-07-15")).toBe(0);
  });
});

describe("weekday frequency", () => {
  test("buckets done days by Monday-start weekday", () => {
    // 2026-07-13 is a Monday, 2026-07-19 a Sunday.
    const days = daysFrom(["2026-07-13", "2026-07-06", "2026-07-19"]);
    const freq = weekdayFrequency(days, H);
    expect(freq[0]).toBe(2); // two Mondays
    expect(freq[6]).toBe(1); // one Sunday
    expect(freq.reduce((a, b) => a + b, 0)).toBe(3);
  });

  test("topWeekdays returns all tied maxima and empty for no data", () => {
    expect(topWeekdays([2, 0, 2, 0, 0, 0, 0])).toEqual([0, 2]);
    expect(topWeekdays([0, 0, 0, 0, 0, 0, 0])).toEqual([]);
  });
});
