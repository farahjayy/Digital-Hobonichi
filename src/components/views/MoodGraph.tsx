import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useJournal } from "../../hooks/useJournal";
import { EmptyState } from "../ui/EmptyState";
import { Card } from "../ui/Card";
import { PillButton } from "../ui/PillButton";
import { MOOD_OPTIONS } from "../daily/MoodPicker";
import { formatDayShort, isTodayKey, lastNDayKeys } from "../../lib/dates";
import { MOODS, type Energy } from "../../lib/model";
import "./views.css";

const RANGES = [
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" },
  { days: 365, label: "Year" },
] as const;

const WIDTH = 360;
const HEIGHT = 240;
const M = { top: 16, right: 12, bottom: 48, left: 34 };
const ENERGY_Y = HEIGHT - 24;
const ENERGY_OPACITY: Record<Energy, number> = {
  drained: 0.25,
  low: 0.45,
  medium: 0.7,
  high: 1,
};

interface Point {
  key: string;
  x: number;
  y: number;
  color: string;
  mood: string;
}

function smoothPath(pts: Point[]): string {
  if (pts.length < 2) return "";
  let d = `M ${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[Math.max(i - 1, 0)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(i + 2, pts.length - 1)]!;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export function MoodGraph() {
  const [range, setRange] = useState<30 | 90 | 365>(30);
  const journal = useJournal();
  const navigate = useNavigate();

  const keys = lastNDayKeys(range);
  const innerW = WIDTH - M.left - M.right;
  const chartBottom = HEIGHT - M.bottom;
  const xFor = (i: number) => M.left + (keys.length === 1 ? 0 : (i / (keys.length - 1)) * innerW);
  const yFor = (level: number) =>
    M.top + ((5 - level) / 4) * (chartBottom - M.top);

  const moodPoints: Point[] = [];
  const energyDots: { key: string; x: number; opacity: number }[] = [];
  keys.forEach((key, i) => {
    const day = journal.days[key];
    if (day?.mood) {
      const level = MOODS.indexOf(day.mood) + 1;
      const option = MOOD_OPTIONS.find((o) => o.value === day.mood)!;
      moodPoints.push({ key, x: xFor(i), y: yFor(level), color: option.color, mood: day.mood });
    }
    if (day?.energy) {
      energyDots.push({ key, x: xFor(i), opacity: ENERGY_OPACITY[day.energy] });
    }
  });

  const dotRadius = range === 30 ? 4.5 : range === 90 ? 3 : 1.8;

  return (
    <>
      <h1 className="view-title">Mood</h1>
      <div className="range-toggle" role="group" aria-label="Time range">
        {RANGES.map((r) => (
          <PillButton key={r.days} selected={range === r.days} onClick={() => setRange(r.days)}>
            {r.label}
          </PillButton>
        ))}
      </div>

      {moodPoints.length === 0 ? (
        <EmptyState glyph="🌤️" message="No moods logged in this stretch yet — tap one on today's page." />
      ) : (
        <Card>
          <svg
            className="mood-graph-svg"
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            role="img"
            aria-label={`Mood over the last ${range} days`}
          >
            {MOODS.map((mood, i) => {
              const y = yFor(i + 1);
              const option = MOOD_OPTIONS.find((o) => o.value === mood)!;
              return (
                <g key={mood}>
                  <line
                    x1={M.left}
                    x2={WIDTH - M.right}
                    y1={y}
                    y2={y}
                    stroke="var(--border)"
                    strokeWidth="1"
                    strokeDasharray="2 4"
                  />
                  <text
                    x={M.left - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    aria-hidden="true"
                  >
                    {option.emoji}
                  </text>
                </g>
              );
            })}

            <path
              d={smoothPath(moodPoints)}
              fill="none"
              stroke="var(--accent)"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.55"
            />

            {moodPoints.map((p) => (
              <g key={p.key} className="mood-dot" onClick={() => navigate(isTodayKey(p.key) ? "/" : `/day/${p.key}`)}>
                <circle cx={p.x} cy={p.y} r={Math.max(dotRadius * 2.6, 10)} fill="transparent">
                  <title>{`${formatDayShort(p.key)} — ${p.mood}`}</title>
                </circle>
                <circle cx={p.x} cy={p.y} r={dotRadius} fill={p.color} />
              </g>
            ))}

            {energyDots.map((d) => (
              <circle
                key={d.key}
                cx={d.x}
                cy={ENERGY_Y}
                r={range === 30 ? 3 : range === 90 ? 2 : 1.2}
                fill="var(--night)"
                opacity={d.opacity * 0.5}
              />
            ))}
            <text
              x={M.left - 8}
              y={ENERGY_Y + 3.5}
              textAnchor="end"
              fontSize="9"
              fill="var(--text-muted)"
            >
              ⚡
            </text>

            <text x={M.left} y={HEIGHT - 6} fontSize="10" fill="var(--text-muted)">
              {formatDayShort(keys[0]!)}
            </text>
            <text
              x={WIDTH - M.right}
              y={HEIGHT - 6}
              textAnchor="end"
              fontSize="10"
              fill="var(--text-muted)"
            >
              {formatDayShort(keys[keys.length - 1]!)}
            </text>
          </svg>
          <p className="habit-weekday-hint" style={{ marginTop: "var(--space-2)" }}>
            Tap a dot to open that day. The faint ⚡ row underneath is energy.
          </p>
        </Card>
      )}
    </>
  );
}
