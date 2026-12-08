/**
 * Where members come from, without personal data. Two sources:
 *  - a link tag (?src=tiktok on the bio link), kept in this browser until the
 *    visitor signs up, then recorded once as `signup_ref`;
 *  - the member's own answer to "Honnan hallottál rólunk?" (`heard_from`),
 *    which also covers App Store installs, where a link tag cannot follow.
 * Only one of the names below is ever stored, never the URL or a referrer.
 */
export const SOURCES = ["tiktok", "instagram", "facebook", "friend", "appstore", "google", "other"] as const;
export type Source = (typeof SOURCES)[number];
export const isSource = (v: unknown): v is Source => typeof v === "string" && (SOURCES as readonly string[]).includes(v);

/** Link tags allowed in ?src= (and utm_source). Aliases map to a source. */
const ALIASES: Record<string, Source> = { tt: "tiktok", ig: "instagram", fb: "facebook" };

export function sourceFromParam(raw: string | null | undefined): Source | null {
  const v = (raw ?? "").trim().toLowerCase();
  if (!v) return null;
  if (isSource(v)) return v;
  return ALIASES[v] ?? null;
}

/** "Honnan hallottál rólunk?" is asked only in the first days of an account. */
export const HEARD_FROM_DAYS = 14;

const KEY = "berripop.src.v1";
/** A link tag older than this is not credited to a new account. */
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/** Keeps the first link tag this browser arrived with (first touch wins). */
export function captureSource(search: string, now = Date.now()): void {
  try {
    const params = new URLSearchParams(search);
    const src = sourceFromParam(params.get("src") ?? params.get("utm_source"));
    if (!src || readSource(now)) return;
    window.localStorage.setItem(KEY, JSON.stringify({ src, at: now }));
  } catch {
    // Without storage the visit simply is not credited.
  }
}

export function readSource(now = Date.now()): Source | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as { src?: unknown; at?: unknown };
    if (!isSource(p.src) || typeof p.at !== "number" || now - p.at > MAX_AGE_MS) {
      window.localStorage.removeItem(KEY);
      return null;
    }
    return p.src;
  } catch {
    return null;
  }
}

export function clearSource(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
