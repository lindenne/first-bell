import type { ReactNode } from "react";

// Tables sit on the page, so their text lines up with the headings above.
const FLUSH_EDGES_CLASS =
  "[&_:is(th,td):first-child]:pl-0 [&_:is(th,td):last-child]:pr-0";

// The app header is 4rem tall. The line is an inset shadow because a table border
// scrolls away from a pinned cell.
const PINNED_HEAD_CLASS =
  "md:overflow-visible md:[&_th]:sticky md:[&_th]:top-16 md:[&_th]:z-10 " +
  "md:[&_th]:bg-canvas md:[&_th]:shadow-[inset_0_-1px_0_var(--border-default)] " +
  "md:[&_thead_tr]:border-b-0";

interface DataTableProps {
  children: ReactNode;
  /** Keeps the column titles in view while a long table scrolls with the page. */
  isHeadPinned?: boolean;
}

export function DataTable({ children, isHeadPinned = false }: DataTableProps) {
  const pinnedClass = isHeadPinned ? PINNED_HEAD_CLASS : "";

  return (
    <div className={`overflow-x-auto ${FLUSH_EDGES_CLASS} ${pinnedClass}`}>
      <table className="w-full border-collapse text-left">{children}</table>
    </div>
  );
}

export function TableHead({ children }: { children: ReactNode }) {
  return (
    <thead>
      <tr className="border-b border-border-default text-caption text-ink-secondary">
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

export function TableHeaderCell({
  children,
  align = "left",
}: {
  children: ReactNode;
  align?: CellAlign;
}) {
  const alignClass = getAlignClass(align);

  return (
    <th className={`px-4 py-3 font-medium sm:px-5 ${alignClass}`}>
      {children}
    </th>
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
}: {
  children: ReactNode;
  align?: CellAlign;
}) {
  const alignClass = getAlignClass(align);

  return <td className={`px-4 py-3.5 sm:px-5 ${alignClass}`}>{children}</td>;
}
