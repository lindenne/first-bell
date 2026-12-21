import Image from "next/image";
import courtPhoto from "@/assets/landing/court.jpg";
import {
  Caption,
  Copy,
  EditorialTitle,
  LeadText,
  Reveal,
} from "@/components/foundations";
import { LandingContainer } from "./LandingContainer";
import type { LandingSectionProps } from "./types";

export function LandingReports({ copy }: LandingSectionProps) {
  return (
    <section id="reports" className="scroll-mt-12 bg-subtle py-20 lg:py-36">
      <LandingContainer className="grid items-center gap-10 lg:grid-cols-3 lg:gap-6">
        <Reveal className="space-y-6">
          <EditorialTitle>{copy.reportsTitle}</EditorialTitle>

          <LeadText className="max-w-md">{copy.reportsLead}</LeadText>

          <Copy className="max-w-88">{copy.reportsBody}</Copy>
        </Reveal>

        <Reveal delayMs={120} className="lg:col-span-2">
          <div className="relative isolate flex aspect-4/5 items-end overflow-hidden rounded-md p-4 sm:aspect-[91/52] sm:p-8">
            <Image
              src={courtPhoto}
              alt=""
              fill
              placeholder="blur"
              sizes="(min-width: 1024px) 66vw, 100vw"
              className="photo-settle -z-10 object-cover"
            />

            <div
              aria-hidden="true"
              className="flex w-full max-w-sm flex-col gap-1 rounded-md bg-surface/85 p-5 backdrop-blur-xl"
            >
              <Caption>{copy.preview.counselor}</Caption>

              <Caption tone="primary" emphasis>
                {copy.preview.counselorReply}
              </Caption>
            </div>
          </div>
        </Reveal>
      </LandingContainer>
    </section>
  );
}
