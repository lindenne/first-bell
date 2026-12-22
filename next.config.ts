import type { NextConfig } from "next";

const IS_DEV = process.env.NODE_ENV !== "production";

// Next.js starts each page with inline scripts, so inline is allowed but other sites are not.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${IS_DEV ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  `connect-src 'self'${IS_DEV ? " ws: wss:" : ""}`,
  "frame-src https://www.youtube-nocookie.com https://player.vimeo.com https://drive.google.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(self), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000",
  },
];

const EXTRA_ALLOWED_ORIGINS = (process.env.ALLOWED_ACTION_ORIGINS ?? "")
  .split(",")
  .map((originItem) => originItem.trim())
  .filter(Boolean);

const DEV_TUNNEL_ORIGINS = IS_DEV
  ? ["*.devtunnels.ms", "*.ngrok-free.app", "*.trycloudflare.com"]
  : [];

const ALLOWED_ACTION_ORIGINS = [
  ...(IS_DEV ? ["localhost:3000"] : []),
  ...DEV_TUNNEL_ORIGINS,
  ...EXTRA_ALLOWED_ORIGINS,
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  allowedDevOrigins: IS_DEV ? DEV_TUNNEL_ORIGINS : undefined,
  experimental: {
    // The landing pages and the app have separate root layouts, so 404 needs its own.
    globalNotFound: true,
    ...(ALLOWED_ACTION_ORIGINS.length > 0
      ? { serverActions: { allowedOrigins: ALLOWED_ACTION_ORIGINS } }
      : {}),
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: SECURITY_HEADERS,
      },
      {
        // Uploaded files answer with a stricter policy of their own.
        source: "/((?!api/files/).*)",
        headers: [
          { key: "Content-Security-Policy", value: CONTENT_SECURITY_POLICY },
        ],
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
