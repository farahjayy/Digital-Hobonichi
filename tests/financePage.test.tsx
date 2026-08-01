import { beforeEach, describe, expect, test } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { FinancePage } from "../src/components/finance/FinancePage";
import { useJournalStore } from "../src/store/journalStore";
import { toMonthKey } from "../src/lib/dates";
import { bootFreshStore } from "./helpers";

const thisMonth = () => toMonthKey(new Date());
const monthEntries = () => useJournalStore.getState().journal!.finance[thisMonth()]?.entries ?? [];

beforeEach(bootFreshStore);

describe("quick add", () => {
  test("valid text creates an entry for the current month and clears the input", async () => {
    const user = userEvent.setup();
    render(<FinancePage />);
    const input = screen.getByLabelText("Quick add: amount, description, category");
    await user.type(input, "15, nasi lemak, food{Enter}");

    expect(monthEntries()).toHaveLength(1);
    expect(monthEntries()[0]).toMatchObject({ amount: 15, category: "food", note: "nasi lemak" });
    expect(input).toHaveValue("");
  });

  test("invalid text shows an inline error and adds nothing", async () => {
    const user = userEvent.setup();
    render(<FinancePage />);
    await user.type(
      screen.getByLabelText("Quick add: amount, description, category"),
      "not a valid line{Enter}",
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Format: amount, description, category");
    expect(monthEntries()).toHaveLength(0);
  });

  test("a note containing commas still parses correctly", async () => {
    const user = userEvent.setup();
    render(<FinancePage />);
    await user.type(
      screen.getByLabelText("Quick add: amount, description, category"),
      "42, coffee, cake and chat, food{Enter}",
    );
    expect(monthEntries()[0]?.note).toBe("coffee, cake and chat");
  });
});

describe("detailed add form", () => {
  test("adding via the form writes the same entry list as quick add", async () => {
    const user = userEvent.setup();
    render(<FinancePage />);
    await user.type(screen.getByLabelText("Amount"), "45");
    await user.type(screen.getByLabelText("Category"), "Transport");
    await user.type(screen.getByLabelText("Note (optional)"), "Petrol");
    await user.click(screen.getByRole("button", { name: "Add entry" }));

    expect(monthEntries()).toHaveLength(1);
    expect(monthEntries()[0]).toMatchObject({ amount: 45, category: "Transport", note: "Petrol" });
  });

  test("zero amount or empty category does not add an entry", async () => {
    const user = userEvent.setup();
    render(<FinancePage />);
    await user.click(screen.getByRole("button", { name: "Add entry" }));
    expect(monthEntries()).toHaveLength(0);
  });
});

describe("category chips and totals", () => {
  test("chips are generated dynamically from this month's categories, filtering the ledger and total", async () => {
    const user = userEvent.setup();
    render(<FinancePage />);
    await user.type(
      screen.getByLabelText("Quick add: amount, description, category"),
      "10, lunch, Food{Enter}",
    );
    await user.type(
      screen.getByLabelText("Quick add: amount, description, category"),
      "20, petrol, Transport{Enter}",
    );
    await user.type(
      screen.getByLabelText("Quick add: amount, description, category"),
      "5, snack, Food{Enter}",
    );

    expect(screen.getByRole("button", { name: "Food" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Transport" })).toBeInTheDocument();
    expect(screen.getByText("RM 35.00")).toBeInTheDocument(); // total across all

    await user.click(screen.getByRole("button", { name: "Food" }));
    expect(screen.getByText("RM 15.00")).toBeInTheDocument();
    expect(screen.getByText("2 entries")).toBeInTheDocument();
  });

  test("empty state message shows when nothing is logged", () => {
    render(<FinancePage />);
    expect(screen.getByText("Nothing logged here yet.")).toBeInTheDocument();
  });
});

describe("edit and delete (full CRUD)", () => {
  test("editing an entry via the pencil icon updates it in place", async () => {
    const user = userEvent.setup();
    render(<FinancePage />);
    await user.type(
      screen.getByLabelText("Quick add: amount, description, category"),
      "10, lunch, Food{Enter}",
    );
    await user.click(screen.getByRole("button", { name: /Edit entry: lunch/ }));
    expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument();

    const amountInput = screen.getByLabelText("Amount");
    await user.clear(amountInput);
    await user.type(amountInput, "12.5");
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    expect(monthEntries()).toHaveLength(1);
    expect(monthEntries()[0]?.amount).toBe(12.5);
  });

  test("cancelling an edit leaves the entry untouched", async () => {
    const user = userEvent.setup();
    render(<FinancePage />);
    await user.type(
      screen.getByLabelText("Quick add: amount, description, category"),
      "10, lunch, Food{Enter}",
    );
    await user.click(screen.getByRole("button", { name: /Edit entry: lunch/ }));
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("button", { name: "Add entry" })).toBeInTheDocument();
    expect(monthEntries()[0]?.amount).toBe(10);
  });

  test("deleting an entry removes it from the ledger", async () => {
    const user = userEvent.setup();
    render(<FinancePage />);
    await user.type(
      screen.getByLabelText("Quick add: amount, description, category"),
      "10, lunch, Food{Enter}",
    );
    await user.click(screen.getByRole("button", { name: /Delete entry: lunch/ }));
    expect(monthEntries()).toHaveLength(0);
    expect(screen.getByText("Nothing logged here yet.")).toBeInTheDocument();
  });
});

describe("paste from notes (bulk import)", () => {
  test("pasting recognized text shows a live preview count and imports on click", async () => {
    const user = userEvent.setup();
    render(<FinancePage />);
    await user.click(screen.getByRole("button", { name: "Paste from notes" }));

    const textarea = screen.getByLabelText("Paste finance notes");
    await user.type(
      textarea,
      "20 July, Monday{Enter}7, nasi goreng, food{Enter}3.5, jagung, food",
    );
    expect(screen.getByText("Found 2 entries.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Import 2 entries" }));
    expect(screen.getByText("Imported 2 entries.")).toBeInTheDocument();
    expect(textarea).toHaveValue("");
  });

  test("unparseable lines are listed as skipped without blocking the valid ones", async () => {
    const user = userEvent.setup();
    render(<FinancePage />);
    await user.click(screen.getByRole("button", { name: "Paste from notes" }));
    const textarea = screen.getByLabelText("Paste finance notes");
    await user.type(textarea, "20 July{Enter}7, nasi goreng, food{Enter}garbage line");

    expect(screen.getByText(/Found 1 entry, 1 line skipped\./)).toBeInTheDocument();
    expect(screen.getByText(/Line 3: Couldn't understand/)).toBeInTheDocument();
  });

  test("the import button is disabled when nothing parses", async () => {
    const user = userEvent.setup();
    render(<FinancePage />);
    await user.click(screen.getByRole("button", { name: "Paste from notes" }));
    expect(screen.getByRole("button", { name: "Import entries" })).toBeDisabled();
  });
});

describe("month navigation", () => {
  test("entries added this month are not visible after navigating to next month", async () => {
    const user = userEvent.setup();
    render(<FinancePage />);
    await user.type(
      screen.getByLabelText("Quick add: amount, description, category"),
      "10, lunch, Food{Enter}",
    );
    await user.click(screen.getByRole("button", { name: "Next month" }));
    expect(screen.getByText("Nothing logged here yet.")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Previous month" }));
    expect(screen.getByText("lunch")).toBeInTheDocument();
  });
});
