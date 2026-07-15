import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NightEntryOverlay } from "../src/components/night/NightEntryOverlay";
import { useJournalStore } from "../src/store/journalStore";
import { todayKey, tomorrowKey } from "../src/lib/dates";
import { bootFreshStore } from "./helpers";

const tomorrow = () => useJournalStore.getState().journal!.days[tomorrowKey()];

beforeEach(bootFreshStore);

function renderOverlay(onClose = vi.fn()) {
  render(<NightEntryOverlay open onClose={onClose} />);
  return onClose;
}

async function clickNext(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Next" }));
}

describe("night entry stepper", () => {
  test("step 1 writes tomorrow's todos onto tomorrow's record", async () => {
    const user = userEvent.setup();
    renderOverlay();
    expect(screen.getByText("Tomorrow's to-dos")).toBeInTheDocument();
    await user.type(
      screen.getByLabelText("Add a to-do for tomorrow"),
      "Post office{Enter}",
    );
    expect(tomorrow()?.todos?.[0]?.text).toBe("Post office");
  });

  test("today's unchecked todos show as a read-only reminder", () => {
    useJournalStore.getState().updateDay(todayKey(), (d) => ({
      ...d,
      todos: [
        { id: "a", text: "Done thing", done: true },
        { id: "b", text: "Still open thing", done: false },
      ],
    }));
    renderOverlay();
    expect(screen.getByText(/Still open from today/)).toBeInTheDocument();
    expect(screen.getByText(/Still open thing/)).toBeInTheDocument();
    expect(screen.queryByText(/Done thing/)).not.toBeInTheDocument();
  });

  test("schedule step adds a block to tomorrow", async () => {
    const user = userEvent.setup();
    renderOverlay();
    await clickNext(user); // → schedule
    expect(screen.getByText("Tomorrow's schedule")).toBeInTheDocument();
    await user.type(screen.getByLabelText("What is it?"), "Gym");
    await user.type(screen.getByLabelText("Starts"), "07:00");
    await user.type(screen.getByLabelText("Ends"), "08:00");
    await user.click(screen.getByRole("button", { name: "Add block" }));
    expect(tomorrow()?.schedule?.[0]).toMatchObject({
      label: "Gym",
      start: "07:00",
      end: "08:00",
    });
  });

  test("catch-up step appears when today's reflection is empty, then Done says good night", async () => {
    const user = userEvent.setup();
    const onClose = renderOverlay();

    await clickNext(user); // schedule
    await clickNext(user); // meals
    expect(screen.getByText("Tomorrow's meal plan")).toBeInTheDocument();
    await clickNext(user); // notes
    expect(
      screen.getByRole("heading", { name: "Notes for tomorrow" }),
    ).toBeInTheDocument();
    await clickNext(user); // catch-up (today is empty)
    expect(screen.getByText("Before you sleep…")).toBeInTheDocument();
    expect(screen.getByLabelText("What happened today")).toBeInTheDocument();
    expect(screen.getByLabelText("Grateful for")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.getByText("Good night")).toBeInTheDocument();
    await waitFor(() => expect(onClose).toHaveBeenCalled(), { timeout: 3000 });
  });

  test("catch-up step is skipped entirely when today is already filled in", async () => {
    useJournalStore.getState().updateDay(todayKey(), (d) => ({
      ...d,
      whatHappened: "Wrote it all down",
      gratefulFor: "Rain sounds",
    }));
    const user = userEvent.setup();
    renderOverlay();
    await clickNext(user); // schedule
    await clickNext(user); // meals
    await clickNext(user); // notes
    // Notes must be the last step now.
    expect(
      screen.getByRole("heading", { name: "Notes for tomorrow" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument();
    expect(screen.queryByText("Before you sleep…")).not.toBeInTheDocument();
  });

  test("catch-up shows only the field that is still empty", async () => {
    useJournalStore.getState().updateDay(todayKey(), (d) => ({
      ...d,
      whatHappened: "Already written",
    }));
    const user = userEvent.setup();
    renderOverlay();
    await clickNext(user);
    await clickNext(user);
    await clickNext(user);
    await clickNext(user); // catch-up
    expect(screen.queryByLabelText("What happened today")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Grateful for")).toBeInTheDocument();
  });

  test("Back returns to the previous step without losing entries", async () => {
    const user = userEvent.setup();
    renderOverlay();
    await user.type(
      screen.getByLabelText("Add a to-do for tomorrow"),
      "Buy stamps{Enter}",
    );
    await clickNext(user);
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByText("Buy stamps")).toBeInTheDocument();
  });
});
