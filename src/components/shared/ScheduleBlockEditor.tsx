import { useState } from "react";
import { newId, type ScheduleBlock } from "../../lib/model";
import "../night/night.css";

interface ScheduleBlockEditorProps {
  schedule: ScheduleBlock[];
  onChange: (schedule: ScheduleBlock[]) => void;
  emptyHint?: string;
  /** Unique per instance so form input ids don't collide when two editors (e.g. Plan + Actual) render together. */
  idPrefix: string;
}

function minutesOf(time: string): number {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return h * 60 + m;
}

/** Timeline block height scales with duration (compositor-safe: fixed heights, not animated). */
function blockHeight(block: ScheduleBlock): number {
  const duration = Math.max(minutesOf(block.end) - minutesOf(block.start), 15);
  return Math.min(Math.max(duration * 0.8, 44), 200);
}

/** Full CRUD editor for a list of schedule blocks: add, edit, delete, timeline view. */
export function ScheduleBlockEditor({
  schedule,
  onChange,
  emptyHint = "No blocks yet — a loose plan is plenty.",
  idPrefix,
}: ScheduleBlockEditorProps) {
  const [label, setLabel] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  const resetForm = () => {
    setLabel("");
    setStart("");
    setEnd("");
    setEditingId(null);
  };

  const submit = () => {
    if (!label.trim() || !start || !end) return;
    const block: ScheduleBlock = {
      id: editingId ?? newId(),
      label: label.trim(),
      start,
      end,
    };
    if (editingId) {
      onChange(schedule.map((b) => (b.id === editingId ? block : b)));
    } else {
      onChange([...schedule, block]);
    }
    resetForm();
  };

  const startEditing = (block: ScheduleBlock) => {
    setEditingId(block.id);
    setLabel(block.label);
    setStart(block.start);
    setEnd(block.end);
  };

  const remove = (id: string) => {
    onChange(schedule.filter((b) => b.id !== id));
    if (editingId === id) resetForm();
  };

  const sorted = [...schedule].sort((a, b) => a.start.localeCompare(b.start));
  const formIdPrefix = `${idPrefix}-${editingId ?? "new"}`;

  return (
    <div>
      <form
        className="block-form"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div>
          <label htmlFor={`block-label-${formIdPrefix}`} className="field-label">
            What is it?
          </label>
          <input
            id={`block-label-${formIdPrefix}`}
            className="text-input"
            value={label}
            placeholder="e.g. Deep work, Gym, Dinner with Mum"
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>
        <div className="block-form-times">
          <div>
            <label htmlFor={`block-start-${formIdPrefix}`} className="field-label">
              Starts
            </label>
            <input
              id={`block-start-${formIdPrefix}`}
              className="text-input"
              type="time"
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor={`block-end-${formIdPrefix}`} className="field-label">
              Ends
            </label>
            <input
              id={`block-end-${formIdPrefix}`}
              className="text-input"
              type="time"
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </div>
        </div>
        <button type="submit" className="night-btn secondary">
          {editingId ? "Save block" : "Add block"}
        </button>
      </form>

      {sorted.length === 0 ? (
        <p className="night-step-hint">{emptyHint}</p>
      ) : (
        <div className="timeline">
          {sorted.map((block) => (
            <div
              key={block.id}
              className="timeline-block"
              style={{ minHeight: blockHeight(block) }}
            >
              <div className="timeline-block-info">
                <span className="timeline-block-label">{block.label}</span>
                <span className="timeline-block-time">
                  {block.start}–{block.end}
                </span>
              </div>
              <div className="timeline-block-actions">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Edit "${block.label}"`}
                  onClick={() => startEditing(block)}
                >
                  ✎
                </button>
                <button
                  type="button"
                  className="icon-btn danger"
                  aria-label={`Delete "${block.label}"`}
                  onClick={() => remove(block.id)}
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
