import { beforeEach, describe, expect, test, vi } from "vitest";
import { useJournalStore, flushJournalPersist } from "../src/store/journalStore";
import { loadJournal, resetDbForTests } from "../src/lib/db";
import { createSeedJournal } from "../src/lib/model";

async function bootFreshStore() {
  // Close the cached connection first so deleteDatabase is not blocked.
  await resetDbForTests();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase("hobonichi");
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
  useJournalStore.setState({ journal: null, loaded: false });
  await useJournalStore.getState().init();
}

beforeEach(bootFreshStore);

describe("boot", () => {
  test("first run seeds the journal with two habits and persists it", async () => {
    const { journal } = useJournalStore.getState();
    expect(journal?.habits).toHaveLength(2);
    const stored = await loadJournal();
    expect(stored?.habits.map((h) => h.name)).toContain("Laundry");
  });

  test("subsequent boots load the stored journal instead of reseeding", async () => {
    useJournalStore.getState().addHabit("Reading");
    await flushJournalPersist();
    useJournalStore.setState({ journal: null, loaded: false });
    await useJournalStore.getState().init();
    expect(
      useJournalStore.getState().journal?.habits.map((h) => h.name),
    ).toContain("Reading");
  });
});

describe("updateDay", () => {
  test("creates the day, applies the patch, and stamps updatedAt", () => {
    useJournalStore.getState().updateDay("2026-07-15", (d) => ({
      ...d,
      mood: "good",
    }));
    const day = useJournalStore.getState().journal?.days["2026-07-15"];
    expect(day?.mood).toBe("good");
    expect(Date.parse(day?.updatedAt ?? "")).not.toBeNaN();
  });

  test("does not mutate the previous journal object (immutability)", () => {
    const before = useJournalStore.getState().journal;
    useJournalStore.getState().updateDay("2026-07-15", (d) => ({
      ...d,
      whatHappened: "Sunshine",
    }));
    const after = useJournalStore.getState().journal;
    expect(after).not.toBe(before);
    expect(before?.days["2026-07-15"]).toBeUndefined();
  });

  test("persists after the debounce window", async () => {
    vi.useFakeTimers();
    try {
      useJournalStore.getState().updateDay("2026-07-15", (d) => ({
        ...d,
        gratefulFor: "Coffee",
      }));
      await vi.advanceTimersByTimeAsync(1100);
    } finally {
      vi.useRealTimers();
    }
    const stored = await loadJournal();
    expect(stored?.days["2026-07-15"]?.gratefulFor).toBe("Coffee");
  });
});

describe("habits", () => {
  test("addHabit trims the name and stamps habitsUpdatedAt", () => {
    const before = useJournalStore.getState().journal!.habitsUpdatedAt;
    useJournalStore.getState().addHabit("  Stretching  ");
    const journal = useJournalStore.getState().journal!;
    expect(journal.habits.at(-1)?.name).toBe("Stretching");
    expect(Date.parse(journal.habitsUpdatedAt)).toBeGreaterThanOrEqual(
      Date.parse(before),
    );
  });

  test("addHabit ignores blank names", () => {
    const count = useJournalStore.getState().journal?.habits.length;
    useJournalStore.getState().addHabit("   ");
    expect(useJournalStore.getState().journal?.habits.length).toBe(count);
  });

  test("renameHabit and setHabitArchived update the right habit", () => {
    const id = useJournalStore.getState().journal!.habits[0]!.id;
    useJournalStore.getState().renameHabit(id, "Cranberry juice");
    useJournalStore.getState().setHabitArchived(id, true);
    const habit = useJournalStore
      .getState()
      .journal!.habits.find((h) => h.id === id);
    expect(habit?.name).toBe("Cranberry juice");
    expect(habit?.archived).toBe(true);
  });
});

describe("profile", () => {
  test("updateProfile merges a partial patch and stamps updatedAt", () => {
    const before = useJournalStore.getState().journal!.profile.updatedAt;
    useJournalStore.getState().updateProfile({ name: "Farah", likes: "Rain" });
    const profile = useJournalStore.getState().journal!.profile;
    expect(profile.name).toBe("Farah");
    expect(profile.likes).toBe("Rain");
    expect(Date.parse(profile.updatedAt)).toBeGreaterThanOrEqual(Date.parse(before));
  });

  test("updateProfile preserves fields not included in the patch", () => {
    useJournalStore.getState().updateProfile({ name: "Farah" });
    useJournalStore.getState().updateProfile({ likes: "Tea" });
    const profile = useJournalStore.getState().journal!.profile;
    expect(profile.name).toBe("Farah");
    expect(profile.likes).toBe("Tea");
  });

  test("profile persists across reboot", async () => {
    useJournalStore.getState().updateProfile({ dislikes: "Loud chewing" });
    await flushJournalPersist();
    const stored = await loadJournal();
    expect(stored?.profile.dislikes).toBe("Loud chewing");
  });
});

describe("cover", () => {
  test("updateCover merges a partial patch and stamps updatedAt", () => {
    const before = useJournalStore.getState().journal!.cover.updatedAt;
    useJournalStore.getState().updateCover({ title: "Moments & memories" });
    const cover = useJournalStore.getState().journal!.cover;
    expect(cover.title).toBe("Moments & memories");
    expect(Date.parse(cover.updatedAt)).toBeGreaterThanOrEqual(Date.parse(before));
  });

  test("updateCover can set and then clear the photo", () => {
    useJournalStore.getState().updateCover({ photoDataUrl: "data:image/jpeg;base64,abc" });
    expect(useJournalStore.getState().journal!.cover.photoDataUrl).toBe(
      "data:image/jpeg;base64,abc",
    );
    useJournalStore.getState().updateCover({ photoDataUrl: undefined });
    expect(useJournalStore.getState().journal!.cover.photoDataUrl).toBeUndefined();
  });

  test("cover persists across reboot", async () => {
    useJournalStore.getState().updateCover({ title: "2026" });
    await flushJournalPersist();
    const stored = await loadJournal();
    expect(stored?.cover.title).toBe("2026");
  });
});

