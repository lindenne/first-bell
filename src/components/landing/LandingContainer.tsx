import type { ReactNode } from "react";

interface LandingContainerProps {
  children: ReactNode;
  className?: string;
}

export function LandingContainer({
  children,
  className = "",
}: LandingContainerProps) {
  return (
    <div className={`mx-auto w-full max-w-[100rem] px-5 md:px-8 ${className}`}>
      {children}
    </div>
  );
}
