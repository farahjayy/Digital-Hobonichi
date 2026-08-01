import { Navigate, useNavigate, useParams } from "react-router-dom";
import { useDay } from "../../hooks/useDay";
import {
  formatDayHeader,
  isTodayKey,
  isValidDayKey,
  shiftDayKey,
  todayKey,
} from "../../lib/dates";
import { MoodPicker } from "./MoodPicker";
import { EnergyPicker } from "./EnergyPicker";
import { TodoList } from "./TodoList";
import { HabitChecks } from "./HabitChecks";
import { Card } from "../ui/Card";
import { AutosaveTextArea } from "../ui/AutosaveTextArea";
import { PlanVsActualSchedule } from "../shared/PlanVsActualSchedule";
import { MealsPlanVsActual } from "../shared/MealsPlanVsActual";
import "./daily.css";

export function DailyPage() {
  const { date } = useParams();
  if (date && !isValidDayKey(date)) return <Navigate to="/" replace />;
  return <DailyPageInner dayKey={date ?? todayKey()} />;
}

function DailyPageInner({ dayKey }: { dayKey: string }) {
  const navigate = useNavigate();
  const { day, patchDay, updateDay } = useDay(dayKey);

  const goTo = (key: string) => {
    navigate(isTodayKey(key) ? "/" : `/day/${key}`);
  };

  return (
    <>
      <header className="day-header">
        <button
          type="button"
          className="day-nav-btn"
          aria-label="Previous day"
          onClick={() => goTo(shiftDayKey(dayKey, -1))}
        >
          <ChevronIcon direction="left" />
        </button>
        <h1>
          {formatDayHeader(dayKey)}
          {isTodayKey(dayKey) ? null : (
            <span className="day-subtitle">
              {dayKey < todayKey() ? "a past page" : "a future page"}
            </span>
          )}
        </h1>
        <button
          type="button"
          className="day-nav-btn"
          aria-label="Next day"
          onClick={() => goTo(shiftDayKey(dayKey, 1))}
        >
          <ChevronIcon direction="right" />
        </button>
      </header>

      <MoodPicker value={day.mood} onChange={(mood) => patchDay({ mood })} />
      <EnergyPicker value={day.energy} onChange={(energy) => patchDay({ energy })} />

      <TodoList todos={day.todos ?? []} onChange={(todos) => patchDay({ todos })} />

      <h2 className="section-heading">Schedule</h2>
      <PlanVsActualSchedule
        idPrefix={dayKey}
        plan={day.schedulePlan ?? []}
        actual={day.scheduleActual ?? []}
        onChangePlan={(schedulePlan) => patchDay({ schedulePlan })}
        onChangeActual={(scheduleActual) => patchDay({ scheduleActual })}
      />

      <Card title="Notes for today">
        <AutosaveTextArea
          key={dayKey}
          id="notes-for-today"
          label="Notes for today"
          hideLabel
          placeholder="A gentle reminder, an intention, anything."
          value={day.notesForToday ?? ""}
          onSave={(notesForToday) => patchDay({ notesForToday })}
        />
      </Card>

      <Card title="What happened today">
        <AutosaveTextArea
          key={dayKey}
          id="what-happened"
          label="What happened today"
          hideLabel
          placeholder="How did today go?"
          value={day.whatHappened ?? ""}
          onSave={(whatHappened) => patchDay({ whatHappened })}
        />
      </Card>

      <Card title="Grateful for">
        <AutosaveTextArea
          key={dayKey}
          id="grateful-for"
          label="Grateful for"
          hideLabel
          placeholder="Something small counts."
          value={day.gratefulFor ?? ""}
          onSave={(gratefulFor) => patchDay({ gratefulFor })}
        />
      </Card>

      <h2 className="section-heading">Meals</h2>
      <MealsPlanVsActual
        idPrefix={dayKey}
        mealPlan={day.mealPlan}
        meals={day.meals}
        onSavePlanField={(key, value) =>
          updateDay((d) => ({ ...d, mealPlan: { ...d.mealPlan, [key]: value } }))
        }
        onSaveActualField={(key, value) =>
          updateDay((d) => ({ ...d, meals: { ...d.meals, [key]: value } }))
        }
      />

      <HabitChecks
        habitStates={day.habits}
        onToggle={(habitId, done) =>
          updateDay((d) => ({ ...d, habits: { ...d.habits, [habitId]: done } }))
        }
      />
    </>
  );
}

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
      <path
        d={direction === "left" ? "M12.5 4 L6.5 10 L12.5 16" : "M7.5 4 L13.5 10 L7.5 16"}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
