import { existsSync, readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { APP_ICONS, iconAllowed, iconPicture, isAppIcon } from "@/lib/device/icons";
import { noteWidgetTexts } from "@/lib/device/noteWidget";
import { OPEN_FRESH_MS, openPlace } from "@/lib/device/open";
import { dictionaries } from "@/lib/i18n/dictionaries";
import { deviceLock, homeScreen, journalAllowed, noteWidgetUpdate } from "@/lib/nativeBridge";

const read = (p: string) => readFileSync(p, "utf8");
const withPlugins = (Plugins: object) => vi.stubGlobal("window", { Capacitor: { Plugins } });
afterEach(() => vi.unstubAllGlobals());

describe("app icons", () => {
  it("has a picture and a name for each, two of them free", () => {
    for (const id of APP_ICONS) {
      expect(existsSync(`public${iconPicture(id)}`), id).toBe(true);
      for (const d of Object.values(dictionaries)) expect(d.appIcons.names[id]).toBeTruthy();
      expect(iconAllowed(id, true)).toBe(true);
    }
    expect(APP_ICONS.filter(i => iconAllowed(i, false))).toEqual(["default", "Diary"]);
    expect(isAppIcon("chill")).toBe(false);
  });
});

describe("shortcuts and the note widget", () => {
  it("opens known places only, and only right after the tap", () => {
    const now = 1_800_000_000_000;
    expect(openPlace({ place: "journal", at: now - 5_000 }, now)).toBe("journal");
    expect(openPlace({ place: "note", at: now - OPEN_FRESH_MS - 1 }, now)).toBeNull();
    expect(openPlace({ place: "profile", at: now }, now)).toBeNull();
    expect(openPlace({ place: "calm" }, now)).toBeNull();
  });
  it("shows who sent the note, never what is in it", () => {
    const w = dictionaries.hu.noteWidget;
    const note = { from: "Bence", isReply: false, text: "titkos szöveg" };
    const texts = noteWidgetTexts(note, true, "hu", w);
    expect(texts.waiting).toBe("Bence cetlit küldött 💌");
    expect(JSON.stringify(texts)).not.toContain("titkos");
    expect(noteWidgetTexts(null, true, "hu", w)).toEqual({ idle: w.idle, send: w.send });
    expect(noteWidgetTexts(null, false, "hu", w)).toEqual({ idle: w.alone, send: w.invite });
  });
  it("wakes the app's extension for love notes only", () => {
    expect(read("lib/server/push.ts")).toContain('note: collapseId === "berripop-note"');
    expect(read("lib/push/apns.ts")).toContain('"mutable-content": 1 }, berri: "note"');
  });
});

describe("the phone's lock", () => {
  it("is nowhere on the website and in older apps", async () => {
    vi.stubGlobal("window", {});
    expect(deviceLock()).toBeNull();
    expect(homeScreen()).toBeNull();
    expect(await journalAllowed()).toBe(true);
    withPlugins({ BerripopWidget: { update: vi.fn() } });
    expect(() => noteWidgetUpdate({})).not.toThrow();
  });
  it("asks before journal text leaves a locked journal, and says no when it is not opened", async () => {
    const unlock = vi.fn(async () => ({ unlocked: false }));
    const lock = (mode: string, unlocked: boolean) => withPlugins({ BerripopLock: { state: async () => ({ mode, unlocked, kind: "faceID" }), unlock } });
    lock("journal", true);
    expect(await journalAllowed()).toBe(true);
    lock("off", false);
    expect(await journalAllowed()).toBe(true);
    expect(unlock).not.toHaveBeenCalled();
    lock("journal", false);
    expect(await journalAllowed()).toBe(false);
    expect(unlock).toHaveBeenCalledOnce();
  });
  it("stands before the journal and the data export", () => {
    expect(read("components/KozosApp.tsx")).toMatch(/<JournalGate><JournalScreen/);
    expect(read("components/SettingsPage.tsx")).toMatch(/if \(!\(await journalAllowed\(\)\)\) return;\s+const data = await exportAccountAction/);
  });
});
