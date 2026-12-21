"use client";

import { useState } from "react";
import {
  Caption,
  FilePicker,
  Notice,
  RowList,
  TextButton,
} from "@/components/foundations";
import { useLocale } from "@/lib/i18n/context";
import { fillCopy } from "@/lib/i18n/fill-copy";

interface FileCollectorProps {
  id: string;
  label: string;
  hint: string;
  files: File[];
  onChange: (files: File[]) => void;
  isPhotoOnly?: boolean;
  disabled?: boolean;
}

const MAX_FILES = 5;

/**
 * Gathers photos, and PDFs where allowed, one by one. A phone camera hands over a single photo
 * at a time, so each pick adds to what is already there.
 */
export function FileCollector({
  id,
  label,
  hint,
  files,
  onChange,
  isPhotoOnly = false,
  disabled = false,
}: FileCollectorProps) {
  const copy = useLocale().dictionary.student.work;
  const [isOverLimit, setIsOverLimit] = useState(false);

  function handleFilesSelected(newFiles: File[]) {
    const nextFiles = [...files, ...newFiles];

    setIsOverLimit(nextFiles.length > MAX_FILES);
    onChange(nextFiles.slice(0, MAX_FILES));
  }

  function handleRemove(removedFile: File) {
    setIsOverLimit(false);
    onChange(files.filter((file) => file !== removedFile));
  }

  return (
    <div className="space-y-2">
      <FilePicker
        id={id}
        label={label}
        buttonLabel={isPhotoOnly ? copy.addPhoto : copy.addFile}
        hint={hint}
        accept={isPhotoOnly ? "image/*" : "image/*,.pdf"}
        multiple
        fileNames={[]}
        onFilesSelected={handleFilesSelected}
      />

      {files.length > 0 ? (
        <RowList>
          {files.map((file, fileIndex) => (
            <li
              key={`${file.name}-${file.lastModified}-${fileIndex}`}
              className="flex items-center justify-between gap-4 py-2"
            >
              <Caption tone="primary" className="min-w-0 truncate">
                {file.name}
              </Caption>

              <TextButton
                aria-label={`${copy.removeFile} ${file.name}`}
                disabled={disabled}
                onClick={() => handleRemove(file)}
              >
                {copy.removeFile}
              </TextButton>
            </li>
          ))}
        </RowList>
      ) : null}

      {isOverLimit ? (
        <Notice tone="danger">
          {fillCopy(copy.fileLimit, { count: MAX_FILES })}
        </Notice>
      ) : null}
    </div>
  );
}
