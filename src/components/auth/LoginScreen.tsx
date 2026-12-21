import {
  BrandLink,
  BrandMark,
  Caption,
  Copy,
  EditorialTitle,
  Headline,
  LocaleSwitch,
  RosterMark,
  ThemeSwitch,
} from "@/components/foundations";
import { RosterWall } from "@/components/wall/RosterWall";
import type { SchoolProfileData } from "@/features/school/types";
import type { Dictionary } from "@/lib/i18n/types";
import { LoginForm } from "./LoginForm";

interface LoginScreenProps {
  dictionary: Dictionary;
  schoolProfile: SchoolProfileData;
}

export function LoginScreen({ dictionary, schoolProfile }: LoginScreenProps) {
  const { appName } = dictionary.common;
  const schoolDetails = [
    schoolProfile.npsn ? `NPSN ${schoolProfile.npsn}` : null,
    schoolProfile.address,
  ].filter(Boolean);

  return (
    <div
      data-brand="navy"
      className="relative flex min-h-svh flex-col bg-canvas text-ink-primary lg:grid lg:grid-cols-[minmax(30rem,5fr)_7fr]"
    >
      <header className="absolute top-7 left-7 z-10 text-brand-on-navy sm:left-9 lg:top-10 lg:left-20 lg:text-ink-primary">
        <BrandLink href="/">
          <RosterMark />

          <Caption tone="inherit" emphasis>
            {appName}
          </Caption>
        </BrandLink>
      </header>

      <aside className="relative isolate m-3 flex h-[28svh] min-h-44 items-end overflow-hidden rounded-md bg-brand-shade text-brand-on-navy lg:order-last lg:ml-0 lg:h-auto">
        {/* The taller frame enlarges the blocks so the pattern stays calm on a phone. */}
        <div className="absolute inset-x-0 top-0 -z-20 h-[190%] lg:h-full">
          <RosterWall sizes="(min-width: 1024px) 90vw, 150vw" />
        </div>

        <div className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-linear-to-t from-brand-shade/75 to-transparent" />

        {/* A new install uses the app name as the school name, so avoid saying it twice. */}
        {schoolProfile.schoolName === appName ? null : (
          <div className="flex items-center gap-4 p-4 sm:p-6 lg:p-9">
            {schoolProfile.hasLogo ? <BrandMark size="lg" /> : null}

            <div>
              <EditorialTitle as="p" tone="onNavy">
                {schoolProfile.schoolName}
              </EditorialTitle>

              {schoolDetails.length > 0 ? (
                <Caption tone="onNavy">{schoolDetails.join(", ")}</Caption>
              ) : null}
            </div>
          </div>
        )}
      </aside>

      <main className="flex flex-1 flex-col justify-between gap-12 px-7 pt-8 pb-7 sm:px-9 lg:px-20 lg:pt-28 lg:pb-10">
        <div className="hero-enter w-full max-w-sm space-y-8 lg:my-auto">
          <div className="space-y-2">
            <Headline as="h1">{dictionary.auth.loginTitle}</Headline>

            <Copy>{dictionary.auth.loginSubtitle}</Copy>
          </div>

          <LoginForm />

          <Caption className="block">{dictionary.auth.forgotNote}</Caption>
        </div>

        <footer className="flex gap-7 text-ink-secondary">
          <LocaleSwitch />

          <ThemeSwitch />
        </footer>
      </main>
    </div>
  );
}
