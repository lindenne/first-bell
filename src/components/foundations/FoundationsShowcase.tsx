"use client";

import { useLocale } from "@/lib/i18n/context";
import { getRotatedAccent } from "./accent";
import { Badge } from "./Badge";
import { BrandMark } from "./BrandMark";
import { Button } from "./Button";
import { Dialog, DialogClose, DialogContent, DialogTrigger } from "./Dialog";
import { EmptyState } from "./EmptyState";
import { FormField, Input, Textarea } from "./Input";
import { LocaleToggle } from "./LocaleToggle";
import { Card, Divider, InsetPanel, PageContainer } from "./Surface";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./Tabs";
import { ThemeToggle } from "./ThemeToggle";
import {
  Body,
  CardTitle,
  Kicker,
  Mono,
  Muted,
  PageTitle,
  SectionTitle,
} from "./Typography";

const BRAND_SWATCHES = [
  { name: "Dark", hex: "#141413", swatchClass: "bg-[#141413]" },
  { name: "Light", hex: "#faf9f5", swatchClass: "bg-[#faf9f5]" },
  { name: "Mid Gray", hex: "#b0aea5", swatchClass: "bg-[#b0aea5]" },
  { name: "Light Gray", hex: "#e8e6dc", swatchClass: "bg-[#e8e6dc]" },
  { name: "Orange", hex: "#d97757", swatchClass: "bg-[#d97757]" },
  { name: "Blue", hex: "#6a9bcc", swatchClass: "bg-[#6a9bcc]" },
  { name: "Green", hex: "#788c5d", swatchClass: "bg-[#788c5d]" },
];

const SAMPLE_SUBJECTS = [
  { code: "7A · MATH", name: "Mathematics", teacher: "Mr. Hendra Wijaya" },
  { code: "7A · ENG", name: "English", teacher: "Ms. Diana Putri" },
  { code: "7A · IPA", name: "Natural Science (IPA)", teacher: "Ms. Sari Lestari" },
];

export function FoundationsShowcase() {
  const { dictionary } = useLocale();
  const copy = dictionary.foundations;

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-20 border-b border-border-default bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandMark />

            <div>
              <CardTitle className="text-sm">{dictionary.common.appName}</CardTitle>
              <Muted className="text-xs">{dictionary.common.appTagline}</Muted>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LocaleToggle />
          </div>
        </div>
      </header>

      <PageContainer className="space-y-10">
        <section className="space-y-2">
          <Kicker>{copy.kicker}</Kicker>
          <PageTitle>{copy.title}</PageTitle>
          <Muted className="max-w-2xl">{copy.subtitle}</Muted>
        </section>

        <Divider />

        <section className="space-y-4">
          <SectionTitle>{copy.paletteHeading}</SectionTitle>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {BRAND_SWATCHES.map((swatch) => (
              <Card key={swatch.name} padded={false} className="space-y-2 p-2.5">
                <div
                  className={`h-11 rounded-lg border border-border-default ${swatch.swatchClass}`}
                />

                <div>
                  <CardTitle className="text-xs">{swatch.name}</CardTitle>
                  <Mono>{swatch.hex}</Mono>
                </div>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {SAMPLE_SUBJECTS.map((subject, index) => (
              <Card
                key={subject.code}
                accentTone={getRotatedAccent(index)}
                accentEdge="left"
              >
                <Mono>{subject.code}</Mono>
                <CardTitle className="mt-1">{subject.name}</CardTitle>
                <Muted className="mt-0.5">{subject.teacher}</Muted>
              </Card>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Card className="space-y-4">
            <SectionTitle>{copy.typographyHeading}</SectionTitle>

            <InsetPanel className="space-y-3">
              <div>
                <Mono>PageTitle (Poppins)</Mono>
                <PageTitle className="mt-1">Class 7A</PageTitle>
              </div>

              <div>
                <Mono>SectionTitle (Poppins)</Mono>
                <SectionTitle className="mt-1">
                  {dictionary.student.yourSubjects}
                </SectionTitle>
              </div>

              <div>
                <Mono>Body (Lora)</Mono>
                <Body className="mt-1">{copy.sampleBody}</Body>
              </div>

              <div>
                <Mono>Mono (JetBrains Mono)</Mono>
                <div className="mt-1">
                  <Mono>NIS 260714 · 7A-MATH · 92 / 100</Mono>
                </div>
              </div>
            </InsetPanel>
          </Card>

          <Card className="space-y-5">
            <SectionTitle>{copy.controlsHeading}</SectionTitle>

            <div className="flex flex-wrap gap-2">
              <Button variant="primary">{dictionary.auth.signInButton}</Button>
              <Button variant="accent">{dictionary.student.turnIn}</Button>
              <Button variant="secondary">{dictionary.teacher.postMaterial}</Button>
              <Button variant="ghost">{dictionary.common.cancel}</Button>
              <Button variant="danger">{dictionary.teacher.missing}</Button>
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge tone="orange">{dictionary.student.notTurnedIn}</Badge>
              <Badge tone="blue">{dictionary.student.materialsTab}</Badge>
              <Badge tone="green">{dictionary.student.graded} · 92</Badge>
              <Badge tone="neutral">{dictionary.roles.student}</Badge>
              <Badge tone="danger">{dictionary.teacher.missing}</Badge>
            </div>

            <FormField
              id="sample-username"
              label={dictionary.auth.usernameLabel}
              hint={dictionary.auth.loginSubtitle}
            >
              <Input
                id="sample-username"
                placeholder={dictionary.auth.usernamePlaceholder}
              />
            </FormField>
          </Card>
        </section>

        <section className="space-y-4">
          <SectionTitle>{copy.interactiveHeading}</SectionTitle>

          <Card className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Tabs defaultValue="assignments" className="w-full">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <TabsList>
                    <TabsTrigger value="assignments">
                      {dictionary.student.assignmentsTab}
                    </TabsTrigger>

                    <TabsTrigger value="materials">
                      {dictionary.student.materialsTab}
                    </TabsTrigger>
                  </TabsList>

                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="accent" size="sm">
                        {copy.dialogTrigger}
                      </Button>
                    </DialogTrigger>

                    <DialogContent
                      title={copy.dialogTitle}
                      description={copy.dialogDescription}
                      closeLabel={dictionary.common.close}
                    >
                      <div className="space-y-4">
                        <FormField id="dialog-title" label="Title">
                          <Input
                            id="dialog-title"
                            placeholder="Linear Equations Worksheet"
                          />
                        </FormField>

                        <FormField id="dialog-notes" label="Instructions">
                          <Textarea
                            id="dialog-notes"
                            rows={3}
                            placeholder={copy.sampleBody}
                          />
                        </FormField>

                        <div className="flex justify-end gap-2 pt-2">
                          <DialogClose asChild>
                            <Button variant="secondary" size="sm">
                              {dictionary.common.cancel}
                            </Button>
                          </DialogClose>

                          <DialogClose asChild>
                            <Button variant="accent" size="sm">
                              {dictionary.common.save}
                            </Button>
                          </DialogClose>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>

                <TabsContent value="assignments">
                  <EmptyState
                    title={copy.emptyTitle}
                    description={copy.emptyDescription}
                  />
                </TabsContent>

                <TabsContent value="materials">
                  <InsetPanel className="space-y-1">
                    <CardTitle>Chapter 3: Linear Equations</CardTitle>
                    <Body>{copy.sampleBody}</Body>
                  </InsetPanel>
                </TabsContent>
              </Tabs>
            </div>
          </Card>
        </section>
      </PageContainer>
    </div>
  );
}
