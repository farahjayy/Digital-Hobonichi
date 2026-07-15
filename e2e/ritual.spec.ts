import { test, expect } from "@playwright/test";

/**
 * The core ritual: log today, plan tomorrow at night, and find the plan
 * waiting on tomorrow's page.
 */
test("nightly ritual round-trip", async ({ page }) => {
  await page.goto("/");

  // --- today: set a mood ---
  const goodPill = page.getByRole("button", { name: /good/ }).first();
  await goodPill.click();
  await expect(goodPill).toHaveAttribute("aria-pressed", "true");

  // --- today: write the entry ---
  await page.getByPlaceholder("How did today go?").fill("Built my journal app!");
  await page.getByPlaceholder("Something small counts.").click(); // blur to flush autosave

  // --- night entry: tomorrow's todos ---
  await page.getByRole("button", { name: "Open night entry" }).click();
  await expect(page.getByText("Tomorrow's to-dos")).toBeVisible();
  const todoInput = page.getByLabel("Add a to-do for tomorrow");
  await todoInput.fill("Morning stretch");
  await todoInput.press("Enter");
  await todoInput.fill("Water the plants");
  await todoInput.press("Enter");

  // --- night entry: a schedule block ---
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("Tomorrow's schedule")).toBeVisible();
  await page.getByLabel("What is it?").fill("Deep work");
  await page.getByLabel("Starts").fill("09:00");
  await page.getByLabel("Ends").fill("11:00");
  await page.getByRole("button", { name: "Add block" }).click();
  await expect(page.getByText("09:00–11:00")).toBeVisible();

  // --- close the overlay ---
  await page.getByRole("button", { name: "Close night entry" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  // --- tomorrow's page shows the plan ---
  await page.getByRole("button", { name: "Next day" }).click();
  await expect(page.getByText("a future page")).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Morning stretch" })).toBeVisible();
  await expect(page.getByRole("checkbox", { name: "Water the plants" })).toBeVisible();
  await expect(page.getByText("Deep work")).toBeVisible();
  await expect(page.getByText("09:00–11:00")).toBeVisible();

  // --- check one off ---
  const stretch = page.getByRole("checkbox", { name: "Morning stretch" });
  await stretch.click();
  await expect(stretch).toHaveAttribute("aria-checked", "true");

  // --- survives a reload (IndexedDB persistence) ---
  await page.waitForTimeout(1500); // let the ~1s persist debounce flush
  await page.reload(); // still on tomorrow's page
  await expect(
    page.getByRole("checkbox", { name: "Morning stretch" }),
  ).toHaveAttribute("aria-checked", "true");
});
