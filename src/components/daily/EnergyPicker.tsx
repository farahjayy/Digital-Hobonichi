import { PillButton } from "../ui/PillButton";
import { Card } from "../ui/Card";
import { BigChoiceList } from "../shared/BigChoiceList";
import { ENERGIES, type Energy } from "../../lib/model";
import "./daily.css";

interface EnergyPickerProps {
  value: Energy | undefined;
  onChange: (energy: Energy | undefined) => void;
  /** Big, full-width stacked rows filling available space — for Night Entry. */
  big?: boolean;
}

export function EnergyPicker({ value, onChange, big }: EnergyPickerProps) {
  if (big) {
    return (
      <BigChoiceList
        ariaLabel="Energy"
        value={value}
        onChange={onChange}
        options={ENERGIES.map((energy) => ({ value: energy, label: energy }))}
      />
    );
  }

  return (
    <Card title="Energy">
      <div className="pill-row" role="group" aria-label="Energy">
        {ENERGIES.map((energy) => (
          <PillButton
            key={energy}
            selected={value === energy}
            onClick={() => onChange(value === energy ? undefined : energy)}
          >
            {energy}
          </PillButton>
        ))}
      </div>
    </Card>
  );
}
