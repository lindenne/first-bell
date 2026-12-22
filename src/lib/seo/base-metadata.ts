import type { Metadata } from "next";

export const BASE_METADATA: Metadata = {
  applicationName: "First Bell",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon.svg",
    apple: "/apple-icon.png",
  },
};

export const PRIVATE_ROBOTS: Metadata["robots"] = {
  index: false,
  follow: false,
};
