/**
 * Trigger a client-side file download (DOM side-effect; not unit-tested).
 * Keeps Blob/URL lifecycle in one place so components stay declarative.
 */
export function downloadTextFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
