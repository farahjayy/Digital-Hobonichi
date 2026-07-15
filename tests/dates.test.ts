import { describe, expect, test } from "vitest";
import {
  formatDayHeader,
  fromDayKey,
  isValidDayKey,
  lastNDayKeys,
  mondayIndex,
  monthGrid,
  shiftDayKey,
  toDayKey,
} from "../src/lib/dates";

describe("day keys", () => {
  test("toDayKey formats a local date as YYYY-MM-DD", () => {
    expect(toDayKey(new Date(2026, 6, 15))).toBe("2026-07-15");
  });

  test("fromDayKey round-trips with toDayKey", () => {
    expect(toDayKey(fromDayKey("2026-07-15"))).toBe("2026-07-15");
    expect(toDayKey(fromDayKey("2024-02-29"))).toBe("2024-02-29");
  });

  test("shiftDayKey crosses month and year boundaries", () => {
    expect(shiftDayKey("2026-07-31", 1)).toBe("2026-08-01");
    expect(shiftDayKey("2026-01-01", -1)).toBe("2025-12-31");
    expect(shiftDayKey("2026-07-15", 0)).toBe("2026-07-15");
  });

  test("isValidDayKey accepts real dates and rejects malformed or impossible ones", () => {
    expect(isValidDayKey("2026-07-15")).toBe(true);
    expect(isValidDayKey("2026-02-30")).toBe(false);
    expect(isValidDayKey("2026-13-01")).toBe(false);
    expect(isValidDayKey("hello")).toBe(false);
    expect(isValidDayKey("2026-7-15")).toBe(false);
  });

  test("formatDayHeader renders weekday and month", () => {
    expect(formatDayHeader("2026-07-15")).toBe("Wednesday, July 15");
  });
});

describe("monthGrid (Monday start)", () => {
  test("July 2026 grid starts on Monday June 29 and ends on Sunday August 2", () => {
    const grid = monthGrid(new Date(2026, 6, 1));
    expect(grid[0]![0]!.key).toBe("2026-06-29");
    const lastWeek = grid[grid.length - 1]!;
    expect(lastWeek[6]!.key).toBe("2026-08-02");
    for (const week of grid) expect(week).toHaveLength(7);
  });

  test("marks in-month vs out-of-month days", () => {
    const grid = monthGrid(new Date(2026, 6, 1));
    expect(grid[0]![0]!.inMonth).toBe(false); // June 29
    expect(grid[0]![2]!.inMonth).toBe(true); // July 1
  });

  test("February of a non-leap year starting on Monday is exactly 4 weeks", () => {
    // Feb 2027 starts on Monday and has 28 days.
    const grid = monthGrid(new Date(2027, 1, 1));
    expect(grid).toHaveLength(4);
    expect(grid[0]![0]!.key).toBe("2027-02-01");
    expect(grid[3]![6]!.key).toBe("2027-02-28");
  });
});

describe("ranges and weekday math", () => {
  test("lastNDayKeys returns count keys oldest-first ending at endKey", () => {
    const keys = lastNDayKeys(3, "2026-07-15");
    expect(keys).toEqual(["2026-07-13", "2026-07-14", "2026-07-15"]);
  });

  test("mondayIndex maps Monday to 0 and Sunday to 6", () => {
    expect(mondayIndex("2026-07-13")).toBe(0); // Monday
    expect(mondayIndex("2026-07-19")).toBe(6); // Sunday
  });
});
