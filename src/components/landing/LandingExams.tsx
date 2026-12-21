import Image from "next/image";
import uniformPhoto from "@/assets/landing/uniform.jpg";
import {
  Caption,
  Copy,
  EditorialTitle,
  Reveal,
} from "@/components/foundations";
import { LandingContainer } from "./LandingContainer";
import { LandingCountdown } from "./LandingCountdown";
import type { LandingSectionProps } from "./types";

const CORRECT_ANSWER = "Rp 6.000";
const SAMPLE_ANSWERS = ["Rp 4.000", CORRECT_ANSWER, "Rp 8.000"];

export function LandingExams({ copy }: LandingSectionProps) {
  const points = [copy.examsTimer, copy.examsLock, copy.examsOffline];

  return (
    <section id="exams" className="scroll-mt-24 pb-26 lg:pb-45">
      <LandingContainer className="grid gap-9 lg:grid-cols-3 lg:gap-6">
        <Reveal className="space-y-3">
          <EditorialTitle>{copy.examsTitle}</EditorialTitle>

          <Copy className="max-w-88">{copy.examsBody}</Copy>
        </Reveal>

        <Reveal delayMs={120} className="space-y-6 lg:col-span-2">
          <div className="relative isolate flex items-center justify-center overflow-hidden rounded-md px-4 py-12 sm:px-12 lg:aspect-[91/52] lg:justify-end lg:px-16">
            <Image
              src={uniformPhoto}
              alt=""
              fill
              placeholder="blur"
              sizes="(min-width: 1024px) 66vw, 100vw"
              className="photo-settle -z-10 object-cover"
            />

            <div
              aria-hidden="true"
              className="w-full max-w-md space-y-5 rounded-md bg-surface p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-4">
                <Caption>{copy.preview.examProgress}</Caption>

                <LandingCountdown />
              </div>

              <Copy tone="primary" emphasis>
                {copy.preview.examQuestion}
              </Copy>

              <div className="space-y-2">
                {SAMPLE_ANSWERS.map((answer) => (
                  <Caption
                    key={answer}
                    tone={answer === CORRECT_ANSWER ? "onNavy" : "primary"}
                    emphasis
                    className={`block rounded-sm border px-4 py-3 ${
                      answer === CORRECT_ANSWER
                        ? "border-brand-navy bg-brand-navy"
                        : "border-border-default"
                    }`}
                  >
                    {answer}
                  </Caption>
                ))}
              </div>

              <div className="flex">
                <LandingSaved
                  saving={copy.preview.saving}
                  saved={copy.preview.saved}
                />
              </div>
            </div>
          </div>

          <ul className="grid gap-4 sm:grid-cols-3 sm:gap-6">
            {points.map((point) => (
              <li key={point}>
                <Caption className="block max-w-80">{point}</Caption>
              </li>
            ))}
          </ul>
        </Reveal>
      </LandingContainer>
    </section>
  );
}

function LandingSaved({ saving, saved }: { saving: string; saved: string }) {
  return (
    <span className="grid justify-items-start">
      <Caption className="swap-first">{saving}</Caption>

      <Caption className="swap-second">{saved}</Caption>
    </span>
  );
}
