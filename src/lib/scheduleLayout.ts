import type { ScheduleBlock } from "./model";

const MINUTES_PER_DAY = 24 * 60;
const DEFAULT_START_HOUR = 6;
const DEFAULT_END_HOUR = 22;

export function minutesOf(time: string): number {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return h * 60 + m;
}

/** Formats a minute offset back to "HH:mm", clamped to a single day. */
export function timeOfMinutes(totalMinutes: number): string {
  const clamped = Math.min(Math.max(Math.round(totalMinutes), 0), MINUTES_PER_DAY - 1);
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function snapToStep(minutes: number, step: number): number {
  return Math.round(minutes / step) * step;
}

/**
 * Shifts a block by a number of minutes (snapped to `step`), preserving its
 * duration and keeping it inside a single day.
 */
export function shiftBlockMinutes(
  block: ScheduleBlock,
  deltaMinutes: number,
  step: number,
): ScheduleBlock {
  const snappedDelta = snapToStep(deltaMinutes, step);
  const duration = minutesOf(block.end) - minutesOf(block.start);
  const maxStart = Math.max(MINUTES_PER_DAY - duration, 0);
  const newStart = Math.min(Math.max(minutesOf(block.start) + snappedDelta, 0), maxStart);
  const newEnd = newStart + duration;
  return { ...block, start: timeOfMinutes(newStart), end: timeOfMinutes(newEnd) };
}

export interface BlockLayout {
  block: ScheduleBlock;
  /** 0-based column index within its overlap cluster. */
  column: number;
  /** Total columns in this block's overlap cluster. */
  columns: number;
}

/**
 * Assigns side-by-side columns to overlapping blocks (like a day-view
 * calendar) using a greedy sweep: blocks are grouped into clusters of
 * mutually-touching time ranges, then packed into the fewest columns.
 */
export function layoutOverlaps(blocks: ScheduleBlock[]): BlockLayout[] {
  const sorted = [...blocks].sort((a, b) => minutesOf(a.start) - minutesOf(b.start));
  const results: BlockLayout[] = [];
  let cluster: ScheduleBlock[] = [];
  let clusterEnd = -Infinity;

  const flushCluster = () => {
    if (cluster.length === 0) return;
    const columnEnds: number[] = [];
    for (const block of cluster) {
      const start = minutesOf(block.start);
      let column = columnEnds.findIndex((end) => end <= start);
      if (column === -1) {
        column = columnEnds.length;
        columnEnds.push(minutesOf(block.end));
      } else {
        columnEnds[column] = minutesOf(block.end);
      }
      results.push({ block, column, columns: 0 });
    }
    const columns = columnEnds.length;
    for (let i = results.length - cluster.length; i < results.length; i += 1) {
      results[i]!.columns = columns;
    }
    cluster = [];
  };

  for (const block of sorted) {
    const start = minutesOf(block.start);
    if (cluster.length > 0 && start >= clusterEnd) {
      flushCluster();
      clusterEnd = -Infinity;
    }
    cluster.push(block);
    clusterEnd = Math.max(clusterEnd, minutesOf(block.end));
  }
  flushCluster();

  return results;
}

/** Visible hour range for the timeline: a comfortable default, expanded to fit every block. */
export function timelineHourRange(blocks: ScheduleBlock[]): {
  startHour: number;
  endHour: number;
} {
  if (blocks.length === 0) {
    return { startHour: DEFAULT_START_HOUR, endHour: DEFAULT_END_HOUR };
  }
  const starts = blocks.map((b) => Math.floor(minutesOf(b.start) / 60));
  const ends = blocks.map((b) => Math.ceil(minutesOf(b.end) / 60));
  const startHour = Math.max(0, Math.min(DEFAULT_START_HOUR, ...starts) - 1);
  const endHour = Math.min(24, Math.max(DEFAULT_END_HOUR, ...ends) + 1);
  return { startHour, endHour };
}
