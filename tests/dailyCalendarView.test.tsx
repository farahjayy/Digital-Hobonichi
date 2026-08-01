import { beforeEach, describe, expect, test } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DailyCalendarView } from "../src/components/views/DailyCalendarView";
import { useJournalStore } from "../src/store/journalStore";
import { formatDayLong, todayKey } from "../src/lib/dates";
import { bootFreshStore } from "./helpers";

beforeEach(bootFreshStore);

function todayCell() {
  return screen.getByRole("button", { name: formatDayLong(todayKey()) });
}

describe("Daily Calendar view", () => {
  test("tapping a day opens a schedule editor sheet for just that day", async () => {
    const user = userEvent.setup();
    render(<DailyCalendarView />);
    await user.click(todayCell());
    const dialog = screen.getByRole("dialog");
    expect(dialog).toBeInTheDocument();
    expect(within(dialog).getByRole("heading", { name: "Plan" })).toBeInTheDocument();
    expect(within(dialog).getByRole("heading", { name: "Actual" })).toBeInTheDocument();
  });

  test("adding a block from the sheet persists to that day's schedulePlan", async () => {
    const user = userEvent.setup();
    render(<DailyCalendarView />);
    await user.click(todayCell());

    const dialog = screen.getByRole("dialog");
    const plan = within(dialog).getByRole("heading", { name: "Plan" }).closest("section")!;
    await user.click(within(plan).getByRole("button", { name: "+ Add" }));
    await user.type(within(plan).getByLabelText("What is it?"), "Standup");
    await user.type(within(plan).getByLabelText("Starts"), "09:00");
    await user.type(within(plan).getByLabelText("Ends"), "09:15");
    await user.click(within(plan).getByRole("button", { name: "Add block" }));

    const stored = useJournalStore.getState().journal!.days[todayKey()];
    expect(stored?.schedulePlan?.[0]).toMatchObject({ label: "Standup" });
  });

  test("the day cell picks up a content dot once it has a schedule", async () => {
    const user = userEvent.setup();
    render(<DailyCalendarView />);
    await user.click(todayCell());
    const dialog = screen.getByRole("dialog");
    const plan = within(dialog).getByRole("heading", { name: "Plan" }).closest("section")!;
    await user.click(within(plan).getByRole("button", { name: "+ Add" }));
    await user.type(within(plan).getByLabelText("What is it?"), "Standup");
    await user.type(within(plan).getByLabelText("Starts"), "09:00");
    await user.type(within(plan).getByLabelText("Ends"), "09:15");
    await user.click(within(plan).getByRole("button", { name: "Add block" }));
    await user.click(screen.getByRole("button", { name: "Close schedule editor" }));

    expect(
      screen.getByRole("button", { name: `${formatDayLong(todayKey())}, has a schedule` }),
    ).toBeInTheDocument();
  });

  test("closing the sheet unmounts it once the slide-down animation ends", async () => {
    const user = userEvent.setup();
    render(<DailyCalendarView />);
    await user.click(todayCell());
    await user.click(screen.getByRole("button", { name: "Close schedule editor" }));
    fireEvent.animationEnd(screen.getByRole("dialog"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
