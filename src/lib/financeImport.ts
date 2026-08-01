import { isValid, parse } from "date-fns";
import { toDayKey } from "./dates";

export interface ParsedFinanceEntry {
  date: string;
  amount: number;
  category: string;
  note?: string;
}

export interface FinanceImportError {
  line: number;
  message: string;
}

export interface FinanceImportResult {
  entries: ParsedFinanceEntry[];
  errors: FinanceImportError[];
}

// "20 July" or "20 July, Monday" — a weekday suffix is allowed but ignored.
const DATE_HEADER = /^(\d{1,2})\s+([A-Za-z]+)(?:\s*,\s*[A-Za-z]+)?$/;
// "7, nasi goreng, food" or "2.6 roti jagung, food" (amount then comma-or-space).
const ITEM_LINE = /^(\d+(?:\.\d+)?)[,\s]+(.*)$/;

/** No year in the pasted text — prefer the most recent past occurrence of that date. */
function resolveDateHeader(day: number, monthName: string, today: Date): string | undefined {
  const currentYear = today.getFullYear();
  const thisYear = parse(`${day} ${monthName} ${currentYear}`, "d MMMM yyyy", new Date());
  if (!isValid(thisYear) || thisYear.getDate() !== day) return undefined;
  if (thisYear <= today) return toDayKey(thisYear);
  const lastYear = parse(`${day} ${monthName} ${currentYear - 1}`, "d MMMM yyyy", new Date());
  if (isValid(lastYear) && lastYear.getDate() === day) return toDayKey(lastYear);
  return toDayKey(thisYear);
}

/**
 * Parses pasted multi-day spending notes into finance entries:
 *
 *   20 July, Monday
 *   7, nasi goreng, food
 *   3.5, jagung, food
 *
 * Each "day header" line sets the date for the item lines under it, until
 * the next day header. Item lines are `amount, note, category` — amount is
 * the first token, category is the last comma-separated segment, and
 * everything between is the note (so a note containing commas still parses
 * correctly). A missing comma right after the amount is tolerated.
 */
export function parseFinanceBulkText(
  text: string,
  today: Date = new Date(),
): FinanceImportResult {
  const entries: ParsedFinanceEntry[] = [];
  const errors: FinanceImportError[] = [];
  let currentDate: string | undefined;

  text.split(/\r?\n/).forEach((rawLine, index) => {
    const line = rawLine.trim();
    const lineNumber = index + 1;
    if (!line) return;

    const dateMatch = line.match(DATE_HEADER);
    if (dateMatch) {
      const resolved = resolveDateHeader(Number(dateMatch[1]), dateMatch[2]!, today);
      if (resolved) {
        currentDate = resolved;
        return;
      }
      // Not a real month name — fall through and try it as an item line instead.
    }

    const itemMatch = line.match(ITEM_LINE);
    if (!itemMatch) {
      errors.push({ line: lineNumber, message: `Couldn't understand "${line}".` });
      return;
    }
    if (!currentDate) {
      errors.push({ line: lineNumber, message: `"${line}" has no date above it yet.` });
      return;
    }
    const amount = Number(itemMatch[1]);
    const rest = itemMatch[2]!.trim();
    const parts = rest.split(",");
    const category = parts[parts.length - 1]!.trim();
    const note = parts.slice(0, -1).join(",").trim();
    if (!Number.isFinite(amount) || amount <= 0) {
      errors.push({ line: lineNumber, message: `"${line}" doesn't have a valid amount.` });
      return;
    }
    if (!category) {
      errors.push({ line: lineNumber, message: `"${line}" is missing a category.` });
      return;
    }
    entries.push({ date: currentDate, amount, category, note: note || undefined });
  });

  return { entries, errors };
}
