import { Sheet } from "../ui/Sheet";

interface NightEntryOverlayProps {
  open: boolean;
  onClose: () => void;
}

export function NightEntryOverlay({ open, onClose }: NightEntryOverlayProps) {
  return (
    <Sheet open={open} onRequestClose={onClose} label="Night entry">
      <p>Night entry coming soon 🌙</p>
      <button type="button" onClick={onClose}>
        Close
      </button>
    </Sheet>
  );
}
