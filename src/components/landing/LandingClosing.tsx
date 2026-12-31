import Image from "next/image";
import duskPhoto from "@/assets/landing/dusk.jpg";
import {
  ButtonLink,
  Headline,
  LocaleLink,
  Reveal,
  TextLink,
} from "@/components/foundations";
import { LandingContainer } from "./LandingContainer";
import type { LandingFrameProps } from "./types";

export function LandingClosing({
  copy,
  brand,
  themeSwitch,
  locale,
}: LandingFrameProps) {
  return (
    <footer className="relative isolate overflow-hidden bg-brand-shade text-brand-on-navy">
      <Image
        src={duskPhoto}
        alt=""
        fill
        placeholder="blur"
        sizes="100vw"
        className="-z-20 object-cover object-center"
      />

      <div className="absolute inset-0 -z-10 bg-linear-to-t from-brand-shade via-brand-shade/70 to-brand-shade/30" />

      <LandingContainer className="flex min-h-[34rem] flex-col justify-between gap-20 pt-24 pb-9 lg:min-h-[40rem] lg:pt-36">
        <Reveal className="space-y-8">
          <Headline tone="onNavy">{copy.closingTitle}</Headline>

          <ButtonLink href="/login" variant="light">
            {copy.logIn}
          </ButtonLink>
        </Reveal>

        <div className="flex flex-wrap items-center justify-between gap-6">
          {brand}

          <div className="flex items-center gap-7 text-brand-haze">
            {themeSwitch}

            <LocaleLink locale={locale} />

            <TextLink href="/login">{copy.logIn}</TextLink>
          </div>
        </div>
      </LandingContainer>
    </footer>
  );
}
