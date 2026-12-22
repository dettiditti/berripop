import { describe, expect, it } from "vitest";
import { GET } from "@/app/.well-known/apple-app-site-association/route";
import { returnPath } from "@/lib/returnPath";

const at = (q: string) => returnPath(`https://www.berripop.com/sign-up${q}`);

describe("invite links in the iPhone app", () => {
  it("lets the app open invites only", async () => {
    const r = GET();
    expect(r.headers.get("content-type")).toContain("application/json");
    expect(await r.json()).toEqual({ applinks: { details: [{ appIDs: ["2A83697687.com.berripop.app"], components: [{ "/": "/join/*" }] }] } });
  });

  it("returns to the invite after signing in", () => {
    expect(at("?redirect_url=%2Fjoin%2FBERRI234")).toBe("/join/BERRI234");
    expect(at("?redirect_url=https%3A%2F%2Fwww.berripop.com%2Fjoin%2FBERRI234")).toBe("/join/BERRI234");
    expect(at("#/?redirect_url=%2Fjoin%2FBERRI234")).toBe("/join/BERRI234");
  });

  it("never leaves the site or loops back to signing in", () => {
    for (const bad of ["", "https://evil.example/x", "//evil.example", "\\\\evil.example", "javascript:alert(1)", "/sign-in", "https://www.berripop.com.evil.example/"]) {
      expect(at(bad ? `?redirect_url=${encodeURIComponent(bad)}` : "")).toBe("/");
    }
  });
});
