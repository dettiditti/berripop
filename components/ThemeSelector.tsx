"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { trackAction } from "@/lib/server/actions";
import { readThemePref, setThemePref, themePrefs, type ThemePref } from "@/lib/theme";

const ICONS = { system: Monitor, light: Sun, dark: Moon } as const;

/** Light, dark or the device's theme. Kept on this device (see lib/theme.ts); only the choice is counted. */
export default function ThemeSelector({ onChanged }: { onChanged?: (message: string) => void }) {
  const { d } = useI18n();
  const s = d.settings;
  const [pref, setPref] = useState<ThemePref | null>(null);
  useEffect(() => setPref(readThemePref()), []);

  const labels: Record<ThemePref, string> = { system: s.themeSystem, light: s.themeLight, dark: s.themeDark };

  function choose(next: ThemePref) {
    if (next === pref) return;
    setThemePref(next);
    void trackAction("theme_chosen", next).catch(() => {});
    setPref(next);
    onChanged?.(s.themeChanged);
  }

  return (
    <section className="card language-card" aria-labelledby="theme-title">
      <div className="language-head">
        <span className="language-icon"><Moon size={20} /></span>
        <div>
          <h2 id="theme-title">{s.themeTitle}</h2>
          <p className="muted">{s.themeHint}</p>
        </div>
      </div>
      <div className="segmented segmented--theme" role="radiogroup" aria-labelledby="theme-title">
        {themePrefs.map(p => {
          const Icon = ICONS[p];
          return (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={pref === p}
              className={`segmented-option ${pref === p ? "is-active" : ""}`}
              onClick={() => choose(p)}
            >
              <Icon size={16} aria-hidden /> {labels[p]}
            </button>
          );
        })}
      </div>
    </section>
  );
}
