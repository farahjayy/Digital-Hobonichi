import { useState } from "react";
import { Outlet } from "react-router-dom";
import { TabBar } from "./TabBar";
import { FloatingNightButton } from "./FloatingNightButton";
import { NightEntryOverlay } from "../night/NightEntryOverlay";
import { useTheme } from "../../hooks/useTheme";
import "./layout.css";

export function AppShell() {
  useTheme();
  const [nightOpen, setNightOpen] = useState(false);

  return (
    <div className="app-shell">
      <TabBar />
      <main className="app-main">
        <Outlet />
      </main>
      <FloatingNightButton onClick={() => setNightOpen(true)} />
      <NightEntryOverlay open={nightOpen} onClose={() => setNightOpen(false)} />
    </div>
  );
}
