import { Card } from "../ui/Card";
import { ScheduleBlockEditor } from "./ScheduleBlockEditor";
import type { ScheduleBlock } from "../../lib/model";
import "./shared.css";

interface PlanVsActualScheduleProps {
  plan: ScheduleBlock[];
  actual: ScheduleBlock[];
  onChangePlan: (schedule: ScheduleBlock[]) => void;
  onChangeActual: (schedule: ScheduleBlock[]) => void;
  idPrefix: string;
}

/**
 * Two adjustable-block schedules side by side (stacked on narrow screens):
 * the plan (auto-filled from the night before) and what actually happened.
 * Both are full CRUD, always — not locked inside Night Entry.
 */
export function PlanVsActualSchedule({
  plan,
  actual,
  onChangePlan,
  onChangeActual,
  idPrefix,
}: PlanVsActualScheduleProps) {
  return (
    <div className="plan-actual-grid">
      <Card title="Plan">
        <ScheduleBlockEditor
          idPrefix={`${idPrefix}-plan`}
          schedule={plan}
          onChange={onChangePlan}
          emptyHint="No plan yet — set one tonight, or add a block now."
        />
      </Card>
      <Card title="Actual">
        <ScheduleBlockEditor
          idPrefix={`${idPrefix}-actual`}
          schedule={actual}
          onChange={onChangeActual}
          emptyHint="Log what really happened, whenever you like."
        />
      </Card>
    </div>
  );
}