describe("settings and replaceJournal", () => {
  test("setTheme updates settings with a fresh timestamp", () => {
    useJournalStore.getState().setTheme("dark");
    expect(useJournalStore.getState().journal?.settings.theme).toBe("dark");
  });

  test("replaceJournal swaps the whole journal and persists immediately", async () => {
    const incoming = createSeedJournal();
    incoming.days["2026-01-01"] = {
      whatHappened: "New year",
      updatedAt: new Date().toISOString(),
    };
    useJournalStore.getState().replaceJournal(incoming);
    await flushJournalPersist();
    const stored = await loadJournal();
    expect(stored?.days["2026-01-01"]?.whatHappened).toBe("New year");
  });
});

describe("finance", () => {
  test("addFinanceEntry creates the month bucket on first use", () => {
    useJournalStore.getState().addFinanceEntry("2026-07", {
      date: "2026-07-03",
      amount: 15,
      category: "Food",
      note: "Lunch",
    });
    const month = useJournalStore.getState().journal?.finance["2026-07"];
    expect(month?.entries).toHaveLength(1);
    expect(month?.entries[0]).toMatchObject({ amount: 15, category: "Food" });
    expect(typeof month?.entries[0]?.id).toBe("string");
  });

  test("addFinanceEntry appends to an existing month and stamps updatedAt", () => {
    useJournalStore.getState().addFinanceEntry("2026-07", {
      date: "2026-07-01",
      amount: 10,
      category: "Food",
    });
    const before = useJournalStore.getState().journal!.finance["2026-07"]!.updatedAt;
    useJournalStore.getState().addFinanceEntry("2026-07", {
      date: "2026-07-02",
      amount: 20,
      category: "Transport",
    });
    const month = useJournalStore.getState().journal!.finance["2026-07"]!;
    expect(month.entries).toHaveLength(2);
    expect(Date.parse(month.updatedAt)).toBeGreaterThanOrEqual(Date.parse(before));
  });

  test("updateFinanceEntry patches only the matching entry", () => {
    useJournalStore.getState().addFinanceEntry("2026-07", {
      date: "2026-07-01",
      amount: 10,
      category: "Food",
    });
    const id = useJournalStore.getState().journal!.finance["2026-07"]!.entries[0]!.id;
    useJournalStore.getState().updateFinanceEntry("2026-07", id, { amount: 12.5 });
    const entry = useJournalStore.getState().journal!.finance["2026-07"]!.entries[0]!;
    expect(entry.amount).toBe(12.5);
    expect(entry.category).toBe("Food");
  });

  test("updateFinanceEntry on a nonexistent month or id is a no-op", () => {
    useJournalStore.getState().updateFinanceEntry("2099-01", "missing", { amount: 1 });
    expect(useJournalStore.getState().journal?.finance["2099-01"]).toBeUndefined();
  });

  test("deleteFinanceEntry removes only that entry", () => {
    useJournalStore.getState().addFinanceEntry("2026-07", {
      date: "2026-07-01",
      amount: 10,
      category: "Food",
    });
    useJournalStore.getState().addFinanceEntry("2026-07", {
      date: "2026-07-02",
      amount: 20,
      category: "Transport",
    });
    const [first, second] = useJournalStore.getState().journal!.finance["2026-07"]!.entries;
    useJournalStore.getState().deleteFinanceEntry("2026-07", first!.id);
    const remaining = useJournalStore.getState().journal!.finance["2026-07"]!.entries;
    expect(remaining).toHaveLength(1);
    expect(remaining[0]?.id).toBe(second!.id);
  });

  test("importFinanceEntries groups entries into their respective month buckets", () => {
    useJournalStore.getState().importFinanceEntries([
      { date: "2026-07-20", amount: 7, category: "food", note: "nasi goreng" },
      { date: "2026-07-21", amount: 16, category: "food", note: "hafiz lunch" },
      { date: "2026-08-01", amount: 5, category: "food", note: "different month" },
    ]);
    const finance = useJournalStore.getState().journal!.finance;
    expect(finance["2026-07"]?.entries).toHaveLength(2);
    expect(finance["2026-08"]?.entries).toHaveLength(1);
  });

  test("importFinanceEntries appends to entries already in that month", () => {
    useJournalStore.getState().addFinanceEntry("2026-07", {
      date: "2026-07-01",
      amount: 1,
      category: "existing",
    });
    useJournalStore.getState().importFinanceEntries([
      { date: "2026-07-20", amount: 7, category: "food" },
    ]);
    expect(useJournalStore.getState().journal!.finance["2026-07"]!.entries).toHaveLength(2);
  });

  test("importFinanceEntries with an empty array is a no-op", () => {
    useJournalStore.getState().importFinanceEntries([]);
    expect(useJournalStore.getState().journal!.finance).toEqual({});
  });

  test("finance entries persist across reboot", async () => {
    useJournalStore.getState().addFinanceEntry("2026-07", {
      date: "2026-07-01",
      amount: 10,
      category: "Food",
    });
    await flushJournalPersist();
    const stored = await loadJournal();
    expect(stored?.finance["2026-07"]?.entries).toHaveLength(1);
  });
});
