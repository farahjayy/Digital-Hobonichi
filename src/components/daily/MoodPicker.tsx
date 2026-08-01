import { PillButton } from "../ui/PillButton";
import { Card } from "../ui/Card";
import { BigChoiceList } from "../shared/BigChoiceList";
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
  /** Big, full-width stacked rows filling available space — for Night Entry. */
  big?: boolean;
}

export function MoodPicker({ value, onChange, big }: MoodPickerProps) {
  if (big) {
    return (
      <BigChoiceList
        ariaLabel="Mood"
        value={value}
        onChange={onChange}
        options={MOOD_OPTIONS.map((opt) => ({
          value: opt.value,
          label: opt.value,
          emoji: opt.emoji,
          color: opt.color,
        }))}
      />
    );
  }

  return (
    <Card title="Mood">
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
    </Card>
  );
}
