import type { Metadata } from "next";
import { cookies } from "next/headers";
import JoinCircle from "@/components/JoinCircle";
import { inviteFrom } from "@/lib/server/service";
import { defaultLocale, isLocale, LOCALE_COOKIE } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

/** The link's preview in a chat: that it is an invitation, never whose (the page itself says it). */
export async function generateMetadata(): Promise<Metadata> {
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value;
  const { metaTitle: title, metaDescription: description } = getDictionary(isLocale(stored) ? stored : defaultLocale).invite;
  return { title, description, openGraph: { title, description }, robots: { index: false } };
}

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  // undefined: could not be looked up now; the signed-in check on the page still decides.
  const invite = await inviteFrom(code).catch(() => undefined);
  return <JoinCircle code={code} inviter={invite?.inviter} gone={invite === null} />;
}
