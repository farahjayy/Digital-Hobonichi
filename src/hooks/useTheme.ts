import { useEffect } from "react";
import { useJournalStore } from "../store/journalStore";
import type { Settings } from "../lib/model";

const THEME_STORAGE_KEY = "hobonichi-theme";

function resolveIsDark(theme: Settings["theme"]): boolean {
  if (theme === "dark") return true;
  if (theme === "light") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function applyTheme(theme: Settings["theme"]): void {
  const dark = resolveIsDark(theme);
  if (dark) {
    document.documentElement.setAttribute("data-theme", "dark");
  } else {
    document.documentElement.removeAttribute("data-theme");
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#201A16" : "#F7F0E1");
}

/** Applies the stored theme to <html>, tracking system preference when set to "system". */
export function useTheme(): {
  theme: Settings["theme"];
  setTheme: (theme: Settings["theme"]) => void;
} {
  const theme = useJournalStore((s) => s.journal?.settings.theme) ?? "system";
  const storeSetTheme = useJournalStore((s) => s.setTheme);

  useEffect(() => {
    applyTheme(theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // localStorage unavailable (private mode) — theme still applies for the session
    }
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme]);

  return { theme, setTheme: storeSetTheme };
}
