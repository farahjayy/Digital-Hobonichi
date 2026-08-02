import { useEffect, useRef, useState } from "react";
import { Sheet } from "../ui/Sheet";
import { NightStepper } from "./NightStepper";
import { TomorrowTodos } from "./TomorrowTodos";
import { MoodPicker } from "../daily/MoodPicker";
import { EnergyPicker } from "../daily/EnergyPicker";
import { TodoList } from "../daily/TodoList";
import { HabitChecks } from "../daily/HabitChecks";
import { PlanVsActualSchedule } from "../shared/PlanVsActualSchedule";
import { ScheduleBlockEditor } from "../shared/ScheduleBlockEditor";
import { MealsActualFields } from "../shared/MealsActualFields";
import { MealsPlanFields } from "../shared/MealsPlanFields";
import { AutosaveTextArea } from "../ui/AutosaveTextArea";
import { Icon } from "../ui/Icon";
import { useDay } from "../../hooks/useDay";
import { formatDayHeader, todayKey, tomorrowKey } from "../../lib/dates";
import "./night.css";

const GOODNIGHT_MS = 1600;

interface NightEntryOverlayProps {
  open: boolean;
  onClose: () => void;
}

export function NightEntryOverlay({ open, onClose }: NightEntryOverlayProps) {
  return (
    <Sheet open={open} onRequestClose={onClose} label="Night entry">
      <NightFlow onClose={onClose} />
    </Sheet>
  );
}

type Phase = "Today wrap-up" | "Tomorrow setup";

type StepId =
  | "mood"
  | "energy"
  | "todos"
  | "schedule"
  | "meals"
  | "habits"
  | "journal"
  | "gratitude"
  | "tomorrowTodos"
  | "tomorrowSchedule"
  | "tomorrowMeals"
  | "tomorrowNotes";

interface StepDef {
  id: StepId;
  phase: Phase;
  title: string;
  hint: string;
}

const STEPS: StepDef[] = [
  { id: "mood", phase: "Today wrap-up", title: "Mood", hint: "How was today, overall?" },
  { id: "energy", phase: "Today wrap-up", title: "Energy", hint: "How much did you have?" },
  {
    id: "todos",
    phase: "Today wrap-up",
    title: "Today's to-dos",
    hint: "Check off what got done.",
  },
  {
    id: "schedule",
    phase: "Today wrap-up",
    title: "Today's schedule",
    hint: "Log what actually happened, next to the plan.",
  },
  {
    id: "meals",
    phase: "Today wrap-up",
    title: "What I actually ate",
    hint: "Freeform is fine.",
  },
  { id: "habits", phase: "Today wrap-up", title: "Habits", hint: "Check off today's rhythms." },
  {
    id: "journal",
    phase: "Today wrap-up",
    title: "What happened today",
    hint: "How did today go?",
  },
  {
    id: "gratitude",
    phase: "Today wrap-up",
    title: "Grateful for",
    hint: "Something small counts.",
  },
  {
    id: "tomorrowTodos",
    phase: "Tomorrow setup",
    title: "Tomorrow's to-dos",
    hint: "The one ritual that matters — what would make tomorrow feel good?",
  },
  {
    id: "tomorrowSchedule",
    phase: "Tomorrow setup",
    title: "Tomorrow's schedule",
    hint: "Rough blocks, not a cage.",
  },
  {
    id: "tomorrowMeals",
    phase: "Tomorrow setup",
    title: "Tomorrow's meal plan",
    hint: "Future you will thank you.",
  },
  {
    id: "tomorrowNotes",
    phase: "Tomorrow setup",
    title: "Notes for tomorrow",
    hint: "Anything tomorrow-you should know?",
  },
];

