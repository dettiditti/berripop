import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { buildLandingDark } from "../scripts/build-landing-dark.mjs";
import { landing2 } from "../lib/landing2";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

describe("landing page", () => {
  it("app/landing-dark.css matches globals.css (run `npm run theme:dark` after changing colours)", () => {
    expect(read("app/landing-dark.css")).toBe(buildLandingDark(read("app/globals.css")));
  });

  it("the night look only touches the landing page", () => {
    const rules = read("app/landing-dark.css").split("\n").filter(l => l.includes("{") && !l.startsWith("@") && !l.startsWith("/*") && !l.startsWith("html:has(.lp--dark)"));
    for (const line of rules) expect(line).toContain(".lp--dark");
  });

  it("has the same copy in Hungarian and English", () => {
    const shape = (v: unknown): unknown =>
      Array.isArray(v) ? v.map(shape) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shape(x)])) : typeof v;
    expect(shape(landing2.en)).toEqual(shape(landing2.hu));
  });

  it("keeps the gradient headline as text in the dark", () => {
    expect(read("app/landing-dark.css")).toMatch(/\.lp--dark \.lp-hero-accent \{[^}]*background-clip: text/);
  });
});
