import type { NextConfig } from "next";

const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=()",
  },
];

const IS_DEV = process.env.NODE_ENV !== "production";

const EXTRA_ALLOWED_ORIGINS = (process.env.ALLOWED_ACTION_ORIGINS ?? "")
  .split(",")
  .map((originItem) => originItem.trim())
  .filter(Boolean);

const DEV_TUNNEL_ORIGINS = IS_DEV
  ? ["localhost:3000", "*.devtunnels.ms", "*.ngrok-free.app", "*.trycloudflare.com"]
  : [];

const ALLOWED_ACTION_ORIGINS = [...DEV_TUNNEL_ORIGINS, ...EXTRA_ALLOWED_ORIGINS];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  allowedDevOrigins: IS_DEV ? ["*.devtunnels.ms", "*.ngrok-free.app", "*.trycloudflare.com"] : undefined,
  experimental:
    ALLOWED_ACTION_ORIGINS.length > 0
      ? {
          serverActions: {
            allowedOrigins: ALLOWED_ACTION_ORIGINS,
          },
        }
      : undefined,
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: SECURITY_HEADERS,
      },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
