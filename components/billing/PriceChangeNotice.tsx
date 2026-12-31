"use client";

import Link from "next/link";
import { NEW_PRICES_FROM } from "@/lib/billing/plans";
import { useI18n } from "@/lib/i18n/client";
import { usePriceClock } from "./usePriceClock";

/** "Ma utoljára a mostani áron": on the last day before the new prices, and gone by itself after it. */
export default function PriceChangeNotice({ now: initial = null, link = false }: { now?: number | null; link?: boolean }) {
  const { d } = useI18n();
  const c = d.billing.priceChange;
  const now = usePriceClock(initial);
  if (now === null || now >= NEW_PRICES_FROM || now < NEW_PRICES_FROM - 86_400_000) return null;
  return (
    <div className="price-change" role="note">
      <strong>{c.title}</strong>
      <p>{c.body}</p>
      {link && <Link href="/pricing">{c.link}</Link>}
    </div>
  );
}
