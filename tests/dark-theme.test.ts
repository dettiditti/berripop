import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildDark, darkColor } from "../scripts/build-dark-theme.mjs";
import { THEME_SCRIPT, isThemePref } from "../lib/theme";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

describe("dark theme", () => {
  it("app/theme-dark.css matches globals.css (run `npm run theme:dark` after changing colours)", () => {
    expect(read("app/theme-dark.css")).toBe(buildDark(read("app/globals.css")));
  });

  it("only applies on app screens, never on the landing, legal or sign-in pages", () => {
    const dark = read("app/theme-dark.css");
    expect(dark).not.toMatch(/\.lp[-\s{.]/);
    expect(dark).not.toMatch(/\.legal/);
    for (const line of dark.split("\n").filter(l => l.includes("{") && !l.startsWith("@") && !l.startsWith("/*"))) {
      expect(line).toContain('html[data-theme="dark"]');
      expect(line).toContain(":has(.app, .splash, .settings-page)");
    }
  });

  it("turns light paper dark and dark ink light", () => {
    const L = (hex: string) => parseInt(hex.slice(1, 3), 16) + parseInt(hex.slice(3, 5), 16) + parseInt(hex.slice(5, 7), 16);
    expect(L(darkColor("#ffffff", "surface"))).toBeLessThan(150);
    expect(L(darkColor("#2b2140", "text"))).toBeGreaterThan(600);
    expect(darkColor("#7b4dff", "surface")).toBe("#7b4dff"); // brand purple stays
  });

  it("the head script knows exactly the three choices", () => {
    expect(THEME_SCRIPT).toContain("berripop-theme");
    expect(["system", "light", "dark"].every(isThemePref)).toBe(true);
    expect(isThemePref("sepia")).toBe(false);
  });
});
