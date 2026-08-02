import { useState } from "react";
import { useJournal } from "../../hooks/useJournal";
import { useHabits } from "../../hooks/useHabits";
import { Card } from "../ui/Card";
import { EmptyState } from "../ui/EmptyState";
import {
  currentStreak,
  doneInLastNDays,
  topWeekdays,
  weekdayFrequency,
} from "../../lib/habitStats";
import {
  addMonthsTo,
  formatMonthTitle,
  monthGrid,
  todayKey,
  WEEKDAY_LABELS,
} from "../../lib/dates";
import type { Habit } from "../../lib/model";
import "./views.css";

export function HabitGrid() {
  const [month, setMonth] = useState(() => new Date());
  const { activeHabits } = useHabits();

  return (
    <>
      <h1 className="view-title">Habits</h1>

      <div className="cal-header">
        <button
          type="button"
          className="day-nav-btn"
          aria-label="Previous month"
          onClick={() => setMonth((m) => addMonthsTo(m, -1))}
        >
          ‹
        </button>
        <span className="cal-title">{formatMonthTitle(month)}</span>
        <button
          type="button"
          className="day-nav-btn"
          aria-label="Next month"
          onClick={() => setMonth((m) => addMonthsTo(m, 1))}
        >
          ›
        </button>
      </div>

      {activeHabits.length === 0 ? (
        <EmptyState icon="sprout" message="No habits yet — add one below to start a gentle rhythm." />
      ) : (
        activeHabits.map((habit) => <HabitCard key={habit.id} habit={habit} month={month} />)
      )}

      <ManageHabits />
    </>
  );
}

function HabitCard({ habit, month }: { habit: Habit; month: Date }) {
  const journal = useJournal();
  const today = todayKey();
  const weeks = monthGrid(month);
  const streak = currentStreak(journal.days, habit.id, today);
  const last30 = doneInLastNDays(journal.days, habit.id, 30, today);
  const freq = weekdayFrequency(journal.days, habit.id);
  const top = topWeekdays(freq);

  return (
    <Card title={habit.name}>
      <div className="habit-card-stats">
        <span>
          Streak <strong>{streak === 0 ? "—" : `${streak} day${streak === 1 ? "" : "s"}`}</strong>
        </span>
        <span>
          Done <strong>{last30} of last 30 days</strong>
        </span>
      </div>

      <div className="habit-month-grid" aria-hidden="true">
        {WEEKDAY_LABELS.map((label) => (
          <span key={label} className="cal-weekday">
            {label.slice(0, 1)}
          </span>
        ))}
        {weeks.flat().map((day) => {
          const done = journal.days[day.key]?.habits?.[habit.id] === true;
          return (
            <span key={day.key} className="habit-cell" title={day.key}>
              <span
                className={[
                  "habit-cell-dot",
                  done ? "done" : "",
                  day.inMonth ? "" : "out",
                ]
                  .filter(Boolean)
                  .join(" ")}
              />
            </span>
          );
        })}
      </div>

      <p className="habit-weekday-hint">
        {top.length === 0 || top.length === 7 ? (
          "No weekday pattern yet."
        ) : (
          <>
            Happens most on{" "}
            {top.map((i, idx) => (
              <span key={i}>
                {idx > 0 ? " & " : ""}
                <span className="top">{WEEKDAY_LABELS[i]}</span>
              </span>
            ))}
            .
          </>
        )}
      </p>
    </Card>
  );
}

function ManageHabits() {
  const { habits, addHabit, renameHabit, setHabitArchived } = useHabits();
  const [draft, setDraft] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");

  const submitAdd = () => {
    if (!draft.trim()) return;
    addHabit(draft);
    setDraft("");
  };

  const submitRename = () => {
    if (renamingId && renameDraft.trim()) {
      renameHabit(renamingId, renameDraft);
    }
    setRenamingId(null);
  };

  return (
    <Card title="Manage habits">
      {habits.map((habit) => (
        <div key={habit.id} className="habit-manage-row">
          {renamingId === habit.id ? (
            <form
              style={{ flex: 1, display: "flex", gap: "var(--space-2)" }}
              onSubmit={(e) => {
                e.preventDefault();
                submitRename();
              }}
            >
              <label htmlFor={`rename-${habit.id}`} className="visually-hidden">
                New name for {habit.name}
              </label>
              <input
                id={`rename-${habit.id}`}
                className="text-input"
                value={renameDraft}
                autoFocus
                onChange={(e) => setRenameDraft(e.target.value)}
              />
              <button type="submit" className="text-btn">
                Save
              </button>
            </form>
          ) : (
            <>
              <span className={habit.archived ? "habit-manage-name archived" : "habit-manage-name"}>
                {habit.name}
              </span>
              {!habit.archived ? (
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => {
                    setRenamingId(habit.id);
                    setRenameDraft(habit.name);
                  }}
                >
                  Rename
                </button>
              ) : null}
              <button
                type="button"
                className="text-btn muted"
                onClick={() => setHabitArchived(habit.id, !habit.archived)}
              >
                {habit.archived ? "Restore" : "Archive"}
              </button>
            </>
          )}
        </div>
      ))}

      <form
        className="todo-add"
        onSubmit={(e) => {
          e.preventDefault();
          submitAdd();
        }}
      >
        <label htmlFor="habit-add-input" className="visually-hidden">
          Add a habit
        </label>
        <input
          id="habit-add-input"
          className="text-input"
          value={draft}
          placeholder="Add a habit…"
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="todo-add-btn" aria-label="Add habit">
          +
        </button>
      </form>
    </Card>
  );
}
