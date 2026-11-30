import { describe, expect, it } from "vitest";
import { trialEndingWhen } from "../lib/billing/trialEnding";

const end = "2026-12-02T00:04:00.000Z"; // Wednesday 01:04 in Budapest
const at = (iso: string) => new Date(iso).getTime();

describe("trial ending offer", () => {
  it("is hidden more than 24 hours before the end, after it, and without a trial", () => {
    expect(trialEndingWhen(end, at("2026-11-30T23:00:00.000Z"), "hu")).toBeNull();
    expect(trialEndingWhen(end, at("2026-12-02T00:05:00.000Z"), "hu")).toBeNull();
    expect(trialEndingWhen(null, at("2026-12-01T12:00:00.000Z"), "hu")).toBeNull();
  });

  it("names the day and time in the last 24 hours", () => {
    const hu = trialEndingWhen(end, at("2026-12-01T12:00:00.000Z"), "hu");
    expect(hu).toMatch(/^[A-ZÁÉÍÓÖŐÚÜŰ][a-zőöüűáéíóú]+ \d{2}:\d{2}-kor$/);
    expect(trialEndingWhen(end, at("2026-12-01T12:00:00.000Z"), "en")).toMatch(/^[A-Z][a-z]+ at \d{2}:\d{2}$/);
  });
});
