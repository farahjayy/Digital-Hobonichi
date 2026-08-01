import type { CSSProperties } from "react";
import "./shared.css";

interface BigChoiceOption<T extends string> {
  value: T;
  label: string;
  emoji?: string;
  color?: string;
}

interface BigChoiceListProps<T extends string> {
  options: BigChoiceOption<T>[];
  value: T | undefined;
  onChange: (value: T | undefined) => void;
  ariaLabel: string;
}

/** Big, full-width, touch-friendly stacked option rows — fills the available space. */
export function BigChoiceList<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: BigChoiceListProps<T>) {
  return (
    <div className="big-choice-list" role="group" aria-label={ariaLabel}>
      {options.map((opt) => {
        const selected = value === opt.value;
        const style = opt.color
          ? ({ "--choice-color": opt.color } as CSSProperties)
          : undefined;
        return (
          <button
            key={opt.value}
            type="button"
            className={selected ? "big-choice-row selected" : "big-choice-row"}
            style={style}
            aria-pressed={selected}
            onClick={() => onChange(selected ? undefined : opt.value)}
          >
            {opt.emoji ? (
              <span className="big-choice-emoji" aria-hidden="true">
                {opt.emoji}
              </span>
            ) : null}
            <span className="big-choice-label">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
