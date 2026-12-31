"use client";

import { useState } from "react";
import {
  ButtonLink,
  Caption,
  TextButton,
  TextLink,
} from "@/components/foundations";
import type { GuideStep, GuideStepKind } from "@/features/admin/types";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";
import { STEP_LINKS } from "./step-links";

interface SetupStepBarProps {
  kind: GuideStepKind;
  steps: GuideStep[];
}

export function SetupStepBar({ kind, steps }: SetupStepBarProps) {
  const copy = useLocale().dictionary.admin.guide;
  const nextStep = steps.find((step) => !step.isDone);
  // After setup the instructions stay one press away instead of in the way.
  const [isOpen, setIsOpen] = useState(nextStep !== undefined);
  const stepIndex = steps.findIndex((step) => step.kind === kind);
  const isDone = steps[stepIndex]?.isDone ?? false;

  if (!isOpen) {
    return (
      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-ink-secondary">
        <TextLink href="/admin/setup">{copy.back}</TextLink>

        <TextButton onClick={() => setIsOpen(true)}>{copy.showHow}</TextButton>
      </div>
    );
  }

  return (
    <section
      aria-label={copy.title}
      className="mb-10 space-y-5 border-b border-border-default pb-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <TextLink href="/admin/setup">{copy.back}</TextLink>

        <Caption>
          {fillCopy(copy.position, {
            number: stepIndex + 1,
            total: steps.length,
          })}
        </Caption>
      </div>

      <div className="space-y-3">
        <Caption tone="primary" emphasis className="block">
          {copy.steps[kind].title}
        </Caption>

        <ol className="max-w-2xl space-y-2">
          {copy.steps[kind].how.map((instruction, instructionIndex) => (
            <li key={instruction} className="flex gap-3">
              <Caption className="w-4 shrink-0">{instructionIndex + 1}</Caption>

              <Caption tone="primary">{instruction}</Caption>
            </li>
          ))}
        </ol>
      </div>

      {isDone ? (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Caption role="status">
            {nextStep ? copy.stepDone : copy.allDone}
          </Caption>

          <ButtonLink
            href={nextStep ? STEP_LINKS[nextStep.kind] : "/admin"}
            size="sm"
          >
            {nextStep
              ? fillCopy(copy.next, { step: copy.steps[nextStep.kind].title })
              : copy.openHome}
          </ButtonLink>
        </div>
      ) : null}
    </section>
  );
}
