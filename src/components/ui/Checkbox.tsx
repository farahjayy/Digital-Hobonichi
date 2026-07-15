import "./ui.css";

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  /** Strike through the label when checked (for todos). */
  strike?: boolean;
}

export function Checkbox({ checked, onChange, label, strike }: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      className="checkbox-row"
      onClick={() => onChange(!checked)}
    >
      <span className="checkbox-box" aria-hidden="true">
        <svg width="14" height="14" viewBox="0 0 14 14">
          <path className="checkbox-tick" d="M2.5 7.5 L5.5 10.5 L11.5 3.5" />
        </svg>
      </span>
      <span className={strike ? "checkbox-label strike" : "checkbox-label"}>{label}</span>
    </button>
  );
}
