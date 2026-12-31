import { getSetupSteps } from "@/features/admin/guide-queries";
import type { GuideStepKind } from "@/features/admin/types";
import { SetupStepBar } from "./SetupStepBar";

interface SetupStepProps {
  kind: GuideStepKind;
}

/** Keeps the setup guide in reach on the page where a step is done. */
export async function SetupStep({ kind }: SetupStepProps) {
  const steps = await getSetupSteps();

  // Classes are made and given their teachers on the same page.
  const nextStep = steps.find((step) => !step.isDone);
  const shownKind =
    kind === "classes" && nextStep?.kind === "lessons" ? "lessons" : kind;

  return <SetupStepBar key={shownKind} kind={shownKind} steps={steps} />;
}
