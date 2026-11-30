import { useState } from 'react';
import useReport from '../hooks/useReport';
import ReportPanel from '../components/ReportPanel';
import DailyBreakdown from '../components/DailyBreakdown';
import { todayString } from '../utils/helpers';

export default function Reports() {
  const today = todayString();
  const [date, setDate] = useState(today);

  const daily = useReport('daily', date);
  const monthToDate = useReport('monthToDate', date);
  const monthly = useReport('monthly', date);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Reports</h1>
          <p className="muted">Pick a date to see its daily, month-to-date and previous-month summaries.</p>
        </div>
        <label className="inline-field">
          Selected date
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value || today)}
          />
        </label>
      </div>

      <div className="stack">
        <ReportPanel
          title="Daily report"
          state={daily}
          renderExtra={(report) => (report ? <DailyBreakdown readings={report.readings} /> : null)}
        />
        <ReportPanel title="Month-to-date report" state={monthToDate} />
        <ReportPanel title="Previous month report" state={monthly} />
      </div>
    </>
  );
}