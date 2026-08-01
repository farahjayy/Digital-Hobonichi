import { describe, expect, test } from "vitest";
import {
  layoutOverlaps,
  minutesOf,
  shiftBlockMinutes,
  snapToStep,
  timeOfMinutes,
  timelineHourRange,
} from "../src/lib/scheduleLayout";
import type { ScheduleBlock } from "../src/lib/model";

function block(id: string, start: string, end: string, label = id): ScheduleBlock {
  return { id, label, start, end };
}

describe("minutesOf / timeOfMinutes", () => {
  test("converts HH:mm to minutes and back", () => {
    expect(minutesOf("07:30")).toBe(450);
    expect(minutesOf("00:00")).toBe(0);
    expect(minutesOf("23:59")).toBe(1439);
    expect(timeOfMinutes(450)).toBe("07:30");
    expect(timeOfMinutes(0)).toBe("00:00");
  });

  test("timeOfMinutes clamps to a single day", () => {
    expect(timeOfMinutes(-30)).toBe("00:00");
    expect(timeOfMinutes(1500)).toBe("23:59");
  });
});

describe("snapToStep", () => {
  test("rounds to the nearest step", () => {
    expect(snapToStep(7, 15)).toBe(0);
    expect(snapToStep(8, 15)).toBe(15);
    expect(snapToStep(-8, 15)).toBe(-15);
    expect(snapToStep(0, 15)).toBe(0);
  });
});

describe("shiftBlockMinutes", () => {
  test("shifts start and end together, preserving duration", () => {
    const b = block("1", "09:00", "10:00");
    const shifted = shiftBlockMinutes(b, 30, 15);
    expect(shifted.start).toBe("09:30");
    expect(shifted.end).toBe("10:30");
  });

  test("snaps the delta before applying it", () => {
    const b = block("1", "09:00", "10:00");
    const shifted = shiftBlockMinutes(b, 22, 15); // snaps to 15
    expect(shifted.start).toBe("09:15");
  });

  test("negative deltas move the block earlier", () => {
    const b = block("1", "09:00", "10:00");
    const shifted = shiftBlockMinutes(b, -45, 15); // snaps to -45
    expect(shifted.start).toBe("08:15");
    expect(shifted.end).toBe("09:15");
  });

  test("clamps so the block never leaves the day", () => {
    const early = block("1", "00:00", "01:00");
    expect(shiftBlockMinutes(early, -60, 15).start).toBe("00:00");

    const late = block("2", "23:00", "23:45");
    const shifted = shiftBlockMinutes(late, 60, 15);
    expect(shifted.end).toBe("23:59");
  });

  test("does not mutate the input block", () => {
    const b = block("1", "09:00", "10:00");
    const snapshot = { ...b };
    shiftBlockMinutes(b, 30, 15);
    expect(b).toEqual(snapshot);
  });
});

describe("layoutOverlaps", () => {
  test("non-overlapping blocks each get their own single-column cluster", () => {
    const blocks = [block("a", "07:00", "08:00"), block("b", "09:00", "10:00")];
    const layout = layoutOverlaps(blocks);
    expect(layout).toHaveLength(2);
    for (const entry of layout) {
      expect(entry.column).toBe(0);
      expect(entry.columns).toBe(1);
    }
  });

  test("two overlapping blocks split into two columns", () => {
    const blocks = [block("a", "07:00", "08:00"), block("b", "07:30", "08:30")];
    const layout = layoutOverlaps(blocks);
    const columns = layout.map((l) => l.column).sort();
    expect(columns).toEqual([0, 1]);
    expect(layout.every((l) => l.columns === 2)).toBe(true);
  });

  test("a block that touches but doesn't overlap (back-to-back) shares a column", () => {
    const blocks = [block("a", "07:00", "08:00"), block("b", "08:00", "09:00")];
    const layout = layoutOverlaps(blocks);
    expect(layout.every((l) => l.columns === 1)).toBe(true);
  });

  test("three-way overlap uses three columns", () => {
    const blocks = [
      block("a", "07:00", "09:00"),
      block("b", "07:30", "08:30"),
      block("c", "07:45", "08:15"),
    ];
    const layout = layoutOverlaps(blocks);
    expect(layout.every((l) => l.columns === 3)).toBe(true);
    expect(new Set(layout.map((l) => l.column)).size).toBe(3);
  });

  test("a later cluster reuses columns freed by an earlier one", () => {
    const blocks = [
      block("a", "07:00", "08:00"),
      block("b", "07:00", "08:00"),
      block("c", "09:00", "10:00"),
    ];
    const layout = layoutOverlaps(blocks);
    const cLayout = layout.find((l) => l.block.id === "c")!;
    expect(cLayout.columns).toBe(1);
  });

  test("empty input returns empty output", () => {
    expect(layoutOverlaps([])).toEqual([]);
  });
});

describe("timelineHourRange", () => {
  test("defaults to 6am–10pm when there are no blocks", () => {
    expect(timelineHourRange([])).toEqual({ startHour: 6, endHour: 22 });
  });

  test("expands to fit an early block with one hour of padding", () => {
    const blocks = [block("a", "05:00", "05:30")];
    const range = timelineHourRange(blocks);
    expect(range.startHour).toBe(4);
    // The default end (22) still gets its usual +1 hour of padding.
    expect(range.endHour).toBe(23);
  });

  test("expands to fit a late block with one hour of padding", () => {
    const blocks = [block("a", "23:00", "23:30")];
    const range = timelineHourRange(blocks);
    expect(range.endHour).toBe(24);
  });

  test("clamps within a single day", () => {
    const blocks = [block("a", "00:00", "00:15")];
    expect(timelineHourRange(blocks).startHour).toBe(0);
  });
});
