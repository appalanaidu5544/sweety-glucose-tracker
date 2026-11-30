import { formatAverage } from '../utils/helpers';

function StatCard({ label, value, unit }) {
  return (
    <div className="stat-card">
      <span className="stat-label">{label}</span>
      <span className="stat-value">
        {value}
        {unit && <small>{unit}</small>}
      </span>
    </div>
  );
}

export default function StatsGrid({ report }) {
  if (!report || report.is_empty) {
    return (
      <div className="empty-state">
        <div className="empty-icon" aria-hidden="true">🩸</div>
        <p>No readings recorded for this period.</p>
      </div>
    );
  }

  return (
    <div className="stats-grid">
      <StatCard label="Readings" value={report.total_readings} />
      <StatCard label="Highest" value={report.highest} unit="mg/dl" />
      <StatCard label="Lowest" value={report.lowest} unit="mg/dl" />
      <StatCard label="Average" value={formatAverage(report.average)} unit="mg/dl" />
    </div>
  );
}