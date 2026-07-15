import { beforeEach, describe, expect, test, vi } from "vitest";
import { useJournalStore } from "../src/store/journalStore";
import { createSeedJournal } from "../src/lib/model";
import { bootFreshStore } from "./helpers";

vi.mock("../src/lib/sync/googleAuth", () => ({
  requestToken: vi.fn(async () => "test-token"),
  clearToken: vi.fn(),
  hasValidToken: vi.fn(() => true),
}));

vi.mock("../src/lib/sync/driveClient", () => ({
  findJournalFile: vi.fn(async () => null),
  downloadJournal: vi.fn(),
  createJournalFile: vi.fn(async () => "file-1"),
  updateJournalFile: vi.fn(async () => undefined),
}));

import { useSyncStore } from "../src/lib/sync/syncEngine";
import { requestToken } from "../src/lib/sync/googleAuth";
import {
  createJournalFile,
  downloadJournal,
  findJournalFile,
  updateJournalFile,
} from "../src/lib/sync/driveClient";

beforeEach(async () => {
  await bootFreshStore();
  localStorage.clear();
  vi.clearAllMocks();
  useSyncStore.getState().disconnect();
  useSyncStore.setState({ clientId: "" });
  vi.mocked(findJournalFile).mockResolvedValue(null);
  vi.mocked(createJournalFile).mockResolvedValue("file-1");
});

describe("client id", () => {
  test("setClientId trims and persists to localStorage", () => {
    useSyncStore.getState().setClientId("  abc.apps.googleusercontent.com  ");
    expect(useSyncStore.getState().clientId).toBe("abc.apps.googleusercontent.com");
    expect(localStorage.getItem("hobonichi-client-id")).toBe(
      "abc.apps.googleusercontent.com",
    );
  });

  test("connect without a client id rejects", async () => {
    await expect(useSyncStore.getState().connect()).rejects.toThrow(/Client ID/i);
  });
});

describe("connect & first sync", () => {
  test("creates journal.json when Drive has none, then reports synced", async () => {
    useSyncStore.getState().setClientId("abc");
    await useSyncStore.getState().connect();

    expect(vi.mocked(requestToken)).toHaveBeenCalledWith("abc", true);
    expect(vi.mocked(createJournalFile)).toHaveBeenCalledOnce();
    expect(useSyncStore.getState().connected).toBe(true);
    expect(useSyncStore.getState().status).toBe("synced");
    expect(localStorage.getItem("hobonichi-drive-connected")).toBe("1");
  });

  test("pull merges a newer remote day into the local journal", async () => {
    const remote = createSeedJournal("2020-01-01T00:00:00.000Z");
    remote.days["2026-07-01"] = {
      whatHappened: "Written on the laptop",
      updatedAt: "2030-01-01T00:00:00.000Z",
    };
    vi.mocked(findJournalFile).mockResolvedValue("file-9");
    vi.mocked(downloadJournal).mockResolvedValue(remote);

    useSyncStore.getState().setClientId("abc");
    await useSyncStore.getState().connect();

    const local = useJournalStore.getState().journal!;
    expect(local.days["2026-07-01"]?.whatHappened).toBe("Written on the laptop");
    expect(useSyncStore.getState().status).toBe("synced");
  });

  test("pushes the merged journal back when local has newer content", async () => {
    useJournalStore.getState().updateDay("2026-07-02", (d) => ({
      ...d,
      mood: "great",
    }));
    const remote = createSeedJournal("2020-01-01T00:00:00.000Z");
    vi.mocked(findJournalFile).mockResolvedValue("file-9");
    vi.mocked(downloadJournal).mockResolvedValue(remote);

    useSyncStore.getState().setClientId("abc");
    await useSyncStore.getState().connect();

    expect(vi.mocked(updateJournalFile)).toHaveBeenCalledOnce();
    const pushed = vi.mocked(updateJournalFile).mock.calls[0]![2];
    expect(pushed.days["2026-07-02"]?.mood).toBe("great");
  });

  test("drive failure surfaces as error status without touching local data", async () => {
    vi.mocked(findJournalFile).mockRejectedValue(new Error("boom"));
    useSyncStore.getState().setClientId("abc");
    const before = useJournalStore.getState().journal;

    await useSyncStore.getState().connect().catch(() => undefined);
    await useSyncStore.getState().syncNow();

    expect(useSyncStore.getState().status).toBe("error");
    expect(useJournalStore.getState().journal).toBe(before);
  });
});

describe("disconnect", () => {
  test("clears the connection and status", async () => {
    useSyncStore.getState().setClientId("abc");
    await useSyncStore.getState().connect();
    useSyncStore.getState().disconnect();
    expect(useSyncStore.getState().connected).toBe(false);
    expect(useSyncStore.getState().status).toBe("not-connected");
    expect(localStorage.getItem("hobonichi-drive-connected")).toBeNull();
  });
});
