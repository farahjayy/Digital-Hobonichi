import { NavLink } from "react-router-dom";
import "./layout.css";

const TABS = [
  { to: "/", label: "Today", icon: "📖" },
  { to: "/calendar", label: "Calendar", icon: "🗓️" },
  { to: "/views", label: "Views", icon: "🔭" },
  { to: "/settings", label: "Settings", icon: "⚙️" },
] as const;

export function TabBar() {
  return (
    <nav className="tab-bar" aria-label="Main navigation">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end={tab.to === "/"}
          className={({ isActive }) => (isActive ? "tab-item active" : "tab-item")}
        >
          <span className="tab-icon" aria-hidden="true">
            {tab.icon}
          </span>
          <span>{tab.label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
