export function downloadCsv(csvContent: string, fileName: string): void {
  const downloadUrl = URL.createObjectURL(
    new Blob([csvContent], { type: "text/csv;charset=utf-8;" }),
  );
  const downloadLink = document.createElement("a");

  downloadLink.href = downloadUrl;
  downloadLink.download = fileName;
  document.body.appendChild(downloadLink);
  downloadLink.click();
  downloadLink.remove();
  URL.revokeObjectURL(downloadUrl);
}
