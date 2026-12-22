import { Schibsted_Grotesk } from "next/font/google";
import type { ReactNode } from "react";
import { DEFAULT_LOCALE, LOCALE_COOKIE_NAME, type Locale } from "@/lib/i18n/types";
import { THEME_COOKIE_NAME } from "@/lib/theme/types";
import "@/app/globals.css";

const schibstedFont = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
});

// Apply saved cookies before first paint so dark mode never flashes on reload.
const THEME_SCRIPT = `
  (function () {
    var match = document.cookie.match(/(?:^|; )${THEME_COOKIE_NAME}=(dark|light)/);
    document.documentElement.dataset.theme = match ? match[1] : "light";
  })();
`;

const SAVED_LOCALE_SCRIPT = `
  (function () {
    var match = document.cookie.match(/(?:^|; )${LOCALE_COOKIE_NAME}=(id|en)/);
    document.documentElement.lang = match ? match[1] : "${DEFAULT_LOCALE}";
  })();
`;

interface RootDocumentProps {
  /** Set when the address decides the language. Otherwise the saved choice does. */
  locale?: Locale;
  children: ReactNode;
}

export function RootDocument({ locale, children }: RootDocumentProps) {
  const preferencesScript = locale
    ? THEME_SCRIPT
    : THEME_SCRIPT + SAVED_LOCALE_SCRIPT;

  return (
    <html
      lang={locale ?? DEFAULT_LOCALE}
      data-scroll-behavior="smooth"
      data-theme="light"
      suppressHydrationWarning
      className={`${schibstedFont.variable} h-full antialiased`}
    >
      {/* The lint rule only knows layout files, and this is the shared root layout. */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <script dangerouslySetInnerHTML={{ __html: preferencesScript }} />
      </head>

      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
