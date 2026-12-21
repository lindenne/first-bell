import corridorPhoto from "@/assets/landing/corridor.jpg";
import deskPhoto from "@/assets/landing/desk.jpg";
import {
  Caption,
  Copy,
  EditorialTitle,
  Reveal,
} from "@/components/foundations";
import { LandingContainer } from "./LandingContainer";
import { LandingRoleCard } from "./LandingRoleCard";
import { LandingSwap } from "./LandingSwap";
import type { LandingSectionProps } from "./types";

const PREVIEW_ROW_CLASS =
  "flex items-center justify-between gap-3 border-t border-border-default py-2.5 first:border-t-0";

export function LandingRoles({ copy }: LandingSectionProps) {
  const lessons = [
    { time: "07.30", subject: copy.preview.mathematics },
    { time: "09.15", subject: copy.preview.science },
    { time: "11.00", subject: copy.preview.english },
  ];

  return (
    <section className="py-26 lg:py-45">
      <LandingContainer className="grid gap-10 lg:grid-cols-3 lg:gap-6">
        <Reveal className="space-y-3">
          <EditorialTitle>{copy.rolesTitle}</EditorialTitle>

          <Copy className="max-w-88">{copy.rolesBody}</Copy>
        </Reveal>

        <div className="grid gap-11 sm:grid-cols-2 sm:gap-6 lg:col-span-2">
          <LandingRoleCard
            id="students"
            photo={deskPhoto}
            title={copy.studentsTitle}
            description={copy.studentsBody}
          >
            {lessons.map((lesson, lessonIndex) => (
              <div key={lesson.time} className={PREVIEW_ROW_CLASS}>
                <span className="flex min-w-0 gap-4">
                  <Caption className="w-11 shrink-0">{lesson.time}</Caption>

                  <Caption tone="primary" emphasis className="truncate">
                    {lesson.subject}
                  </Caption>
                </span>

                {/* Each lesson takes a three second turn as the current one. */}
                <Caption
                  tone="primary"
                  emphasis
                  className="step opacity-0"
                  style={{ animationDelay: `${lessonIndex * 3}s` }}
                >
                  {copy.preview.now}
                </Caption>
              </div>
            ))}
          </LandingRoleCard>

          <LandingRoleCard
            id="teachers"
            photo={corridorPhoto}
            title={copy.teachersTitle}
            description={copy.teachersBody}
            delayMs={140}
          >
            {["Alya Rahmawati", "Bima Pratama", "Citra Maharani"].map(
              (studentName) => (
                <div key={studentName} className={PREVIEW_ROW_CLASS}>
                  <Caption tone="primary" emphasis className="truncate">
                    {studentName}
                  </Caption>

                  {studentName.startsWith("Citra") ? (
                    <LandingSwap
                      first={copy.preview.present}
                      second={copy.preview.sick}
                    />
                  ) : (
                    <Caption>{copy.preview.present}</Caption>
                  )}
                </div>
              ),
            )}
          </LandingRoleCard>
        </div>
      </LandingContainer>
    </section>
  );
}
