import { useMemo, useRef, useState } from "react";
import { newId, type ScheduleBlock } from "../../lib/model";
import {
  layoutOverlaps,
  minutesOf,
  shiftBlockMinutes,
  timelineHourRange,
} from "../../lib/scheduleLayout";
import { TimeBlockPopover } from "./TimeBlockPopover";
import "./shared.css";
import "../night/night.css";

const PX_PER_MINUTE = 1;
const SNAP_MINUTES = 15;
const DRAG_THRESHOLD_PX = 5;
const MIN_BLOCK_HEIGHT = 32;

interface ScheduleBlockEditorProps {
  schedule: ScheduleBlock[];
  onChange: (schedule: ScheduleBlock[]) => void;
  emptyHint?: string;
  /** Unique per instance so popover field ids don't collide with another editor on screen. */
  idPrefix: string;
}

interface DragState {
  blockId: string;
  startY: number;
  moved: boolean;
}

function formatHourLabel(hour: number): string {
  const h = hour % 24;
  const period = h < 12 ? "AM" : "PM";
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display} ${period}`;
}

/** Google-Calendar-style day timeline: tap "+ Add" or a block to open a popover form; drag a block to move it. */
export function ScheduleBlockEditor({
  schedule,
  onChange,
  emptyHint = "No blocks yet — tap + Add, or drag existing ones to rearrange.",
  idPrefix,
}: ScheduleBlockEditorProps) {
  const [editingBlock, setEditingBlock] = useState<ScheduleBlock | "new" | null>(null);
  const [dragDeltaMinutes, setDragDeltaMinutes] = useState(0);
  const dragRef = useRef<DragState | null>(null);

  const { startHour, endHour } = useMemo(() => timelineHourRange(schedule), [schedule]);
  const rangeStartMinutes = startHour * 60;
  const totalHeight = (endHour - startHour) * 60 * PX_PER_MINUTE;
  const layout = useMemo(() => layoutOverlaps(schedule), [schedule]);
  const hours = useMemo(
    () => Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i),
    [startHour, endHour],
  );

  const draggingBlockId = dragRef.current?.blockId ?? null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>, block: ScheduleBlock) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Pointer capture isn't implemented in every test/browser environment.
    }
    dragRef.current = { blockId: block.id, startY: e.clientY, moved: false };
    setDragDeltaMinutes(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const deltaY = e.clientY - drag.startY;
    if (Math.abs(deltaY) > DRAG_THRESHOLD_PX) drag.moved = true;
    setDragDeltaMinutes(Math.round(deltaY / PX_PER_MINUTE / SNAP_MINUTES) * SNAP_MINUTES);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>, block: ScheduleBlock) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Pointer capture isn't implemented in every test/browser environment.
    }
    if (drag.moved && dragDeltaMinutes !== 0) {
      const shifted = shiftBlockMinutes(block, dragDeltaMinutes, SNAP_MINUTES);
      onChange(schedule.map((b) => (b.id === block.id ? shifted : b)));
    } else if (!drag.moved) {
      setEditingBlock(block);
    }
    setDragDeltaMinutes(0);
  };

  const saveBlock = (data: { label: string; start: string; end: string }) => {
    if (editingBlock === "new") {
      onChange([...schedule, { id: newId(), ...data }]);
    } else if (editingBlock) {
      const id = editingBlock.id;
      onChange(schedule.map((b) => (b.id === id ? { ...b, ...data } : b)));
    }
    setEditingBlock(null);
  };

  const deleteBlock = () => {
    if (editingBlock && editingBlock !== "new") {
      const id = editingBlock.id;
      onChange(schedule.filter((b) => b.id !== id));
    }
    setEditingBlock(null);
  };

  return (
    <div className="sched-timeline-wrap">
      <button type="button" className="sched-add-btn" onClick={() => setEditingBlock("new")}>
        + Add
      </button>

      <div className="sched-timeline-scroll">
        <div className="sched-timeline-row" style={{ height: totalHeight }}>
          <div className="sched-hour-gutter">
            {hours.map((hour) => (
              <span
                key={hour}
                className="sched-hour-label"
                style={{ top: (hour * 60 - rangeStartMinutes) * PX_PER_MINUTE }}
              >
                {formatHourLabel(hour)}
              </span>
            ))}
          </div>

          <div className="sched-timeline-grid">
            {hours.map((hour) => (
              <span
                key={hour}
                className="sched-hour-line"
                style={{ top: (hour * 60 - rangeStartMinutes) * PX_PER_MINUTE }}
              />
            ))}

            {layout.map(({ block, column, columns }) => {
              const isDragging = draggingBlockId === block.id;
              const top =
                (minutesOf(block.start) - rangeStartMinutes) * PX_PER_MINUTE +
                (isDragging ? dragDeltaMinutes * PX_PER_MINUTE : 0);
              const height = Math.max(
                (minutesOf(block.end) - minutesOf(block.start)) * PX_PER_MINUTE,
                MIN_BLOCK_HEIGHT,
              );
              return (
                <div
                  key={block.id}
                  className={isDragging ? "sched-block dragging" : "sched-block"}
                  style={{
                    top,
                    height,
                    left: `${(column / columns) * 100}%`,
                    width: `calc(${100 / columns}% - 10px)`,
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`${block.label}, ${block.start} to ${block.end}. Tap to edit, drag to move.`}
                  onPointerDown={(e) => handlePointerDown(e, block)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={(e) => handlePointerUp(e, block)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setEditingBlock(block);
                    }
                  }}
                >
                  <span className="sched-block-label">{block.label}</span>
                  <span className="sched-block-time">
                    {block.start}–{block.end}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {schedule.length === 0 ? <p className="night-step-hint">{emptyHint}</p> : null}

      <TimeBlockPopover
        open={editingBlock !== null}
        isEditing={editingBlock !== null && editingBlock !== "new"}
        initialLabel={editingBlock && editingBlock !== "new" ? editingBlock.label : ""}
        initialStart={editingBlock && editingBlock !== "new" ? editingBlock.start : ""}
        initialEnd={editingBlock && editingBlock !== "new" ? editingBlock.end : ""}
        onSave={saveBlock}
        onDelete={editingBlock !== "new" ? deleteBlock : undefined}
        onClose={() => setEditingBlock(null)}
        idPrefix={idPrefix}
      />
    </div>
  );
}
