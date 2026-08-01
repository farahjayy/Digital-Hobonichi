import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  isToday as isTodayFn,
  parse,
  startOfMonth,
  startOfWeek,
  subDays,
} from "date-fns";

const DAY_KEY_FORMAT = "yyyy-MM-dd";
export const WEEK_STARTS_ON = 1 as const; // Monday

/** Local-date key for a Date, e.g. "2026-07-15". */
export function toDayKey(date: Date): string {
  return format(date, DAY_KEY_FORMAT);
}

/** Parse a "YYYY-MM-DD" key into a local Date at midnight. */
export function fromDayKey(key: string): Date {
  return parse(key, DAY_KEY_FORMAT, new Date());
}

export function todayKey(): string {
  return toDayKey(new Date());
}

/** Local-month key for a Date, e.g. "2026-07". */
export function toMonthKey(date: Date): string {
  return format(date, "yyyy-MM");
}

export function tomorrowKey(): string {
  return toDayKey(addDays(new Date(), 1));
}

export function isValidDayKey(key: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  const parsed = fromDayKey(key);
  return !Number.isNaN(parsed.getTime()) && toDayKey(parsed) === key;
}

export function shiftDayKey(key: string, days: number): string {
  return toDayKey(addDays(fromDayKey(key), days));
}

export function isTodayKey(key: string): boolean {
  return isTodayFn(fromDayKey(key));
}

/** "Tuesday, July 15" */
export function formatDayHeader(key: string): string {
  return format(fromDayKey(key), "EEEE, MMMM d");
}

/** "July 15, 2026" */
export function formatDayLong(key: string): string {
  return format(fromDayKey(key), "MMMM d, yyyy");
}

/** "Jul 15" */
export function formatDayShort(key: string): string {
  return format(fromDayKey(key), "MMM d");
}

/** "July 2026" */
export function formatMonthTitle(monthDate: Date): string {
  return format(monthDate, "MMMM yyyy");
}

export interface MonthGridDay {
  key: string;
  dayOfMonth: number;
  inMonth: boolean;
  isToday: boolean;
}

/**
 * Full Monday-start grid of weeks covering the month of `monthDate`.
 * Always returns whole weeks (each row of 7).
 */
export function monthGrid(monthDate: Date): MonthGridDay[][] {
  const start = startOfWeek(startOfMonth(monthDate), { weekStartsOn: WEEK_STARTS_ON });
  const end = endOfWeek(endOfMonth(monthDate), { weekStartsOn: WEEK_STARTS_ON });
  const days = eachDayOfInterval({ start, end });
  const weeks: MonthGridDay[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(
      days.slice(i, i + 7).map((d) => ({
        key: toDayKey(d),
        dayOfMonth: d.getDate(),
        inMonth: isSameMonth(d, monthDate),
        isToday: isTodayFn(d),
      })),
    );
  }
  return weeks;
}

export function addMonthsTo(monthDate: Date, months: number): Date {
  return addMonths(monthDate, months);
}

/** The last `count` day keys ending at `endKey`, oldest first. */
export function lastNDayKeys(count: number, endKey = todayKey()): string[] {
  const end = fromDayKey(endKey);
  const keys: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    keys.push(toDayKey(subDays(end, i)));
  }
  return keys;
}

/** 0 = Monday … 6 = Sunday, for weekday-frequency stats. */
export function mondayIndex(key: string): number {
  return (fromDayKey(key).getDay() + 6) % 7;
}

export const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
