"use client";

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
  useEffect(() => {
    document.title = initialProfile.schoolName;
  }, [initialProfile.schoolName]);

  return (
    <SchoolProfileContext.Provider value={initialProfile}>
      {children}
    </SchoolProfileContext.Provider>
  );
}

export function useSchoolProfile(): SchoolProfileData {
  return useContext(SchoolProfileContext);
}
