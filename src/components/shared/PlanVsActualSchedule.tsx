import { useState } from "react";
import { Card } from "../ui/Card";
import { PillButton } from "../ui/PillButton";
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
 * Two adjustable-block day timelines: the plan (auto-filled from the night
 * before) and what actually happened. Both are full CRUD, always — not
 * locked inside Night Entry. On narrow screens only one is shown at a time
 * (toggle) so the calendar has room to breathe; wider screens show both.
 */
export function PlanVsActualSchedule({
  plan,
  actual,
  onChangePlan,
  onChangeActual,
  idPrefix,
}: PlanVsActualScheduleProps) {
  const [narrowView, setNarrowView] = useState<"plan" | "actual">("plan");

  return (
    <div>
      <div className="plan-actual-toggle" role="group" aria-label="Plan or Actual">
        <PillButton selected={narrowView === "plan"} onClick={() => setNarrowView("plan")}>
          Plan
        </PillButton>
        <PillButton selected={narrowView === "actual"} onClick={() => setNarrowView("actual")}>
          Actual
        </PillButton>
      </div>

      <div className="plan-actual-grid">
        <Card
          title="Plan"
          className={narrowView === "plan" ? "plan-actual-visible" : "plan-actual-hidden-narrow"}
        >
          <ScheduleBlockEditor
            idPrefix={`${idPrefix}-plan`}
            schedule={plan}
            onChange={onChangePlan}
            emptyHint="No plan yet — tap + Add, or set one tonight."
          />
        </Card>
        <Card
          title="Actual"
          className={
            narrowView === "actual" ? "plan-actual-visible" : "plan-actual-hidden-narrow"
          }
        >
          <ScheduleBlockEditor
            idPrefix={`${idPrefix}-actual`}
            schedule={actual}
            onChange={onChangeActual}
            emptyHint="Log what really happened, whenever you like."
          />
        </Card>
      </div>
    </div>
  );
}
