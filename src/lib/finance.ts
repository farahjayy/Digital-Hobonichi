import type { FinanceEntry } from "./model";

export interface QuickAddResult {
  amount: number;
  note: string;
  category: string;
}

export interface QuickAddError {
  error: string;
}

const QUICK_ADD_FORMAT_ERROR = "Format: amount, description, category";

/**
 * Parses "amount, description, category" — amount is the first token,
 * category is the last token, everything between is the note (so a note
 * containing commas still parses correctly).
 */
export function parseQuickAdd(text: string): QuickAddResult | QuickAddError {
  const parts = text.split(",");
  if (parts.length < 3) return { error: QUICK_ADD_FORMAT_ERROR };

  const amount = parseFloat(parts[0]!.trim());
  const category = parts[parts.length - 1]!.trim();
  const note = parts.slice(1, parts.length - 1).join(",").trim();

  if (!Number.isFinite(amount) || amount <= 0 || !category) {
    return { error: QUICK_ADD_FORMAT_ERROR };
  }
  return { amount, note, category };
}

export function isQuickAddError(
  result: QuickAddResult | QuickAddError,
): result is QuickAddError {
  return "error" in result;
}

/** "YYYY-MM" key for a "YYYY-MM-DD" day key. */
export function monthKeyOfDay(dayKeyStr: string): string {
  return dayKeyStr.slice(0, 7);
}

export function formatMoney(amount: number): string {
  return `RM ${amount.toLocaleString("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Category names present in a set of entries, alphabetically sorted, de-duplicated. */
export function categoriesIn(entries: FinanceEntry[]): string[] {
  return Array.from(new Set(entries.map((e) => e.category))).sort((a, b) =>
    a.localeCompare(b),
  );
}

export function totalOf(entries: FinanceEntry[]): number {
  return entries.reduce((sum, e) => sum + e.amount, 0);
}

/**
 * Category chip colors are hashed into the app's existing design tokens
 * (never new hardcoded hex values) so they stay correct in both themes.
 */
const CATEGORY_TOKENS = [
  "--mood-rough",
  "--mood-okay",
  "--mood-good",
  "--mood-great",
  "--mood-amazing",
  "--night",
];

/** Deterministic design-token name for a category, stable across sessions. */
export function colorTokenForCategory(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return CATEGORY_TOKENS[Math.abs(hash) % CATEGORY_TOKENS.length]!;
}

export const CATEGORY_SUGGESTIONS = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Groceries",
  "Entertainment",
];
