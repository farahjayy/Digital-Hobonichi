import { Link } from "react-router-dom";
import { Icon, type IconName } from "../ui/Icon";
import "./views.css";

const VIEWS: { to: string; icon: IconName; name: string; hint: string }[] = [
  { to: "/journal", icon: "book", name: "Journal", hint: "Flip back through your days" },
  { to: "/gratitude", icon: "clover", name: "Gratitude", hint: "The small good things" },
  { to: "/mood", icon: "cloudSun", name: "Mood", hint: "How the weeks have felt" },
  { to: "/habits", icon: "check", name: "Habits", hint: "Little rhythms, tracked" },
  { to: "/schedule", icon: "calendar", name: "Daily Calendar", hint: "Adjust any day's blocks" },
  { to: "/finance", icon: "wallet", name: "Finance", hint: "Just a spending record" },
];

export function ViewsHub() {
  return (
    <>
      <h1 className="view-title">Views</h1>
      <div className="hub-grid">
        {VIEWS.map((view) => (
          <Link key={view.to} to={view.to} className="hub-card">
            <span className="hub-card-glyph">
              <Icon name={view.icon} size={26} />
            </span>
            <span className="hub-card-name">{view.name}</span>
            <span className="hub-card-hint">{view.hint}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
