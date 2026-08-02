import { describe, expect, test } from "vitest";
import { mergeJournals } from "../src/lib/sync/merge";
import { createSeedJournal, type DayEntry, type Journal } from "../src/lib/model";

const T1 = "2026-07-10T10:00:00.000Z";
const T2 = "2026-07-11T10:00:00.000Z";
const T3 = "2026-07-12T10:00:00.000Z";

function baseJournal(): Journal {
  const journal = createSeedJournal(T1);
  journal.habits = [
    { id: "h1", name: "Cranberry juice", archived: false, createdAt: T1 },
  ];
  return journal;
}

function day(patch: Partial<DayEntry>, updatedAt: string): DayEntry {
  return { ...patch, updatedAt };
}

describe("mergeJournals — days", () => {
  test("identical journals: nothing changed on either side", () => {
    const a = baseJournal();
    a.days["2026-07-10"] = day({ mood: "good" }, T1);
    const b = structuredClone(a);
    const result = mergeJournals(a, b);
    expect(result.changedVsLocal).toBe(false);
    expect(result.changedVsRemote).toBe(false);
    expect(result.merged.days["2026-07-10"]?.mood).toBe("good");
  });

  test("local-newer day wins and flags a push", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.days["2026-07-10"] = day({ whatHappened: "Local version" }, T2);
    remote.days["2026-07-10"] = day({ whatHappened: "Remote version" }, T1);
    const result = mergeJournals(local, remote);
    expect(result.merged.days["2026-07-10"]?.whatHappened).toBe("Local version");
    expect(result.changedVsRemote).toBe(true);
    expect(result.changedVsLocal).toBe(false);
  });

  test("remote-newer day wins and flags a local save", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.days["2026-07-10"] = day({ whatHappened: "Local version" }, T1);
    remote.days["2026-07-10"] = day({ whatHappened: "Remote version" }, T2);
    const result = mergeJournals(local, remote);
    expect(result.merged.days["2026-07-10"]?.whatHappened).toBe("Remote version");
    expect(result.changedVsLocal).toBe(true);
    expect(result.changedVsRemote).toBe(false);
  });

  test("mixed days: each day resolves independently (never whole-file)", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.days["2026-07-10"] = day({ mood: "great" }, T3); // local newer
    remote.days["2026-07-10"] = day({ mood: "rough" }, T1);
    local.days["2026-07-11"] = day({ gratefulFor: "old" }, T1); // remote newer
    remote.days["2026-07-11"] = day({ gratefulFor: "new" }, T3);
    const result = mergeJournals(local, remote);
    expect(result.merged.days["2026-07-10"]?.mood).toBe("great");
    expect(result.merged.days["2026-07-11"]?.gratefulFor).toBe("new");
    expect(result.changedVsLocal).toBe(true);
    expect(result.changedVsRemote).toBe(true);
  });

  test("days missing on one side are kept from the other (both directions)", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.days["2026-07-01"] = day({ mood: "okay" }, T1);
    remote.days["2026-07-02"] = day({ mood: "amazing" }, T1);
    const result = mergeJournals(local, remote);
    expect(Object.keys(result.merged.days).sort()).toEqual([
      "2026-07-01",
      "2026-07-02",
    ]);
    expect(result.changedVsLocal).toBe(true);
    expect(result.changedVsRemote).toBe(true);
  });

  test("equal timestamps with equal content change nothing; local wins content ties", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.days["2026-07-10"] = day({ mood: "good" }, T2);
    remote.days["2026-07-10"] = day({ mood: "good" }, T2);
    let result = mergeJournals(local, remote);
    expect(result.changedVsLocal).toBe(false);
    expect(result.changedVsRemote).toBe(false);

    // Same stamp, different content (clock-skew edge): local is preferred.
    remote.days["2026-07-10"] = day({ mood: "rough" }, T2);
    result = mergeJournals(local, remote);
    expect(result.merged.days["2026-07-10"]?.mood).toBe("good");
    expect(result.changedVsRemote).toBe(true);
  });

  test("a newer day with fewer fields still wins whole (section-level, not field-level)", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.days["2026-07-10"] = day({ mood: "good", whatHappened: "Lots" }, T1);
    remote.days["2026-07-10"] = day({ mood: "okay" }, T2);
    const result = mergeJournals(local, remote);
    expect(result.merged.days["2026-07-10"]).toEqual(day({ mood: "okay" }, T2));
  });

  test("does not mutate its inputs", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.days["2026-07-10"] = day({ mood: "good" }, T1);
    remote.days["2026-07-11"] = day({ mood: "great" }, T2);
    const localSnapshot = structuredClone(local);
    const remoteSnapshot = structuredClone(remote);
    mergeJournals(local, remote);
    expect(local).toEqual(localSnapshot);
    expect(remote).toEqual(remoteSnapshot);
  });
});

