import { parseJournal, type Journal } from "./model";
import { mergeJournals } from "./sync/merge";
import { todayKey } from "./dates";

/** Trigger a browser download of the journal as a JSON backup file. */
export function downloadBackup(journal: Journal): void {
  const blob = new Blob([JSON.stringify(journal, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `hobonichi-backup-${todayKey()}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

function readFileText(file: File): Promise<string> {
  if (typeof file.text === "function") return file.text();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read file"));
    reader.readAsText(file);
  });
}

/**
 * Parse a backup file and section-merge it into the current journal.
 * Throws with a friendly message when the file is not a valid backup.
 */
export async function importBackup(file: File, current: Journal): Promise<Journal> {
  const text = await readFileText(file);
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("That file isn't valid JSON.");
  }
  let incoming: Journal;
  try {
    incoming = parseJournal(parsed);
  } catch {
    throw new Error("That file doesn't look like a Hobonichi backup.");
  }
  return mergeJournals(current, incoming).merged;
}
