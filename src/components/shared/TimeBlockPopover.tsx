import { useEffect, useState } from "react";
import { Icon } from "../ui/Icon";
import "./shared.css";

interface TimeBlockPopoverProps {
  open: boolean;
  isEditing: boolean;
  initialLabel: string;
  initialStart: string;
  initialEnd: string;
  onSave: (data: { label: string; start: string; end: string }) => void;
  onDelete?: () => void;
  onClose: () => void;
  idPrefix: string;
}

/** Small centered popover for adding or editing one schedule block. */
export function TimeBlockPopover({
  open,
  isEditing,
  initialLabel,
  initialStart,
  initialEnd,
  onSave,
  onDelete,
  onClose,
  idPrefix,
}: TimeBlockPopoverProps) {
  const [label, setLabel] = useState(initialLabel);
  const [start, setStart] = useState(initialStart);
  const [end, setEnd] = useState(initialEnd);

  useEffect(() => {
    if (!open) return;
    setLabel(initialLabel);
    setStart(initialStart);
    setEnd(initialEnd);
  }, [open, initialLabel, initialStart, initialEnd]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const invalidRange = Boolean(start && end && end <= start);
  const canSave = label.trim().length > 0 && Boolean(start) && Boolean(end) && !invalidRange;

  const submit = () => {
    if (!canSave) return;
    onSave({ label: label.trim(), start, end });
  };

  return (
    <>
      <div className="popover-backdrop" onClick={onClose} aria-hidden="true" />
      <div
        className="popover-card"
        role="dialog"
        aria-modal="true"
        aria-label={isEditing ? "Edit block" : "Add block"}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div style={{ marginBottom: "var(--space-3)" }}>
            <label htmlFor={`${idPrefix}-popover-label`} className="field-label">
              What is it?
            </label>
            <input
              id={`${idPrefix}-popover-label`}
              className="text-input"
              autoFocus
              value={label}
              placeholder="e.g. Deep work, Gym, Dinner with Mum"
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>
          <div className="block-form-times">
            <div>
              <label htmlFor={`${idPrefix}-popover-start`} className="field-label">
                Starts
              </label>
              <input
                id={`${idPrefix}-popover-start`}
                className="text-input"
                type="time"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor={`${idPrefix}-popover-end`} className="field-label">
                Ends
              </label>
              <input
                id={`${idPrefix}-popover-end`}
                className="text-input"
                type="time"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </div>
          </div>
          {invalidRange ? (
            <p className="finance-hint error" role="alert">
              End must be after start.
            </p>
          ) : null}
          <div className="popover-actions">
            <button type="submit" className="night-btn primary" disabled={!canSave}>
              {isEditing ? "Save block" : "Add block"}
            </button>
            {isEditing && onDelete ? (
              <button
                type="button"
                className="icon-btn danger popover-delete"
                aria-label="Delete block"
                onClick={onDelete}
              >
                <Icon name="close" size={18} />
              </button>
            ) : null}
          </div>
          <button type="button" className="popover-cancel text-btn muted" onClick={onClose}>
            Cancel
          </button>
        </form>
      </div>
    </>
  );
}
