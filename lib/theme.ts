/*
 * Light or dark theme of the app (Settings → Megjelenés). The choice lives in
 * this browser only (localStorage); the server only counts which theme is
 * chosen and in use (theme_chosen, theme_in_use), never per-device state. "system"
 * follows the device. The resolved theme is `data-theme` on <html>; the dark
 * colours (app/theme-dark.css) apply only on the app's own screens, so the
 * landing, pricing, legal and sign-in pages stay light.
 */

export const THEME_KEY = "berripop-theme";
export const themePrefs = ["system", "light", "dark"] as const;
export type ThemePref = (typeof themePrefs)[number];

export const isThemePref = (v: unknown): v is ThemePref => themePrefs.includes(v as ThemePref);

/**
 * Runs in the page head before anything is drawn, so a dark choice never
 * flashes light. Also follows the device while the choice is "system".
 */
export const THEME_SCRIPT = `(function(){var k=${JSON.stringify(THEME_KEY)},d=document.documentElement,m=window.matchMedia&&matchMedia("(prefers-color-scheme: dark)");function p(){try{var v=localStorage.getItem(k);return v==="light"||v==="dark"?v:"system"}catch(_){return"system"}}function a(){var v=p();d.setAttribute("data-theme",v==="system"?(m&&m.matches?"dark":"light"):v)}a();if(m&&m.addEventListener)m.addEventListener("change",a);window.__berripopTheme=a})();`;

export function readThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return isThemePref(v) ? v : "system";
  } catch {
    return "system";
  }
}

/** Saves the choice on this device and repaints at once. */
export function setThemePref(pref: ThemePref) {
  try {
    if (pref === "system") localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, pref);
  } catch {
    // Private mode: the choice holds until the page is closed.
  }
  const dark = pref === "dark" || (pref === "system" && window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
}
