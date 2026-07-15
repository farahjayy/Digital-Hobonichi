import { Card } from "../ui/Card";
import { Collapsible } from "../ui/Collapsible";
import { AutosaveTextArea } from "../ui/AutosaveTextArea";
import "./daily.css";

interface WatchNotesProps {
  value: string;
  onSave: (value: string) => void;
  dayKey: string;
}

/** Collapsed by default; expands to a textarea for watch/health data notes. */
export function WatchNotes({ value, onSave, dayKey }: WatchNotesProps) {
  return (
    <Card>
      <Collapsible title="Watch data notes">
        <AutosaveTextArea
          key={dayKey}
          id="watch-notes"
          label="Watch data notes"
          hideLabel
          placeholder="Heart rate, steps, workouts — anything from your watch"
          value={value}
          onSave={onSave}
        />
      </Collapsible>
    </Card>
  );
}
