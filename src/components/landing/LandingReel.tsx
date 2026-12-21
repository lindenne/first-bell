"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Caption, Copy, EditorialTitle, Reveal } from "@/components/foundations";
import type { Locale } from "@/lib/i18n/types";
import { LandingContainer } from "./LandingContainer";
import type { LandingSectionProps } from "./types";

type ViewportVariant = "desktop" | "mobile";

interface LandingReelProps extends LandingSectionProps {
  locale: Locale;
}

const DESKTOP_MEDIA_QUERY = "(min-width: 768px)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const EXAM_START_SECONDS = 5.8;
const GRADES_START_SECONDS = 12.3;

function getStepIndex(currentSeconds: number): number {
  if (currentSeconds >= GRADES_START_SECONDS) {
    return 2;
  }

  if (currentSeconds >= EXAM_START_SECONDS) {
    return 1;
  }

  return 0;
}

export function LandingReel({ copy, locale }: LandingReelProps) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [variant, setVariant] = useState<ViewportVariant | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [shouldLoadVideo, setShouldLoadVideo] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const desktopQuery = window.matchMedia(DESKTOP_MEDIA_QUERY);
    const motionQuery = window.matchMedia(REDUCED_MOTION_QUERY);

    function syncMedia() {
      setVariant(desktopQuery.matches ? "desktop" : "mobile");
      setPrefersReducedMotion(motionQuery.matches);
    }

    syncMedia();
    desktopQuery.addEventListener("change", syncMedia);
    motionQuery.addEventListener("change", syncMedia);

    return () => {
      desktopQuery.removeEventListener("change", syncMedia);
      motionQuery.removeEventListener("change", syncMedia);
    };
  }, []);

  useEffect(() => {
    const container = sectionRef.current;

    if (!container) {
      return;
    }

    // Load video bytes only when the visitor scrolls close to this section.
    const loadObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoadVideo(true);
          loadObserver.disconnect();
        }
      },
      { rootMargin: "320px 0px" },
    );

    // Pause playback when scrolled far offscreen to save battery and CPU.
    const playObserver = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.1 },
    );

    loadObserver.observe(container);
    playObserver.observe(container);

    return () => {
      loadObserver.disconnect();
      playObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    const videoElement = videoRef.current;

    if (!videoElement || !shouldLoadVideo || prefersReducedMotion) {
      return;
    }

    if (isVisible) {
      videoElement.play().catch(() => {});
    } else {
      videoElement.pause();
    }
  }, [isVisible, prefersReducedMotion, shouldLoadVideo, variant, locale]);

  const videoSrc = variant
    ? `/landing/preview-${locale}-${variant}.mp4`
    : undefined;
  const posterSrc = variant
    ? `/landing/preview-${locale}-${variant}.jpg`
    : undefined;

  const steps = [
    copy.reelStepAttendance,
    copy.reelStepExam,
    copy.reelStepGrades,
  ];

  const showVideoElement =
    shouldLoadVideo && !prefersReducedMotion && Boolean(videoSrc);

  return (
    <section id="how-it-works" className="scroll-mt-24 pt-20 lg:pt-28">
      <LandingContainer className="space-y-8 lg:space-y-10">
        <Reveal className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <EditorialTitle>{copy.reelTitle}</EditorialTitle>

          <Copy className="max-w-96 md:text-right">{copy.reelBody}</Copy>
        </Reveal>

        <Reveal delayMs={100} className="space-y-6">
          <div
            ref={sectionRef}
            className="relative mx-auto aspect-[390/760] w-full max-w-[23rem] overflow-hidden rounded-md border border-border-default bg-surface shadow-[0_1px_2px_rgba(15,21,36,0.05)] md:aspect-video md:max-w-none"
          >
            <Image
              src={`/landing/preview-${locale}-desktop.jpg`}
              alt={copy.reelAlt}
              fill
              sizes="(min-width: 1024px) 92vw, 100vw"
              className="hidden object-cover md:block"
            />

            <Image
              src={`/landing/preview-${locale}-mobile.jpg`}
              alt={copy.reelAlt}
              fill
              sizes="390px"
              className="object-cover md:hidden"
            />

            {showVideoElement ? (
              <video
                key={videoSrc}
                ref={videoRef}
                src={videoSrc}
                poster={posterSrc}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                aria-label={copy.reelAlt}
                onPlaying={() => setIsPlaying(true)}
                onTimeUpdate={(event) => {
                  const nextStep = getStepIndex(event.currentTarget.currentTime);
                  setActiveStep((previous) =>
                    previous === nextStep ? previous : nextStep,
                  );
                }}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
                  isPlaying ? "opacity-100" : "opacity-0"
                }`}
              />
            ) : null}
          </div>

          <ol className="mx-auto grid max-w-[23rem] gap-4 md:max-w-none md:grid-cols-3 md:gap-6">
            {steps.map((stepLabel, stepIndex) => {
              const isCurrentStep =
                !prefersReducedMotion && isPlaying && activeStep === stepIndex;

              return (
                <li
                  key={stepLabel}
                  className={`border-t pt-3 transition-colors duration-200 ${
                    isCurrentStep
                      ? "border-brand-navy"
                      : "border-border-default"
                  }`}
                >
                  <Caption
                    tone={isCurrentStep ? "primary" : "secondary"}
                    emphasis={isCurrentStep}
                    className="block"
                  >
                    {stepLabel}
                  </Caption>
                </li>
              );
            })}
          </ol>
        </Reveal>
      </LandingContainer>
    </section>
  );
}
