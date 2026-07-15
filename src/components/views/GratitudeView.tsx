import { EntriesStream } from "./EntriesStream";

export function GratitudeView() {
  return (
    <EntriesStream
      title="Gratitude"
      field={(day) => day.gratefulFor}
      emptyGlyph="🍀"
      emptyMessage="Nothing logged yet — something small counts."
    />
  );
}
