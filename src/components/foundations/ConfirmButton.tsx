"use client";

import { useState } from "react";
import { Button } from "./Button";
import { Caption } from "./Editorial";
import { TextButton } from "./Row";

interface ConfirmButtonProps {
  label: string;
  question: string;
  confirmLabel: string;
  cancelLabel: string;
  tone?: "danger" | "inherit";
  disabled?: boolean;
  onConfirm: () => void;
}

/** Asks once more, in place, before something that cannot be undone. */
export function ConfirmButton({
  label,
  question,
  confirmLabel,
  cancelLabel,
  tone = "danger",
  disabled = false,
  onConfirm,
}: ConfirmButtonProps) {
  const [isAsking, setIsAsking] = useState(false);

  if (!isAsking) {
    return (
      <TextButton
        tone={tone}
        disabled={disabled}
        onClick={() => setIsAsking(true)}
      >
        {label}
      </TextButton>
    );
  }

  return (
    <div role="alert" className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <Caption tone="primary">{question}</Caption>

      <Button
        size="sm"
        variant={tone === "danger" ? "danger" : "primary"}
        disabled={disabled}
        onClick={() => {
          setIsAsking(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </Button>

      <TextButton autoFocus disabled={disabled} onClick={() => setIsAsking(false)}>
        {cancelLabel}
      </TextButton>
    </div>
  );
}
