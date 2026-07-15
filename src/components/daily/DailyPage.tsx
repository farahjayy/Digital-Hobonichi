import { useParams } from "react-router-dom";
import { todayKey } from "../../lib/dates";

export function DailyPage() {
  const { date } = useParams();
  const dayKey = date ?? todayKey();
  return <h1>Daily page — {dayKey}</h1>;
}
