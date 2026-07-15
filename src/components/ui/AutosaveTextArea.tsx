import { useEffect, useRef, useState } from "react";
import { useDebouncedCallback } from "../../hooks/useDebouncedCallback";

const AUTOSAVE_DEBOUNCE_MS = 600;

interface AutosaveTextAreaProps {
  value: string;
  onSave: (value: string) => void;
  placeholder: string;
  label: string;
  /** Visually hide the label (placeholder carries the meaning). */
  hideLabel?: boolean;
  id?: string;
}

/** Auto-growing textarea that autosaves (debounced ~600 ms + on blur). */
export function AutosaveTextArea({
  value,
  onSave,
  placeholder,
  label,
  hideLabel,
  id,
}: AutosaveTextAreaProps) {
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLTextAreaElement>(null);
  const [save, flush] = useDebouncedCallback(onSave, AUTOSAVE_DEBOUNCE_MS);

  // Adopt external changes (day navigation, sync) unless the user is typing here.
  useEffect(() => {
    if (document.activeElement !== ref.current) setDraft(value);
  }, [value]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [draft]);

  const inputId = id ?? `ta-${label.replace(/\W+/g, "-").toLowerCase()}`;

  return (
    <div>
      <label htmlFor={inputId} className={hideLabel ? "visually-hidden" : "field-label"}>
        {label}
      </label>
      <textarea
        ref={ref}
        id={inputId}
        className="text-area"
        value={draft}
        placeholder={placeholder}
        rows={2}
        onChange={(e) => {
          setDraft(e.target.value);
          save(e.target.value);
        }}
        onBlur={flush}
      />
    </div>
  );
}
