/*
 * Tells iPhones that the Berripop app may open invite links (/join/<code>)
 * itself (Apple universal links; the app's side is its associated-domains
 * entitlement). Every other page keeps opening in the browser. Apple reads
 * this without a session and expects JSON at exactly this address.
 */
export const dynamic = "force-static";

export function GET() {
  return Response.json({
    applinks: { details: [{ appIDs: ["2A83697687.com.berripop.app"], components: [{ "/": "/join/*" }] }] },
  });
}
