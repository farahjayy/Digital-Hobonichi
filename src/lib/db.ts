import { openDB, type IDBPDatabase } from "idb";
import { parseJournal, type Journal } from "./model";

const DB_NAME = "hobonichi";
const DB_VERSION = 1;
const STORE = "journal";
const KEY = "journal";

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE);
        }
      },
    });
  }
  return dbPromise;
}

/** Load the journal from IndexedDB. Returns null when nothing is stored. */
export async function loadJournal(): Promise<Journal | null> {
  const db = await getDb();
  const raw = await db.get(STORE, KEY);
  if (raw === undefined) return null;
  return parseJournal(raw);
}

/** Validate and persist the journal. Throws when the journal fails validation. */
export async function saveJournal(journal: Journal): Promise<void> {
  const validated = parseJournal(journal);
  const db = await getDb();
  await db.put(STORE, validated, KEY);
}

/** Test helper: close and forget the cached connection. */
export async function resetDbForTests(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise.catch(() => null);
    db?.close();
    dbPromise = null;
  }
}
