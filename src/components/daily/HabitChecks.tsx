import { Card } from "../ui/Card";
import { Checkbox } from "../ui/Checkbox";
import { useHabits } from "../../hooks/useHabits";
import "./daily.css";

interface HabitChecksProps {
  habitStates: Record<string, boolean> | undefined;
  onToggle: (habitId: string, done: boolean) => void;
}

export function HabitChecks({ habitStates, onToggle }: HabitChecksProps) {
  const { activeHabits } = useHabits();
  if (activeHabits.length === 0) return null;

  return (
    <Card title="Habits">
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
    </Card>
  );
}