function NightFlow({ onClose }: { onClose: () => void }) {
  const today = useDay(todayKey());
  const tomorrow = useDay(tomorrowKey());
  const [step, setStep] = useState(0);
  const [goodnight, setGoodnight] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  const isLast = step === STEPS.length - 1;
  const current = STEPS[step]!;

  useEffect(() => {
    bodyRef.current?.scrollTo?.({ top: 0 });
  }, [step]);

  useEffect(() => {
    if (!goodnight) return;
    const timer = setTimeout(onClose, GOODNIGHT_MS);
    return () => clearTimeout(timer);
  }, [goodnight, onClose]);

  const leftovers = (today.day.todos ?? []).filter((t) => !t.done);

  return (
    <div className="night-sheet" style={{ position: "relative" }}>
      <header className="night-header">
        <div className="night-title">
          <Icon name="moon" size={18} className="night-title-icon" />
          Night entry
          <span className="night-date">
            {current.phase === "Today wrap-up"
              ? `Wrapping up ${formatDayHeader(todayKey())}`
              : `Planning ${formatDayHeader(tomorrowKey())}`}
          </span>
        </div>
        <button
          type="button"
          className="night-close"
          aria-label="Close night entry"
          onClick={onClose}
        >
          <Icon name="close" size={20} />
        </button>
      </header>

      <p className="night-phase-label">{current.phase}</p>
      <NightStepper stepCount={STEPS.length} current={step} />

      <div className="night-body" ref={bodyRef}>
        <h2 className="night-step-title">{current.title}</h2>
        <p className="night-step-hint">{current.hint}</p>

        <div className="night-step-body">
        {current.id === "mood" ? (
          <MoodPicker
            big
            value={today.day.mood}
            onChange={(mood) => today.patchDay({ mood })}
          />
        ) : null}

        {current.id === "energy" ? (
          <EnergyPicker
            big
            value={today.day.energy}
            onChange={(energy) => today.patchDay({ energy })}
          />
        ) : null}

        {current.id === "todos" ? (
          <TodoList
            bare
            idPrefix="night-today-todo"
            todos={today.day.todos ?? []}
            onChange={(todos) => today.patchDay({ todos })}
          />
        ) : null}

        {current.id === "schedule" ? (
          <PlanVsActualSchedule
            idPrefix="night-today-schedule"
            plan={today.day.schedulePlan ?? []}
            actual={today.day.scheduleActual ?? []}
            onChangePlan={(schedulePlan) => today.patchDay({ schedulePlan })}
            onChangeActual={(scheduleActual) => today.patchDay({ scheduleActual })}
          />
        ) : null}

        {current.id === "meals" ? (
          <MealsActualFields
            idPrefix="night-today-meals"
            meals={today.day.meals}
            onSaveField={(key, value) =>
              today.updateDay((d) => ({ ...d, meals: { ...d.meals, [key]: value } }))
            }
          />
        ) : null}

        {current.id === "habits" ? (
          <HabitChecks
            bare
            habitStates={today.day.habits}
            onToggle={(habitId, done) =>
              today.updateDay((d) => ({ ...d, habits: { ...d.habits, [habitId]: done } }))
            }
          />
        ) : null}

        {current.id === "journal" ? (
          <AutosaveTextArea
            id="night-what-happened"
            label="What happened today"
            hideLabel
            placeholder="How did today go?"
            value={today.day.whatHappened ?? ""}
            onSave={(whatHappened) => today.patchDay({ whatHappened })}
          />
        ) : null}

        {current.id === "gratitude" ? (
          <AutosaveTextArea
            id="night-grateful-for"
            label="Grateful for"
            hideLabel
            placeholder="Something small counts."
            value={today.day.gratefulFor ?? ""}
            onSave={(gratefulFor) => today.patchDay({ gratefulFor })}
          />
        ) : null}

        {current.id === "tomorrowTodos" ? (
          <TomorrowTodos
            todos={tomorrow.day.todos ?? []}
            leftovers={leftovers}
            onChange={(todos) => tomorrow.patchDay({ todos })}
          />
        ) : null}

        {current.id === "tomorrowSchedule" ? (
          <ScheduleBlockEditor
            idPrefix="night-tomorrow-schedule"
            schedule={tomorrow.day.schedulePlan ?? []}
            onChange={(schedulePlan) => tomorrow.patchDay({ schedulePlan })}
          />
        ) : null}

        {current.id === "tomorrowMeals" ? (
          <MealsPlanFields
            idPrefix="night-tomorrow-meals"
            mealPlan={tomorrow.day.mealPlan}
            onSaveField={(key, value) =>
              tomorrow.updateDay((d) => ({
                ...d,
                mealPlan: { ...d.mealPlan, [key]: value },
              }))
            }
          />
        ) : null}

        {current.id === "tomorrowNotes" ? (
          <AutosaveTextArea
            id="night-notes-for-tomorrow"
            label="Notes for tomorrow"
            hideLabel
            placeholder="A gentle reminder, an intention, anything."
            value={tomorrow.day.notesForToday ?? ""}
            onSave={(notesForToday) => tomorrow.patchDay({ notesForToday })}
          />
        ) : null}
        </div>
      </div>

      <footer className="night-footer">
        {step > 0 ? (
          <button
            type="button"
            className="night-btn secondary"
            onClick={() => setStep((s) => s - 1)}
          >
            Back
          </button>
        ) : null}
        <button
          type="button"
          className="night-btn primary"
          onClick={() => (isLast ? setGoodnight(true) : setStep((s) => s + 1))}
        >
          {isLast ? "Done" : "Next"}
        </button>
      </footer>

      {goodnight ? (
        <div className="goodnight" role="status">
          <span className="goodnight-moon">
            <Icon name="moon" size={44} />
          </span>
          Good night
        </div>
      ) : null}
    </div>
  );
}
