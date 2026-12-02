import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import type { AbsenceRequest, LetterSettings } from '@/core/types';
import { Letter, type LetterOptions } from './Letter';
import { letterPrintTitle } from './print';

/** A4 in the letter's own pixels (Letter.tsx), and in points for the PDF. */
const A4_PX = { width: 794, height: 1123 };
const A4_PT = { width: 595.28, height: 841.89 };
/** Drawn at twice the size, so the text stays sharp when printed or zoomed. */
const SCALE = 2;

/** "K7Q-4MZ - Paolo Reyes - 2026-12-03.pdf" */
export function letterPdfName(request: AbsenceRequest): string {
  return `${letterPrintTitle(request)}.pdf`;
}

/**
 * The clean official letter as a one-page A4 PDF, the same page Print shows.
 * It is drawn off screen, pictured, and put on the page as an image, so the
 * PDF looks exactly like the letter, letterhead included. The libraries are
 * loaded only when a PDF is asked for.
 */
export async function letterPdf(request: AbsenceRequest, settings: LetterSettings, options: LetterOptions = {}): Promise<Uint8Array> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);

  const host = document.createElement('div');
  // Laid out at full size, just out of sight: a hidden element would draw nothing.
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${A4_PX.width}px;height:${A4_PX.height}px;pointer-events:none;`;
  host.setAttribute('aria-hidden', 'true');
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    flushSync(() => {
      root.render(<Letter request={request} settings={settings} highlight={false} clean {...options} />);
    });
    await Promise.all(
      Array.from(host.querySelectorAll('img')).map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.addEventListener('load', () => resolve(), { once: true });
              img.addEventListener('error', () => resolve(), { once: true });
            }),
      ),
    );
    await document.fonts?.ready;

    const sheet = (host.querySelector('.a4-sheet') as HTMLElement | null) ?? host;
    const canvas = await html2canvas(sheet, { scale: SCALE, backgroundColor: '#ffffff', useCORS: true, logging: false, width: A4_PX.width, height: A4_PX.height });
    const pdf = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait', compress: true });
    pdf.setProperties({ title: letterPrintTitle(request), creator: 'APG Excuse Letters' });
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, A4_PT.width, A4_PT.height);
    return new Uint8Array(pdf.output('arraybuffer'));
  } finally {
    root.unmount();
    host.remove();
  }
}
