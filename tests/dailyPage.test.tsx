import { beforeEach, describe, expect, test } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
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

describe("night-planned content renders read-only", () => {
  test("schedule and notes from last night appear on the page", () => {
    useJournalStore.getState().updateDay(todayKey(), (d) => ({
      ...d,
      schedule: [{ id: "s1", label: "Morning walk", start: "07:30", end: "08:00" }],
      notesForToday: "Take it slow.",
    }));
    renderToday();
    expect(screen.getByText("Morning walk")).toBeInTheDocument();
    expect(screen.getByText("07:30–08:00")).toBeInTheDocument();
    expect(screen.getByText("Take it slow.")).toBeInTheDocument();
  });
});
