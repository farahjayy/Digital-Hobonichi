import { beforeEach, describe, expect, test } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { DailyPage } from "../src/components/daily/DailyPage";
import { useJournalStore } from "../src/store/journalStore";
import { todayKey } from "../src/lib/dates";
import { bootFreshStore } from "./helpers";

function renderToday() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<DailyPage />} />
        <Route path="/day/:date" element={<DailyPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

const today = () => useJournalStore.getState().journal!.days[todayKey()];

function planCard() {
  return screen.getByRole("heading", { name: "Plan" }).closest("section")!;
}
function actualCard() {
  return screen.getByRole("heading", { name: "Actual" }).closest("section")!;
}

beforeEach(bootFreshStore);

describe("mood & energy selection", () => {
  test("tapping a mood saves it; tapping again clears it", async () => {
    const user = userEvent.setup();
    renderToday();
    const good = screen.getByRole("button", { name: /good/ });
    await user.click(good);
    expect(today()?.mood).toBe("good");
    expect(good).toHaveAttribute("aria-pressed", "true");
    await user.click(good);
    expect(today()?.mood).toBeUndefined();
  });

  test("selecting energy saves it", async () => {
    const user = userEvent.setup();
    renderToday();
    await user.click(screen.getByRole("button", { name: "high" }));
    expect(today()?.energy).toBe("high");
  });
});

describe("todos", () => {
  test("shows the friendly hint when nothing is planned", () => {
    renderToday();
    expect(screen.getByText(/Nothing planned — add something/)).toBeInTheDocument();
  });

  test("adding a todo and checking it off persists to the store", async () => {
    const user = userEvent.setup();
    renderToday();
    await user.type(screen.getByLabelText("Add a to-do"), "Water the plants{Enter}");
    expect(today()?.todos?.[0]).toMatchObject({ text: "Water the plants", done: false });

    await user.click(screen.getByRole("checkbox", { name: "Water the plants" }));
    expect(today()?.todos?.[0]?.done).toBe(true);
  });
});

describe("autosave text fields", () => {
  test("what-happened autosaves on blur", async () => {
    const user = userEvent.setup();
    renderToday();
    const box = screen.getByPlaceholderText("How did today go?");
    await user.type(box, "A quiet, good day");
    await user.tab(); // blur flushes the debounce
    expect(today()?.whatHappened).toBe("A quiet, good day");
  });

  test("what-happened autosaves without blur after the debounce window", async () => {
    const user = userEvent.setup();
    renderToday();
    await user.type(screen.getByPlaceholderText("Something small counts."), "Tea");
    await waitFor(() => expect(today()?.gratefulFor).toBe("Tea"), { timeout: 2000 });
  });

  test("notes for today is directly editable on the daily page (CRUD, not read-only)", async () => {
    const user = userEvent.setup();
    renderToday();
    const box = screen.getByPlaceholderText("A gentle reminder, an intention, anything.");
    await user.type(box, "Take it slow.");
    await user.tab();
    expect(today()?.notesForToday).toBe("Take it slow.");
  });
});

describe("habits on the daily page", () => {
  test("seeded habits render and toggle", async () => {
    const user = userEvent.setup();
    renderToday();
    const habitId = useJournalStore.getState().journal!.habits[0]!.id;
    await user.click(screen.getByRole("checkbox", { name: "Drinking cranberry juice" }));
    expect(today()?.habits?.[habitId]).toBe(true);
  });

  test("archived habits leave the daily page but keep history", async () => {
    const journal = useJournalStore.getState().journal!;
    const laundry = journal.habits.find((h) => h.name === "Laundry")!;
    useJournalStore.getState().updateDay(todayKey(), (d) => ({
      ...d,
      habits: { [laundry.id]: true },
    }));
    useJournalStore.getState().setHabitArchived(laundry.id, true);

    renderToday();
    expect(screen.queryByRole("checkbox", { name: "Laundry" })).not.toBeInTheDocument();
    expect(today()?.habits?.[laundry.id]).toBe(true); // history intact
  });
});

describe("schedule: Plan vs Actual, full CRUD directly on the daily page", () => {
  test("a plan block set the night before renders in the Plan editor's timeline", () => {
    useJournalStore.getState().updateDay(todayKey(), (d) => ({
      ...d,
      schedulePlan: [{ id: "s1", label: "Morning walk", start: "07:30", end: "08:00" }],
    }));
    renderToday();
    expect(within(planCard()).getByText("Morning walk")).toBeInTheDocument();
    expect(within(planCard()).getByText("07:30–08:00")).toBeInTheDocument();
  });

  test("adding a block to Actual does not touch Plan, and vice versa", async () => {
    const user = userEvent.setup();
    renderToday();

    const plan = planCard();
    await user.click(within(plan).getByRole("button", { name: "+ Add" }));
    await user.type(within(plan).getByLabelText("What is it?"), "Deep work");
    await user.type(within(plan).getByLabelText("Starts"), "09:00");
    await user.type(within(plan).getByLabelText("Ends"), "11:00");
    await user.click(within(plan).getByRole("button", { name: "Add block" }));

    expect(today()?.schedulePlan).toHaveLength(1);
    expect(today()?.scheduleActual ?? []).toHaveLength(0);

    const actual = actualCard();
    await user.click(within(actual).getByRole("button", { name: "+ Add" }));
    await user.type(within(actual).getByLabelText("What is it?"), "Deep work (ran short)");
    await user.type(within(actual).getByLabelText("Starts"), "09:15");
    await user.type(within(actual).getByLabelText("Ends"), "10:30");
    await user.click(within(actual).getByRole("button", { name: "Add block" }));

    expect(today()?.schedulePlan).toHaveLength(1);
    expect(today()?.scheduleActual).toHaveLength(1);
    expect(today()?.scheduleActual?.[0]?.label).toBe("Deep work (ran short)");
  });

  test("tapping an existing block opens a popover to edit or delete it", async () => {
    useJournalStore.getState().updateDay(todayKey(), (d) => ({
      ...d,
      schedulePlan: [{ id: "s1", label: "Gym", start: "07:00", end: "08:00" }],
    }));
    const user = userEvent.setup();
    renderToday();
    const plan = planCard();

    await user.click(within(plan).getByRole("button", { name: /Gym, 07:00 to 08:00/ }));
    const labelInput = within(plan).getByLabelText("What is it?");
    await user.clear(labelInput);
    await user.type(labelInput, "Gym (moved)");
    await user.click(within(plan).getByRole("button", { name: "Save block" }));
    expect(today()?.schedulePlan?.[0]?.label).toBe("Gym (moved)");

    await user.click(within(plan).getByRole("button", { name: /Gym \(moved\), 07:00 to 08:00/ }));
    await user.click(within(plan).getByRole("button", { name: "Delete block" }));
    expect(today()?.schedulePlan).toHaveLength(0);
  });
});

describe("meals: Plan vs Actual, both editable on the daily page", () => {
  test("plan and actual meal fields save independently", async () => {
    const user = userEvent.setup();
    renderToday();

    await user.type(screen.getByLabelText("Breakfast plan"), "Overnight oats");
    await user.tab();
    expect(today()?.mealPlan?.breakfast).toBe("Overnight oats");

    await user.type(screen.getByLabelText("Breakfast"), "Toast instead");
    await user.tab();
    expect(today()?.meals?.breakfast).toBe("Toast instead");
    expect(today()?.mealPlan?.breakfast).toBe("Overnight oats"); // untouched
  });
});
