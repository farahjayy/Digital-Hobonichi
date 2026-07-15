import { Card } from "../ui/Card";
import { AutosaveInput } from "../ui/AutosaveInput";
import type { DayEntry } from "../../lib/model";
import "./daily.css";

type Sleep = NonNullable<DayEntry["sleep"]>;

interface SleepFieldsProps {
  sleep: Sleep | undefined;
  onSaveField: (key: keyof Sleep, value: string) => void;
  dayKey: string;
}

export function SleepFields({ sleep, onSaveField, dayKey }: SleepFieldsProps) {
  return (
    <Card title="Sleep">
      <div className="sleep-grid">
        <AutosaveInput
          key={`${dayKey}-bedtime`}
          id="sleep-bedtime"
          label="Bedtime"
          type="time"
          placeholder="22:30"
          value={sleep?.bedtime ?? ""}
          onSave={(v) => onSaveField("bedtime", v)}
        />
        <AutosaveInput
          key={`${dayKey}-waketime`}
          id="sleep-waketime"
          label="Wake time"
          type="time"
          placeholder="07:00"
          value={sleep?.wakeTime ?? ""}
          onSave={(v) => onSaveField("wakeTime", v)}
        />
        <AutosaveInput
          key={`${dayKey}-morning`}
          id="sleep-morning"
          label="Morning feeling"
          placeholder="How did you feel waking up?"
          value={sleep?.morningFeeling ?? ""}
          onSave={(v) => onSaveField("morningFeeling", v)}
        />
      </div>
    </Card>
  );
}
