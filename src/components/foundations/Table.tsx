import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "./Button";
import { Mono, Muted } from "./Typography";

interface DataTableProps {
  children: ReactNode;
  plain?: boolean;
}

export function DataTable({ children, plain = false }: DataTableProps) {
  // Plain tables sit on the page, so their text lines up with the headings above.
  const edgeClass = plain
    ? "[&_:is(th,td):first-child]:pl-0 [&_:is(th,td):last-child]:pr-0"
    : "";

  return (
    <div className={`overflow-x-auto ${edgeClass}`}>
      <table className="w-full border-collapse text-left">{children}</table>
    </div>
  );
}

export function TableToolbar({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-default bg-subtle px-4 py-3 sm:px-5">
      {children}
    </div>
  );
}

export function TableHead({
  children,
  subtle = false,
  plain = false,
}: {
  children: ReactNode;
  subtle?: boolean;
  plain?: boolean;
}) {
  const bgClass = subtle ? "bg-subtle" : "";
  const textClass = plain
    ? "text-caption text-ink-secondary"
    : "text-xs uppercase tracking-wider text-ink-muted";

  return (
    <thead>
      <tr
        className={`border-b border-border-default font-heading ${textClass} ${bgClass}`}
      >
        {children}
      </tr>
    </thead>
  );
}

type CellAlign = "left" | "center" | "right";

function getAlignClass(align: CellAlign): string {
  if (align === "right") {
    return "text-right";
  }

  if (align === "center") {
    return "text-center";
  }

  return "text-left";
}

interface TableCellProps {
  children: ReactNode;
  align?: CellAlign;
  pinned?: boolean;
}

// The first column stays put while a wide table scrolls beneath it.
const PINNED_CLASS = "sticky left-0 bg-canvas";

export function TableHeaderCell({
  children,
  align = "left",
  pinned = false,
}: TableCellProps) {
  const alignClass = getAlignClass(align);

  return (
    <th
      className={`px-4 py-3 align-bottom font-medium sm:px-5 ${alignClass} ${
        pinned ? PINNED_CLASS : ""
      }`}
    >
      {children}
    </th>
  );
}

interface TableLinkProps {
  href: string;
  title: string;
  children: ReactNode;
}

/** Column heading that opens what it names, cut to two lines to keep columns even. */
export function TableLink({ href, title, children }: TableLinkProps) {
  return (
    <Link
      href={href}
      title={title}
      className="ml-auto line-clamp-2 w-24 wrap-break-word underline-offset-4 hover:text-ink-primary hover:underline"
    >
      {children}
    </Link>
  );
}

export function TableBody({ children }: { children: ReactNode }) {
  return <tbody className="divide-y divide-border-default">{children}</tbody>;
}

export function TableRow({ children }: { children: ReactNode }) {
  return <tr>{children}</tr>;
}

export function TableCell({
  children,
  align = "left",
  pinned = false,
}: TableCellProps) {
  const alignClass = getAlignClass(align);

  return (
    <td
      className={`px-4 py-3.5 sm:px-5 ${alignClass} ${
        pinned ? PINNED_CLASS : ""
      }`}
    >
      {children}
    </td>
  );
}

export function TableEmptyRow({
  colSpan,
  message,
}: {
  colSpan: number;
  message: string;
}) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-5 py-8 text-center">
        <Muted>{message}</Muted>
      </td>
    </tr>
  );
}

interface TablePaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize: number;
  previousLabel: string;
  nextLabel: string;
  onPageChange: (nextPage: number) => void;
}

export function TablePagination({
  currentPage,
  totalItems,
  pageSize,
  previousLabel,
  nextLabel,
  onPageChange,
}: TablePaginationProps) {
  if (totalItems === 0) {
    return null;
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safePage - 1) * pageSize + 1;
  const endIndex = Math.min(safePage * pageSize, totalItems);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-default bg-subtle px-4 py-2.5 sm:px-5">
      <Mono>
        {startIndex}–{endIndex} / {totalItems}
      </Mono>

      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>{previousLabel}</span>
        </Button>

        <Mono className="px-1">
          {safePage} / {totalPages}
        </Mono>

        <Button
          size="sm"
          variant="secondary"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
        >
          <span>{nextLabel}</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
