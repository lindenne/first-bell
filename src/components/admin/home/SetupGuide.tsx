"use client";

import {
  Caption,
  Copy,
  EditorialTitle,
  RowLink,
  RowList,
} from "@/components/foundations";
import type { GuideStep, GuideStepKind } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";

const STEP_LINKS: Record<GuideStepKind, string> = {
  year: "/admin/academic-years",
  subjects: "/admin/subjects",
  classes: "/admin/classes",
  teachers: "/admin/users/import?kind=teacher",
  students: "/admin/users/import?kind=student",
  lessons: "/admin/classes",
  timetable: "/admin/schedule",
};

interface SetupGuideProps {
  steps: GuideStep[];
}

/** Leads a new school, or a new school year, through the setup in order. */
export function SetupGuide({ steps }: SetupGuideProps) {
  const copy = useLocale().dictionary.admin.guide;
  const nextStep = steps.find((step) => !step.isDone);

  return (
    <section className="space-y-6">
      <div className="space-y-2">
        <EditorialTitle>{copy.title}</EditorialTitle>

        <Copy>{copy.lead}</Copy>
      </div>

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
