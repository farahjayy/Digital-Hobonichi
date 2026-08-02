import type { CSSProperties } from "react";
import { NavLink } from "react-router-dom";
import { useSyncStore } from "../../lib/sync/syncEngine";
import { SyncDot } from "../ui/SyncDot";
import { Icon, type IconName } from "../ui/Icon";
import "./layout.css";

const TABS: { to: string; label: string; icon: IconName; color: string }[] = [
  { to: "/", label: "Today", icon: "book", color: "var(--accent)" },
  { to: "/calendar", label: "Calendar", icon: "calendar", color: "var(--mood-okay)" },
  { to: "/finance", label: "Finance", icon: "wallet", color: "var(--mood-good)" },
  { to: "/views", label: "Views", icon: "compass", color: "var(--night)" },
  { to: "/profile", label: "Profile", icon: "person", color: "var(--mood-great)" },
  { to: "/cover", label: "Cover", icon: "image", color: "var(--mood-rough)" },
  { to: "/settings", label: "Settings", icon: "sliders", color: "var(--text-muted)" },
];

/** Book-index-tab style navigation: each destination is its own colored tab. */
export function TabBar() {
  const status = useSyncStore((s) => s.status);
  const connected = useSyncStore((s) => s.connected);

  return (
    <nav className="tab-bar" aria-label="Main navigation">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.to === "/"}
          className={({ isActive }) => (isActive ? "tab-item active" : "tab-item")}
          style={{ "--tab-color": tab.color } as CSSProperties}
        >
          <span className="tab-icon">
            <Icon name={tab.icon} size={20} />
          </span>
          <span className="tab-label">{tab.label}</span>
          {tab.to === "/settings" && connected ? (
            <span className="tab-sync-dot">
              <SyncDot status={status} />
            </span>
          ) : null}
        </NavLink>
      ))}
    </nav>
  );
}
