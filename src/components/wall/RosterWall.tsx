"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import leavesTexture from "@/assets/landing/leaf-shadows.jpg";
import wallTexture from "@/assets/landing/wall-shade.jpg";
import wallPhoto from "@/assets/landing/wall.jpg";
import { startWallRenderer } from "./wall-renderer";

interface RosterWallProps {
  sizes: string;
}

/** The school wall in morning sun, with leaf shadows moving across it. */
export function RosterWall({ sizes }: RosterWallProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const prefersStillWall = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (!canvas || prefersStillWall) {
      return;
    }

    return startWallRenderer({
      canvas,
      wallSrc: wallTexture.src,
      leavesSrc: leavesTexture.src,
      onReady: () => setIsReady(true),
    });
  }, []);

  return (
    <div aria-hidden="true" className="absolute inset-0 -z-20">
      <Image
        src={wallPhoto}
        alt=""
        fill
        preload
        placeholder="blur"
        sizes={sizes}
        className="object-cover object-[84%_center]"
      />

      <canvas
        ref={canvasRef}
        className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ${
          isReady ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
