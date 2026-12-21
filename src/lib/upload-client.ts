export interface UploadBatchResult {
  attachmentIds: string[];
  error?: string;
}

export async function uploadFiles(files: File[]): Promise<UploadBatchResult> {
  const uploadedIds: string[] = [];

  for (const fileItem of files) {
    const formData = new FormData();
    formData.append("file", fileItem);

    const response = await fetch("/api/files/upload", {
      method: "POST",
      body: formData,
    }).catch(() => null);

    const payload = (await response?.json().catch(() => null)) as {
      id?: string;
      error?: string;
    } | null;

    if (!response?.ok || !payload?.id) {
      return {
        attachmentIds: uploadedIds,
        error: payload?.error ?? `Failed to upload ${fileItem.name}`,
      };
    }

    uploadedIds.push(payload.id);
  }

  return { attachmentIds: uploadedIds };
}
