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

  test("seed journal has the two starter habits and an empty finance ledger", () => {
    const journal = createSeedJournal();
    expect(journal.habits.map((h) => h.name)).toEqual([
      "Drinking cranberry juice",
      "Laundry",
    ]);
    expect(journal.habits.every((h) => !h.archived)).toBe(true);
    expect(journal.finance).toEqual({});
  });

  test("seed journal has an empty profile section", () => {
    const journal = createSeedJournal();
    expect(journal.profile.name).toBeUndefined();
    expect(journal.profile.updatedAt).toBeTruthy();
  });

  test("accepts a fully populated profile", () => {
    const journal = createSeedJournal();
    const full = {
      ...journal,
      profile: {
        name: "Farah",
        pronouns: "she/her",
        tagline: "cozy chaos",
        aboutMe: "Likes journaling.",
        likes: "Rain, cranberry juice",
        dislikes: "Loud chewing",
        updatedAt: new Date().toISOString(),
      },
    };
    expect(() => parseJournal(full)).not.toThrow();
  });

  test("seed journal has an empty cover section", () => {
    const journal = createSeedJournal();
    expect(journal.cover.title).toBeUndefined();
    expect(journal.cover.photoDataUrl).toBeUndefined();
    expect(journal.cover.updatedAt).toBeTruthy();
  });

  test("accepts a cover with a title and a data-url photo", () => {
    const journal = createSeedJournal();
    const full = {
      ...journal,
      cover: {
        title: "Moments & memories",
        photoDataUrl: "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
        updatedAt: new Date().toISOString(),
      },
    };
    expect(() => parseJournal(full)).not.toThrow();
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

  test("rejects schedule blocks with invalid times, in both plan and actual", () => {
    const journal = createSeedJournal();
    const badPlan = {
      ...journal,
      days: {
        "2026-07-15": {
          updatedAt: new Date().toISOString(),
          schedulePlan: [{ id: "1", label: "Gym", start: "25:00", end: "26:00" }],
        },
      },
    };
    const badActual = {
      ...journal,
      days: {
        "2026-07-15": {
          updatedAt: new Date().toISOString(),
          scheduleActual: [{ id: "1", label: "Gym", start: "9", end: "10:00" }],
        },
      },
    };
    expect(() => parseJournal(badPlan)).toThrow();
    expect(() => parseJournal(badActual)).toThrow();
  });

  test("accepts a fully populated day with plan and actual schedule/meals", () => {
    const journal = createSeedJournal();
    const day: DayEntry = {
      mood: "good",
      energy: "high",
      whatHappened: "A lovely day",
      gratefulFor: "Tea",
      meals: { breakfast: "Toast", lunch: "Soup", dinner: "Curry", snacks: "Fruit" },
      habits: { abc: true },
      todos: [{ id: "t1", text: "Buy milk", done: false }],
      schedulePlan: [{ id: "s1", label: "Gym", start: "07:00", end: "08:00" }],
      scheduleActual: [{ id: "s2", label: "Gym (ran late)", start: "07:15", end: "08:10" }],
      mealPlan: { breakfast: "Eggs", lunch: "Salad", dinner: "Pasta" },
      notesForToday: "Take it easy",
      updatedAt: new Date().toISOString(),
    };
    const ok = { ...journal, days: { "2026-07-15": day } };
    expect(() => parseJournal(ok)).not.toThrow();
  });

  test("no longer accepts sleep or watchNotes as meaningful fields (silently stripped)", () => {
    const journal = createSeedJournal();
    const withLegacyFields = {
      ...journal,
      days: {
        "2026-07-15": {
          updatedAt: new Date().toISOString(),
          sleep: { bedtime: "23:00" },
          watchNotes: "HRV up",
        },
      },
    };
    const parsed = parseJournal(withLegacyFields);
    const day = parsed.days["2026-07-15"] as unknown as Record<string, unknown>;
    expect(day.sleep).toBeUndefined();
    expect(day.watchNotes).toBeUndefined();
  });
});

describe("finance schema", () => {
  test("accepts a valid month bucket keyed YYYY-MM", () => {
    const journal = createSeedJournal();
    const withFinance = {
      ...journal,
      finance: {
        "2026-07": {
          entries: [
            { id: "f1", date: "2026-07-03", amount: 18.5, category: "Food", note: "Lunch" },
          ],
          updatedAt: new Date().toISOString(),
        },
      },
    };
    expect(() => parseJournal(withFinance)).not.toThrow();
  });

  test("rejects a malformed month key", () => {
    const journal = createSeedJournal();
    const bad = {
      ...journal,
      finance: {
        "July 2026": { entries: [], updatedAt: new Date().toISOString() },
      },
    };
    expect(() => parseJournal(bad)).toThrow();
  });

  test("rejects a non-positive amount", () => {
    const journal = createSeedJournal();
    const bad = {
      ...journal,
      finance: {
        "2026-07": {
          entries: [{ id: "f1", date: "2026-07-03", amount: 0, category: "Food" }],
          updatedAt: new Date().toISOString(),
        },
      },
    };
    expect(() => parseJournal(bad)).toThrow();
  });

  test("rejects an empty category", () => {
    const journal = createSeedJournal();
    const bad = {
      ...journal,
      finance: {
        "2026-07": {
          entries: [{ id: "f1", date: "2026-07-03", amount: 10, category: "" }],
          updatedAt: new Date().toISOString(),
        },
      },
    };
    expect(() => parseJournal(bad)).toThrow();
  });

  test("note is optional", () => {
    const journal = createSeedJournal();
    const ok = {
      ...journal,
      finance: {
        "2026-07": {
          entries: [{ id: "f1", date: "2026-07-03", amount: 10, category: "Food" }],
          updatedAt: new Date().toISOString(),
        },
      },
    };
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

  test("plan and actual schedule blocks both count as content", () => {
    expect(
      dayHasContent({
        ...stamp,
        schedulePlan: [{ id: "1", label: "Gym", start: "07:00", end: "08:00" }],
      }),
    ).toBe(true);
    expect(
      dayHasContent({
        ...stamp,
        scheduleActual: [{ id: "1", label: "Gym", start: "07:00", end: "08:00" }],
      }),
    ).toBe(true);
  });

  test("empty containers do not count", () => {
    expect(dayHasContent({ ...stamp, todos: [] })).toBe(false);
    expect(dayHasContent({ ...stamp, meals: {} })).toBe(false);
    expect(dayHasContent({ ...stamp, schedulePlan: [] })).toBe(false);
  });
});
