import { Card } from "../ui/Card";
import type { ScheduleBlock } from "../../lib/model";
import "./daily.css";

interface ScheduleReadoutProps {
  schedule: ScheduleBlock[];
}

/** Read-only list of the blocks planned last night. Render nothing when empty. */
export function ScheduleReadout({ schedule }: ScheduleReadoutProps) {
  if (schedule.length === 0) return null;
  const sorted = [...schedule].sort((a, b) => a.start.localeCompare(b.start));
  return (
    <Card title="Today's schedule">
      <div className="schedule-readout">
        {sorted.map((block) => (
          <div key={block.id} className="schedule-row">
            <span className="schedule-time">
              {block.start}–{block.end}
            </span>
            <span>{block.label}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}
