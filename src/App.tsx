import { useEffect } from "react";
import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "./components/layout/AppShell";
import { DailyPage } from "./components/daily/DailyPage";
import { CalendarView } from "./components/views/CalendarView";
import { ViewsHub } from "./components/views/ViewsHub";
import { JournalView } from "./components/views/JournalView";
import { GratitudeView } from "./components/views/GratitudeView";
import { MoodGraph } from "./components/views/MoodGraph";
import { HabitGrid } from "./components/views/HabitGrid";
import { DailyCalendarView } from "./components/views/DailyCalendarView";
import { FinancePage } from "./components/finance/FinancePage";
import { ProfilePage } from "./components/profile/ProfilePage";
import { CoverPage } from "./components/cover/CoverPage";
import { SettingsScreen } from "./components/views/SettingsScreen";
import { useJournalStore } from "./store/journalStore";
import { startSyncEngine } from "./lib/sync/syncEngine";

export default function App() {
  const loaded = useJournalStore((s) => s.loaded);
  const init = useJournalStore((s) => s.init);

  useEffect(() => {
    void init();
  }, [init]);

  useEffect(() => {
    if (loaded) startSyncEngine();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<DailyPage />} />
          <Route path="/day/:date" element={<DailyPage />} />
          <Route path="/calendar" element={<CalendarView />} />
          <Route path="/views" element={<ViewsHub />} />
          <Route path="/journal" element={<JournalView />} />
          <Route path="/gratitude" element={<GratitudeView />} />
          <Route path="/mood" element={<MoodGraph />} />
          <Route path="/habits" element={<HabitGrid />} />
          <Route path="/schedule" element={<DailyCalendarView />} />
          <Route path="/finance" element={<FinancePage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/cover" element={<CoverPage />} />
          <Route path="/settings" element={<SettingsScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
