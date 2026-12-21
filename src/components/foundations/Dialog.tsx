"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { Caption } from "./Editorial";
import { SectionTitle } from "./Typography";

export const Dialog = RadixDialog.Root;
export const DialogTrigger = RadixDialog.Trigger;
export const DialogClose = RadixDialog.Close;

interface DialogContentProps {
  title: string;
  description?: string;
  closeLabel?: string;
  size?: "md" | "lg";
  children: ReactNode;
}

export function DialogContent({
  title,
  description,
  closeLabel = "Close",
  size = "md",
  children,
}: DialogContentProps) {
  const widthClass = size === "lg" ? "max-w-2xl" : "max-w-lg";

  return (
    <RadixDialog.Portal>
      <RadixDialog.Overlay className="fixed inset-0 z-40 bg-(--overlay-backdrop) backdrop-blur-[2px]" />

      <RadixDialog.Content
        className={`fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] ${widthClass} -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-border-strong bg-surface p-5 sm:p-6 focus:outline-none`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <RadixDialog.Title asChild>
              <SectionTitle size="sm">{title}</SectionTitle>
            </RadixDialog.Title>

            {description ? (
              <RadixDialog.Description asChild>
                <Caption className="block">{description}</Caption>
              </RadixDialog.Description>
            ) : null}
          </div>

          <RadixDialog.Close
            aria-label={closeLabel}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-secondary transition-colors hover:bg-subtle hover:text-ink-primary cursor-pointer"
          >
            <X className="h-4 w-4" />
          </RadixDialog.Close>
        </div>

        <div className="mt-5">{children}</div>
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}
