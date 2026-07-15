import { useEffect, useRef, useState } from "react";
import { Sheet } from "../ui/Sheet";
import { NightStepper } from "./NightStepper";
import { TomorrowTodos } from "./TomorrowTodos";
import { ScheduleBlockEditor } from "./ScheduleBlockEditor";
import { MealPlanFields } from "./MealPlanFields";
import { CatchUpStep } from "./CatchUpStep";
import { AutosaveTextArea } from "../ui/AutosaveTextArea";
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

type StepId = "todos" | "schedule" | "meals" | "notes" | "catchup";

interface StepDef {
  id: StepId;
  title: string;
  hint: string;
}

function NightFlow({ onClose }: { onClose: () => void }) {
  const today = useDay(todayKey());
  const tomorrow = useDay(tomorrowKey());
  const [step, setStep] = useState(0);
  const [goodnight, setGoodnight] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  // Freeze the catch-up decision at open so the step doesn't vanish mid-typing.
  const [catchUp] = useState(() => ({
    whatHappened: !today.day.whatHappened?.trim(),
    gratefulFor: !today.day.gratefulFor?.trim(),
  }));

  const steps: StepDef[] = [
    {
      id: "todos",
      title: "Tomorrow's to-dos",
      hint: "The one ritual that matters — what would make tomorrow feel good?",
    },
    {
      id: "schedule",
      title: "Tomorrow's schedule",
      hint: "Rough blocks, not a cage.",
    },
    {
      id: "meals",
      title: "Tomorrow's meal plan",
      hint: "Future you will thank you.",
    },
    {
      id: "notes",
      title: "Notes for tomorrow",
      hint: "Anything tomorrow-you should know?",
    },
    ...(catchUp.whatHappened || catchUp.gratefulFor
      ? [
          {
            id: "catchup" as const,
            title: "Before you sleep…",
            hint: "Today's page has a little space left.",
          },
        ]
      : []),
  ];

  const isLast = step === steps.length - 1;
  const current = steps[step]!;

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
          Night entry 🌙
          <span className="night-date">Planning {formatDayHeader(tomorrowKey())}</span>
        </div>
        <button
          type="button"
          className="night-close"
          aria-label="Close night entry"
          onClick={onClose}
        >
          ✕
        </button>
      </header>

      <NightStepper stepCount={steps.length} current={step} />

      <div className="night-body" ref={bodyRef}>
        <h2 className="night-step-title">{current.title}</h2>
        <p className="night-step-hint">{current.hint}</p>

        {current.id === "todos" ? (
          <TomorrowTodos
            todos={tomorrow.day.todos ?? []}
            leftovers={leftovers}
            onChange={(todos) => tomorrow.patchDay({ todos })}
          />
        ) : null}

        {current.id === "schedule" ? (
          <ScheduleBlockEditor
            schedule={tomorrow.day.schedule ?? []}
            onChange={(schedule) => tomorrow.patchDay({ schedule })}
          />
        ) : null}

        {current.id === "meals" ? (
          <MealPlanFields
            mealPlan={tomorrow.day.mealPlan}
            onSaveField={(key, value) =>
              tomorrow.updateDay((d) => ({
                ...d,
                mealPlan: { ...d.mealPlan, [key]: value },
              }))
            }
          />
        ) : null}

        {current.id === "notes" ? (
          <AutosaveTextArea
            id="notes-for-tomorrow"
            label="Notes for tomorrow"
            hideLabel
            placeholder="A gentle reminder, an intention, anything."
            value={tomorrow.day.notesForToday ?? ""}
            onSave={(notesForToday) => tomorrow.patchDay({ notesForToday })}
          />
        ) : null}

        {current.id === "catchup" ? (
          <CatchUpStep
            showWhatHappened={catchUp.whatHappened}
            showGratefulFor={catchUp.gratefulFor}
            whatHappened={today.day.whatHappened ?? ""}
            gratefulFor={today.day.gratefulFor ?? ""}
            onSaveWhatHappened={(whatHappened) => today.patchDay({ whatHappened })}
            onSaveGratefulFor={(gratefulFor) => today.patchDay({ gratefulFor })}
          />
        ) : null}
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
          <span className="goodnight-moon" aria-hidden="true">
            🌙
          </span>
          Good night
        </div>
      ) : null}
    </div>
  );
}