describe("mergeJournals — settings & habits", () => {
  test("newer settings win", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.settings = { theme: "dark", updatedAt: T3 };
    remote.settings = { theme: "light", updatedAt: T2 };
    const result = mergeJournals(local, remote);
    expect(result.merged.settings.theme).toBe("dark");
    expect(result.changedVsRemote).toBe(true);
  });

  test("newer habits list wins as one section", () => {
    const local = baseJournal();
    const remote = baseJournal();
    remote.habits = [
      { id: "h1", name: "Cranberry juice", archived: true, createdAt: T1 },
      { id: "h2", name: "Reading", archived: false, createdAt: T2 },
    ];
    remote.habitsUpdatedAt = T3;
    local.habitsUpdatedAt = T1;
    const result = mergeJournals(local, remote);
    expect(result.merged.habits).toHaveLength(2);
    expect(result.merged.habitsUpdatedAt).toBe(T3);
    expect(result.changedVsLocal).toBe(true);
  });

  test("sections resolve independently: local settings + remote habits + per-day picks", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.settings = { theme: "dark", updatedAt: T3 };
    remote.settings = { theme: "light", updatedAt: T1 };
    local.habitsUpdatedAt = T1;
    remote.habits = [{ id: "h9", name: "Yoga", archived: false, createdAt: T2 }];
    remote.habitsUpdatedAt = T3;
    local.days["2026-07-10"] = day({ mood: "good" }, T2);
    const result = mergeJournals(local, remote);
    expect(result.merged.settings.theme).toBe("dark");
    expect(result.merged.habits[0]?.name).toBe("Yoga");
    expect(result.merged.days["2026-07-10"]?.mood).toBe("good");
    expect(result.changedVsLocal).toBe(true);
    expect(result.changedVsRemote).toBe(true);
  });

  test("merged journal preserves reserved future sections", () => {
    const local = baseJournal();
    const remote = baseJournal();
    remote.sideQuests = [{ id: "q1" }];
    remote.goals = { "2026": { theme: "rest" } };
    const result = mergeJournals(local, remote);
    expect(result.merged.sideQuests).toEqual([{ id: "q1" }]);
    expect(result.merged.goals).toEqual({ "2026": { theme: "rest" } });
    expect(result.merged.version).toBe(1);
  });
});

