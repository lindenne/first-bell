import Link from "next/link";
import type { ReactNode } from "react";
import { getButtonClasses } from "./Button";
import type { ButtonSize, ButtonVariant } from "./types";

interface TextLinkProps {
  href: string;
  children: ReactNode;
}

/** Plain text link that takes its color from the surface it sits on. */
export function TextLink({ href, children }: TextLinkProps) {
  return (
    <Link
      href={href}
      className="whitespace-nowrap text-caption font-medium underline-offset-4 hover:underline"
    >
      {children}
    </Link>
  );
}

interface FileLinkProps {
  href: string;
  label?: string;
  opensTab?: boolean;
  children: ReactNode;
}

/** Text link to a file or another site. A plain anchor, because it leaves the app. */
export function FileLink({
  href,
  label,
  opensTab = false,
  children,
}: FileLinkProps) {
  return (
    <a
      href={href}
      aria-label={label}
      target={opensTab ? "_blank" : undefined}
      rel={opensTab ? "noopener noreferrer" : undefined}
      className="whitespace-nowrap text-caption font-medium underline-offset-4 hover:underline"
    >
      {children}
    </a>
  );
}

interface ButtonLinkProps {
  href: string;
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  className?: string;
}

export function ButtonLink({
  href,
  children,
  variant = "secondary",
  size = "md",
  fullWidth = false,
  className = "",
}: ButtonLinkProps) {
  return (
    <Link
      href={href}
      className={getButtonClasses({ variant, size, fullWidth, className })}
    >
      {children}
    </Link>
  );
}

interface NavLinkProps {
  href: string;
  isActive: boolean;
  layout?: "plain" | "menu" | "bottom";
  children: ReactNode;
}

export function NavLink({
  href,
  isActive,
  layout = "plain",
  children,
}: NavLinkProps) {
  if (layout === "bottom") {
    return (
      <Link
        href={href}
        aria-current={isActive ? "page" : undefined}
        className={`-mt-px flex min-h-14 items-center justify-center border-t-2 text-caption font-medium transition-colors ${
          isActive
            ? "border-ink-primary text-ink-primary"
            : "border-transparent text-ink-secondary hover:text-ink-primary"
        }`}
      >
        {children}
      </Link>
    );
  }

  const spacingClass =
    layout === "menu" ? "block rounded-md px-3 py-2.5 hover:bg-subtle" : "py-2";

  return (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`whitespace-nowrap text-caption font-medium transition-colors ${spacingClass} ${
        isActive || layout === "menu"
          ? "text-ink-primary"
          : "text-ink-secondary hover:text-ink-primary"
      }`}
    >
      {children}
    </Link>
  );
}

interface BrandLinkProps {
  href: string;
  children: ReactNode;
  className?: string;
}

export function BrandLink({ href, children, className = "" }: BrandLinkProps) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 ${className}`}
    >
      {children}
    </Link>
  );
}
