import { describe, expect, test } from "vitest";
import {
  createSeedJournal,
  dayHasContent,
  parseJournal,
  type DayEntry,
} from "../src/lib/model";

describe("journal schema", () => {
  test("seed journal validates", () => {
    expect(() => parseJournal(createSeedJournal())).not.toThrow();
  });

  test("seed journal has the two starter habits", () => {
    const journal = createSeedJournal();
    expect(journal.habits.map((h) => h.name)).toEqual([
      "Drinking cranberry juice",
      "Laundry",
    ]);
    expect(journal.habits.every((h) => !h.archived)).toBe(true);
  });

  test("rejects a journal with the wrong version (migration guard)", () => {
    const journal = { ...createSeedJournal(), version: 2 };
    expect(() => parseJournal(journal)).toThrow();
  });

  test("rejects malformed day keys", () => {
    const journal = createSeedJournal();
    const bad = {
      ...journal,
      days: { "July 15": { updatedAt: new Date().toISOString() } },
    };
    expect(() => parseJournal(bad)).toThrow();
  });

  test("rejects schedule blocks with invalid times", () => {
    const journal = createSeedJournal();
    const bad = {
      ...journal,
      days: {
        "2026-07-15": {
          updatedAt: new Date().toISOString(),
          schedule: [{ id: "1", label: "Gym", start: "25:00", end: "26:00" }],
        },
      },
    };
    expect(() => parseJournal(bad)).toThrow();
  });

  test("accepts a fully populated day", () => {
    const journal = createSeedJournal();
    const day: DayEntry = {
      mood: "good",
      energy: "high",
      whatHappened: "A lovely day",
      gratefulFor: "Tea",
      meals: { breakfast: "Toast", lunch: "Soup", dinner: "Curry", snacks: "Fruit" },
      habits: { abc: true },
      sleep: { bedtime: "23:00", wakeTime: "07:00", morningFeeling: "Rested" },
      watchNotes: "HRV up",
      todos: [{ id: "t1", text: "Buy milk", done: false }],
      schedule: [{ id: "s1", label: "Gym", start: "07:00", end: "08:00" }],
      mealPlan: { breakfast: "Eggs", lunch: "Salad", dinner: "Pasta" },
      notesForToday: "Take it easy",
      updatedAt: new Date().toISOString(),
    };
    const ok = { ...journal, days: { "2026-07-15": day } };
    expect(() => parseJournal(ok)).not.toThrow();
  });
});

describe("dayHasContent", () => {
  const stamp = { updatedAt: new Date().toISOString() };

  test("undefined and updatedAt-only entries have no content", () => {
    expect(dayHasContent(undefined)).toBe(false);
    expect(dayHasContent(stamp)).toBe(false);
  });

  test("whitespace-only strings do not count", () => {
    expect(dayHasContent({ ...stamp, whatHappened: "   " })).toBe(false);
  });

  test("mood, todos, or nested meal text count as content", () => {
    expect(dayHasContent({ ...stamp, mood: "okay" })).toBe(true);
    expect(
      dayHasContent({ ...stamp, todos: [{ id: "1", text: "x", done: false }] }),
    ).toBe(true);
    expect(dayHasContent({ ...stamp, meals: { lunch: "Soup" } })).toBe(true);
  });

  test("empty containers do not count", () => {
    expect(dayHasContent({ ...stamp, todos: [] })).toBe(false);
    expect(dayHasContent({ ...stamp, meals: {} })).toBe(false);
  });
});
