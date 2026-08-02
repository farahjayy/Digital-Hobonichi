import { PillButton } from "../ui/PillButton";
import { Card } from "../ui/Card";
import { Icon, type IconName } from "../ui/Icon";
import { BigChoiceList } from "../shared/BigChoiceList";
import type { Mood } from "../../lib/model";
import "./daily.css";

export const MOOD_OPTIONS: { value: Mood; icon: IconName; color: string }[] = [
  { value: "rough", icon: "moodRough", color: "var(--mood-rough)" },
  { value: "okay", icon: "moodOkay", color: "var(--mood-okay)" },
  { value: "good", icon: "moodGood", color: "var(--mood-good)" },
  { value: "great", icon: "moodGreat", color: "var(--mood-great)" },
  { value: "amazing", icon: "moodAmazing", color: "var(--mood-amazing)" },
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
          icon: <Icon name={opt.icon} size={26} />,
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
            <Icon name={opt.icon} size={16} /> {opt.value}
          </PillButton>
        ))}
      </div>
    </Card>
  );
}
