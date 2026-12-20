import { describe, expect, it } from "vitest";
import { partnerAlert, partnerQuiet } from "@/lib/push/partner";

describe("partner answered notification", () => {
  it("uses the display name only and never any answer text", () => {
    expect(partnerAlert("hu", "Kovács Bence")).toEqual({ title: "Kovács Bence válaszolt 💜", body: "Válaszolj te is a közös kérdésre, és megnézheted, mit írt." });
    expect(partnerAlert("en", "Bence").title).toBe("Bence answered 💜");
    expect(partnerAlert("hu", "  ").title).toBe("Válaszoltak a körödben 💜");
  });
  it("stays quiet at night", () => {
    expect(partnerQuiet(23)).toBe(true);
    expect(partnerQuiet(3)).toBe(true);
    expect(partnerQuiet(8)).toBe(false);
    expect(partnerQuiet(21)).toBe(false);
  });
});
