import { useRef, useState } from "react";
import { useJournal } from "../../hooks/useJournal";
import { useJournalStore } from "../../store/journalStore";
import { AutosaveInput } from "../ui/AutosaveInput";
import { Icon } from "../ui/Icon";
import { resizeImageFile } from "../../lib/imageResize";
import "./cover.css";

const YEAR = new Date().getFullYear();

/** A decorative title page for the journal — a polaroid photo you set yourself, not a generated avatar. */
export function CoverPage() {
  const journal = useJournal();
  const updateCover = useJournalStore((s) => s.updateCover);
  const cover = journal.cover;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    try {
      const photoDataUrl = await resizeImageFile(file);
      updateCover({ photoDataUrl });
    } catch {
      setError("Couldn't read that photo — try a different file.");
    }
  };

  return (
    <div className="cover-page">
      <p className="cover-year">{YEAR}</p>

      <div className="polaroid">
        <span className="washi-tape" aria-hidden="true" />
        <button
          type="button"
          className="polaroid-photo"
          onClick={() => fileInputRef.current?.click()}
          aria-label={cover.photoDataUrl ? "Change photo" : "Add a photo"}
        >
          {cover.photoDataUrl ? (
            <img src={cover.photoDataUrl} alt="" className="polaroid-img" />
          ) : (
            <span className="polaroid-placeholder">
              <Icon name="image" size={32} />
              <span>Add a photo</span>
            </span>
          )}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="visually-hidden"
          aria-label="Choose a photo"
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <div className="polaroid-caption">
          <AutosaveInput
            id="cover-title"
            label="Cover title"
            hideLabel
            placeholder="Moments & memories"
            value={cover.title ?? ""}
            onSave={(title) => updateCover({ title })}
          />
        </div>
      </div>

      {error ? (
        <p role="alert" className="cover-error">
          {error}
        </p>
      ) : null}

      {cover.photoDataUrl ? (
        <button type="button" className="text-btn muted cover-remove" onClick={() => updateCover({ photoDataUrl: undefined })}>
          Remove photo
        </button>
      ) : null}

      <span className="cover-sticker cover-sticker-1" aria-hidden="true" />
      <span className="cover-sticker cover-sticker-2" aria-hidden="true" />
      <span className="cover-sticker cover-sticker-3" aria-hidden="true" />
    </div>
  );
}
