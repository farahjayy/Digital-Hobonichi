import { Link } from "react-router-dom";
import { useJournal } from "../../hooks/useJournal";
import { EmptyState } from "../ui/EmptyState";
import type { IconName } from "../ui/Icon";
import { formatDayLong, isTodayKey } from "../../lib/dates";
import type { DayEntry } from "../../lib/model";
import "./views.css";

interface EntriesStreamProps {
  title: string;
  field: (day: DayEntry) => string | undefined;
  emptyIcon: IconName;
  emptyMessage: string;
}

/** Reverse-chronological reading stream of one text field, skipping empty days. */
export function EntriesStream({ title, field, emptyIcon, emptyMessage }: EntriesStreamProps) {
  const journal = useJournal();
  const entries = Object.entries(journal.days)
    .map(([key, day]) => ({ key, text: field(day)?.trim() ?? "" }))
    .filter((e) => e.text.length > 0)
    .sort((a, b) => b.key.localeCompare(a.key));

  return (
    <>
      <h1 className="view-title">{title}</h1>
      {entries.length === 0 ? (
        <EmptyState icon={emptyIcon} message={emptyMessage} />
      ) : (
        entries.map((entry) => (
          <Link
            key={entry.key}
            to={isTodayKey(entry.key) ? "/" : `/day/${entry.key}`}
            className="stream-card"
          >
            <p className="stream-date">{formatDayLong(entry.key)}</p>
            <p className="stream-text">{entry.text}</p>
          </Link>
        ))
      )}
    </>
  );
}