describe("mergeJournals — finance", () => {
  test("newer month bucket wins as one section", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.finance["2026-07"] = {
      entries: [{ id: "f1", date: "2026-07-01", amount: 10, category: "Food" }],
      updatedAt: T1,
    };
    remote.finance["2026-07"] = {
      entries: [
        { id: "f1", date: "2026-07-01", amount: 10, category: "Food" },
        { id: "f2", date: "2026-07-02", amount: 5, category: "Transport" },
      ],
      updatedAt: T3,
    };
    const result = mergeJournals(local, remote);
    expect(result.merged.finance["2026-07"]?.entries).toHaveLength(2);
    expect(result.changedVsLocal).toBe(true);
    expect(result.changedVsRemote).toBe(false);
  });

  test("months present on only one side are kept from that side", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.finance["2026-06"] = {
      entries: [{ id: "f1", date: "2026-06-01", amount: 20, category: "Bills" }],
      updatedAt: T1,
    };
    remote.finance["2026-07"] = {
      entries: [{ id: "f2", date: "2026-07-01", amount: 8, category: "Food" }],
      updatedAt: T1,
    };
    const result = mergeJournals(local, remote);
    expect(Object.keys(result.merged.finance).sort()).toEqual(["2026-06", "2026-07"]);
    expect(result.changedVsLocal).toBe(true);
    expect(result.changedVsRemote).toBe(true);
  });

  test("finance merges independently from days and habits in the same pass", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.finance["2026-07"] = {
      entries: [{ id: "f1", date: "2026-07-01", amount: 10, category: "Food" }],
      updatedAt: T3,
    };
    remote.finance["2026-07"] = {
      entries: [{ id: "f9", date: "2026-07-05", amount: 99, category: "Shopping" }],
      updatedAt: T1,
    };
    remote.days["2026-07-10"] = day({ mood: "great" }, T3);
    const result = mergeJournals(local, remote);
    expect(result.merged.finance["2026-07"]?.entries[0]?.id).toBe("f1");
    expect(result.merged.days["2026-07-10"]?.mood).toBe("great");
  });

  test("identical finance sections change nothing", () => {
    const local = baseJournal();
    local.finance["2026-07"] = {
      entries: [{ id: "f1", date: "2026-07-01", amount: 10, category: "Food" }],
      updatedAt: T1,
    };
    const remote = structuredClone(local);
    const result = mergeJournals(local, remote);
    expect(result.changedVsLocal).toBe(false);
    expect(result.changedVsRemote).toBe(false);
  });
});

describe("mergeJournals — profile", () => {
  test("newer profile wins as one section", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.profile = { name: "Old name", updatedAt: T1 };
    remote.profile = { name: "New name", likes: "Tea", updatedAt: T3 };
    const result = mergeJournals(local, remote);
    expect(result.merged.profile.name).toBe("New name");
    expect(result.merged.profile.likes).toBe("Tea");
    expect(result.changedVsLocal).toBe(true);
    expect(result.changedVsRemote).toBe(false);
  });

  test("identical profiles change nothing", () => {
    const local = baseJournal();
    local.profile = { name: "Farah", updatedAt: T2 };
    const remote = structuredClone(local);
    const result = mergeJournals(local, remote);
    expect(result.changedVsLocal).toBe(false);
    expect(result.changedVsRemote).toBe(false);
  });

  test("profile merges independently from settings and habits in the same pass", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.profile = { name: "Local profile", updatedAt: T3 };
    remote.profile = { name: "Remote profile", updatedAt: T1 };
    remote.settings = { theme: "dark", updatedAt: T3 };
    local.settings = { theme: "light", updatedAt: T1 };
    const result = mergeJournals(local, remote);
    expect(result.merged.profile.name).toBe("Local profile");
    expect(result.merged.settings.theme).toBe("dark");
  });
});

describe("mergeJournals — cover", () => {
  test("newer cover wins as one section", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.cover = { title: "Old title", updatedAt: T1 };
    remote.cover = { title: "New title", photoDataUrl: "data:x", updatedAt: T3 };
    const result = mergeJournals(local, remote);
    expect(result.merged.cover.title).toBe("New title");
    expect(result.merged.cover.photoDataUrl).toBe("data:x");
    expect(result.changedVsLocal).toBe(true);
    expect(result.changedVsRemote).toBe(false);
  });

  test("identical covers change nothing", () => {
    const local = baseJournal();
    local.cover = { title: "Moments", updatedAt: T2 };
    const remote = structuredClone(local);
    const result = mergeJournals(local, remote);
    expect(result.changedVsLocal).toBe(false);
    expect(result.changedVsRemote).toBe(false);
  });

  test("cover merges independently from profile in the same pass", () => {
    const local = baseJournal();
    const remote = baseJournal();
    local.cover = { title: "Local cover", updatedAt: T1 };
    remote.cover = { title: "Remote cover", updatedAt: T3 };
    local.profile = { name: "Local profile", updatedAt: T3 };
    remote.profile = { name: "Remote profile", updatedAt: T1 };
    const result = mergeJournals(local, remote);
    expect(result.merged.cover.title).toBe("Remote cover");
    expect(result.merged.profile.name).toBe("Local profile");
  });
});
