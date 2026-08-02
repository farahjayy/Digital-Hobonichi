import { test, expect } from "@playwright/test";

/**
 * The core ritual: log today, wrap up + plan tomorrow in one continuous
 * night entry flow, and find the plan waiting on tomorrow's page.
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

  // --- night entry: one continuous flow, today wrap-up then tomorrow setup ---
  await page.getByRole("button", { name: "Open night entry" }).click();
  const nightSheet = page.getByLabel("Night entry", { exact: true });
  await expect(nightSheet.getByRole("heading", { name: "Mood" })).toBeVisible();
  await expect(page.getByText("Today wrap-up")).toBeVisible();

  const nextButton = page.getByRole("button", { name: "Next", exact: true });
  // mood → energy → todos → schedule → meals → habits → journal → gratitude
  for (let i = 0; i < 8; i += 1) {
    await nextButton.click();
  }
  await expect(page.getByText("Tomorrow setup")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tomorrow's to-dos" })).toBeVisible();

  const todoInput = page.getByLabel("Add a to-do for tomorrow");
  await todoInput.fill("Morning stretch");
  await todoInput.press("Enter");
  await todoInput.fill("Water the plants");
  await todoInput.press("Enter");

  // --- night entry: tomorrow's schedule block ---
  await nextButton.click();
  await expect(nightSheet.getByRole("heading", { name: "Tomorrow's schedule" })).toBeVisible();
  await nightSheet.getByRole("button", { name: "+ Add" }).click();
  await nightSheet.getByLabel("What is it?").fill("Deep work");
  await nightSheet.getByLabel("Starts").fill("09:00");
  await nightSheet.getByLabel("Ends").fill("11:00");
  await nightSheet.getByRole("button", { name: "Add block" }).click();
  await expect(nightSheet.getByText("09:00–11:00")).toBeVisible();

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

/**
 * Schedule and meals now follow Plan vs Actual, editable directly on the
 * daily page — not locked inside the guided night entry flow.
 */
test("schedule and meals are CRUD-editable directly on the daily page", async ({ page }) => {
  await page.goto("/");

  const planCard = page.locator("section", { has: page.getByRole("heading", { name: "Plan" }) });
  await planCard.getByRole("button", { name: "+ Add" }).click();
  await planCard.getByLabel("What is it?").fill("Team sync");
  await planCard.getByLabel("Starts").fill("10:00");
  await planCard.getByLabel("Ends").fill("10:30");
  await planCard.getByRole("button", { name: "Add block" }).click();
  await expect(planCard.getByText("Team sync")).toBeVisible();

  // Mobile viewport: the Plan/Actual toggle shows one side at a time.
  await page.getByRole("button", { name: "Actual", exact: true }).click();
  const actualCard = page.locator("section", {
    has: page.getByRole("heading", { name: "Actual" }),
  });
  await actualCard.getByRole("button", { name: "+ Add" }).click();
  await actualCard.getByLabel("What is it?").fill("Team sync (ran over)");
  await actualCard.getByLabel("Starts").fill("10:00");
  await actualCard.getByLabel("Ends").fill("10:45");
  await actualCard.getByRole("button", { name: "Add block" }).click();
  await expect(actualCard.getByText("Team sync (ran over)")).toBeVisible();

  // The plan block is untouched by editing the actual block.
  await page.getByRole("button", { name: "Plan", exact: true }).click();
  await expect(planCard.getByText("Team sync", { exact: true })).toBeVisible();

  await page.getByLabel("Breakfast plan").fill("Overnight oats");
  await page.getByLabel("Breakfast", { exact: true }).fill("Toast instead");
  await page.getByLabel("Lunch plan").click(); // blur to flush autosave

  await page.waitForTimeout(1500);
  await page.reload();
  await expect(page.getByLabel("Breakfast plan")).toHaveValue("Overnight oats");
  await expect(page.getByLabel("Breakfast", { exact: true })).toHaveValue("Toast instead");
});

/**
 * The Daily Calendar view lets the plan for any day be adjusted without
 * opening the full daily page or running night entry.
 */
