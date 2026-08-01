import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NightEntryOverlay } from "../src/components/night/NightEntryOverlay";
import { useJournalStore } from "../src/store/journalStore";
import { todayKey, tomorrowKey } from "../src/lib/dates";
import { bootFreshStore } from "./helpers";

// Step order: mood, energy, todos, schedule, meals, habits, journal, gratitude
// (today wrap-up) then tomorrowTodos, tomorrowSchedule, tomorrowMeals,
// tomorrowNotes (tomorrow setup) — 12 steps total.
const TODAY_STEPS = 8;

const today = () => useJournalStore.getState().journal!.days[todayKey()];
const tomorrow = () => useJournalStore.getState().journal!.days[tomorrowKey()];

beforeEach(bootFreshStore);

function renderOverlay(onClose = vi.fn()) {
  render(<NightEntryOverlay open onClose={onClose} />);
  return onClose;
}

async function next(user: ReturnType<typeof userEvent.setup>, times = 1) {
  for (let i = 0; i < times; i += 1) {
    await user.click(screen.getByRole("button", { name: "Next" }));
  }
}

describe("night entry — phases and stepper", () => {
  test("starts on the Mood step within the Today wrap-up phase", () => {
    renderOverlay();
    expect(screen.getByText("Today wrap-up")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Mood" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Step 1 of 12" })).toBeInTheDocument();
  });

  test("phase label switches to Tomorrow setup once past the 8 today steps", async () => {
    const user = userEvent.setup();
    renderOverlay();
    await next(user, TODAY_STEPS);
    expect(screen.getByText("Tomorrow setup")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Tomorrow's to-dos" })).toBeInTheDocument();
  });
});

