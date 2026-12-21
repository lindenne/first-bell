import type { HTMLAttributes, ReactNode } from "react";

interface PageContainerProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function PageContainer({
  children,
  className = "",
  ...restProps
}: PageContainerProps) {
  return (
    <div
      className={`mx-auto w-full max-w-6xl px-5 py-8 sm:px-8 sm:py-12 ${className}`}
      {...restProps}
    >
      {children}
    </div>
  );
}

export function Divider({ className = "" }: { className?: string }) {
  return <hr className={`border-0 border-t border-border-default ${className}`} />;
}
