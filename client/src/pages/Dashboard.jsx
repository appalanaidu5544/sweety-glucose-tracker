import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import useReport from '../hooks/useReport';
import ReportPanel from '../components/ReportPanel';
import DailyBreakdown from '../components/DailyBreakdown';
import { formatDate, todayString } from '../utils/helpers';

export default function Dashboard() {
  const { user } = useAuth();
  const today = todayString();
  const [date, setDate] = useState(today);
  const daily = useReport('daily', date);

  const firstName = user.name.split(' ')[0];
  const title = date === today ? "Today's glucose statistics" : `Statistics for ${formatDate(date)}`;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Welcome back, {firstName}</h1>
          <p className="muted">Selected date: {formatDate(date)}</p>
        </div>
        <div className="header-actions">
          <label className="inline-field">
            Date
            <input
              type="date"
              value={date}
              max={today}
              onChange={(e) => setDate(e.target.value || today)}
            />
          </label>
          <Link className="btn btn-primary" to={`/readings?date=${date}`}>+ Add reading</Link>
        </div>
      </div>

      <ReportPanel
        title={title}
        state={daily}
        renderExtra={(report) => (report ? <DailyBreakdown readings={report.readings} /> : null)}
      />
    </>
  );
}