describe("today wrap-up steps write onto today's record", () => {
  test("mood and energy selection", async () => {
    const user = userEvent.setup();
    renderOverlay();
    await user.click(screen.getByRole("button", { name: /good/ }));
    expect(today()?.mood).toBe("good");

    await next(user);
    await user.click(screen.getByRole("button", { name: "high" }));
    expect(today()?.energy).toBe("high");
  });

  test("checking off today's to-dos", async () => {
    useJournalStore.getState().updateDay(todayKey(), (d) => ({
      ...d,
      todos: [{ id: "t1", text: "Buy milk", done: false }],
    }));
    const user = userEvent.setup();
    renderOverlay();
    await next(user, 2); // mood, energy → todos
    expect(screen.getByRole("heading", { name: "Today's to-dos" })).toBeInTheDocument();
    await user.click(screen.getByRole("checkbox", { name: "Buy milk" }));
    expect(today()?.todos?.[0]?.done).toBe(true);
  });

  test("today's schedule shows Plan and Actual editors, both writable independently", async () => {
    const user = userEvent.setup();
    renderOverlay();
    await next(user, 3); // → schedule
    expect(screen.getByRole("heading", { name: "Today's schedule" })).toBeInTheDocument();

    const actual = screen.getByRole("heading", { name: "Actual" }).closest("section")!;
    await user.click(within(actual).getByRole("button", { name: "+ Add" }));
    await user.type(within(actual).getByLabelText("What is it?"), "Gym (ran late)");
    await user.type(within(actual).getByLabelText("Starts"), "07:15");
    await user.type(within(actual).getByLabelText("Ends"), "08:10");
    await user.click(within(actual).getByRole("button", { name: "Add block" }));

    expect(today()?.scheduleActual?.[0]?.label).toBe("Gym (ran late)");
    expect(today()?.schedulePlan ?? []).toHaveLength(0);
  });

  test("what I actually ate saves to today's meals", async () => {
    const user = userEvent.setup();
    renderOverlay();
    await next(user, 4); // → meals
    expect(screen.getByRole("heading", { name: "What I actually ate" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Breakfast"), "Toast");
    await user.tab();
    expect(today()?.meals?.breakfast).toBe("Toast");
  });

  test("habit check-off", async () => {
    const user = userEvent.setup();
    renderOverlay();
    await next(user, 5); // → habits
    const habitId = useJournalStore.getState().journal!.habits[0]!.id;
    await user.click(screen.getByRole("checkbox", { name: "Drinking cranberry juice" }));
    expect(today()?.habits?.[habitId]).toBe(true);
  });

  test("journal and gratitude steps", async () => {
    const user = userEvent.setup();
    renderOverlay();
    await next(user, 6); // → journal
    await user.type(screen.getByLabelText("What happened today"), "A good day");
    await user.tab();
    expect(today()?.whatHappened).toBe("A good day");

    await next(user); // → gratitude
    await user.type(screen.getByLabelText("Grateful for"), "Sunshine");
    await user.tab();
    expect(today()?.gratefulFor).toBe("Sunshine");
  });
});

describe("tomorrow setup steps write onto tomorrow's record", () => {
  test("tomorrow's to-dos, with today's unchecked todos shown as a reminder", async () => {
    useJournalStore.getState().updateDay(todayKey(), (d) => ({
      ...d,
      todos: [
        { id: "a", text: "Done thing", done: true },
        { id: "b", text: "Still open thing", done: false },
      ],
    }));
    const user = userEvent.setup();
    renderOverlay();
    await next(user, TODAY_STEPS);
    expect(screen.getByText(/Still open from today/)).toBeInTheDocument();
    expect(screen.getByText(/Still open thing/)).toBeInTheDocument();
    expect(screen.queryByText(/Done thing/)).not.toBeInTheDocument();

    await user.type(
      screen.getByLabelText("Add a to-do for tomorrow"),
      "Post office{Enter}",
    );
    expect(tomorrow()?.todos?.[0]?.text).toBe("Post office");
  });

  test("tomorrow's schedule sets tomorrow's plan only", async () => {
    const user = userEvent.setup();
    renderOverlay();
    await next(user, TODAY_STEPS + 1); // → tomorrowSchedule
    expect(screen.getByRole("heading", { name: "Tomorrow's schedule" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "+ Add" }));
    await user.type(screen.getByLabelText("What is it?"), "Gym");
    await user.type(screen.getByLabelText("Starts"), "07:00");
    await user.type(screen.getByLabelText("Ends"), "08:00");
    await user.click(screen.getByRole("button", { name: "Add block" }));
    expect(tomorrow()?.schedulePlan?.[0]).toMatchObject({
      label: "Gym",
      start: "07:00",
      end: "08:00",
    });
  });

  test("tomorrow's meal plan", async () => {
    const user = userEvent.setup();
    renderOverlay();
    await next(user, TODAY_STEPS + 2); // → tomorrowMeals
    expect(screen.getByRole("heading", { name: "Tomorrow's meal plan" })).toBeInTheDocument();
    await user.type(screen.getByLabelText("Breakfast plan"), "Overnight oats");
    await user.tab();
    expect(tomorrow()?.mealPlan?.breakfast).toBe("Overnight oats");
  });

  test("notes for tomorrow is the final step; Done shows the good-night moment and closes", async () => {
    const user = userEvent.setup();
    const onClose = renderOverlay();
    await next(user, TODAY_STEPS + 3); // → tomorrowNotes (last)
    expect(screen.getByRole("heading", { name: "Notes for tomorrow" })).toBeInTheDocument();
    await user.type(
      screen.getByLabelText("Notes for tomorrow"),
      "Take it easy tomorrow.",
    );
    await user.tab();
    expect(tomorrow()?.notesForToday).toBe("Take it easy tomorrow.");

    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByText("Good night")).toBeInTheDocument();
    await waitFor(() => expect(onClose).toHaveBeenCalled(), { timeout: 3000 });
  });
});

describe("navigation", () => {
  test("Back returns to the previous step without losing entries", async () => {
    const user = userEvent.setup();
    renderOverlay();
    await next(user, 2); // → todos
    await user.type(screen.getByLabelText("Add a to-do"), "Water plants{Enter}");
    await next(user); // → schedule
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { name: "Today's to-dos" })).toBeInTheDocument();
    expect(screen.getByText("Water plants")).toBeInTheDocument();
  });

  test("Back is hidden on the first step", () => {
    renderOverlay();
    expect(screen.queryByRole("button", { name: "Back" })).not.toBeInTheDocument();
  });
});
