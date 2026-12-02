import { useState } from 'react';
import type { AbsenceRequest, LetterSettings } from '@/core/types';
import { Button } from '../components';
import { useApp } from '../state/AppState';
import { letterPdf, letterPdfName } from './pdf';

/**
 * Saves the letter straight to a PDF file, next to "Print / save PDF" (which
 * goes through the print dialog). In the desktop app it lands in
 * Downloads\APG Excuse Letters, like the CSV export; in a browser, in its downloads.
 */
export function DownloadPdfButton({ request, settings, disabled = false }: { request: AbsenceRequest; settings: LetterSettings; disabled?: boolean }) {
  const app = useApp();
  const [busy, setBusy] = useState(false);

  const download = async () => {
    setBusy(true);
    try {
      const bytes = await letterPdf(request, settings);
      const where = await app.platform.saveBinaryFile(letterPdfName(request), bytes, 'application/pdf');
      app.notify(`PDF saved to ${where}.`);
    } catch (err) {
      app.notify(`Couldn't make the PDF: ${err instanceof Error ? err.message : String(err)}`, 'warn');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button variant="ghost" busy={busy || disabled} onClick={() => void download()}>
      Download PDF
    </Button>
  );
}
