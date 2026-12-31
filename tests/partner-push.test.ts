import { describe, expect, it } from "vitest";
import { morningHour, partnerAlert, partnerQuiet } from "@/lib/push/partner";

describe("partner answered notification", () => {
  it("uses the display name only and never any answer text", () => {
    expect(partnerAlert("hu", "Kovács Bence")).toEqual({ title: "Kovács Bence válaszolt 💜", body: "Válaszolj te is a közös kérdésre, és megnézheted, mit írt." });
    expect(partnerAlert("en", "Bence").title).toBe("Bence answered 💜");
    expect(partnerAlert("hu", "  ").title).toBe("Válaszoltak a körödben 💜");
  });
  it("tells a member who answered already that they can read it", () => {
    expect(partnerAlert("hu", "Bence", true)).toEqual({ title: "Bence is válaszolt 💜", body: "Nézd meg, mit írt a közös kérdésre." });
    expect(partnerAlert("en", "Bence", true)).toEqual({ title: "Bence answered too 💜", body: "You both answered. See what they wrote." });
    expect(partnerAlert("hu", "", true).title).toBe("Válaszoltak a körödben 💜");
  });
  it("makes up for the night in the morning only", () => {
    expect([7, 8, 11, 12, 22].map(morningHour)).toEqual([false, true, true, false, false]);
  });
  it("stays quiet at night", () => {
    expect(partnerQuiet(23)).toBe(true);
    expect(partnerQuiet(3)).toBe(true);
    expect(partnerQuiet(8)).toBe(false);
    expect(partnerQuiet(21)).toBe(false);
  });
});
