"use client";

import { useEffect, useState, useTransition } from "react";
import {
  PageContainer,
  PageHeader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/foundations";
import { lookupReportByCodeAction } from "@/features/reports/actions";
import type {
  StudentTrackedReport,
  TrustedTeacherOption,
} from "@/features/reports/types";
import { useLocale } from "@/lib/i18n/context";
import { ReportForm } from "./ReportForm";
import { ReportLookup } from "./ReportLookup";
import { ReportSent } from "./ReportSent";
import { TrackedReport } from "./TrackedReport";
import { useSavedCodes } from "./use-saved-codes";

interface StudentReportProps {
  teacherOptions: TrustedTeacherOption[];
}

interface OpenReport {
  code: string;
  report: StudentTrackedReport;
}

export function StudentReport({ teacherOptions }: StudentReportProps) {
  const reportCopy = useLocale().dictionary.reports;
  const copy = reportCopy.student;
  const [activeTab, setActiveTab] = useState("submit");
  const [sentCode, setSentCode] = useState<string | null>(null);
  const [openReport, setOpenReport] = useState<OpenReport | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const { codes, saveCode, forgetCode } = useSavedCodes();

  // Next keeps a page alive after leaving it. Close what is private on the way
  // out, so it is not on screen for the next person who picks up the phone.
  useEffect(
    () => () => {
      setOpenReport(null);
      setSentCode(null);
    },
    [],
  );

  function openByCode(typedCode: string) {
    const code = typedCode.trim().toUpperCase();
    setErrorMessage(null);

    startTransition(async () => {
      const result = await lookupReportByCodeAction({ trackingCode: code });

      if (!result.ok || !result.report) {
        setErrorMessage(
          result.reason === "limit" ? copy.lookupLimit : copy.notFound,
        );

        return;
      }

      setOpenReport({ code, report: result.report });
      saveCode(code);
    });
  }

  if (openReport) {
    return (
      <PageContainer>
        <TrackedReport
          code={openReport.code}
          report={openReport.report}
          isRefreshing={isPending}
          onRefresh={() => openByCode(openReport.code)}
          onClose={() => {
            setActiveTab("track");
            setOpenReport(null);
          }}
          onForget={() => {
            forgetCode(openReport.code);
            setActiveTab("track");
            setOpenReport(null);
          }}
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="space-y-6">
      <PageHeader title={reportCopy.studentTitle} meta={copy.promise} />

      <Tabs
        value={activeTab}
        onValueChange={(nextTab) => {
          setActiveTab(nextTab);
          setErrorMessage(null);
        }}
      >
        <TabsList plain>
          <TabsTrigger plain value="submit">
            {reportCopy.submitTab}
          </TabsTrigger>

          <TabsTrigger plain value="track">
            {copy.trackTab}
          </TabsTrigger>
        </TabsList>

        {/* Stays mounted so a look at the other tab never loses the story. */}
        <TabsContent
          forceMount
          value="submit"
          className="max-w-2xl pt-4 data-[state=inactive]:hidden"
        >
          {sentCode ? (
            <ReportSent
              code={sentCode}
              isPending={isPending}
              onOpen={() => openByCode(sentCode)}
              onWriteAnother={() => setSentCode(null)}
            />
          ) : (
            <ReportForm
              teacherOptions={teacherOptions}
              onSent={(code) => {
                saveCode(code);
                setSentCode(code);
                window.scrollTo({ top: 0, behavior: "instant" });
              }}
            />
          )}
        </TabsContent>

        <TabsContent value="track" className="max-w-2xl pt-4">
          <ReportLookup
            savedCodes={codes}
            isPending={isPending}
            errorMessage={errorMessage}
            onOpen={openByCode}
          />
        </TabsContent>
      </Tabs>
    </PageContainer>
  );
}
