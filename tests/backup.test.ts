import { afterEach, describe, expect, test, vi } from "vitest";
import { downloadBackup, importBackup } from "../src/lib/backup";
import { createSeedJournal } from "../src/lib/model";
import { todayKey } from "../src/lib/dates";

function fileOf(content: string): File {
  return new File([content], "backup.json", { type: "application/json" });
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("downloadBackup", () => {
  test("downloads a dated JSON file", () => {
    const createObjectURL = vi.fn(() => "blob:mock");
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);

    downloadBackup(createSeedJournal());

    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock");
    vi.unstubAllGlobals();
  });

  test("file name embeds today's date", () => {
    const createObjectURL = vi.fn(() => "blob:mock");
    vi.stubGlobal("URL", { createObjectURL, revokeObjectURL: vi.fn() });
    let downloadName = "";
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloadName = this.download;
    });

    downloadBackup(createSeedJournal());
    expect(downloadName).toBe(`hobonichi-backup-${todayKey()}.json`);
    vi.unstubAllGlobals();
  });
});

describe("importBackup", () => {
  test("merges a valid backup section-by-section (newer side wins)", async () => {
    const current = createSeedJournal("2026-07-01T00:00:00.000Z");
    current.days["2026-07-10"] = {
      whatHappened: "Current version",
      updatedAt: "2026-07-12T00:00:00.000Z",
    };
    const backup = createSeedJournal("2026-07-01T00:00:00.000Z");
    backup.days["2026-07-10"] = {
      whatHappened: "Old backup version",
      updatedAt: "2026-07-05T00:00:00.000Z",
    };
    backup.days["2026-06-01"] = {
      gratefulFor: "Only in the backup",
      updatedAt: "2026-06-01T00:00:00.000Z",
    };

    const merged = await importBackup(fileOf(JSON.stringify(backup)), current);
    expect(merged.days["2026-07-10"]?.whatHappened).toBe("Current version");
    expect(merged.days["2026-06-01"]?.gratefulFor).toBe("Only in the backup");
  });

  test("rejects a file that is not JSON", async () => {
    await expect(
      importBackup(fileOf("definitely not json"), createSeedJournal()),
    ).rejects.toThrow(/isn't valid JSON/);
  });

  test("rejects JSON that is not a journal", async () => {
    await expect(
      importBackup(fileOf('{"hello":"world"}'), createSeedJournal()),
    ).rejects.toThrow(/doesn't look like a Hobonichi backup/);
  });
});