test("Daily Calendar adjusts a day's schedule directly", async ({ page }) => {
  await page.goto("/#/schedule");
  await expect(page.getByRole("heading", { name: "Daily Calendar" })).toBeVisible();

  await page.locator(".cal-day.today").click();

  await expect(page.getByRole("dialog")).toBeVisible();
  const planCard = page
    .getByRole("dialog")
    .locator("section", { has: page.getByRole("heading", { name: "Plan" }) });
  await planCard.getByRole("button", { name: "+ Add" }).click();
  await planCard.getByLabel("What is it?").fill("Dentist");
  await planCard.getByLabel("Starts").fill("14:00");
  await planCard.getByLabel("Ends").fill("15:00");
  await planCard.getByRole("button", { name: "Add block" }).click();
  await expect(planCard.getByText("Dentist")).toBeVisible();

  await page.getByRole("button", { name: "Close schedule editor" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();

  // Confirm it landed on today's record — navigate in-app (same session,
  // no reload needed) to the daily page.
  await page.getByRole("link", { name: /Today/ }).click();
  const planSection = page.locator("section", {
    has: page.getByRole("heading", { name: "Plan" }),
  });
  await expect(planSection.getByText("Dentist")).toBeVisible();
});

/**
 * Finance is a standalone spending record with full CRUD and a quick-add
 * shorthand.
 */
test("Finance page: quick add, filter, and delete", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Finance/ }).click();
  await expect(page.getByRole("heading", { name: "Finance" })).toBeVisible();

  const quickInput = page.getByLabel("Quick add: amount, description, category");
  await quickInput.fill("15, nasi lemak, food");
  await quickInput.press("Enter");
  await expect(page.getByText("nasi lemak")).toBeVisible();
  await expect(page.getByText("RM 15.00").first()).toBeVisible();

  await page.getByRole("button", { name: "food" }).click();
  await expect(page.getByText("Total — food")).toBeVisible();

  await page.getByRole("button", { name: /Delete entry: nasi lemak/ }).click();
  await expect(page.getByText("Nothing logged here yet.")).toBeVisible();
});

test("Finance: paste multi-day notes and import them in one go", async ({ page }) => {
  await page.goto("/#/finance");
  await page.getByRole("button", { name: "Paste from notes" }).click();

  await page
    .getByLabel("Paste finance notes")
    .fill("20 July, Monday\n7, nasi goreng, food\n3.5, jagung, food");
  await expect(page.getByText("Found 2 entries.")).toBeVisible();

  await page.getByRole("button", { name: "Import 2 entries" }).click();
  await expect(page.getByText("Imported 2 entries.")).toBeVisible();
  await expect(page.getByText("nasi goreng", { exact: true })).toBeVisible();
  await expect(page.getByText("jagung", { exact: true })).toBeVisible();
});

/**
 * Profile and Cover are reached directly from the main navigation, not
 * buried inside Views — and Cover is a real photo upload, not an emoji.
 */
test("Profile and Cover: reachable from main nav, and Cover accepts a real photo", async ({
  page,
}) => {
  await page.goto("/");

  await page.getByRole("link", { name: "Profile" }).click();
  await expect(page.getByRole("heading", { name: "Profile" })).toBeVisible();
  await page.getByLabel("Name").fill("Farah");
  await page.getByLabel("Name").blur();

  await page.getByRole("link", { name: "Cover" }).click();
  await expect(page.getByText(String(new Date().getFullYear()))).toBeVisible();
  await expect(page.getByText("Add a photo")).toBeVisible();

  // A 1x1 red PNG, just to exercise the real upload -> resize -> store path.
  const onePixelPng = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  );
  await page.getByLabel("Choose a photo").setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: onePixelPng,
  });

  await expect(page.getByRole("button", { name: "Remove photo" })).toBeVisible();
  await expect(page.locator(".polaroid-img")).toBeVisible();

  await page.getByRole("button", { name: "Remove photo" }).click();
  await expect(page.getByText("Add a photo")).toBeVisible();
});
