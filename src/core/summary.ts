import { cell } from './csv';
import { weekdaysBetween } from './dates';
import { personKey, requestMembers } from './requests';
import type { AbsenceRequest } from './types';

/** One person's or one department's approved absences in a month. */
export interface SummaryRow {
  readonly key: string;
  readonly label: string;
  /** For a person: their department. */
  readonly detail: string;
  /** Letters that cover a day of the month. */
  readonly letters: number;
  /** Days away that month: a half day counts 0.5, several days count each weekday in the month. */
  readonly days: number;
}

export interface MonthSummary {
  readonly month: string;
  readonly letters: number;
  readonly days: number;
  readonly people: readonly SummaryRow[];
  readonly departments: readonly SummaryRow[];
}

/** The weekdays of a letter that fall in `month` (yyyy-mm), each with how much of the day it takes. */
function daysIn(r: AbsenceRequest, month: string): number {
  const dates = r.type === 'multi' ? weekdaysBetween(r.startDate, r.endDate) : r.date ? [r.date] : [];
  const inMonth = dates.filter((d) => d.startsWith(`${month}-`)).length;
  return r.type === 'half' ? inMonth * 0.5 : inMonth;
}

/**
 * Approved absences in a month (yyyy-mm), by person and by department. Each
 * person on a group letter counts, under their own department (or the filer's
 * when they left it blank). Most days away first.
 */
export function monthSummary(requests: readonly AbsenceRequest[], month: string): MonthSummary {
  const people = new Map<string, { label: string; detail: string; letters: number; days: number }>();
  const departments = new Map<string, { letters: Set<string>; days: number }>();
  let letters = 0;
  let total = 0;
  for (const r of requests) {
    if (r.status !== 'approved') continue;
    const days = daysIn(r, month);
    if (days === 0) continue;
    letters += 1;
    for (const m of requestMembers(r)) {
      const department = (m.department || r.snapshot.department).trim() || '(No department)';
      const key = personKey(m);
      const p = people.get(key) ?? { label: m.name.trim(), detail: department, letters: 0, days: 0 };
      p.letters += 1;
      p.days += days;
      people.set(key, p);
      const d = departments.get(department) ?? { letters: new Set<string>(), days: 0 };
      d.letters.add(r.id);
      d.days += days;
      departments.set(department, d);
      total += days;
    }
  }
  const order = (a: SummaryRow, b: SummaryRow) => b.days - a.days || a.label.localeCompare(b.label);
  return {
    month,
    letters,
    days: total,
    people: [...people].map(([key, p]) => ({ key, ...p })).sort(order),
    departments: [...departments].map(([label, d]) => ({ key: label, label, detail: '', letters: d.letters.size, days: d.days })).sort(order),
  };
}

/** The summary as CSV: one row per person, then one per department. */
export function summaryCsv(s: MonthSummary): string {
  const rows = [
    ['Month', 'Group', 'Name', 'Department', 'Letters', 'DaysAway'],
    ...s.people.map((p) => [s.month, 'Person', p.label, p.detail, p.letters, p.days]),
    ...s.departments.map((d) => [s.month, 'Department', '', d.label, d.letters, d.days]),
  ];
  return rows.map((r) => r.map(cell).join(',')).join('\r\n');
}
