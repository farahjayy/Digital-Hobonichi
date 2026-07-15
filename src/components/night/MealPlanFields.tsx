import { AutosaveInput } from "../ui/AutosaveInput";
import type { DayEntry } from "../../lib/model";
import "./night.css";

type MealPlan = NonNullable<DayEntry["mealPlan"]>;

const PLAN_FIELDS: { key: keyof MealPlan; label: string; placeholder: string }[] = [
  { key: "breakfast", label: "Breakfast", placeholder: "Maybe overnight oats?" },
  { key: "lunch", label: "Lunch", placeholder: "Leftovers count." },
  { key: "dinner", label: "Dinner", placeholder: "Something comforting." },
];

interface MealPlanFieldsProps {
  mealPlan: MealPlan | undefined;
  onSaveField: (key: keyof MealPlan, value: string) => void;
}

export function MealPlanFields({ mealPlan, onSaveField }: MealPlanFieldsProps) {
  return (
    <div style={{ display: "grid", gap: "var(--space-3)" }}>
      {PLAN_FIELDS.map((field) => (
        <AutosaveInput
          key={field.key}
          id={`plan-${field.key}`}
          label={field.label}
          placeholder={field.placeholder}
          value={mealPlan?.[field.key] ?? ""}
          onSave={(value) => onSaveField(field.key, value)}
        />
      ))}
    </div>
  );
}
