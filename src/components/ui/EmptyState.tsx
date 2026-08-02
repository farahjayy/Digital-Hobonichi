import { Icon, type IconName } from "./Icon";
import "./ui.css";

interface EmptyStateProps {
  icon: IconName;
  message: string;
}

export function EmptyState({ icon, message }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <span className="empty-state-glyph">
        <Icon name={icon} size={28} />
      </span>
      <p>{message}</p>
    </div>
  );
}
