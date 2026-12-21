import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

const ROW_CLASS =
  "-mx-3 flex w-[calc(100%+1.5rem)] cursor-pointer items-center gap-4 rounded-md px-3 text-left text-caption transition-colors hover:bg-subtle";

interface RowListProps {
  children: ReactNode;
}

/** Hairline separated list. Use it where a card per item would add noise. */
export function RowList({ children }: RowListProps) {
  return (
    <ul className="divide-y divide-border-default border-y border-border-default">
      {children}
    </ul>
  );
}

interface RowLinkProps {
  href: string;
  onClick?: () => void;
  children: ReactNode;
}

export function RowLink({ href, onClick, children }: RowLinkProps) {
  return (
    <Link href={href} onClick={onClick} className={`${ROW_CLASS} py-4`}>
      {children}
    </Link>
  );
}

export function RowButton({
  children,
  ...restProps
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`${ROW_CLASS} py-4`} {...restProps}>
      {children}
    </button>
  );
}

/** Row inside a menu, for actions that are not links. */
export function MenuButton({
  children,
  ...restProps
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className="block w-full cursor-pointer rounded-md px-3 py-2.5 text-left text-caption font-medium transition-colors hover:bg-subtle disabled:opacity-50"
      {...restProps}
    >
      {children}
    </button>
  );
}

interface TextButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: "inherit" | "danger";
}

export function TextButton({
  children,
  tone = "inherit",
  ...restProps
}: TextButtonProps) {
  return (
    <button
      type="button"
      className={`cursor-pointer whitespace-nowrap text-caption font-medium underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-50 ${
        tone === "danger" ? "text-accent-danger" : ""
      }`}
      {...restProps}
    >
      {children}
    </button>
  );
}

export function ImageButton({
  children,
  ...restProps
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className="block w-full cursor-zoom-in overflow-hidden rounded-control bg-subtle"
      {...restProps}
    >
      {children}
    </button>
  );
}
