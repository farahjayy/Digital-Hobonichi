import type { ReactNode } from "react";
import { Card } from "../ui/Card";
import { Checkbox } from "../ui/Checkbox";
import { useHabits } from "../../hooks/useHabits";
import "./daily.css";

interface HabitChecksProps {
  habitStates: Record<string, boolean> | undefined;
  onToggle: (habitId: string, done: boolean) => void;
  /** Skip the Card wrapper — for embedding inside a step that already has a title. */
  bare?: boolean;
}

export function HabitChecks({ habitStates, onToggle, bare }: HabitChecksProps) {
  const { activeHabits } = useHabits();
  if (activeHabits.length === 0) return null;

  const body: ReactNode = (
    <div className="todo-list">
      {activeHabits.map((habit) => (
        <Checkbox
          key={habit.id}
          checked={habitStates?.[habit.id] ?? false}
          onChange={(done) => onToggle(habit.id, done)}
          label={habit.name}
        />
      ))}
    </div>
  );

  return bare ? body : <Card title="Habits">{body}</Card>;
}
