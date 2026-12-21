import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { Suspense } from "react";
import { ServerAppProviders } from "@/components/providers/ServerAppProviders";
import { DEFAULT_LOCALE, LOCALE_COOKIE_NAME } from "@/lib/i18n/types";
import { THEME_COOKIE_NAME } from "@/lib/theme/types";
import "./globals.css";

const schibstedFont = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
});

// Apply saved cookies before first paint so dark mode never flashes on reload.
const PREFERENCES_SCRIPT = `
  (function () {
    var match = document.cookie.match(/(?:^|; )${THEME_COOKIE_NAME}=(dark|light)/);
    var theme = match ? match[1] : "light";
    var locale = document.cookie.match(/(?:^|; )${LOCALE_COOKIE_NAME}=(id|en)/);
    document.documentElement.dataset.theme = theme;
    document.documentElement.lang = locale ? locale[1] : "${DEFAULT_LOCALE}";
  })();
`;

export const metadata: Metadata = {
  title: "First Bell",
  description: "Middle school classroom platform",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang={DEFAULT_LOCALE}
      data-scroll-behavior="smooth"
      data-theme="light"
      suppressHydrationWarning
      className={`${schibstedFont.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PREFERENCES_SCRIPT }} />
      </head>

      <body className="min-h-full flex flex-col">
        <Suspense
          fallback={<div className="min-h-screen bg-canvas" aria-busy="true" />}
        >
          <ServerAppProviders>{children}</ServerAppProviders>
        </Suspense>
      </body>
    </html>
  );
}
