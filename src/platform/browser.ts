/** The platform in a plain browser (`npm run dev`): downloads instead of the Downloads folder, and no window controls. */

import { noWindow, safeLocal, type Platform } from './index';

function download(fileName: string, blob: Blob): string {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return `your browser's downloads (${fileName})`;
}

export function createBrowserPlatform(): Platform {
  return {
    ...safeLocal(),
    async saveTextFile(fileName, contents) {
      return download(fileName, new Blob([contents], { type: 'text/csv;charset=utf-8' }));
    },
    async saveBinaryFile(fileName, contents, mimeType) {
      return download(fileName, new Blob([contents], { type: mimeType }));
    },
    openExportFolder: null,
    checkForUpdate: null,
    ...noWindow,
  };
}
