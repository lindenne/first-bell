"use client";

import * as RadixTabs from "@radix-ui/react-tabs";
import type { ComponentProps } from "react";

export const Tabs = RadixTabs.Root;

export function TabsList({
  className = "",
  ...restProps
}: ComponentProps<typeof RadixTabs.List>) {
  return (
    <RadixTabs.List
      className={`inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg border border-border-default bg-subtle p-1 ${className}`}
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
      className={`min-h-9 shrink-0 whitespace-nowrap rounded-md px-3.5 py-1.5 font-heading text-xs font-medium text-ink-secondary transition-colors cursor-pointer data-[state=active]:bg-surface data-[state=active]:text-ink-primary hover:text-ink-primary ${className}`}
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
