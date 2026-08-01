import { PillButton } from "../ui/PillButton";
import { Card } from "../ui/Card";
import { ENERGIES, type Energy } from "../../lib/model";
import "./daily.css";

interface EnergyPickerProps {
  value: Energy | undefined;
  onChange: (energy: Energy | undefined) => void;
  /** Skip the Card wrapper — for embedding inside a step that already has a title. */
  bare?: boolean;
}

export function EnergyPicker({ value, onChange, bare }: EnergyPickerProps) {
  const pills = (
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
  );

  return bare ? pills : <Card title="Energy">{pills}</Card>;
}
