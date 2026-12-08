import type { NextConfig } from "next";

/**
 * Security headers on every response. No Content-Security-Policy yet: Clerk,
 * Google Fonts and Vercel Analytics need a tested allowlist first (see
 * docs/production-readiness.md). HSTS is set by Vercel on its domains.
 */
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  /**
   * Short addresses to type from a social bio (no clickable link there): the
   * mini test with its link tag, so those visitors are still counted by source
   * (lib/attribution.ts). Temporary redirects, so the target can change later.
   */
  async redirects() {
    return ["/tt", "/TT", "/Tt"].map(source => ({ source, destination: "/teszt?src=tiktok", permanent: false }));
  },
};
export default nextConfig;
