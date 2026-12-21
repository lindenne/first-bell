import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { getButtonClasses } from "./Button";
import { Card, InsetPanel } from "./Surface";
import type {
  AccentTone,
  ButtonSize,
  ButtonVariant,
  CardAccentEdge,
} from "./types";

interface BackLinkProps {
  href: string;
  children: ReactNode;
}

export function BackLink({ href, children }: BackLinkProps) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 font-heading text-xs font-medium text-accent-orange hover:underline"
    >
      <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
      <span>{children}</span>
    </Link>
  );
}

interface ActionLinkProps {
  href: string;
  children: ReactNode;
  showArrow?: boolean;
  external?: boolean;
}

export function ActionLink({
  href,
  children,
  showArrow = false,
  external = false,
}: ActionLinkProps) {
  const linkClass =
    "inline-flex items-center gap-1 font-heading text-xs font-medium text-accent-orange hover:underline";

  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        <span className="inline-flex items-center gap-1">{children}</span>
        {showArrow ? <ArrowRight className="h-3.5 w-3.5 shrink-0" /> : null}
      </a>
    );
  }

  return (
    <Link href={href} className={linkClass}>
      <span className="inline-flex items-center gap-1">{children}</span>
      {showArrow ? <ArrowRight className="h-3.5 w-3.5 shrink-0" /> : null}
    </Link>
  );
}

interface TextLinkProps {
  href: string;
  children: ReactNode;
}

/** Plain text link that takes its color from the surface it sits on. */
export function TextLink({ href, children }: TextLinkProps) {
  return (
    <Link
      href={href}
      className="whitespace-nowrap font-heading text-caption font-medium underline-offset-4 hover:underline"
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

/** Text link to a stored file. A plain anchor, because files are not app pages. */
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
      className="whitespace-nowrap font-heading text-caption font-medium underline-offset-4 hover:underline"
    >
      {children}
    </a>
  );
}

interface ActionCueProps {
  children: ReactNode;
}

export function ActionCue({ children }: ActionCueProps) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1 font-heading text-xs font-medium text-accent-orange">
      <span>{children}</span>
      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
    </span>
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
  layout?: "inline" | "sidebar" | "bottom" | "plain" | "menu";
  children: ReactNode;
}

export function NavLink({
  href,
  isActive,
  layout = "inline",
  children,
}: NavLinkProps) {
  if (layout === "plain" || layout === "menu") {
    const spacingClass =
      layout === "menu" ? "block rounded-md px-3 py-2.5 hover:bg-subtle" : "py-2";

    return (
      <Link
        href={href}
        aria-current={isActive ? "page" : undefined}
        className={`whitespace-nowrap font-heading text-caption font-medium transition-colors ${spacingClass} ${
          isActive || layout === "menu"
            ? "text-ink-primary"
            : "text-ink-secondary hover:text-ink-primary"
        }`}
      >
        {children}
      </Link>
    );
  }

  if (layout === "bottom") {
    return (
      <Link
        href={href}
        aria-current={isActive ? "page" : undefined}
        className={`-mt-px flex min-h-14 items-center justify-center border-t-2 font-heading text-caption font-medium transition-colors ${
          isActive
            ? "border-ink-primary text-ink-primary"
            : "border-transparent text-ink-secondary hover:text-ink-primary"
        }`}
      >
        {children}
      </Link>
    );
  }

  if (layout === "sidebar") {
    return (
      <Link
        href={href}
        className={`inline-flex min-h-10 shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 font-heading text-xs font-medium transition-colors ${
          isActive
            ? "bg-subtle text-ink-primary"
            : "text-ink-secondary hover:bg-elevated hover:text-ink-primary"
        }`}
      >
        {children}
      </Link>
    );
  }

  return (
    <Link
      href={href}
      className={`rounded-lg px-3 py-1.5 font-heading text-xs font-medium transition-colors ${
        isActive
          ? "bg-subtle text-ink-primary"
          : "text-ink-secondary hover:text-ink-primary"
      }`}
    >
      {children}
    </Link>
  );
}

interface CardLinkProps {
  href: string;
  children: ReactNode;
  variant?: "card" | "inset";
  compact?: boolean;
  accentTone?: AccentTone;
  accentEdge?: CardAccentEdge;
  className?: string;
  onClick?: () => void;
}

export function CardLink({
  href,
  children,
  variant = "card",
  compact = false,
  accentTone,
  accentEdge = "left",
  className = "",
  onClick,
}: CardLinkProps) {
  if (variant === "inset") {
    return (
      <Link href={href} onClick={onClick} className="group block">
        <InsetPanel
          className={`transition-colors group-hover:border-border-strong ${className}`}
        >
          {children}
        </InsetPanel>
      </Link>
    );
  }

  return (
    <Link href={href} onClick={onClick} className="group block">
      <Card
        accentTone={accentTone}
        accentEdge={accentEdge}
        padded={!compact}
        className={`transition-colors group-hover:border-border-strong ${
          compact ? "rounded-lg p-3" : ""
        } ${className}`}
      >
        {children}
      </Card>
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
      className={`flex shrink-0 items-center gap-3 ${className}`}
    >
      {children}
    </Link>
  );
}
