import { describe, expect, test } from "vitest";
import { parseFinanceBulkText } from "../src/lib/financeImport";

const TODAY = new Date(2026, 7, 2); // 2026-08-02, matches the app's "today" in this session

describe("parseFinanceBulkText — the user's real sample", () => {
  const sample = `20 July, Monday
7, nasi goreng, food
3.5, jagung, food

21 July, Tuesday
2.6 roti jagung, food
2.5, bayar hutang syahira, food
16, hafiz lunch, food
10.36, groceries, essential (me hutang)
89.68, claude pro, academic
9, nasi ayam buttermilk, food

22 July, Wednesday
3, mixue, drink/dessert
8.9, ng buttermilk v2, food (me hutang)

23 July, Thursday
12.5, gepuk gendut, food (me hutang)`;

  test("parses all 11 item lines with no errors", () => {
    const result = parseFinanceBulkText(sample, TODAY);
    expect(result.errors).toEqual([]);
    expect(result.entries).toHaveLength(11);
  });

  test("assigns each item to the date header above it", () => {
    const result = parseFinanceBulkText(sample, TODAY);
    const dates = result.entries.map((e) => e.date);
    expect(dates.slice(0, 2)).toEqual(["2026-07-20", "2026-07-20"]);
    expect(dates.slice(2, 8)).toEqual(Array(6).fill("2026-07-21"));
    expect(dates.slice(8, 10)).toEqual(["2026-07-22", "2026-07-22"]);
    expect(dates.slice(10, 11)).toEqual(["2026-07-23"]);
  });

  test("tolerates a missing comma right after the amount", () => {
    const result = parseFinanceBulkText(sample, TODAY);
    const roti = result.entries.find((e) => e.note === "roti jagung");
    expect(roti).toMatchObject({ amount: 2.6, category: "food", date: "2026-07-21" });
  });

  test("keeps a category annotation like '(me hutang)' attached to the category, not the note", () => {
    const result = parseFinanceBulkText(sample, TODAY);
    const groceries = result.entries.find((e) => e.note === "groceries");
    expect(groceries?.category).toBe("essential (me hutang)");

    const buttermilk = result.entries.find((e) => e.note === "ng buttermilk v2");
    expect(buttermilk?.category).toBe("food (me hutang)");
  });

  test("a slash in a category (drink/dessert) is preserved as free text", () => {
    const result = parseFinanceBulkText(sample, TODAY);
    const mixue = result.entries.find((e) => e.note === "mixue");
    expect(mixue?.category).toBe("drink/dessert");
  });

  test("amounts parse as numbers, including decimals", () => {
    const result = parseFinanceBulkText(sample, TODAY);
    const claude = result.entries.find((e) => e.note === "claude pro");
    expect(claude?.amount).toBe(89.68);
  });
});

describe("parseFinanceBulkText — date header resolution", () => {
  test("no year given: resolves to the most recent past occurrence", () => {
    const result = parseFinanceBulkText("20 July\n5, tea, food", TODAY);
    expect(result.entries[0]?.date).toBe("2026-07-20");
  });

  test("a date after today rolls back to last year", () => {
    // TODAY is 2026-08-02; "20 December" this year is in the future.
    const result = parseFinanceBulkText("20 December\n5, tea, food", TODAY);
    expect(result.entries[0]?.date).toBe("2025-12-20");
  });

  test("today itself is accepted as this year, not rolled back", () => {
    const result = parseFinanceBulkText("2 August\n5, tea, food", TODAY);
    expect(result.entries[0]?.date).toBe("2026-08-02");
  });

  test("a weekday suffix is accepted and ignored", () => {
    const result = parseFinanceBulkText("20 July, Monday\n5, tea, food", TODAY);
    expect(result.entries[0]?.date).toBe("2026-07-20");
  });

  test("an invalid month name is not treated as a date header", () => {
    const result = parseFinanceBulkText("20 Frobember\n5, tea, food", TODAY);
    expect(result.errors.some((e) => /no date above/.test(e.message))).toBe(true);
  });
});

describe("parseFinanceBulkText — item line edge cases", () => {
  test("a note containing multiple commas still resolves category as the last segment", () => {
    const result = parseFinanceBulkText(
      "1 July\n42.50, coffee, cake, and a chat, food",
      TODAY,
    );
    expect(result.entries[0]).toMatchObject({
      amount: 42.5,
      note: "coffee, cake, and a chat",
      category: "food",
    });
  });

  test("an item line with no date context above it is an error, not silently dropped without feedback", () => {
    const result = parseFinanceBulkText("5, tea, food", TODAY);
    expect(result.entries).toHaveLength(0);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0]?.line).toBe(1);
  });

  test("zero or negative amounts are rejected", () => {
    const result = parseFinanceBulkText("1 July\n0, tea, food\n1 July\n-5, tea, food", TODAY);
    expect(result.entries).toHaveLength(0);
    expect(result.errors).toHaveLength(2);
  });

  test("a line with no category is an error", () => {
    const result = parseFinanceBulkText("1 July\n5,", TODAY);
    expect(result.entries).toHaveLength(0);
    expect(result.errors[0]?.message).toMatch(/missing a category/);
  });

  test("blank lines are skipped without affecting the current date", () => {
    const result = parseFinanceBulkText("1 July\n\n\n5, tea, food", TODAY);
    expect(result.entries[0]?.date).toBe("2026-07-01");
  });

  test("completely unparseable lines are reported with their line number", () => {
    const result = parseFinanceBulkText("1 July\nnot a valid line at all", TODAY);
    expect(result.errors[0]).toMatchObject({ line: 2 });
  });

  test("empty text produces no entries and no errors", () => {
    const result = parseFinanceBulkText("", TODAY);
    expect(result.entries).toEqual([]);
    expect(result.errors).toEqual([]);
  });

  test("a new date header resets the context for lines below it", () => {
    const result = parseFinanceBulkText(
      "1 July\n5, a, food\n2 July\n6, b, food",
      TODAY,
    );
    expect(result.entries.map((e) => e.date)).toEqual(["2026-07-01", "2026-07-02"]);
  });
});
