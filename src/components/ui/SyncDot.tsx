import "./ui.css";

export type SyncStatus = "not-connected" | "synced" | "syncing" | "offline" | "error";

export const SYNC_STATUS_LABELS: Record<SyncStatus, string> = {
  "not-connected": "Not connected",
  synced: "Synced",
  syncing: "Syncing…",
  offline: "Offline",
  error: "Sync error",
};

interface SyncDotProps {
  status: SyncStatus;
  showLabel?: boolean;
}

export function SyncDot({ status, showLabel }: SyncDotProps) {
  const label = SYNC_STATUS_LABELS[status];
  const dotClass =
    status === "not-connected" ? "sync-dot" : `sync-dot ${status}`;
  return (
    <span
      style={{ display: "inline-flex", alignItems: "center", gap: "var(--space-2)" }}
    >
      <span className={dotClass} aria-hidden="true" />
      {showLabel ? <span>{label}</span> : <span className="visually-hidden">{label}</span>}
    </span>
  );
}
