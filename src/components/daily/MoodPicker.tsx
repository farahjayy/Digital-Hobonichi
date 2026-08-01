import { PillButton } from "../ui/PillButton";
import { Card } from "../ui/Card";
import type { Mood } from "../../lib/model";
import "./daily.css";

export const MOOD_OPTIONS: { value: Mood; emoji: string; color: string }[] = [
  { value: "rough", emoji: "😖", color: "var(--mood-rough)" },
  { value: "okay", emoji: "😐", color: "var(--mood-okay)" },
  { value: "good", emoji: "🙂", color: "var(--mood-good)" },
  { value: "great", emoji: "😊", color: "var(--mood-great)" },
  { value: "amazing", emoji: "🤩", color: "var(--mood-amazing)" },
];

interface MoodPickerProps {
  value: Mood | undefined;
  onChange: (mood: Mood | undefined) => void;
  /** Skip the Card wrapper — for embedding inside a step that already has a title. */
  bare?: boolean;
}

export function MoodPicker({ value, onChange, bare }: MoodPickerProps) {
  const pills = (
    <div className="pill-row" role="group" aria-label="Mood">
      {MOOD_OPTIONS.map((opt) => (
        <PillButton
          key={opt.value}
          selected={value === opt.value}
          color={opt.color}
          onClick={() => onChange(value === opt.value ? undefined : opt.value)}
        >
          <span aria-hidden="true">{opt.emoji}</span> {opt.value}
        </PillButton>
      ))}
    </div>
  );

  return bare ? pills : <Card title="Mood">{pills}</Card>;
}
