export interface SchoolProfileData {
  schoolName: string;
  shortName: string;
  npsn: string | null;
  address: string | null;
  logoUrl: string | null;
  hasLogo: boolean;
}

export const SCHOOL_PROFILE_SINGLETON_ID = "default";

export const DEFAULT_SCHOOL_PROFILE: SchoolProfileData = {
  schoolName: "First Bell",
  shortName: "FB",
  npsn: null,
  address: null,
  logoUrl: null,
  hasLogo: false,
};
