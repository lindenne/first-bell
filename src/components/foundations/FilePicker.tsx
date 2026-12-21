"use client";

import { Upload } from "lucide-react";
import { FormField } from "./Input";

interface FilePickerProps {
  id: string;
  label: string;
  buttonLabel?: string;
  hint?: string;
  accept: string;
  multiple?: boolean;
  fileNames: string[];
  onFilesSelected: (files: File[]) => void;
}

export function FilePicker({
  id,
  label,
  buttonLabel = label,
  hint,
  accept,
  multiple = false,
  fileNames,
  onFilesSelected,
}: FilePickerProps) {
  return (
    <FormField id={id} label={label} hint={hint}>
      <label
        htmlFor={id}
        className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-border-strong bg-elevated px-3 py-2.5 font-heading text-xs font-medium text-ink-primary transition-colors hover:bg-subtle"
      >
        <Upload className="h-4 w-4 shrink-0 text-accent-orange" />
        <span className="truncate">
          {fileNames.length > 0 ? fileNames.join(", ") : buttonLabel}
        </span>
      </label>

      <input
        id={id}
        type="file"
        multiple={multiple}
        accept={accept}
        className="sr-only"
        onChange={(event) => {
          const chosenFiles = Array.from(event.target.files ?? []);
          onFilesSelected(chosenFiles);
          // Lets the same file be picked again after it was removed.
          event.target.value = "";
        }}
      />
    </FormField>
  );
}
