"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n/client";
import { trackAction } from "@/lib/server/actions";
import { setThemePref } from "@/lib/theme";

/** Follows the theme on <html> (also when the device switches while "Rendszer" is chosen). */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}
const isDark = () => document.documentElement.getAttribute("data-theme") === "dark";

/** One tap between light and dark, at the top of Today. The finer choice (incl. "Rendszer") is in Settings. */
export default function ThemeToggle() {
  const { d } = useI18n();
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  const label = dark ? d.settings.themeToLight : d.settings.themeToDark;
  return (
    <button type="button" className="theme-chip" onClick={() => { const next = dark ? "light" : "dark"; setThemePref(next); void trackAction("theme_chosen", next).catch(() => {}); }} aria-label={label} title={label}>
      {dark ? <Sun size={18} strokeWidth={2.4} aria-hidden /> : <Moon size={18} strokeWidth={2.4} aria-hidden />}
    </button>
  );
}
