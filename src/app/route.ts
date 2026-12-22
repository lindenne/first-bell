import type { NextRequest } from "next/server";
import { getCurrentUser, getRoleHomePath } from "@/lib/auth";
import { getPreferredLocale } from "@/lib/i18n/preferred-locale";
import {
  getLandingPath,
  isLocale,
  LOCALE_COOKIE_NAME,
} from "@/lib/i18n/types";

async function getHomePath(request: NextRequest): Promise<string> {
  const currentUser = await getCurrentUser();

  if (currentUser) {
    return getRoleHomePath(currentUser.role);
  }

  const savedLocale = request.cookies.get(LOCALE_COOKIE_NAME)?.value;

  return getLandingPath(
    isLocale(savedLocale)
      ? savedLocale
      : getPreferredLocale(request.headers.get("accept-language")),
  );
}

export async function GET(request: NextRequest): Promise<Response> {
  // A relative address stays correct when a proxy hides the public domain.
  return new Response(null, {
    status: 307,
    headers: {
      Location: await getHomePath(request),
      "Cache-Control": "private, no-store",
    },
  });
}
