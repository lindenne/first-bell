export interface SchoolProfileData {
  schoolName: string;
  shortName: string;
  tagline: string | null;
  npsn: string | null;
  address: string | null;
  logoUrl: string | null;
  hasLogo: boolean;
}

export const SCHOOL_PROFILE_SINGLETON_ID = "default";

export const DEFAULT_SCHOOL_PROFILE: SchoolProfileData = {
  schoolName: "School SI",
  shortName: "SI",
  tagline: null,
  npsn: null,
  address: null,
  logoUrl: null,
  hasLogo: false,
};
