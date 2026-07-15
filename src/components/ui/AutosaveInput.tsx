import { useEffect, useRef, useState } from "react";
import { useDebouncedCallback } from "../../hooks/useDebouncedCallback";

const AUTOSAVE_DEBOUNCE_MS = 600;

interface AutosaveInputProps {
  value: string;
  onSave: (value: string) => void;
  placeholder: string;
  label: string;
  hideLabel?: boolean;
  type?: "text" | "time";
  id?: string;
}

/** Single-line input that autosaves (debounced ~600 ms + on blur). */
export function AutosaveInput({
  value,
  onSave,
  placeholder,
  label,
  hideLabel,
  type = "text",
  id,
}: AutosaveInputProps) {
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLInputElement>(null);
  const [save, flush] = useDebouncedCallback(onSave, AUTOSAVE_DEBOUNCE_MS);

  useEffect(() => {
    if (document.activeElement !== ref.current) setDraft(value);
  }, [value]);

  const inputId = id ?? `in-${label.replace(/\W+/g, "-").toLowerCase()}`;

  return (
    <div>
      <label htmlFor={inputId} className={hideLabel ? "visually-hidden" : "field-label"}>
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        className="text-input"
        type={type}
        value={draft}
        placeholder={placeholder}
        onChange={(e) => {
          setDraft(e.target.value);
          save(e.target.value);
        }}
        onBlur={flush}
      />
    </div>
  );
}
