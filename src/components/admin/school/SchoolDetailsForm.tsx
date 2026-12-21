"use client";

import { useState, type SubmitEvent } from "react";
import {
  Button,
  Caption,
  FormField,
  FormMessage,
  Input,
  SectionTitle,
  Textarea,
} from "@/components/foundations";
import { updateSchoolProfileAction } from "@/features/school/actions";
import type { SchoolProfileData } from "@/features/school/types";
import { useLocale } from "@/lib/i18n/context";
import { useAdminAction } from "../use-admin-action";

interface SchoolDetailsFormProps {
  profile: SchoolProfileData;
}

export function SchoolDetailsForm({ profile }: SchoolDetailsFormProps) {
  const copy = useLocale().dictionary.schoolProfile;
  const { errorMessage, isPending, runAction } = useAdminAction();
  const [isSaved, setIsSaved] = useState(false);
  const [details, setDetails] = useState({
    schoolName: profile.schoolName,
    npsn: profile.npsn ?? "",
    address: profile.address ?? "",
  });

  function changeDetails(change: Partial<typeof details>) {
    setDetails((current) => ({ ...current, ...change }));
    setIsSaved(false);
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaved(false);
    runAction(
      () => updateSchoolProfileAction(details),
      () => setIsSaved(true),
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-6 border-t border-border-default pt-8"
    >
      <SectionTitle>{copy.detailsTitle}</SectionTitle>

      <FormField
        id="school-name"
        label={copy.schoolNameLabel}
        hint={copy.schoolNameHint}
      >
        <Input
          id="school-name"
          required
          minLength={2}
          maxLength={100}
          value={details.schoolName}
          onChange={(event) => changeDetails({ schoolName: event.target.value })}
          placeholder={copy.schoolNamePlaceholder}
        />
      </FormField>

      <FormField id="school-npsn" label={copy.npsnLabel}>
        <Input
          id="school-npsn"
          maxLength={20}
          inputMode="numeric"
          value={details.npsn}
          onChange={(event) => changeDetails({ npsn: event.target.value })}
        />
      </FormField>

      <FormField
        id="school-address"
        label={copy.addressLabel}
        hint={copy.addressHint}
      >
        <Textarea
          id="school-address"
          rows={2}
          maxLength={240}
          value={details.address}
          onChange={(event) => changeDetails({ address: event.target.value })}
        />
      </FormField>

      {errorMessage ? (
        <FormMessage tone="error">{errorMessage}</FormMessage>
      ) : null}

      <div className="flex items-center gap-5">
        <Button type="submit" disabled={isPending}>
          {copy.saveAction}
        </Button>

        {isSaved ? <Caption role="status">{copy.savedMessage}</Caption> : null}
      </div>
    </form>
  );
}
