import type { CSSProperties, ReactNode } from "react";
import "./ui.css";

interface PillButtonProps {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  /** CSS color used for the selected tint/border (defaults to --accent). */
  color?: string;
  ariaLabel?: string;
}

export function PillButton({ selected, onClick, children, color, ariaLabel }: PillButtonProps) {
  const style = color ? ({ "--pill-color": color } as CSSProperties) : undefined;
  return (
    <button
      type="button"
      className={selected ? "pill selected" : "pill"}
      style={style}
      aria-pressed={selected}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      {children}
    </button>
  );
}
