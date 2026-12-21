"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, type ReactNode } from "react";
import {
  DEFAULT_SCHOOL_PROFILE,
  type SchoolProfileData,
} from "@/features/school/types";

const SchoolProfileContext = createContext<SchoolProfileData>(
  DEFAULT_SCHOOL_PROFILE,
);

interface SchoolProfileProviderProps {
  initialProfile: SchoolProfileData;
  children: ReactNode;
}

export function SchoolProfileProvider({
  initialProfile,
  children,
}: SchoolProfileProviderProps) {
  const pathname = usePathname();

  // The landing page introduces the app itself, so it keeps the app name as its title.
  useEffect(() => {
    if (pathname !== "/") {
      document.title = initialProfile.schoolName;
    }
  }, [initialProfile.schoolName, pathname]);

  return (
    <SchoolProfileContext.Provider value={initialProfile}>
      {children}
    </SchoolProfileContext.Provider>
  );
}

export function useSchoolProfile(): SchoolProfileData {
  return useContext(SchoolProfileContext);
}
