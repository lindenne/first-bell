"use client";

import * as RadixTabs from "@radix-ui/react-tabs";
import { useEffect, useRef, type ComponentProps } from "react";

export const Tabs = RadixTabs.Root;

export function TabsList({
  className = "",
  ...restProps
}: ComponentProps<typeof RadixTabs.List>) {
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
      className={`relative flex items-center gap-7 overflow-x-auto border-b border-border-default [scrollbar-width:none] ${className}`}
      {...restProps}
    />
  );
}

export function TabsTrigger({
  className = "",
  ...restProps
}: ComponentProps<typeof RadixTabs.Trigger>) {
  return (
    <RadixTabs.Trigger
      className={`min-h-12 shrink-0 cursor-pointer whitespace-nowrap border-b-2 border-transparent text-caption font-medium text-ink-secondary transition-colors hover:text-ink-primary data-[state=active]:border-ink-primary data-[state=active]:text-ink-primary ${className}`}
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
