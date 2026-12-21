"use client";

import { Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";
import {
  BrandMark,
  Button,
  Card,
  CardTitle,
  FilePicker,
  FormField,
  FormMessage,
  Input,
  InsetPanel,
  Kicker,
  Muted,
  PageTitle,
  SectionTitle,
  Textarea,
} from "@/components/foundations";
import {
  removeSchoolLogoAction,
  updateSchoolProfileAction,
} from "@/features/school/actions";
import type { SchoolProfileData } from "@/features/school/types";
import { useLocale } from "@/lib/i18n/context";

interface AdminSchoolProfileViewProps {
  initialProfile: SchoolProfileData;
}

export function AdminSchoolProfileView({
  initialProfile,
}: AdminSchoolProfileViewProps) {
  const router = useRouter();
  const { dictionary } = useLocale();
  const copy = dictionary.schoolProfile;

  const [schoolName, setSchoolName] = useState(initialProfile.schoolName);
  const [shortName, setShortName] = useState(initialProfile.shortName);
  const [tagline, setTagline] = useState(initialProfile.tagline ?? "");
  const [npsn, setNpsn] = useState(initialProfile.npsn ?? "");
  const [address, setAddress] = useState(initialProfile.address ?? "");
  const [logoUrl, setLogoUrl] = useState<string | null>(initialProfile.logoUrl);
  const [logoFiles, setLogoFiles] = useState<File[]>([]);

  const [logoStatus, setLogoStatus] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [profileStatus, setProfileStatus] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isPending, startTransition] = useTransition();

  async function handleUploadLogo() {
    const selectedFile = logoFiles[0];
    if (!selectedFile) {
      return;
    }

    setIsUploadingLogo(true);
    setLogoError(null);
    setLogoStatus(null);

    try {
      const formData = new FormData();
      formData.append("logo", selectedFile);

      const response = await fetch("/api/admin/school-logo", {
        method: "POST",
        body: formData,
      });

      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        logoUrl?: string;
        error?: string;
      } | null;

      if (!response.ok || !payload?.ok) {
        setLogoError(payload?.error ?? "Failed to upload logo.");

        return;
      }

      setLogoUrl(payload.logoUrl ?? null);
      setLogoFiles([]);
      setLogoStatus(copy.logoUpdatedMessage);
      router.refresh();
    } finally {
      setIsUploadingLogo(false);
    }
  }

  function handleRemoveLogo() {
    setLogoError(null);
    setLogoStatus(null);

    startTransition(async () => {
      const result = await removeSchoolLogoAction();
      if (!result.ok) {
        setLogoError(result.error ?? "Failed to remove logo.");

        return;
      }

      setLogoUrl(null);
      setLogoFiles([]);
      setLogoStatus(copy.logoRemovedMessage);
      router.refresh();
    });
  }

  function handleSaveProfile(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setProfileError(null);
    setProfileStatus(null);

    startTransition(async () => {
      const result = await updateSchoolProfileAction({
        schoolName,
        shortName,
        tagline,
        npsn,
        address,
      });

      if (!result.ok) {
        setProfileError(result.error ?? "Failed to update school profile.");

        return;
      }

      setProfileStatus(copy.savedMessage);
      router.refresh();
    });
  }

  const previewShortName = shortName.trim().toUpperCase().slice(0, 3) || "SI";
  const previewSchoolName = schoolName.trim() || dictionary.common.appName;
  const previewSubtitle = tagline.trim() || dictionary.common.appTagline;

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <Kicker>{dictionary.admin.kicker}</Kicker>
        <PageTitle>{copy.pageTitle}</PageTitle>
        <Muted>{copy.pageSubtitle}</Muted>
      </header>

      <Card className="space-y-3">
        <Kicker>{copy.previewLabel}</Kicker>

        <InsetPanel className="flex flex-wrap items-center gap-3.5">
          <BrandMark
            size="lg"
            logoUrl={logoUrl}
            shortName={previewShortName}
            schoolName={previewSchoolName}
          />

          <div className="min-w-0 space-y-0.5">
            <CardTitle size="md" className="truncate">
              {previewSchoolName}
            </CardTitle>
            <Muted size="sm">{previewSubtitle}</Muted>

            {npsn.trim() || address.trim() ? (
              <Muted size="sm">
                {[npsn.trim() ? `NPSN ${npsn.trim()}` : null, address.trim()]
                  .filter(Boolean)
                  .join(" · ")}
              </Muted>
            ) : null}
          </div>
        </InsetPanel>
      </Card>

      <Card className="space-y-4">
        <SectionTitle size="sm">{copy.logoCardTitle}</SectionTitle>

        <FilePicker
          id="school-logo-picker"
          label={copy.logoPickerLabel}
          hint={copy.logoHint}
          accept="image/png,image/jpeg,image/webp"
          fileNames={logoFiles.map((fileItem) => fileItem.name)}
          onFilesSelected={(files) => {
            setLogoFiles(files.slice(0, 1));
            setLogoError(null);
            setLogoStatus(null);
          }}
        />

        {logoError ? <FormMessage tone="error">{logoError}</FormMessage> : null}
        {logoStatus ? (
          <FormMessage tone="success">{logoStatus}</FormMessage>
        ) : null}

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="accent"
            disabled={isUploadingLogo || isPending || logoFiles.length === 0}
            onClick={() => void handleUploadLogo()}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>
              {isUploadingLogo
                ? dictionary.common.loading
                : copy.uploadLogoAction}
            </span>
          </Button>

          {logoUrl ? (
            <Button
              size="sm"
              variant="secondary"
              disabled={isUploadingLogo || isPending}
              onClick={handleRemoveLogo}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{copy.removeLogoAction}</span>
            </Button>
          ) : null}
        </div>
      </Card>

      <Card className="space-y-4">
        <SectionTitle size="sm">{copy.detailsCardTitle}</SectionTitle>

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <FormField id="school-name" label={copy.schoolNameLabel}>
                <Input
                  id="school-name"
                  required
                  maxLength={100}
                  value={schoolName}
                  onChange={(event) => {
                    setSchoolName(event.target.value);
                    setProfileStatus(null);
                  }}
                  placeholder={copy.schoolNamePlaceholder}
                />
              </FormField>
            </div>

            <FormField
              id="school-short-name"
              label={copy.shortNameLabel}
              hint={copy.shortNameHint}
            >
              <Input
                id="school-short-name"
                required
                maxLength={3}
                value={shortName}
                onChange={(event) => {
                  setShortName(event.target.value.toUpperCase());
                  setProfileStatus(null);
                }}
                placeholder="SI"
              />
            </FormField>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="school-tagline" label={copy.taglineLabel}>
              <Input
                id="school-tagline"
                maxLength={100}
                value={tagline}
                onChange={(event) => {
                  setTagline(event.target.value);
                  setProfileStatus(null);
                }}
                placeholder={copy.taglinePlaceholder}
              />
            </FormField>

            <FormField id="school-npsn" label={copy.npsnLabel}>
              <Input
                id="school-npsn"
                maxLength={20}
                value={npsn}
                onChange={(event) => {
                  setNpsn(event.target.value);
                  setProfileStatus(null);
                }}
                placeholder={copy.npsnPlaceholder}
              />
            </FormField>
          </div>

          <FormField id="school-address" label={copy.addressLabel}>
            <Textarea
              id="school-address"
              rows={2}
              maxLength={240}
              value={address}
              onChange={(event) => {
                setAddress(event.target.value);
                setProfileStatus(null);
              }}
              placeholder={copy.addressPlaceholder}
            />
          </FormField>

          {profileError ? (
            <FormMessage tone="error">{profileError}</FormMessage>
          ) : null}

          {profileStatus ? (
            <FormMessage tone="success">{profileStatus}</FormMessage>
          ) : null}

          <div className="flex justify-end">
            <Button type="submit" variant="accent" disabled={isPending}>
              {isPending ? dictionary.common.loading : copy.saveAction}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
