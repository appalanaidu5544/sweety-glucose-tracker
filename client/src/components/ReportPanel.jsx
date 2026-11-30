import Loader from './Loader';
import Alert from './Alert';
import StatsGrid from './StatsGrid';
import { formatRange } from '../utils/helpers';

// One card used for all three reports. `state` comes from the useReport hook.
export default function ReportPanel({ title, state, renderExtra }) {
  const { report, loading, error } = state;

  return (
    <section className="card">
      <div className="card-header">
        <h2>{title}</h2>
        {report && <span className="chip">{formatRange(report.start_date, report.end_date)}</span>}
      </div>

      {loading && <Loader />}
      {!loading && error && <Alert type="error">{error}</Alert>}
      {!loading && !error && (
        <>
          <StatsGrid report={report} />
          {renderExtra && renderExtra(report)}
        </>
      )}
    </section>
  );
}