import { describe, expect, it } from 'vitest';
import { seedDb } from './seed';
import { monthSummary, summaryCsv } from './summary';
import type { AbsenceRequest } from './types';

const base = Object.values(seedDb().requests)[0]!;

function letter(patch: Partial<AbsenceRequest>): AbsenceRequest {
  return { ...base, id: patch.id ?? 'x', status: 'approved', isGroup: false, groupMembers: [], ...patch } as AbsenceRequest;
}

describe('monthSummary', () => {
  it('counts approved days in the month by person and department', () => {
    const requests = [
      letter({ id: 'a', type: 'full', date: '2026-12-03', snapshot: { ...base.snapshot, name: 'Ana Reyes', department: 'IT' } }),
      letter({ id: 'b', type: 'half', date: '2026-12-04', snapshot: { ...base.snapshot, name: 'Ana Reyes', department: 'IT' } }),
      // Mon 28 Dec to Fri 1 Jan: four weekdays in December.
      letter({ id: 'c', type: 'multi', date: null, startDate: '2026-12-28', endDate: '2027-01-01', snapshot: { ...base.snapshot, name: 'Ben Cruz', department: 'Operations' } }),
      letter({ id: 'd', type: 'full', date: '2026-12-07', status: 'submitted', snapshot: { ...base.snapshot, name: 'Waiting Person', department: 'IT' } }),
      letter({ id: 'e', type: 'full', date: '2026-11-30', snapshot: { ...base.snapshot, name: 'Last Month', department: 'IT' } }),
    ];
    const s = monthSummary(requests, '2026-12');
    expect(s.letters).toBe(3);
    expect(s.days).toBe(5.5);
    expect(s.people.map((p) => [p.label, p.letters, p.days])).toEqual([
      ['Ben Cruz', 1, 4],
      ['Ana Reyes', 2, 1.5],
    ]);
    expect(s.departments.map((d) => [d.label, d.letters, d.days])).toEqual([
      ['Operations', 1, 4],
      ['IT', 2, 1.5],
    ]);
    expect(summaryCsv(s).split('\r\n')[1]).toBe('"2026-12","Person","Ben Cruz","Operations","1","4"');
  });

  it('counts everyone on a group letter, under their own department', () => {
    const group = letter({
      id: 'g',
      type: 'full',
      date: '2026-12-10',
      isGroup: true,
      snapshot: { ...base.snapshot, name: 'Lead', department: 'IT' },
      groupMembers: [{ uid: null, name: 'Mate', internId: '', position: '', department: 'HR', memberType: 'intern', signature: '' }],
    });
    const s = monthSummary([group], '2026-12');
    expect(s.days).toBe(2);
    expect(s.departments.map((d) => d.label).sort()).toEqual(['HR', 'IT']);
  });
});
