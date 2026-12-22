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

/** "Bence sent you a note": the sender's name only; the note itself stays a surprise in the app. */
export function noteAlert(locale: string, name: string, reply: boolean): { title: string; body: string } {
  const who = name.trim().replace(/\s+/g, " ").slice(0, 30);
  if (locale === "en") {
    return { title: `${who || "Someone"} ${reply ? "replied to your note" : "sent you a note"} 💌`, body: "Open Berripop to unwrap it." };
  }
  return { title: `${who || "Valaki"} ${reply ? "válaszolt a cetlidre" : "cetlit küldött"} 💌`, body: "Nyisd meg a Berripopot, és bontsd ki." };
}

/** "Bence joined you": the newcomer's name only, and the gift if the inviter got one. */
export function joinedAlert(locale: string, name: string, gifted: boolean): { title: string; body: string } {
  const who = name.trim().replace(/\s+/g, " ").slice(0, 30);
  if (locale === "en") {
    return { title: `${who || "Someone"} joined you 💜`, body: gifted ? "Your gift: 3 days of Premium. Send them a first note!" : "Send them a first note!" };
  }
  return { title: `${who || "Valaki"} csatlakozott hozzád 💜`, body: gifted ? "Ajándékba kaptál 3 nap Premiumot. Küldj neki egy első cetlit!" : "Küldj neki egy első cetlit!" };
}

/** "Bence gave you Premium": the payer's name only. */
export function sharedAlert(locale: string, name: string): { title: string; body: string } {
  const who = name.trim().replace(/\s+/g, " ").slice(0, 30);
  if (locale === "en") return { title: `${who || "Your partner"} gave you Premium 💜`, body: "You have it from their subscription, there is nothing to pay." };
  return { title: `${who || "A párod"} Premiumot adott neked 💜`, body: "Az előfizetéséből jár, neked nem kell fizetned érte." };
}
