/**
 * The one-time "bring your partner" sheet after a step is done: remembered per
 * member on this device. Members who already share a circle with someone never see it.
 */
const key = (userId: string) => `berripop.partnerAsk.${userId}`;

export function partnerAskDue(input: { didSomething: boolean; circleSize: number }): boolean {
  return input.didSomething && input.circleSize < 2;
}

export function partnerAskSeen(userId: string): boolean {
  try {
    return window.localStorage.getItem(key(userId)) === "1";
  } catch {
    // Without storage it would come back every day: not shown at all.
    return true;
  }
}

export function markPartnerAsk(userId: string): void {
  try { window.localStorage.setItem(key(userId), "1"); } catch { /* see above */ }
}
