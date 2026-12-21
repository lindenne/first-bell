"use client";

import { Check, Copy, ShieldCheck } from "lucide-react";
import { useEffect, useState, useTransition, type SubmitEvent } from "react";
import {
  Badge,
  Body,
  Button,
  Card,
  CardTitle,
  Checkbox,
  Divider,
  FilePicker,
  FilterPills,
  FormField,
  FormMessage,
  Input,
  InsetPanel,
  Kicker,
  Label,
  Mono,
  Muted,
  PageContainer,
  PageTitle,
  Select,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Textarea,
} from "@/components/foundations";
import { AttachmentList } from "@/components/media/AttachmentList";
import {
  lookupReportByCodeAction,
  sendStudentReportReplyAction,
  submitBullyingReportAction,
} from "@/features/reports/actions";
import type {
  ReportCategory,
  ReportStatus,
  StudentTrackedReport,
  TrustedTeacherOption,
} from "@/features/reports/types";
import { formatShortDateTime } from "@/lib/date";
import { useLocale } from "@/lib/i18n/context";
import { uploadFiles } from "@/lib/upload-client";

const SAVED_CODES_STORAGE_KEY = "school_si_anonymous_report_codes";

interface StudentReportViewProps {
  teacherOptions: TrustedTeacherOption[];
}

function getStatusBadgeTone(status: ReportStatus) {
  if (status === "resolved") {
    return "green" as const;
  }

  if (status === "in_review") {
    return "blue" as const;
  }

  if (status === "dismissed") {
    return "neutral" as const;
  }

  return "orange" as const;
}

