import { useRef, useState } from "react";
import { Card } from "../ui/Card";
import { PillButton } from "../ui/PillButton";
import { SyncDot } from "../ui/SyncDot";
import { useTheme } from "../../hooks/useTheme";
import { useJournal } from "../../hooks/useJournal";
import { useJournalStore } from "../../store/journalStore";
import { useSyncStore } from "../../lib/sync/syncEngine";
import { downloadBackup, importBackup } from "../../lib/backup";
import type { Settings } from "../../lib/model";
import "./views.css";

const THEME_OPTIONS: { value: Settings["theme"]; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export function SettingsScreen() {
  const { theme, setTheme } = useTheme();

  return (
    <>
      <h1 className="view-title">Settings</h1>

      <Card title="Appearance">
        <div className="pill-row" role="group" aria-label="Theme">
          {THEME_OPTIONS.map((opt) => (
            <PillButton
              key={opt.value}
              selected={theme === opt.value}
              onClick={() => setTheme(opt.value)}
            >
              {opt.label}
            </PillButton>
          ))}
        </div>
      </Card>

      <DriveCard />
      <BackupCard />

      <Card title="About">
        <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
          Hobonichi — a private, one-page-per-day journal inspired by the
          Hobonichi Techo. Your entries live on this device and, if connected,
          in a hidden folder of your own Google Drive. No accounts, no servers,
          no one else.
        </p>
      </Card>
    </>
  );
}

function DriveCard() {
  const status = useSyncStore((s) => s.status);
  const clientId = useSyncStore((s) => s.clientId);
  const connected = useSyncStore((s) => s.connected);
  const setClientId = useSyncStore((s) => s.setClientId);
  const connect = useSyncStore((s) => s.connect);
  const disconnect = useSyncStore((s) => s.disconnect);
  const syncNow = useSyncStore((s) => s.syncNow);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const handleConnect = async () => {
    setMessage("");
    setBusy(true);
    try {
      await connect();
      setMessage("Connected — your journal now syncs to your Drive.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not connect.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Google Drive sync">
      <p style={{ marginBottom: "var(--space-3)" }}>
        <SyncDot status={status} showLabel />
      </p>

      {!connected ? (
        <>
          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "0.9rem",
              marginBottom: "var(--space-3)",
            }}
          >
            Paste your Google OAuth Client ID (see the README for the one-time
            setup), then connect.
          </p>
          <div style={{ display: "grid", gap: "var(--space-3)" }}>
            <div>
              <label htmlFor="client-id" className="field-label">
                OAuth Client ID
              </label>
              <input
                id="client-id"
                className="text-input"
                value={clientId}
                placeholder="xxxxx.apps.googleusercontent.com"
                onChange={(e) => setClientId(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="night-btn primary"
              style={{ background: "var(--accent)" }}
              disabled={busy || !clientId.trim()}
              onClick={() => void handleConnect()}
            >
              {busy ? "Connecting…" : "Connect Google Drive"}
            </button>
          </div>
        </>
      ) : (
        <div className="pill-row">
          <PillButton
            selected={false}
            onClick={() => {
              setMessage("");
              void syncNow().catch(() => setMessage("Sync failed — tap to retry."));
            }}
          >
            Sync now
          </PillButton>
          <PillButton
            selected={false}
            onClick={() => {
              disconnect();
              setMessage("Disconnected. Your data stays on this device.");
            }}
          >
            Disconnect
          </PillButton>
        </div>
      )}

      {message ? (
        <p role="status" style={{ marginTop: "var(--space-3)", fontSize: "0.9rem" }}>
          {message}
        </p>
      ) : null}
    </Card>
  );
}

function BackupCard() {
  const journal = useJournal();
  const replaceJournal = useJournalStore((s) => s.replaceJournal);
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");

  const handleImport = async (file: File) => {
    try {
      const merged = await importBackup(file, journal);
      replaceJournal(merged);
      setMessage("Backup merged in — nothing newer was overwritten.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Import failed.");
    }
  };

  return (
    <Card title="Backup">
      <div className="pill-row">
        <PillButton selected={false} onClick={() => downloadBackup(journal)}>
          Download backup
        </PillButton>
        <PillButton selected={false} onClick={() => fileRef.current?.click()}>
          Import backup
        </PillButton>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="visually-hidden"
        aria-label="Import backup file"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleImport(file);
          e.target.value = "";
        }}
      />
      {message ? (
        <p role="status" style={{ marginTop: "var(--space-3)", fontSize: "0.9rem" }}>
          {message}
        </p>
      ) : null}
    </Card>
  );
}
