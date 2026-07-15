import { create } from "zustand";
import { useJournalStore, flushJournalPersist } from "../../store/journalStore";
import { clearToken, requestToken } from "./googleAuth";
import {
  createJournalFile,
  downloadJournal,
  findJournalFile,
  updateJournalFile,
} from "./driveClient";
import { mergeJournals } from "./merge";
import type { SyncStatus } from "../../components/ui/SyncDot";

const CLIENT_ID_KEY = "hobonichi-client-id";
const CONNECTED_KEY = "hobonichi-drive-connected";
const PUSH_DEBOUNCE_MS = 10_000;
const PULL_THROTTLE_MS = 60_000;
const BACKOFF_STEPS_MS = [5_000, 15_000, 60_000, 300_000];

interface SyncState {
  status: SyncStatus;
  clientId: string;
  connected: boolean;
  setClientId: (id: string) => void;
  connect: () => Promise<void>;
  disconnect: () => void;
  syncNow: () => Promise<void>;
}

export function getStoredClientId(): string {
  try {
    return localStorage.getItem(CLIENT_ID_KEY) ?? "";
  } catch {
    return "";
  }
}

function isConnectedStored(): boolean {
  try {
    return localStorage.getItem(CONNECTED_KEY) === "1";
  } catch {
    return false;
  }
}

let fileId: string | null = null;
let pushTimer: ReturnType<typeof setTimeout> | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let backoffIndex = 0;
let lastPullAt = 0;
let applyingRemote = false;
let syncing = false;

export const useSyncStore = create<SyncState>((set, get) => ({
  status: isConnectedStored() ? "offline" : "not-connected",
  clientId: getStoredClientId(),
  connected: isConnectedStored(),

  setClientId: (id) => {
    try {
      localStorage.setItem(CLIENT_ID_KEY, id.trim());
    } catch {
      // localStorage unavailable — keep in memory only
    }
    set({ clientId: id.trim() });
  },

  connect: async () => {
    const { clientId } = get();
    if (!clientId) throw new Error("Enter your Google OAuth Client ID first");
    set({ status: "syncing" });
    try {
      await requestToken(clientId, true);
      try {
        localStorage.setItem(CONNECTED_KEY, "1");
      } catch {
        // non-fatal
      }
      set({ connected: true });
      await runSync({ interactive: true, ignoreThrottle: true });
    } catch (error) {
      set({ status: "error" });
      throw error;
    }
  },

  disconnect: () => {
    clearToken();
    fileId = null;
    try {
      localStorage.removeItem(CONNECTED_KEY);
    } catch {
      // non-fatal
    }
    set({ connected: false, status: "not-connected" });
  },

  syncNow: () => runSync({ interactive: true, ignoreThrottle: true }),
}));

function setStatus(status: SyncStatus): void {
  useSyncStore.setState({ status });
}

async function getToken(interactive: boolean): Promise<string> {
  const { clientId } = useSyncStore.getState();
  if (!clientId) throw new Error("Missing client ID");
  try {
    return await requestToken(clientId, false);
  } catch (silentError) {
    if (!interactive) throw silentError;
    return requestToken(clientId, true);
  }
}

interface SyncOptions {
  /** Allow the Google consent popup when silent token refresh fails. */
  interactive: boolean;
  ignoreThrottle: boolean;
}

/** Full sync cycle: pull remote, merge, save locally, push back if needed. */
async function runSync(options: SyncOptions): Promise<void> {
  const { connected } = useSyncStore.getState();
  if (!connected || syncing) return;
  if (!navigator.onLine) {
    setStatus("offline");
    return;
  }
  if (!options.ignoreThrottle && Date.now() - lastPullAt < PULL_THROTTLE_MS) return;

  syncing = true;
  setStatus("syncing");
  try {
    await flushJournalPersist();
    const token = await getToken(options.interactive);
    const local = useJournalStore.getState().journal;
    if (!local) return;

    fileId = fileId ?? (await findJournalFile(token));
    if (!fileId) {
      fileId = await createJournalFile(token, local);
    } else {
      const remote = await downloadJournal(token, fileId);
      const { merged, changedVsLocal, changedVsRemote } = mergeJournals(local, remote);
      if (changedVsLocal) {
        applyingRemote = true;
        try {
          useJournalStore.getState().replaceJournal(merged);
        } finally {
          applyingRemote = false;
        }
      }
      if (changedVsRemote) {
        await updateJournalFile(token, fileId, merged);
      }
    }
    lastPullAt = Date.now();
    backoffIndex = 0;
    setStatus("synced");
  } catch (error) {
    console.error("Sync failed", error);
    setStatus(navigator.onLine ? "error" : "offline");
    scheduleRetry();
  } finally {
    syncing = false;
  }
}

/** Push-only cycle used after local edits (conflicts are handled by pull-merge). */
async function runPush(): Promise<void> {
  const { connected } = useSyncStore.getState();
  if (!connected || syncing) {
    if (connected) schedulePush();
    return;
  }
  if (!navigator.onLine) {
    setStatus("offline");
    return;
  }
  syncing = true;
  setStatus("syncing");
  try {
    await flushJournalPersist();
    const token = await getToken(false);
    const local = useJournalStore.getState().journal;
    if (!local) return;
    fileId = fileId ?? (await findJournalFile(token));
    if (!fileId) {
      fileId = await createJournalFile(token, local);
    } else {
      await updateJournalFile(token, fileId, local);
    }
    backoffIndex = 0;
    setStatus("synced");
  } catch (error) {
    console.error("Push failed", error);
    setStatus(navigator.onLine ? "error" : "offline");
    scheduleRetry();
  } finally {
    syncing = false;
  }
}

function schedulePush(): void {
  if (!useSyncStore.getState().connected) return;
  if (pushTimer) clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    pushTimer = null;
    void runPush();
  }, PUSH_DEBOUNCE_MS);
}

function scheduleRetry(): void {
  if (retryTimer) clearTimeout(retryTimer);
  const delay = BACKOFF_STEPS_MS[Math.min(backoffIndex, BACKOFF_STEPS_MS.length - 1)]!;
  backoffIndex += 1;
  retryTimer = setTimeout(() => {
    retryTimer = null;
    void runSync({ interactive: false, ignoreThrottle: true });
  }, delay);
}

let engineStarted = false;

/** Wire the engine to the journal store and window events. Idempotent. */
export function startSyncEngine(): void {
  if (engineStarted) return;
  engineStarted = true;

  useJournalStore.subscribe((state, prev) => {
    if (state.journal !== prev.journal && prev.journal !== null && !applyingRemote) {
      schedulePush();
    }
  });

  window.addEventListener(
    "focus",
    () => void runSync({ interactive: false, ignoreThrottle: false }),
  );
  window.addEventListener(
    "online",
    () => void runSync({ interactive: false, ignoreThrottle: true }),
  );
  window.addEventListener("offline", () => {
    if (useSyncStore.getState().connected) setStatus("offline");
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && pushTimer) {
      clearTimeout(pushTimer);
      pushTimer = null;
      void runPush();
    }
  });

  if (useSyncStore.getState().connected) {
    void runSync({ interactive: false, ignoreThrottle: true });
  }
}
