import { describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ScheduleBlockEditor } from "../src/components/shared/ScheduleBlockEditor";
import type { ScheduleBlock } from "../src/lib/model";

const GYM: ScheduleBlock = { id: "s1", label: "Gym", start: "07:00", end: "08:00" };

// This jsdom setup has no global PointerEvent constructor, and MouseEvent
// hardcodes clientX/clientY to 0 regardless of the init dict — but React
// dispatches by the event's `.type` string, not its constructor, so a
// MouseEvent typed "pointerdown"/"pointermove"/"pointerup" with clientY
// and pointerId forced on afterwards still reaches the pointer handlers.
function firePointer(type: string, target: Element, clientY: number, pointerId = 1) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, "clientY", { value: clientY, configurable: true });
  Object.defineProperty(event, "pointerId", { value: pointerId, configurable: true });
  fireEvent(target, event);
}

describe("ScheduleBlockEditor — add via popover", () => {
  test("+ Add opens a popover; filling it in adds a block to the timeline", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ScheduleBlockEditor idPrefix="t" schedule={[]} onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "+ Add" }));
    await user.type(screen.getByLabelText("What is it?"), "Standup");
    await user.type(screen.getByLabelText("Starts"), "09:00");
    await user.type(screen.getByLabelText("Ends"), "09:15");
    await user.click(screen.getByRole("button", { name: "Add block" }));

    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ label: "Standup", start: "09:00", end: "09:15" }),
    ]);
  });

  test("Save is disabled until label, start, and end are all filled", async () => {
    const user = userEvent.setup();
    render(<ScheduleBlockEditor idPrefix="t" schedule={[]} onChange={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "+ Add" }));
    expect(screen.getByRole("button", { name: "Add block" })).toBeDisabled();
    await user.type(screen.getByLabelText("What is it?"), "Standup");
    expect(screen.getByRole("button", { name: "Add block" })).toBeDisabled();
  });

  test("an end time before the start time is rejected with a visible error", async () => {
    const user = userEvent.setup();
    render(<ScheduleBlockEditor idPrefix="t" schedule={[]} onChange={vi.fn()} />);
    await user.click(screen.getByRole("button", { name: "+ Add" }));
    await user.type(screen.getByLabelText("What is it?"), "Standup");
    await user.type(screen.getByLabelText("Starts"), "09:00");
    await user.type(screen.getByLabelText("Ends"), "08:00");
    expect(screen.getByRole("alert")).toHaveTextContent("End must be after start.");
    expect(screen.getByRole("button", { name: "Add block" })).toBeDisabled();
  });

  test("Cancel closes the popover without adding a block", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ScheduleBlockEditor idPrefix="t" schedule={[]} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: "+ Add" }));
    await user.type(screen.getByLabelText("What is it?"), "Standup");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("ScheduleBlockEditor — edit and delete via popover", () => {
  test("tapping a block opens it pre-filled; saving updates it in place", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ScheduleBlockEditor idPrefix="t" schedule={[GYM]} onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: /Gym, 07:00 to 08:00/ }));
    expect(screen.getByLabelText("What is it?")).toHaveValue("Gym");
    const labelInput = screen.getByLabelText("What is it?");
    await user.clear(labelInput);
    await user.type(labelInput, "Gym (moved)");
    await user.click(screen.getByRole("button", { name: "Save block" }));

    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ id: "s1", label: "Gym (moved)" }),
    ]);
  });

  test("Delete removes the block", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<ScheduleBlockEditor idPrefix="t" schedule={[GYM]} onChange={onChange} />);
    await user.click(screen.getByRole("button", { name: /Gym, 07:00 to 08:00/ }));
    await user.click(screen.getByRole("button", { name: "Delete block" }));
    expect(onChange).toHaveBeenCalledWith([]);
  });
});

describe("ScheduleBlockEditor — drag to move", () => {
  test("dragging a block down shifts its start and end by the snapped delta, preserving duration", () => {
    const onChange = vi.fn();
    render(<ScheduleBlockEditor idPrefix="t" schedule={[GYM]} onChange={onChange} />);
    const handle = screen.getByRole("button", { name: /Gym, 07:00 to 08:00/ });

    firePointer("pointerdown", handle, 100);
    firePointer("pointermove", handle, 130); // +30px = +30min at 1px/min
    firePointer("pointerup", handle, 130);

    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ start: "07:30", end: "08:30" }),
    ]);
  });

  test("a small jitter below the drag threshold is treated as a tap, opening the popover instead", () => {
    const onChange = vi.fn();
    render(<ScheduleBlockEditor idPrefix="t" schedule={[GYM]} onChange={onChange} />);
    const handle = screen.getByRole("button", { name: /Gym, 07:00 to 08:00/ });

    firePointer("pointerdown", handle, 100);
    firePointer("pointermove", handle, 102); // 2px, below threshold
    firePointer("pointerup", handle, 102);

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  test("the drag delta snaps to 15-minute increments", () => {
    const onChange = vi.fn();
    render(<ScheduleBlockEditor idPrefix="t" schedule={[GYM]} onChange={onChange} />);
    const handle = screen.getByRole("button", { name: /Gym, 07:00 to 08:00/ });

    firePointer("pointerdown", handle, 100);
    firePointer("pointermove", handle, 122); // 22px → snaps to 15
    firePointer("pointerup", handle, 122);

    expect(onChange).toHaveBeenCalledWith([
      expect.objectContaining({ start: "07:15", end: "08:15" }),
    ]);
  });
});

describe("ScheduleBlockEditor — empty state", () => {
  test("shows the empty hint when there are no blocks", () => {
    render(
      <ScheduleBlockEditor
        idPrefix="t"
        schedule={[]}
        onChange={vi.fn()}
        emptyHint="Nothing planned yet."
      />,
    );
    expect(screen.getByText("Nothing planned yet.")).toBeInTheDocument();
  });
});
