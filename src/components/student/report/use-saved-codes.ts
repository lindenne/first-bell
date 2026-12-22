"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "first_bell_anonymous_report_codes";
const MAX_CODES = 10;

function readCodes(): string[] {
  try {
    const parsed: unknown = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) ?? "[]",
    );

    return Array.isArray(parsed)
      ? parsed.filter((entry): entry is string => typeof entry === "string")
      : [];
  } catch {
    return [];
  }
}

/** Report codes kept on this device only, because the server cannot link them. */
export function useSavedCodes() {
  const [codes, setCodes] = useState<string[]>([]);

  useEffect(() => {
    const timerId = window.setTimeout(() => setCodes(readCodes()), 0);

    return () => window.clearTimeout(timerId);
  }, []);

  function storeCodes(nextCodes: string[]) {
    setCodes(nextCodes);

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextCodes));
    } catch {
      // Private browsing can refuse storage. The code is still on screen.
    }
  }

  function saveCode(code: string) {
    const otherCodes = readCodes().filter((savedCode) => savedCode !== code);
    storeCodes([code, ...otherCodes].slice(0, MAX_CODES));
  }

  function forgetCode(code: string) {
    storeCodes(readCodes().filter((savedCode) => savedCode !== code));
  }

  return { codes, saveCode, forgetCode };
}
