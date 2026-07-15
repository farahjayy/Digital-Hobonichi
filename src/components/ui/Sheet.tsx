import { useEffect, useRef, useState, type ReactNode } from "react";
import "./ui.css";

interface SheetProps {
  open: boolean;
  /** Ask the parent to set open=false (Escape key). */
  onRequestClose: () => void;
  label: string;
  children: ReactNode;
}

/**
 * Full-screen slide-up overlay. Controlled by `open`; when the parent flips
 * it to false the sheet plays its slide-down animation before unmounting.
 */
export function Sheet({ open, onRequestClose, label, children }: SheetProps) {
  const [rendered, setRendered] = useState(open);
  const closing = rendered && !open;
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) setRendered(true);
  }, [open]);

  useEffect(() => {
    if (!open || !rendered) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onRequestClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    sheetRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, rendered, onRequestClose]);

  if (!rendered) return null;

  const handleAnimationEnd = () => {
    if (closing) setRendered(false);
  };

  return (
    <>
      <div
        className={closing ? "sheet-backdrop closing" : "sheet-backdrop"}
        aria-hidden="true"
      />
      <div
        ref={sheetRef}
        className={closing ? "sheet closing" : "sheet"}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onAnimationEnd={handleAnimationEnd}
      >
        {children}
      </div>
    </>
  );
}
