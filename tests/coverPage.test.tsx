import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CoverPage } from "../src/components/cover/CoverPage";
import { useJournalStore } from "../src/store/journalStore";
import { bootFreshStore } from "./helpers";

// jsdom's canvas 2D context is a stub (no real image decoding), so the
// actual resize is mocked here; imageResize.test.ts covers the real math.
vi.mock("../src/lib/imageResize", () => ({
  resizeImageFile: vi.fn(async () => "data:image/jpeg;base64,mocked"),
}));

const cover = () => useJournalStore.getState().journal!.cover;

beforeEach(bootFreshStore);

describe("CoverPage", () => {
  test("shows an upload prompt when there's no photo yet", () => {
    render(<CoverPage />);
    expect(screen.getByText("Add a photo")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove photo" })).not.toBeInTheDocument();
  });

  test("choosing a photo resizes it and saves the result to the cover section", async () => {
    const user = userEvent.setup();
    render(<CoverPage />);
    const file = new File(["fake-bytes"], "photo.jpg", { type: "image/jpeg" });

    await user.upload(screen.getByLabelText("Choose a photo"), file);

    expect(cover().photoDataUrl).toBe("data:image/jpeg;base64,mocked");
    expect(await screen.findByRole("button", { name: "Remove photo" })).toBeInTheDocument();
  });

  test("removing the photo clears it and restores the upload prompt", async () => {
    const user = userEvent.setup();
    useJournalStore.getState().updateCover({ photoDataUrl: "data:image/jpeg;base64,x" });
    render(<CoverPage />);

    await user.click(screen.getByRole("button", { name: "Remove photo" }));

    expect(cover().photoDataUrl).toBeUndefined();
    expect(screen.getByText("Add a photo")).toBeInTheDocument();
  });

  test("editing the cover title autosaves", async () => {
    const user = userEvent.setup();
    render(<CoverPage />);
    await user.type(screen.getByLabelText("Cover title"), "Moments & memories");
    await user.tab();
    expect(cover().title).toBe("Moments & memories");
  });

  test("shows the current year", () => {
    render(<CoverPage />);
    expect(screen.getByText(String(new Date().getFullYear()))).toBeInTheDocument();
  });
});
