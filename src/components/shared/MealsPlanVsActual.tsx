import { Card } from "../ui/Card";
import { MealsPlanFields } from "./MealsPlanFields";
import { MealsActualFields } from "./MealsActualFields";
import type { DayEntry } from "../../lib/model";
import "./shared.css";

type MealPlan = NonNullable<DayEntry["mealPlan"]>;
type Meals = NonNullable<DayEntry["meals"]>;

interface MealsPlanVsActualProps {
  mealPlan: MealPlan | undefined;
  meals: Meals | undefined;
  onSavePlanField: (key: keyof MealPlan, value: string) => void;
  onSaveActualField: (key: keyof Meals, value: string) => void;
  idPrefix: string;
}

/**
 * Meals, plan vs actual: the plan auto-fills from last night's "tomorrow's
 * meal plan" entry; what was actually eaten is a separate, always-editable
 * field — overwriting the plan never loses the plan itself.
 */
export function MealsPlanVsActual({
  mealPlan,
  meals,
  onSavePlanField,
  onSaveActualField,
  idPrefix,
}: MealsPlanVsActualProps) {
  return (
    <div className="plan-actual-grid">
      <Card title="Meal plan">
        <MealsPlanFields
          idPrefix={`${idPrefix}-plan`}
          mealPlan={mealPlan}
          onSaveField={onSavePlanField}
        />
      </Card>
      <Card title="Meals — actual">
        <MealsActualFields
          idPrefix={`${idPrefix}-actual`}
          meals={meals}
          onSaveField={onSaveActualField}
        />
      </Card>
    </div>
  );
}
