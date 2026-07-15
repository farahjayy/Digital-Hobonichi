import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useJournal } from "../../hooks/useJournal";
import { dayHasContent } from "../../lib/model";
import {
  addMonthsTo,
  formatDayLong,
  formatMonthTitle,
  isTodayKey,
  monthGrid,
  WEEKDAY_LABELS,
} from "../../lib/dates";
import "./views.css";

export function CalendarView() {
  const [month, setMonth] = useState(() => new Date());
  const journal = useJournal();
  const navigate = useNavigate();
  const weeks = monthGrid(month);

  const openDay = (key: string) => {
    navigate(isTodayKey(key) ? "/" : `/day/${key}`);
  };

  return (
    <>
      <h1 className="visually-hidden">Calendar</h1>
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
            const hasContent = dayHasContent(journal.days[day.key]);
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
                aria-label={`${formatDayLong(day.key)}${hasContent ? ", has entries" : ""}`}
                onClick={() => openDay(day.key)}
              >
                {day.dayOfMonth}
                <span
                  className={hasContent ? "cal-content-dot" : "cal-content-dot none"}
                  aria-hidden="true"
                />
              </button>
            );
          })}
        </div>
      ))}
    </>
  );
}
