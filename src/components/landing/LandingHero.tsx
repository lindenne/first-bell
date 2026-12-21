import { ButtonLink, Copy, DisplayTitle } from "@/components/foundations";
import { RosterWall } from "@/components/wall/RosterWall";
import { LandingContainer } from "./LandingContainer";
import type { LandingSectionProps } from "./types";

export function LandingHero({ copy }: LandingSectionProps) {
  return (
    <section className="relative isolate flex h-svh max-h-[68rem] min-h-[36rem] flex-col justify-end overflow-hidden bg-brand-shade text-brand-on-navy">
      <RosterWall sizes="(max-aspect-ratio: 3/2) 150vh, 100vw" />

      <div className="absolute inset-x-0 top-0 -z-10 h-40 bg-linear-to-b from-brand-shade/80 to-transparent" />

      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-linear-to-t from-brand-shade/75 to-transparent" />

      <LandingContainer className="flex flex-col gap-6 pb-7 md:flex-row md:items-end md:justify-between md:pb-9">
        <div className="hero-enter">
          <DisplayTitle>{copy.heroTitle}</DisplayTitle>
        </div>

        <div className="hero-enter space-y-6 [animation-delay:180ms] md:w-88 md:shrink-0">
          <Copy tone="inherit">{copy.heroIntro}</Copy>

          <ButtonLink href="#how-it-works" variant="light">
            {copy.seeHow}
          </ButtonLink>
        </div>
      </LandingContainer>
    </section>
  );
}
