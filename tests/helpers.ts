import { useJournalStore } from "../src/store/journalStore";
import { resetDbForTests } from "../src/lib/db";

/** Reset IndexedDB + store and boot a fresh seeded journal. */
export async function bootFreshStore(): Promise<void> {
  await resetDbForTests();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase("hobonichi");
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
  useJournalStore.setState({ journal: null, loaded: false });
  await useJournalStore.getState().init();
}
