import { Link } from "react-router-dom";
import "./views.css";

const VIEWS = [
  { to: "/profile", glyph: "🪞", name: "Profile", hint: "Everything about you" },
  { to: "/journal", glyph: "📖", name: "Journal", hint: "Flip back through your days" },
  { to: "/gratitude", glyph: "🍀", name: "Gratitude", hint: "The small good things" },
  { to: "/mood", glyph: "🌤️", name: "Mood", hint: "How the weeks have felt" },
  { to: "/habits", glyph: "✅", name: "Habits", hint: "Little rhythms, tracked" },
  { to: "/schedule", glyph: "🗓️", name: "Daily Calendar", hint: "Adjust any day's blocks" },
  { to: "/finance", glyph: "💸", name: "Finance", hint: "Just a spending record" },
] as const;

export function ViewsHub() {
  return (
    <>
      <h1 className="view-title">Views</h1>
      <div className="hub-grid">
        {VIEWS.map((view) => (
          <Link key={view.to} to={view.to} className="hub-card">
            <span className="hub-card-glyph" aria-hidden="true">
              {view.glyph}
            </span>
            <span className="hub-card-name">{view.name}</span>
            <span className="hub-card-hint">{view.hint}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
