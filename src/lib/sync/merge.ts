import type { Journal } from "../model";

export interface MergeResult {
  merged: Journal;
  /** Merged differs from `local` — save it to IndexedDB / the store. */
  changedVsLocal: boolean;
  /** Merged differs from `remote` — push it back to Drive. */
  changedVsRemote: boolean;
}

function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Newer ISO timestamp wins; ties prefer local. */
function localWins(localStamp: string, remoteStamp: string): boolean {
  return localStamp >= remoteStamp;
}

/**
 * Section-level newest-wins merge of two journals.
 *
 * Each day entry, the settings block, and the habits list carry their own
 * `updatedAt`; every section is compared independently and the newer side
 * taken. The whole file is never picked by a single timestamp. Pure function:
 * inputs are not mutated.
 */
export function mergeJournals(local: Journal, remote: Journal): MergeResult {
  let changedVsLocal = false;
  let changedVsRemote = false;

  // --- days: union of keys, newest updatedAt per key ---
  const days: Journal["days"] = {};
  const dayKeys = [
    ...new Set([...Object.keys(local.days), ...Object.keys(remote.days)]),
  ].sort();
  for (const key of dayKeys) {
    const l = local.days[key];
    const r = remote.days[key];
    if (l && r) {
      const pick = localWins(l.updatedAt, r.updatedAt) ? l : r;
      days[key] = pick;
      if (!same(l, r)) {
        if (pick === l) changedVsRemote = true;
        else changedVsLocal = true;
      }
    } else if (l) {
      days[key] = l;
      changedVsRemote = true;
    } else if (r) {
      days[key] = r;
      changedVsLocal = true;
    }
  }

  // --- settings ---
  const settings = localWins(local.settings.updatedAt, remote.settings.updatedAt)
    ? local.settings
    : remote.settings;
  if (!same(local.settings, remote.settings)) {
    if (settings === local.settings) changedVsRemote = true;
    else changedVsLocal = true;
  }

  // --- profile ---
  const profile = localWins(local.profile.updatedAt, remote.profile.updatedAt)
    ? local.profile
    : remote.profile;
  if (!same(local.profile, remote.profile)) {
    if (profile === local.profile) changedVsRemote = true;
    else changedVsLocal = true;
  }

  // --- cover ---
  const cover = localWins(local.cover.updatedAt, remote.cover.updatedAt)
    ? local.cover
    : remote.cover;
  if (!same(local.cover, remote.cover)) {
    if (cover === local.cover) changedVsRemote = true;
    else changedVsLocal = true;
  }

  // --- habits (one section: the list + its timestamp) ---
  const habitsFromLocal = localWins(local.habitsUpdatedAt, remote.habitsUpdatedAt);
  const habits = habitsFromLocal ? local.habits : remote.habits;
  const habitsUpdatedAt = habitsFromLocal
    ? local.habitsUpdatedAt
    : remote.habitsUpdatedAt;
  if (
    !same(
      { habits: local.habits, at: local.habitsUpdatedAt },
      { habits: remote.habits, at: remote.habitsUpdatedAt },
    )
  ) {
    if (habitsFromLocal) changedVsRemote = true;
    else changedVsLocal = true;
  }

  // --- finance: union of month keys, newest updatedAt per month bucket ---
  const finance: Journal["finance"] = {};
  const financeMonthKeys = [
    ...new Set([...Object.keys(local.finance), ...Object.keys(remote.finance)]),
  ].sort();
  for (const key of financeMonthKeys) {
    const l = local.finance[key];
    const r = remote.finance[key];
    if (l && r) {
      const pick = localWins(l.updatedAt, r.updatedAt) ? l : r;
      finance[key] = pick;
      if (!same(l, r)) {
        if (pick === l) changedVsRemote = true;
        else changedVsLocal = true;
      }
    } else if (l) {
      finance[key] = l;
      changedVsRemote = true;
    } else if (r) {
      finance[key] = r;
      changedVsLocal = true;
    }
  }

  // --- reserved future sections: keep whichever side has content (local ties win) ---
  const reserved = {
    sideQuests: pickReservedArray(local.sideQuests, remote.sideQuests),
    commonplace: pickReservedArray(local.commonplace, remote.commonplace),
    kitchenInventory: pickReservedArray(local.kitchenInventory, remote.kitchenInventory),
    monthlyReflections: pickReservedRecord(
      local.monthlyReflections,
      remote.monthlyReflections,
    ),
    goals: pickReservedRecord(local.goals, remote.goals),
  };
  for (const key of Object.keys(reserved) as (keyof typeof reserved)[]) {
    if (!same(reserved[key], local[key])) changedVsLocal = true;
    if (!same(reserved[key], remote[key])) changedVsRemote = true;
  }

  const merged: Journal = {
    version: 1,
    settings,
    profile,
    cover,
    habits,
    habitsUpdatedAt,
    days,
    finance,
    ...reserved,
  };

  return { merged, changedVsLocal, changedVsRemote };
}

function pickReservedArray(local: unknown[], remote: unknown[]): unknown[] {
  return local.length > 0 ? local : remote;
}

function pickReservedRecord(
  local: Record<string, unknown>,
  remote: Record<string, unknown>,
): Record<string, unknown> {
  return Object.keys(local).length > 0 ? local : remote;
}
