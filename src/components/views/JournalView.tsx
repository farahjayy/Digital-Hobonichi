import { EntriesStream } from "./EntriesStream";

export function JournalView() {
  return (
    <EntriesStream
      title="Journal"
      field={(day) => day.whatHappened}
      emptyIcon="book"
      emptyMessage="No entries yet — today's page is waiting."
    />
  );
}
