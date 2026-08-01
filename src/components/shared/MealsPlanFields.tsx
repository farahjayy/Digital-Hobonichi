import { AutosaveInput } from "../ui/AutosaveInput";
import type { DayEntry } from "../../lib/model";
import "../daily/daily.css";

type MealPlan = NonNullable<DayEntry["mealPlan"]>;

const PLAN_FIELDS: { key: keyof MealPlan; label: string; placeholder: string }[] = [
  { key: "breakfast", label: "Breakfast plan", placeholder: "Maybe overnight oats?" },
  { key: "lunch", label: "Lunch plan", placeholder: "Leftovers count." },
  { key: "dinner", label: "Dinner plan", placeholder: "Something comforting." },
];

interface MealsPlanFieldsProps {
  mealPlan: MealPlan | undefined;
  onSaveField: (key: keyof MealPlan, value: string) => void;
  idPrefix: string;
}

/** The meal plan for a day — set the night before, editable any time after. */
export function MealsPlanFields({ mealPlan, onSaveField, idPrefix }: MealsPlanFieldsProps) {
  return (
    <div className="meals-grid">
      {PLAN_FIELDS.map((field) => (
        <AutosaveInput
          key={`${idPrefix}-${field.key}`}
          id={`${idPrefix}-plan-${field.key}`}
          label={field.label}
          placeholder={field.placeholder}
          value={mealPlan?.[field.key] ?? ""}
          onSave={(value) => onSaveField(field.key, value)}
        />
      ))}
    </div>
  );
}
