import { EntriesStream } from "./EntriesStream";

export function JournalView() {
  return (
    <EntriesStream
      title="Journal"
      field={(day) => day.whatHappened}
      emptyGlyph="📖"
      emptyMessage="No entries yet — today's page is waiting."
    />
  );
}
