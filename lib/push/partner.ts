/**
 * "Your partner answered" notification: when a circle member shares an answer
 * to a question another member has not answered yet. At most one a day per
 * member, never at night, and only to phones with reminders switched on.
 */

export const PARTNER_QUIET = { from: 22, to: 8 } as const;

/** Night hours (local) when no partner notification is sent. */
export function partnerQuiet(hour: number): boolean {
  return hour >= PARTNER_QUIET.from || hour < PARTNER_QUIET.to;
}

/** The alert in the member's language; only the partner's display name, never what they wrote. */
export function partnerAlert(locale: string, name: string): { title: string; body: string } {
  const first = name.trim().replace(/\s+/g, " ").slice(0, 30);
  if (locale === "en") {
    return { title: first ? `${first} answered 💜` : "Your circle answered 💜", body: "Answer the shared question too, and you'll see what they wrote." };
  }
  return { title: first ? `${first} válaszolt 💜` : "Válaszoltak a körödben 💜", body: "Válaszolj te is a közös kérdésre, és megnézheted, mit írt." };
}
