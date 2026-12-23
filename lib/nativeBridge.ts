/**
 * The iPhone app's native features, reached through the Capacitor bridge the
 * app puts into the page (window.Capacitor). On the website there is no
 * bridge and every call quietly does nothing. Presentation only.
 */

type Listener = { remove: () => Promise<void> | void };
/** What a native addListener hands back: the listener itself, or a promise of it, depending on the plugin. */
export type ListenerHandle = Listener | Promise<Listener> | undefined;

/** Stops a native listener, whichever form addListener returned; never throws. */
export function removeListener(handle: ListenerHandle): void {
  try {
    Promise.resolve(handle).then(l => l?.remove?.()).catch(() => {});
  } catch {
    // Nothing to remove.
  }
}
type PushPermission = { receive: "granted" | "denied" | "prompt" | "prompt-with-rationale" };
type Bridge = {
  Plugins?: {
    Haptics?: { notification: (o: { type: "SUCCESS" | "WARNING" | "ERROR" }) => Promise<void>; impact: (o: { style: "LIGHT" | "MEDIUM" | "HEAVY" }) => Promise<void> };
    PushNotifications?: {
      checkPermissions: () => Promise<PushPermission>;
      requestPermissions: () => Promise<PushPermission>;
      register: () => Promise<void>;
      addListener: (event: "registration" | "registrationError", cb: (v: { value?: string; error?: string }) => void) => ListenerHandle;
    };
    BerripopStore?: StorePlugin;
    BerripopAuth?: AuthPlugin;
    BerripopWidget?: {
      update: (o: { state: BerriWidgetState }) => Promise<void>;
      /** App 1.2+: the note widget's texts. */
      note?: (o: NoteWidgetState) => Promise<void>;
      /** App 1.2+: the counter widget's days. */
      counters?: (o: { state: CounterWidgetState }) => Promise<void>;
    };
    BerripopLock?: LockPlugin;
    BerripopHomeScreen?: HomeScreenPlugin;
    BerripopDrafts?: DraftsPlugin;
  };
};

export type StorePeriod = { unit: "day" | "week" | "month" | "year"; value: number };
/** `freeTrial`: the App Store free trial this Apple ID can still get on the plan (app 1.2+; missing on older builds). */
export type StoreProduct = { id: string; title: string; description: string; price: string; period?: StorePeriod; freeTrial?: StorePeriod };
export type PurchaseOutcome = { status: "purchased"; jws: string } | { status: "cancelled" | "pending" | "unknown" };
type StorePlugin = {
  products: (o: { ids: string[] }) => Promise<{ products: StoreProduct[] }>;
  purchase: (o: { id: string; token: string }) => Promise<PurchaseOutcome>;
  current: () => Promise<{ transactions: string[] }>;
  restore: () => Promise<{ transactions: string[] }>;
  manage: () => Promise<void>;
  addListener: (event: "transaction", cb: (v: { jws: string }) => void) => ListenerHandle;
};

/** Native sign-in: each returns an ID token for Clerk to verify; it rejects with "cancelled" when the member closes the sheet. */
type AuthPlugin = {
  apple: () => Promise<{ idToken: string; firstName?: string; lastName?: string }>;
  google: (o: { clientId: string; audience: string }) => Promise<{ idToken: string }>;
};

/** What this phone locks: nothing, the journal, or the whole app (app 1.2+). */
export const LOCK_MODES = ["off", "journal", "app"] as const;
export type LockMode = (typeof LOCK_MODES)[number];
export type LockState = { mode: LockMode; unlocked: boolean; kind: "faceID" | "touchID" | "passcode" | "none" };
type LockPlugin = {
  /** `text`: the lock's own words in the page's language. */
  state: (o?: { text: Record<"title" | "button" | "reason", string> }) => Promise<LockState>;
  /** Asks for Face ID or the passcode first; rejects with "cancelled" or "no_passcode". */
  setMode: (o: { mode: LockMode }) => Promise<LockState>;
  unlock: () => Promise<{ unlocked: boolean }>;
  addListener: (event: "locked", cb: () => void) => ListenerHandle;
};

/** A shortcut on the app icon or the note widget was tapped; `at` is when (ms). */
export type OpenRequest = { place: "journal" | "note" | "calm" | "circle"; at: number };
type HomeScreenPlugin = {
  icon: () => Promise<{ icon: string }>;
  setIcon: (o: { icon: string }) => Promise<{ icon: string }>;
  /** Asks iOS for its own rating window; iOS decides whether to show it (at most three times a year). */
  review?: () => Promise<void>;
  addListener: (event: "open", cb: (v: OpenRequest) => void) => ListenerHandle;
};

/** A journal entry waiting on the phone until there is internet. `id` becomes the entry's id, so sending it twice makes one entry. */
export type PhoneDraft = { id: string; text: string; date: string; done: boolean; at: number };
/** App 1.2+: journal texts kept on the phone, only for the member named as owner. */
type DraftsPlugin = {
  /** The signed-in member; null on signing out (their waiting texts stay, but nobody else sees them). */
  owner: (o: { id: string | null }) => Promise<void>;
  save: (o: Omit<PhoneDraft, "at">) => Promise<void>;
  list: () => Promise<{ owner: string | null; drafts: PhoneDraft[] }>;
  /** `at`: only while the text is still the one from then. */
  remove: (o: { id: string; at?: number }) => Promise<void>;
};

function plugins() {
  if (typeof window === "undefined") return undefined;
  return (window as unknown as { Capacitor?: Bridge }).Capacitor?.Plugins;
}

