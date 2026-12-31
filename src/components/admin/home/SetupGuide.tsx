"use client";

import {
  Caption,
  Copy,
  EditorialTitle,
  PageHeader,
  RowLink,
  RowList,
} from "@/components/foundations";
import type { GuideStep } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { STEP_LINKS } from "../guide/step-links";

interface SetupGuideProps {
  steps: GuideStep[];
  /** On its own page the title is the main heading. */
  isPage?: boolean;
}

/** Leads a new school, or a new school year, through the setup in order. */
export function SetupGuide({ steps, isPage = false }: SetupGuideProps) {
  const copy = useLocale().dictionary.admin.guide;
  const nextStep = steps.find((step) => !step.isDone);

  return (
    <section className="space-y-6">
      {isPage ? (
        <PageHeader
          title={copy.title}
          meta={nextStep ? copy.lead : copy.finishedLead}
        />
      ) : (
        <div className="space-y-2">
          <EditorialTitle>{copy.title}</EditorialTitle>

          <Copy>{copy.lead}</Copy>
        </div>
      )}

      <RowList>
        {steps.map((step, stepIndex) => {
          const isNext = step === nextStep;

          return (
            <li key={step.kind} aria-current={isNext ? "step" : undefined}>
              <RowLink href={STEP_LINKS[step.kind]}>
                <Caption
                  tone={isNext ? "primary" : "secondary"}
                  className="w-6 shrink-0"
                >
                  {stepIndex + 1}
                </Caption>

                <span className="min-w-0 flex-1">
                  <Caption
                    tone={isNext ? "primary" : "secondary"}
                    emphasis
                    className="block"
                  >
                    {copy.steps[step.kind].title}
                  </Caption>

                  {step.isDone ? null : (
                    <Caption className="block">
                      {copy.steps[step.kind].hint}
                    </Caption>
                  )}
                </span>

                {step.isDone ? <Caption>{copy.done}</Caption> : null}

                {isNext ? (
                  <Caption tone="primary" emphasis>
                    {copy.start}
                  </Caption>
                ) : null}
              </RowLink>
            </li>
          );
        })}
      </RowList>
    </section>
  );
}
