import type { Metadata } from "next";
import {
  JetBrains_Mono,
  Lora,
  Poppins,
  Schibsted_Grotesk,
} from "next/font/google";
import { Suspense } from "react";
import { ServerAppProviders } from "@/components/providers/ServerAppProviders";
import { THEME_COOKIE_NAME } from "@/lib/theme/types";
import "./globals.css";

const poppinsFont = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const loraFont = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const jetbrainsMonoFont = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const schibstedFont = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
});

// Apply saved theme cookie before first paint so dark mode never flashes on reload.
const THEME_INIT_SCRIPT = `
  (function () {
    var match = document.cookie.match(/(?:^|; )${THEME_COOKIE_NAME}=(dark|light)/);
    var theme = match ? match[1] : "light";
    document.documentElement.dataset.theme = theme;
  })();
`;

export const metadata: Metadata = {
  title: "School SI",
  description: "Middle school classroom platform",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const fontVariables = [
    poppinsFont.variable,
    loraFont.variable,
    jetbrainsMonoFont.variable,
    schibstedFont.variable,
  ].join(" ");

  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${fontVariables} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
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
