import { useMemo, useState } from 'react';
import { todayYmd } from '@/core/dates';
import { monthSummary, summaryCsv, type SummaryRow } from '@/core/summary';
import { Button, Card, EmptyState } from '../components';
import { PageHeader } from '../App';
import { useApp } from '../state/AppState';
import { OlderLettersNote } from '../shared';

const days = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/** Approved absences in one month, by department and by person, for HR's records. */
export function SummaryScreen() {
  const app = useApp();
  const [month, setMonth] = useState(() => todayYmd().slice(0, 7));
  const summary = useMemo(() => monthSummary(Object.values(app.db.requests), month), [app.db.requests, month]);
  const label = new Date(`${month}-01T12:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  const exportCsv = async () => {
    try {
      const where = await app.platform.saveTextFile(`absence-summary-${month}.csv`, summaryCsv(summary));
      const open = app.platform.openExportFolder;
      app.notify(
        <span>
          Saved the {label} summary to {where}.{' '}
          {open ? (
            <Button size="small" variant="link" onClick={() => void open()}>
              Open folder
            </Button>
          ) : null}
        </span>,
      );
    } catch (err) {
      app.notify(err instanceof Error ? err.message : String(err), 'danger');
    }
  };

  return (
    <div className="page page--wide">
      <PageHeader
        title="Summary"
        subtitle="Approved absences in a month, by department and by person. Half days count as 0.5."
        actions={
          <div className="row">
            <label className="field__label" htmlFor="summary-month">
              Month
            </label>
            <input id="summary-month" type="month" className="field__input" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
            <Button variant="ghost" disabled={summary.letters === 0} onClick={() => void exportCsv()}>
              Export CSV
            </Button>
          </div>
        }
      />

      <div className="stat-grid">
        <Card>
          <div className="stat">
            <span className="stat__value tabular">{summary.letters}</span>
            <span className="stat__label">Approved letters</span>
          </div>
        </Card>
        <Card>
          <div className="stat">
            <span className="stat__value tabular">{days(summary.days)}</span>
            <span className="stat__label">Days away, everyone</span>
          </div>
        </Card>
        <Card>
          <div className="stat">
            <span className="stat__value tabular">{summary.people.length}</span>
            <span className="stat__label">People</span>
          </div>
        </Card>
      </div>

      {summary.letters === 0 ? (
        <Card>
          <EmptyState title={`No approved absences in ${label}`} headingLevel={3}>
            Pick another month above.
          </EmptyState>
          <OlderLettersNote before={`${month}-01`} />
        </Card>
      ) : (
        <div className="grid-2">
          <SummaryTable title="By department" first="Department" rows={summary.departments} />
          <SummaryTable title="By person" first="Person" rows={summary.people} withDetail />
        </div>
      )}
      {summary.letters > 0 ? <OlderLettersNote before={`${month}-01`} /> : null}
    </div>
  );
}

function SummaryTable({ title, first, rows, withDetail = false }: { title: string; first: string; rows: readonly SummaryRow[]; withDetail?: boolean }) {
  return (
    <Card title={title}>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>{first}</th>
              <th className="tabular">Letters</th>
              <th className="tabular">Days</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <td>
                  <div className="cell-main">{r.label}</div>
                  {withDetail && r.detail ? <div className="cell-sub">{r.detail}</div> : null}
                </td>
                <td className="tabular">{r.letters}</td>
                <td className="tabular">{days(r.days)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
