import { Icon } from "../ui/Icon";
import "./layout.css";

interface FloatingNightButtonProps {
  onClick: () => void;
}

export function FloatingNightButton({ onClick }: FloatingNightButtonProps) {
  return (
    <button
      type="button"
      className="night-fab"
      aria-label="Open night entry"
      onClick={onClick}
    >
      <Icon name="moon" size={24} />
    </button>
  );
}
