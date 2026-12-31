import { sendRoundDays } from "@/lib/server/circleDetails";
import { sendDueEmails } from "@/lib/server/emailReminders";
import { sendDuePushes, sendOvernightAnswers } from "@/lib/server/push";

/**
 * The hourly notification job for the iPhone app: Berri's thought of the day
 * in the morning and the afternoon "Don't forget yourself" reminder, each at
 * the hour the member chose (lib/push/schedule). Vercel's Hobby plan runs
 * each cron only once a day (and anywhere within its hour), so vercel.json
 * has one daily cron per hour from 03 to 22 UTC, which covers every
 * notification hour in Hungary; the catch-up window (CATCH_UP_HOURS) absorbs
 * the late start. The GitHub Actions workflow (.github/workflows/push-hourly.yml)
 * also calls it hourly as a spare. Running it more often, or twice at once, is harmless:
 * the database lets each kind reach a member at most once a day (push_sends).
 * Takes no parameters. Vercel and the workflow send
 * `Authorization: Bearer <CRON_SECRET>`; without it every call is refused.
 * The same run sends the evening email reminders to members who asked for
 * them (lib/server/emailReminders; only between 18 and 21 Budapest time).
 * Members whose circle has a round day (100 days, an anniversary) get one
 * alert in the morning (lib/server/circleDetails).
 * An answer shared at night is announced in the morning (lib/server/push).
 * Responds with counts only, never a member, token, address or text.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  const pushes = await sendDuePushes().catch(() => { console.error("[push] job failed"); return null; });
  const overnight = await sendOvernightAnswers().catch(() => { console.error("[push] overnight answers failed"); return null; });
  const rounds = await sendRoundDays().catch(() => { console.error("[push] round days failed"); return null; });
  const emails = await sendDueEmails().catch(() => { console.error("[email] job failed"); return null; });
  return Response.json({ pushes, overnight, rounds, emails });
}
