import { beforeEach, describe, expect, it, vi } from "vitest";
import { forgetMember, goesToSignIn, rememberMember } from "@/lib/onboarding/returning";

function box() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
}
const start = (localStorage: ReturnType<typeof box>) => vi.stubGlobal("window", { localStorage, sessionStorage: box() });

describe("a signed-out start of the phone app", () => {
  let phone = box();
  beforeEach(() => { phone = box(); start(phone); });

  it("greets a phone that never had an account", () => expect(goesToSignIn()).toBe(false));

  it("opens the sign-in page once per app start for a returning member, so Back still works", () => {
    rememberMember();
    expect(goesToSignIn()).toBe(true);
    expect(goesToSignIn()).toBe(false);
    start(phone);
    expect(goesToSignIn()).toBe(true);
  });

  it("greets again after the account was deleted here", () => {
    rememberMember();
    forgetMember();
    expect(goesToSignIn()).toBe(false);
  });

  it("falls back to the greeting when storage is not available", () => {
    vi.stubGlobal("window", {});
    rememberMember();
    expect(goesToSignIn()).toBe(false);
  });
});
