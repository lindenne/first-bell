"use client";

import {
  BrandMark,
  Caption,
  ConfirmButton,
  FilePicker,
  FormMessage,
  SectionTitle,
} from "@/components/foundations";
import { removeSchoolLogoAction } from "@/features/school/actions";
import type { ActionResult } from "@/features/types";
import { useLocale } from "@/lib/i18n/context";
import { useAdminAction } from "../use-admin-action";

interface SchoolLogoProps {
  logoUrl: string | null;
}

async function uploadLogo(logo: File): Promise<ActionResult> {
  const formData = new FormData();
  formData.append("logo", logo);

  try {
    const response = await fetch("/api/admin/school-logo", {
      method: "POST",
      body: formData,
    });
    const payload: { error?: string } = await response.json();

    return { ok: response.ok, error: payload.error };
  } catch {
    return { ok: false };
  }
}

/** A chosen file is saved right away, so there is no second step to forget. */
export function SchoolLogo({ logoUrl }: SchoolLogoProps) {
  const { dictionary } = useLocale();
  const copy = dictionary.schoolProfile;
  const { errorMessage, isPending, runAction } = useAdminAction();

  return (
    <section className="space-y-5 border-t border-border-default pt-8">
      <SectionTitle>{copy.logoTitle}</SectionTitle>

      {logoUrl ? (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <BrandMark size="lg" logoUrl={logoUrl} />

          <ConfirmButton
            label={copy.removeLogo}
            question={copy.removeLogoQuestion}
            confirmLabel={copy.removeLogo}
            cancelLabel={dictionary.common.cancel}
            disabled={isPending}
            onConfirm={() => runAction(removeSchoolLogoAction)}
          />
        </div>
      ) : (
        <Caption className="block">{copy.noLogo}</Caption>
      )}

      <FilePicker
        id="school-logo"
        label={logoUrl ? copy.replaceLogo : copy.addLogo}
        buttonLabel={isPending ? dictionary.common.loading : copy.chooseLogo}
        hint={copy.logoHint}
        accept="image/png,image/jpeg,image/webp"
        fileNames={[]}
        onFilesSelected={([logo]) => {
          if (logo) {
            runAction(() => uploadLogo(logo));
          }
        }}
      />

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}
    </section>
  );
}
