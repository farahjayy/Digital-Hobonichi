import { describe, expect, test } from "vitest";
import {
  categoriesIn,
  colorTokenForCategory,
  formatMoney,
  isQuickAddError,
  monthKeyOfDay,
  parseQuickAdd,
  totalOf,
} from "../src/lib/finance";
import type { FinanceEntry } from "../src/lib/model";

describe("parseQuickAdd", () => {
  test("parses a simple amount, description, category line", () => {
    const result = parseQuickAdd("15, nasi lemak, food");
    expect(isQuickAddError(result)).toBe(false);
    if (!isQuickAddError(result)) {
      expect(result.amount).toBe(15);
      expect(result.note).toBe("nasi lemak");
      expect(result.category).toBe("food");
    }
  });

  test("a note containing commas still parses correctly (amount=first, category=last)", () => {
    const result = parseQuickAdd("42.50, coffee, cake, and a chat, food");
    expect(isQuickAddError(result)).toBe(false);
    if (!isQuickAddError(result)) {
      expect(result.amount).toBe(42.5);
      expect(result.note).toBe("coffee, cake, and a chat");
      expect(result.category).toBe("food");
    }
  });

  test("trims whitespace around each token", () => {
    const result = parseQuickAdd("  20 ,  petrol  ,  transport  ");
    expect(isQuickAddError(result)).toBe(false);
    if (!isQuickAddError(result)) {
      expect(result.amount).toBe(20);
      expect(result.note).toBe("petrol");
      expect(result.category).toBe("transport");
    }
  });

  test("fewer than 3 parts is an error", () => {
    const result = parseQuickAdd("15, food");
    expect(isQuickAddError(result)).toBe(true);
  });

  test("non-numeric amount is an error", () => {
    const result = parseQuickAdd("fifteen, nasi lemak, food");
    expect(isQuickAddError(result)).toBe(true);
  });

  test("zero or negative amount is an error", () => {
    expect(isQuickAddError(parseQuickAdd("0, nasi lemak, food"))).toBe(true);
    expect(isQuickAddError(parseQuickAdd("-5, nasi lemak, food"))).toBe(true);
  });

  test("empty category is an error", () => {
    const result = parseQuickAdd("15, nasi lemak,   ");
    expect(isQuickAddError(result)).toBe(true);
  });

  test("empty input is an error, does not add anything", () => {
    expect(isQuickAddError(parseQuickAdd(""))).toBe(true);
  });

  test("a description-only note (no middle tokens) is an empty string, not an error", () => {
    const result = parseQuickAdd("15, food");
    // Only 2 parts — still an error per the >=3 rule above; use a 3-part
    // input with an empty middle segment instead.
    expect(isQuickAddError(result)).toBe(true);
    const twoCommas = parseQuickAdd("15, , food");
    expect(isQuickAddError(twoCommas)).toBe(false);
    if (!isQuickAddError(twoCommas)) {
      expect(twoCommas.note).toBe("");
    }
  });
});

describe("monthKeyOfDay", () => {
  test("slices the YYYY-MM prefix off a day key", () => {
    expect(monthKeyOfDay("2026-07-15")).toBe("2026-07");
  });
});

describe("formatMoney", () => {
  test("formats with the RM prefix and two decimals", () => {
    expect(formatMoney(15)).toBe("RM 15.00");
    expect(formatMoney(1234.5)).toBe("RM 1,234.50");
  });
});

describe("categoriesIn / totalOf", () => {
  const entries: FinanceEntry[] = [
    { id: "1", date: "2026-07-01", amount: 10, category: "Food" },
    { id: "2", date: "2026-07-02", amount: 5, category: "Transport" },
    { id: "3", date: "2026-07-03", amount: 2.5, category: "Food" },
  ];

  test("categoriesIn de-duplicates and sorts alphabetically", () => {
    expect(categoriesIn(entries)).toEqual(["Food", "Transport"]);
  });

  test("categoriesIn is empty for no entries", () => {
    expect(categoriesIn([])).toEqual([]);
  });

  test("totalOf sums all entry amounts", () => {
    expect(totalOf(entries)).toBe(17.5);
  });

  test("totalOf is zero for no entries", () => {
    expect(totalOf([])).toBe(0);
  });
});

describe("colorTokenForCategory", () => {
  test("is deterministic for the same name", () => {
    expect(colorTokenForCategory("Food")).toBe(colorTokenForCategory("Food"));
  });

  test("returns one of the app's existing design tokens", () => {
    const token = colorTokenForCategory("Groceries");
    expect(token.startsWith("--")).toBe(true);
  });
});
