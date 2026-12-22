import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { Caption, Copy, Reveal } from "@/components/foundations";

interface LandingRoleCardProps {
  id: string;
  photo: StaticImageData;
  title: string;
  description: string;
  delayMs?: number;
  children: ReactNode;
}

export function LandingRoleCard({
  id,
  photo,
  title,
  description,
  delayMs,
  children,
}: LandingRoleCardProps) {
  return (
    <Reveal delayMs={delayMs}>
      <article id={id} className="scroll-mt-24 space-y-5">
        <div className="relative isolate flex aspect-4/5 items-end overflow-hidden rounded-md p-4 sm:p-6">
          <Image
            src={photo}
            alt=""
            fill
            placeholder="blur"
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="photo-settle -z-10 object-cover"
          />

          <div
            aria-hidden="true"
            className="w-full rounded-md bg-surface/85 px-4 py-1.5 backdrop-blur-xl"
          >
            {children}
          </div>
        </div>

        <div>
          <Copy as="h3" tone="primary" emphasis>
            {title}
          </Copy>

          <Caption className="block max-w-88">{description}</Caption>
        </div>
      </article>
    </Reveal>
  );
}
