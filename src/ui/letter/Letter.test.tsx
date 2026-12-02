// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { seedDb } from '@/core/seed';
import type { AbsenceRequest } from '@/core/types';
import { Letter } from './Letter';

afterEach(cleanup);

const db = seedDb();
const settings = db.settings.letter;
const SIG = 'data:image/png;base64,iVBORw0KGgo=';

function approved(method: AbsenceRequest['signatureMethod']): AbsenceRequest {
  const base = Object.values(db.requests).find((r) => r.status === 'approved') as AbsenceRequest;
  return {
    ...base,
    signatureMethod: method,
    internSignature: SIG,
    review: { ...(base.review as NonNullable<AbsenceRequest['review']>), hrSignature: SIG },
  };
}

describe('the signatures on an approved letter', () => {
  it("carries the filer's and HR's drawn signatures when signed digitally", () => {
    const { container } = render(<Letter request={approved('digital')} settings={settings} clean />);
    expect(container.querySelectorAll('.a4-sig img').length).toBeGreaterThanOrEqual(2);
  });

  it.each(['wet-paper', 'wet-upload'] as const)('leaves every signature space empty when hand-signed (%s)', (method) => {
    const { container } = render(<Letter request={approved(method)} settings={settings} clean />);
    expect(container.querySelectorAll('.a4-sig img')).toHaveLength(0);
    expect(container.querySelectorAll('.a4-sig').length).toBeGreaterThan(1);
  });
});
