"use client";

import { PageContainer, PageHeader } from "@/components/foundations";
import { useLocale } from "@/lib/i18n/context";

export function StudentWithoutClass() {
  const copy = useLocale().dictionary.student.home;

  return (
    <PageContainer>
      <PageHeader title={copy.noClassTitle} meta={copy.noClassBody} />
    </PageContainer>
  );
}
