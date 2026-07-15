import { Card } from "../ui/Card";
import { PillButton } from "../ui/PillButton";
import { useTheme } from "../../hooks/useTheme";
import type { Settings } from "../../lib/model";

const THEME_OPTIONS: { value: Settings["theme"]; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

export function SettingsScreen() {
  const { theme, setTheme } = useTheme();

  return (
    <>
      <h1 className="visually-hidden">Settings</h1>
      <Card title="Appearance">
        <div style={{ display: "flex", gap: "var(--space-2)" }}>
          {THEME_OPTIONS.map((opt) => (
            <PillButton
              key={opt.value}
              selected={theme === opt.value}
              onClick={() => setTheme(opt.value)}
            >
              {opt.label}
            </PillButton>
          ))}
        </div>
      </Card>
    </>
  );
}
