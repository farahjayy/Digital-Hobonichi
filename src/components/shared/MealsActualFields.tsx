import { AutosaveInput } from "../ui/AutosaveInput";
import type { DayEntry } from "../../lib/model";
import "../daily/daily.css";

type Meals = NonNullable<DayEntry["meals"]>;

const MEAL_FIELDS: { key: keyof Meals; label: string; placeholder: string }[] = [
  { key: "breakfast", label: "Breakfast", placeholder: "What was breakfast?" },
  { key: "lunch", label: "Lunch", placeholder: "What was lunch?" },
  { key: "dinner", label: "Dinner", placeholder: "What was dinner?" },
  { key: "snacks", label: "Snacks", placeholder: "Any snacks?" },
];

interface MealsActualFieldsProps {
  meals: Meals | undefined;
  onSaveField: (key: keyof Meals, value: string) => void;
  idPrefix: string;
}

/** What was actually eaten — freeform, editable any time. */
export function MealsActualFields({ meals, onSaveField, idPrefix }: MealsActualFieldsProps) {
  return (
    <div className="meals-grid">
      {MEAL_FIELDS.map((field) => (
        <AutosaveInput
          key={`${idPrefix}-${field.key}`}
          id={`${idPrefix}-actual-${field.key}`}
          label={field.label}
          placeholder={field.placeholder}
          value={meals?.[field.key] ?? ""}
          onSave={(value) => onSaveField(field.key, value)}
        />
      ))}
    </div>
  );
}
