import "./ui.css";

interface EmptyStateProps {
  glyph: string;
  message: string;
}

export function EmptyState({ glyph, message }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <span className="empty-state-glyph" aria-hidden="true">
        {glyph}
      </span>
      <p>{message}</p>
    </div>
  );
}
