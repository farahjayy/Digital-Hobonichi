import { AutosaveTextArea } from "../ui/AutosaveTextArea";
import "./night.css";

interface CatchUpStepProps {
  showWhatHappened: boolean;
  showGratefulFor: boolean;
  whatHappened: string;
  gratefulFor: string;
  onSaveWhatHappened: (value: string) => void;
  onSaveGratefulFor: (value: string) => void;
}

/** Shown only when today's reflection fields are still empty; presents just those. */
export function CatchUpStep({
  showWhatHappened,
  showGratefulFor,
  whatHappened,
  gratefulFor,
  onSaveWhatHappened,
  onSaveGratefulFor,
}: CatchUpStepProps) {
  return (
    <div style={{ display: "grid", gap: "var(--space-4)" }}>
      {showWhatHappened ? (
        <AutosaveTextArea
          id="catchup-what-happened"
          label="What happened today"
          placeholder="How did today go?"
          value={whatHappened}
          onSave={onSaveWhatHappened}
        />
      ) : null}
      {showGratefulFor ? (
        <AutosaveTextArea
          id="catchup-grateful"
          label="Grateful for"
          placeholder="Something small counts."
          value={gratefulFor}
          onSave={onSaveGratefulFor}
        />
      ) : null}
    </div>
  );
}
