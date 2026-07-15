/**
 * Minimal Drive REST client for one file: appDataFolder/journal.json.
 */
import { parseJournal, type Journal } from "../model";

const FILE_NAME = "journal.json";
const API = "https://www.googleapis.com/drive/v3";
const UPLOAD_API = "https://www.googleapis.com/upload/drive/v3";

export class DriveError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "DriveError";
  }
}

async function driveFetch(token: string, url: string, init?: RequestInit): Promise<Response> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init?.headers ?? {}),
    },
  });
  if (!response.ok) {
    throw new DriveError(`Drive request failed (${response.status})`, response.status);
  }
  return response;
}

/** Find journal.json in the appDataFolder. Returns its fileId or null. */
export async function findJournalFile(token: string): Promise<string | null> {
  const params = new URLSearchParams({
    spaces: "appDataFolder",
    q: `name = '${FILE_NAME}' and trashed = false`,
    fields: "files(id, name)",
    pageSize: "10",
  });
  const response = await driveFetch(token, `${API}/files?${params}`);
  const body = (await response.json()) as { files?: { id: string }[] };
  return body.files?.[0]?.id ?? null;
}

/** Download and validate the remote journal. */
export async function downloadJournal(token: string, fileId: string): Promise<Journal> {
  const response = await driveFetch(token, `${API}/files/${fileId}?alt=media`);
  const body: unknown = await response.json();
  return parseJournal(body);
}

/** Create journal.json in the appDataFolder. Returns the new fileId. */
export async function createJournalFile(token: string, journal: Journal): Promise<string> {
  const boundary = `hobonichi-${Date.now()}`;
  const metadata = { name: FILE_NAME, parents: ["appDataFolder"] };
  const body = [
    `--${boundary}`,
    "Content-Type: application/json; charset=UTF-8",
    "",
    JSON.stringify(metadata),
    `--${boundary}`,
    "Content-Type: application/json",
    "",
    JSON.stringify(journal),
    `--${boundary}--`,
  ].join("\r\n");

  const response = await driveFetch(
    token,
    `${UPLOAD_API}/files?uploadType=multipart&fields=id`,
    {
      method: "POST",
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
      body,
    },
  );
  const created = (await response.json()) as { id: string };
  return created.id;
}

/** Overwrite the existing journal.json contents. */
export async function updateJournalFile(
  token: string,
  fileId: string,
  journal: Journal,
): Promise<void> {
  await driveFetch(token, `${UPLOAD_API}/files/${fileId}?uploadType=media`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(journal),
  });
}
