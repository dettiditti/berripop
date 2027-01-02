import type { RoundDay } from "../circle/details";

/**
 * "Your partner answered" notification: when a circle member shares an answer,
 * the others hear about it, whether or not they answered already. At most one a day per
 * member, never at night, and only to phones with reminders switched on.
 */

export const PARTNER_QUIET = { from: 22, to: 8 } as const;

/** Night hours (local) when no partner notification is sent. */
export function partnerQuiet(hour: number): boolean {
  return hour >= PARTNER_QUIET.from || hour < PARTNER_QUIET.to;
}

/** Morning hours (local) when an answer shared during the night is announced; the hourly job may start late. */
export const morningHour = (hour: number) => hour >= PARTNER_QUIET.to && hour < 12;

/**
 * The alert in the member's language; only the partner's display name, never what they wrote.
 * `canRead`: this member answered the question too, so the answer is open to them.
 */
export function partnerAlert(locale: string, name: string, canRead = false): { title: string; body: string } {
  const first = name.trim().replace(/\s+/g, " ").slice(0, 30);
  if (locale === "en") {
    return { title: first ? `${first} answered${canRead ? " too" : ""} 💜` : "Your circle answered 💜", body: canRead ? "You both answered. See what they wrote." : "Answer the shared question too, and you'll see what they wrote." };
  }
  return { title: first ? `${first} ${canRead ? "is " : ""}válaszolt 💜` : "Válaszoltak a körödben 💜", body: canRead ? "Nézd meg, mit írt a közös kérdésre." : "Válaszolj te is a közös kérdésre, és megnézheted, mit írt." };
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

/** "Bence wants to play": the host's name only. */
export function gameInviteAlert(locale: string, name: string): { title: string; body: string } {
  const who = name.trim().replace(/\s+/g, " ").slice(0, 30);
  if (locale === "en") return { title: `${who || "Someone"} wants to play 🎲`, body: "Your secret vote is waiting. The result opens when everyone has voted." };
  return { title: `${who || "Valaki"} játszani hív 🎲`, body: "Vár a titkos szavazatod. Ha mindenki szavazott, jön az eredmény." };
}

/** A question of a circle game opened, or the whole game ended. */
export function gameMovedAlert(locale: string, done: boolean): { title: string; body: string } {
  if (locale === "en") return { title: done ? "Your game is over 🎉" : "Everyone has voted 👀", body: done ? "See how it turned out." : "See the result, the next question is waiting." };
  return { title: done ? "Vége a játéknak 🎉" : "Mindenki szavazott 👀", body: done ? "Nézd meg, mi lett a vége." : "Nézd meg az eredményt, már vár a következő kérdés." };
}

/** Morning hours (local) when a round day is announced. */
export const roundHour = (hour: number) => hour >= 9 && hour < 14;

/** "100 days today": a number only, never the counter's name. `from`: the circle's counter, the member's own, or the days they share the app. */
export function roundAlert(locale: string, round: RoundDay, from: "circle" | "own" | "shared"): { title: string; body: string } {
  const { n, unit } = round;
  const en = locale === "en";
  if (unit === "today") return en
    ? { title: "The big day is here 🎉", body: "Berri has been counting down with you." }
    : { title: "Eljött a nagy nap 🎉", body: "Berri is veled számolt vissza." };
  const span = en ? `${n} ${unit === "years" ? (n === 1 ? "year" : "years") : "days"}` : `${n} ${unit === "years" ? "éve" : "napja"}`;
  const note = en ? "A kind note means twice as much today." : "Egy kedves cetli ma duplán jólesik.";
  if (from === "shared") return { title: en ? `${span} of Berripop together today 🎉` : `Ma ${span} használjátok együtt a Berripopot 🎉`, body: note };
  if (from === "circle") return { title: en ? `${span} today: a round day on your counter 🎉` : `Ma ${span}: kerek nap a közös számlálótokon 🎉`, body: note };
  return { title: en ? `${span} today: a round day on your counter 🎉` : `Ma ${span}: kerek nap a számlálódon 🎉`, body: en ? "Open it and celebrate with Berri." : "Nyisd meg, és ünnepelj Berrivel." };
}