/** A soft "well done" buzz (a step or a day completed). */
export function hapticSuccess(): void {
  plugins()?.Haptics?.notification({ type: "SUCCESS" }).catch(() => {});
}

/** A light tap. */
export function hapticTap(): void {
  plugins()?.Haptics?.impact({ style: "LIGHT" }).catch(() => {});
}

/** Two firm taps that can be felt with closed eyes (the breathing exercise's "breathe in"). Android browsers vibrate instead. */
export function hapticBreathIn(): void {
  const h = plugins()?.Haptics;
  if (h) {
    h.impact({ style: "MEDIUM" }).catch(() => {});
    window.setTimeout(() => h.impact({ style: "MEDIUM" }).catch(() => {}), 140);
    return;
  }
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate([60, 90, 60]);
}

export type PushState = "unavailable" | "granted" | "denied" | "prompt";

export async function pushPermission(): Promise<PushState> {
  const p = plugins()?.PushNotifications;
  if (!p) return "unavailable";
  try {
    const { receive } = await p.checkPermissions();
    return receive === "granted" ? "granted" : receive === "denied" ? "denied" : "prompt";
  } catch {
    return "unavailable";
  }
}

/**
 * Asks for permission if needed, then for this phone's push token. Resolves
 * to the token, "denied", or null if the phone could not register.
 */
export async function pushToken(): Promise<string | "denied" | null> {
  const p = plugins()?.PushNotifications;
  if (!p) return null;
  try {
    const { receive } = await p.requestPermissions();
    if (receive !== "granted") return "denied";
    return await new Promise<string | null>(resolve => {
      const handles: ListenerHandle[] = [];
      const done = (v: string | null) => {
        clearTimeout(timer);
        handles.forEach(removeListener);
        resolve(v);
      };
      const timer = setTimeout(() => done(null), 15_000);
      handles.push(p.addListener("registration", v => done(v.value ?? null)));
      handles.push(p.addListener("registrationError", () => done(null)));
      p.register().catch(() => done(null));
    });
  } catch {
    return null;
  }
}

/** The App Store, when this page runs inside the iPhone app with the store plugin; otherwise null. */
export function appStore(): StorePlugin | null {
  return plugins()?.BerripopStore ?? null;
}

/** Sign in with Apple / Google, when this page runs inside an iPhone app version that has them; otherwise null. */
export function nativeAuth(): AuthPlugin | null {
  return plugins()?.BerripopAuth ?? null;
}

/**
 * What the home-screen widget shows of Berri: when Berri last ate, today's
 * bites, the spark, the hat and Berri's lines in the member's language. No
 * personal content: the widget works out the rest by the date.
 */
export type BerriWidgetState = {
  date: string;
  lastFed: string | null;
  bites: number;
  streak: number;
  lastActive: string | null;
  wear: string | null;
  text: Record<"full" | "peckish" | "hungry" | "missing", string>;
};

/** True inside an iPhone app version that has the home-screen widget. */
export function hasWidget(): boolean {
  return !!plugins()?.BerripopWidget;
}

let lastWidget = "";
/** Hands Berri's state to the home-screen widget, when this page runs inside an iPhone app version that has one. */
export function widgetUpdate(state: BerriWidgetState): void {
  const w = plugins()?.BerripopWidget;
  if (!w) return;
  const key = JSON.stringify(state);
  if (key === lastWidget) return;
  lastWidget = key;
  w.update({ state }).catch(() => { lastWidget = ""; });
}

/** The note widget's words: `waiting` and `hint` only while a note is unopened. Never the note itself. */
export type NoteWidgetState = { idle?: string; send?: string; waiting?: string; hint?: string };

/** Tells the note widget whether a note is waiting; empty on signing out. Nothing on the website and older apps. */
export function noteWidgetUpdate(state: NoteWidgetState): void {
  plugins()?.BerripopWidget?.note?.(state).catch(() => {});
}

/** The counter widget: days to count from, their words and colours, and the coming round days. Titles are the members' own. */
export type CounterWidgetState = {
  empty: string;
  party: string;
  today: string;
  counters: { id: string; title: string; name: string; date: string; unit: string; unitOne: string; ahead: string; aheadOne: string; rounds: string[]; tone: string }[];
};

/** True inside an iPhone app version that has the counter widget. */
export const hasCounterWidget = () => !!plugins()?.BerripopWidget?.counters;

export function counterWidgetUpdate(state: CounterWidgetState): void {
  plugins()?.BerripopWidget?.counters?.({ state }).catch(() => {});
}

/** Journal texts kept on the phone, inside an iPhone app version that has it; otherwise null. */
export function phoneDrafts(): DraftsPlugin | null {
  return plugins()?.BerripopDrafts ?? null;
}

/** The phone's lock, inside an iPhone app version that has it; otherwise null. */
export function deviceLock(): LockPlugin | null {
  return plugins()?.BerripopLock ?? null;
}

/** App icons and shortcuts, inside an iPhone app version that has them; otherwise null. */
export function homeScreen(): HomeScreenPlugin | null {
  return plugins()?.BerripopHomeScreen ?? null;
}

/** Before handing out journal text elsewhere (the data export): asks like the journal's door when the journal is locked. */
export async function journalAllowed(): Promise<boolean> {
  const lock = deviceLock();
  if (!lock) return true;
  try {
    const s = await lock.state();
    return s.mode !== "journal" || s.unlocked || (await lock.unlock()).unlocked;
  } catch {
    return false;
  }
}
