"use client";

import * as RadixTabs from "@radix-ui/react-tabs";
import { useEffect, useRef, type ComponentProps } from "react";

export const Tabs = RadixTabs.Root;

interface TabsPartStyle {
  plain?: boolean;
}

const LIST_CLASSES = {
  boxed:
    "relative inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-border-default bg-subtle p-1",
  plain:
    "relative flex items-center gap-7 overflow-x-auto border-b border-border-default [scrollbar-width:none]",
};

const TRIGGER_CLASSES = {
  boxed:
    "min-h-9 rounded-md px-3.5 py-1.5 text-xs data-[state=active]:bg-surface",
  plain:
    "min-h-12 border-b-2 border-transparent text-caption data-[state=active]:border-ink-primary",
};

export function TabsList({
  plain = false,
  className = "",
  ...restProps
}: ComponentProps<typeof RadixTabs.List> & TabsPartStyle) {
  const listRef = useRef<HTMLDivElement>(null);

  // A link can open a late tab, which on a phone would start out of sight.
  useEffect(() => {
    const list = listRef.current;
    const activeTab = list?.querySelector<HTMLElement>("[data-state=active]");

    if (list && activeTab) {
      list.scrollLeft =
        activeTab.offsetLeft - (list.clientWidth - activeTab.offsetWidth) / 2;
    }
  }, []);

  return (
    <RadixTabs.List
      ref={listRef}
      className={`${LIST_CLASSES[plain ? "plain" : "boxed"]} ${className}`}
      {...restProps}
    />
  );
}

export function TabsTrigger({
  plain = false,
  className = "",
  ...restProps
}: ComponentProps<typeof RadixTabs.Trigger> & TabsPartStyle) {
  return (
    <RadixTabs.Trigger
      className={`shrink-0 cursor-pointer whitespace-nowrap font-heading font-medium text-ink-secondary transition-colors hover:text-ink-primary data-[state=active]:text-ink-primary ${TRIGGER_CLASSES[plain ? "plain" : "boxed"]} ${className}`}
      {...restProps}
    />
  );
}

export function TabsContent({
  className = "",
  ...restProps
}: ComponentProps<typeof RadixTabs.Content>) {
  return (
    <RadixTabs.Content
      className={`mt-4 focus:outline-none ${className}`}
      {...restProps}
    />
  );
}
