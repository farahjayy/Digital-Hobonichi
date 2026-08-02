import { useState } from "react";
import { useJournalStore } from "../../store/journalStore";
import { Sheet } from "../ui/Sheet";
import { Icon } from "../ui/Icon";
import { PlanVsActualSchedule } from "../shared/PlanVsActualSchedule";
import {
  addMonthsTo,
  formatDayLong,
  formatMonthTitle,
  monthGrid,
  WEEKDAY_LABELS,
} from "../../lib/dates";
import type { ScheduleBlock } from "../../lib/model";
import "./views.css";
import "../night/night.css";

export function DailyCalendarView() {
  const [month, setMonth] = useState(() => new Date());
  const [openDayKey, setOpenDayKey] = useState<string | null>(null);
  const journal = useJournalStore((s) => s.journal);
  const weeks = monthGrid(month);

  const hasSchedule = (key: string) => {
    const day = journal?.days[key];
    return (day?.schedulePlan?.length ?? 0) > 0 || (day?.scheduleActual?.length ?? 0) > 0;
  };

  return (
    <>
      <h1 className="view-title">Daily Calendar</h1>
      <p className="views-hint">
        Adjust any day's schedule directly — no need to open the full page or run
        night entry.
      </p>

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

      <div className="cal-weekdays" aria-hidden="true">
        {WEEKDAY_LABELS.map((label) => (
          <span key={label} className="cal-weekday">
            {label}
          </span>
        ))}
      </div>

      {weeks.map((week) => (
        <div key={week[0]!.key} className="cal-week">
          {week.map((day) => {
            const scheduled = hasSchedule(day.key);
            const classes = [
              "cal-day",
              day.inMonth ? "" : "out",
              day.isToday ? "today" : "",
            ]
              .filter(Boolean)
              .join(" ");
            return (
              <button
                key={day.key}
                type="button"
                className={classes}
                aria-label={`${formatDayLong(day.key)}${scheduled ? ", has a schedule" : ""}`}
                onClick={() => setOpenDayKey(day.key)}
              >
                {day.dayOfMonth}
                <span
                  className={scheduled ? "cal-content-dot" : "cal-content-dot none"}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      ))}

      <Sheet
        open={openDayKey !== null}
        onRequestClose={() => setOpenDayKey(null)}
        label={openDayKey ? `Schedule for ${formatDayLong(openDayKey)}` : "Schedule"}
      >
        {openDayKey ? (
          <DayScheduleSheet dayKey={openDayKey} onClose={() => setOpenDayKey(null)} />
        ) : null}
      </Sheet>
    </>
  );
}

function DayScheduleSheet({ dayKey, onClose }: { dayKey: string; onClose: () => void }) {
  const day = useJournalStore((s) => s.journal?.days[dayKey]);
  const updateDay = useJournalStore((s) => s.updateDay);

  const setPlan = (schedulePlan: ScheduleBlock[]) =>
    updateDay(dayKey, (d) => ({ ...d, schedulePlan }));
  const setActual = (scheduleActual: ScheduleBlock[]) =>
    updateDay(dayKey, (d) => ({ ...d, scheduleActual }));

  return (
    <div className="night-sheet">
      <header className="night-header">
        <div className="night-title">{formatDayLong(dayKey)}</div>
        <button
          type="button"
          className="night-close"
          aria-label="Close schedule editor"
          onClick={onClose}
        >
          <Icon name="close" size={20} />
        </button>
      </header>
      <div className="night-body">
        <PlanVsActualSchedule
          idPrefix={`cal-${dayKey}`}
          plan={day?.schedulePlan ?? []}
          actual={day?.scheduleActual ?? []}
          onChangePlan={setPlan}
          onChangeActual={setActual}
        />
      </div>
    </div>
  );
}