export function StudentReportView({ teacherOptions }: StudentReportViewProps) {
  const { locale, dictionary } = useLocale();
  const copy = dictionary.reports;

  const [activeTab, setActiveTab] = useState("submit");
  const [recipientMode, setRecipientMode] = useState<"counselor" | "teacher">(
    "counselor",
  );
  const [trustedTeacherId, setTrustedTeacherId] = useState(
    teacherOptions[0]?.id ?? "",
  );
  const [category, setCategory] = useState<ReportCategory>("verbal");
  const [location, setLocation] = useState("");
  const [incidentDate, setIncidentDate] = useState("");
  const [description, setDescription] = useState("");
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [honestyConfirmed, setHonestyConfirmed] = useState(false);

  const [createdCode, setCreatedCode] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [savedCodes, setSavedCodes] = useState<string[]>([]);

  const [lookupInput, setLookupInput] = useState("");
  const [activeTrackedCode, setActiveTrackedCode] = useState<string | null>(
    null,
  );
  const [trackedReport, setTrackedReport] =
    useState<StudentTrackedReport | null>(null);
  const [replyText, setReplyText] = useState("");

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    try {
      const rawSaved = window.localStorage.getItem(SAVED_CODES_STORAGE_KEY);
      if (rawSaved) {
        const parsed = JSON.parse(rawSaved) as unknown;
        if (Array.isArray(parsed)) {
          const validCodes = parsed.filter(
            (entry): entry is string => typeof entry === "string",
          );
          const timerId = window.setTimeout(() => {
            setSavedCodes(validCodes);
          }, 0);

          return () => window.clearTimeout(timerId);
        }
      }
    } catch {
      return;
    }
  }, []);

  function rememberCodeLocally(code: string) {
    setSavedCodes((currentCodes) => {
      const nextCodes = [
        code,
        ...currentCodes.filter((existingCode) => existingCode !== code),
      ].slice(0, 10);

      try {
        window.localStorage.setItem(
          SAVED_CODES_STORAGE_KEY,
          JSON.stringify(nextCodes),
        );
      } catch {
        // Ignore storage quota errors in private browsing mode.
      }

      return nextCodes;
    });
  }

  function handleSubmitReport(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      let uploadedIds: string[] = [];

      if (evidenceFiles.length > 0) {
        const uploadResult = await uploadFiles(evidenceFiles);
        if (uploadResult.error) {
          setErrorMessage(uploadResult.error);

          return;
        }
        uploadedIds = uploadResult.attachmentIds;
      }

      const result = await submitBullyingReportAction({
        category,
        location,
        incidentDate: incidentDate || undefined,
        description,
        trustedTeacherId:
          recipientMode === "teacher" ? trustedTeacherId : undefined,
        attachmentIds: uploadedIds,
        honestyConfirmed,
      });

      if (!result.ok || !result.trackingCode) {
        setErrorMessage(result.error ?? "Failed to submit report.");

        return;
      }

      setCreatedCode(result.trackingCode);
      rememberCodeLocally(result.trackingCode);
      setLocation("");
      setIncidentDate("");
      setDescription("");
      setEvidenceFiles([]);
      setHonestyConfirmed(false);
    });
  }

  function runLookup(codeToLookup: string) {
    setErrorMessage(null);

    startTransition(async () => {
      const result = await lookupReportByCodeAction({
        trackingCode: codeToLookup,
      });

      if (!result.ok || !result.report) {
        setTrackedReport(null);
        setActiveTrackedCode(null);
        setErrorMessage(result.error ?? "Report not found.");

        return;
      }

      setTrackedReport(result.report);
      setActiveTrackedCode(codeToLookup.trim().toUpperCase());
      setLookupInput(codeToLookup.trim().toUpperCase());
      rememberCodeLocally(codeToLookup.trim().toUpperCase());
    });
  }

  function handleLookupSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    runLookup(lookupInput);
  }

  function handleStudentReply(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!activeTrackedCode) {
      return;
    }

    setErrorMessage(null);

    startTransition(async () => {
      const result = await sendStudentReportReplyAction({
        trackingCode: activeTrackedCode,
        message: replyText,
      });

      if (!result.ok) {
        setErrorMessage(result.error ?? "Failed to send message.");

        return;
      }

      setReplyText("");
      runLookup(activeTrackedCode);
    });
  }

  async function handleCopyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      return;
    }
  }

  const categoryOptions: Array<{ value: ReportCategory; label: string }> = [
    { value: "physical", label: copy.categories.physical },
    { value: "verbal", label: copy.categories.verbal },
    { value: "cyber", label: copy.categories.cyber },
    { value: "exclusion", label: copy.categories.exclusion },
    { value: "other", label: copy.categories.other },
  ];

  const recipientOptions: Array<{
    value: "counselor" | "teacher";
    label: string;
  }> = [
    { value: "counselor", label: copy.recipientCounselor },
    { value: "teacher", label: copy.recipientTrustedTeacher },
  ];

  return (
    <PageContainer className="space-y-6">
      <header className="space-y-2">
        <Kicker>{copy.kicker}</Kicker>
        <PageTitle>{copy.studentTitle}</PageTitle>
        <Muted className="max-w-2xl">{copy.studentSubtitle}</Muted>
      </header>

      <Tabs
        value={activeTab}
        onValueChange={(nextTab) => {
          setActiveTab(nextTab);
          setErrorMessage(null);
        }}
      >
        <TabsList>
          <TabsTrigger value="submit">{copy.submitTab}</TabsTrigger>
          <TabsTrigger value="track">{copy.trackTab}</TabsTrigger>
        </TabsList>

        <TabsContent value="submit" className="space-y-5">
          {createdCode ? (
            <Card accentTone="green" accentEdge="left" className="space-y-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent-green" />

                <div className="space-y-1">
                  <CardTitle>{copy.submittedTitle}</CardTitle>
                  <Muted>{copy.submittedSubtitle}</Muted>
                </div>
              </div>

              <InsetPanel className="flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <Muted size="sm">{copy.trackingCodeLabel}</Muted>
                  <Mono emphasis size="md">
                    {createdCode}
                  </Mono>
                </div>

                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => handleCopyCode(createdCode)}
                >
                  {copiedCode ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedCode ? copy.copied : copy.copyCode}</span>
                </Button>
              </InsetPanel>

              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="accent"
                  onClick={() => {
                    setActiveTab("track");
                    runLookup(createdCode);
                  }}
                >
                  {copy.checkStatusNow}
                </Button>

                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setCreatedCode(null)}
                >
                  {copy.submitTab}
                </Button>
              </div>
            </Card>
          ) : null}

          <Card className="space-y-5">
            <form onSubmit={handleSubmitReport} className="space-y-5">
              <div className="space-y-2">
                <Label className="block">{copy.recipientLabel}</Label>

                <FilterPills
                  contained
                  options={recipientOptions}
                  value={recipientMode}
                  onChange={setRecipientMode}
                />

                {recipientMode === "teacher" && teacherOptions.length > 0 ? (
                  <div className="max-w-sm pt-1">
                    <Select
                      id="report-trusted-teacher"
                      value={trustedTeacherId}
                      onChange={(event) =>
                        setTrustedTeacherId(event.target.value)
                      }
                    >
                      {teacherOptions.map((teacher) => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.fullName}
                          {teacher.isHomeroom ? ` (${copy.homeroomTag})` : ""}
                        </option>
                      ))}
                    </Select>
                  </div>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label className="block">{copy.categoryLabel}</Label>

                <FilterPills
                  contained
                  options={categoryOptions}
                  value={category}
                  onChange={setCategory}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField id="report-location" label={copy.locationLabel}>
                  <Input
                    id="report-location"
                    required
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                    placeholder={copy.locationPlaceholder}
                  />
                </FormField>

                <FormField id="report-date" label={copy.incidentDateLabel}>
                  <Input
                    id="report-date"
                    value={incidentDate}
                    onChange={(event) => setIncidentDate(event.target.value)}
                    placeholder={copy.incidentDatePlaceholder}
                  />
                </FormField>
              </div>

              <FormField
                id="report-description"
                label={copy.descriptionLabel}
                hint={`${copy.minCharsHint} (${description.trim().length} / 30)`}
              >
                <Textarea
                  id="report-description"
                  required
                  minLength={30}
                  rows={5}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder={copy.descriptionPlaceholder}
                />
              </FormField>

              <div className="max-w-md">
                <FilePicker
                  id="report-evidence"
                  label={copy.evidenceLabel}
                  hint={copy.evidenceHint}
                  accept="image/*,.pdf"
                  multiple
                  fileNames={evidenceFiles.map((fileItem) => fileItem.name)}
                  onFilesSelected={setEvidenceFiles}
                />
              </div>

              <Checkbox
                id="report-honesty-pledge"
                checked={honestyConfirmed}
                onChange={setHonestyConfirmed}
                label={copy.honestyPledge}
              />

              {errorMessage ? (
                <FormMessage tone="error">{errorMessage}</FormMessage>
              ) : null}

              <Divider />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Muted size="sm">{copy.privacyGuarantee}</Muted>

                <Button
                  type="submit"
                  variant="accent"
                  disabled={isPending || !honestyConfirmed}
                >
                  {isPending ? dictionary.common.loading : copy.submitButton}
                </Button>
              </div>
            </form>
          </Card>
        </TabsContent>

        <TabsContent value="track" className="space-y-5">
          <Card className="space-y-4">
            <form
              onSubmit={handleLookupSubmit}
              className="flex flex-col gap-3 sm:flex-row sm:items-end"
            >
              <div className="flex-1">
                <FormField id="lookup-code" label={copy.enterCodeLabel}>
                  <Input
                    id="lookup-code"
                    required
                    value={lookupInput}
                    onChange={(event) => setLookupInput(event.target.value)}
                    placeholder={copy.enterCodePlaceholder}
                  />
                </FormField>
              </div>

              <Button type="submit" variant="accent" disabled={isPending}>
                {isPending ? dictionary.common.loading : copy.lookupButton}
              </Button>
            </form>

            {savedCodes.length > 0 ? (
              <div className="space-y-2">
                <Label className="block">{copy.savedCodesLabel}</Label>

                <div className="flex flex-wrap gap-2">
                  {savedCodes.map((savedCode) => (
                    <Button
                      key={savedCode}
                      size="sm"
                      variant={
                        activeTrackedCode === savedCode
                          ? "primary"
                          : "secondary"
                      }
                      onClick={() => runLookup(savedCode)}
                    >
                      <Mono inheritColor>{savedCode}</Mono>
                    </Button>
                  ))}
                </div>
              </div>
            ) : null}

            {errorMessage ? (
              <FormMessage tone="error">{errorMessage}</FormMessage>
            ) : null}
          </Card>

          {trackedReport && activeTrackedCode ? (
            <Card className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={getStatusBadgeTone(trackedReport.status)}>
                      {copy.statuses[trackedReport.status]}
                    </Badge>

                    <Badge tone="neutral">
                      {copy.categories[trackedReport.category]}
                    </Badge>

                    <Mono>{trackedReport.recipientLabel}</Mono>
                  </div>

                  <CardTitle className="pt-1">
                    {trackedReport.location}
                  </CardTitle>

                  <Muted size="sm">
                    {formatShortDateTime(trackedReport.createdAt, locale)}
                    {trackedReport.incidentDate
                      ? ` · ${trackedReport.incidentDate}`
                      : ""}
                  </Muted>
                </div>

                <Badge tone="neutral" mono>
                  {activeTrackedCode}
                </Badge>
              </div>

              <InsetPanel className="space-y-3">
                <Body className="whitespace-pre-wrap">
                  {trackedReport.description}
                </Body>

                {trackedReport.attachments.length > 0 ? (
                  <AttachmentList
                    attachments={trackedReport.attachments}
                    showImagePreviews
                    reportCode={activeTrackedCode}
                  />
                ) : null}
              </InsetPanel>

              <Divider />

              <div className="space-y-3">
                <CardTitle size="sm">{copy.messagesHeading}</CardTitle>

                {trackedReport.messages.length > 0 ? (
                  <div className="space-y-2.5">
                    {trackedReport.messages.map((messageItem) => (
                      <InsetPanel key={messageItem.id} className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <Badge
                            tone={
                              messageItem.senderRole === "staff"
                                ? "blue"
                                : "neutral"
                            }
                          >
                            {messageItem.senderLabel}
                          </Badge>

                          <Mono>
                            {formatShortDateTime(messageItem.createdAt, locale)}
                          </Mono>
                        </div>

                        <Body className="whitespace-pre-wrap">
                          {messageItem.message}
                        </Body>
                      </InsetPanel>
                    ))}
                  </div>
                ) : null}

                <form onSubmit={handleStudentReply} className="space-y-3">
                  <Textarea
                    rows={3}
                    required
                    value={replyText}
                    onChange={(event) => setReplyText(event.target.value)}
                    placeholder={copy.studentReplyPlaceholder}
                  />

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      size="sm"
                      variant="accent"
                      disabled={isPending}
                    >
                      {copy.sendReply}
                    </Button>
                  </div>
                </form>
              </div>
            </Card>
          ) : null}
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
