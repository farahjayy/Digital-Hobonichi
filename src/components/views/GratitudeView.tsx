import { EntriesStream } from "./EntriesStream";

export function GratitudeView() {
  return (
    <EntriesStream
      title="Gratitude"
      field={(day) => day.gratefulFor}
      emptyIcon="clover"
      emptyMessage="Nothing logged yet — something small counts."
    />
  );
}
