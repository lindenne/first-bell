import type { ReactNode } from "react";
import {
  Caption,
  Copy,
  EditorialTitle,
  Reveal,
} from "@/components/foundations";
import { LandingContainer } from "./LandingContainer";
import { LandingSwap } from "./LandingSwap";
import type { LandingSectionProps } from "./types";

const GRADE_BAR_HEIGHTS = ["h-[52%]", "h-[64%]", "h-[58%]", "h-[76%]", "h-[92%]"];
const PREVIEW_CARD_CLASS = "w-full rounded-md bg-surface p-4";

interface ClassworkTile {
  title: string;
  body: string;
  preview: ReactNode;
}

export function LandingClasswork({ copy }: LandingSectionProps) {
  const tiles: ClassworkTile[] = [
    {
      title: copy.assignmentsTitle,
      body: copy.assignmentsBody,
      preview: (
        <div className={`${PREVIEW_CARD_CLASS} flex flex-col gap-3`}>
          <Caption tone="primary" emphasis>
            {copy.preview.worksheet}
          </Caption>

          <span className="flex justify-between gap-3">
            <Caption>{copy.preview.mathematics}</Caption>

            <LandingSwap
              first={copy.preview.dueToday}
              second={copy.preview.turnedIn}
            />
          </span>
        </div>
      ),
    },
    {
      title: copy.gradesTitle,
      body: copy.gradesBody,
      preview: (
        <div className="flex h-36 w-full items-end gap-2.5">
          {GRADE_BAR_HEIGHTS.map((heightClass) => (
            <span
              key={heightClass}
              className={`grade-bar flex-1 rounded-sm bg-brand-navy last:bg-ink-primary ${heightClass}`}
            />
          ))}
        </div>
      ),
    },
    {
      title: copy.announcementsTitle,
      body: copy.announcementsBody,
      preview: (
        <div className={`${PREVIEW_CARD_CLASS} flex flex-col gap-1`}>
          <Caption tone="primary" emphasis>
            {copy.preview.announcement}
          </Caption>

          <Caption>{copy.preview.announcementBody}</Caption>
        </div>
      ),
    },
    {
      title: copy.discussionTitle,
      body: copy.discussionBody,
      preview: (
        <div className="flex w-full flex-col gap-2.5">
          <Caption tone="primary" className="w-fit rounded-md bg-surface px-3.5 py-2.5">
            {copy.preview.question}
          </Caption>

          <Caption
            tone="onNavy"
            className="ml-auto w-fit rounded-md bg-brand-navy px-3.5 py-2.5"
          >
            {copy.preview.answer}
          </Caption>
        </div>
      ),
    },
  ];

  return (
    <section id="classwork" className="scroll-mt-24 pb-26 lg:pb-45">
      <LandingContainer className="space-y-9">
        <Reveal className="space-y-2">
          <EditorialTitle>{copy.classworkTitle}</EditorialTitle>

          <Copy>{copy.classworkBody}</Copy>
        </Reveal>

        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map((tile, tileIndex) => (
            <Reveal
              key={tile.title}
              delayMs={tileIndex * 110}
              className="space-y-4"
            >
              <div
                aria-hidden="true"
                className="flex aspect-square items-center overflow-hidden rounded-md bg-subtle p-6 sm:max-xl:aspect-3/2"
              >
                {tile.preview}
              </div>

              <div>
                <Copy as="h3" tone="primary" emphasis>
                  {tile.title}
                </Copy>

                <Caption className="block">{tile.body}</Caption>
              </div>
            </Reveal>
          ))}
        </div>
      </LandingContainer>
    </section>
  );
}
