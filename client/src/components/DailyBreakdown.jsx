import { SLOT_LABELS } from '../utils/helpers';

export default function DailyBreakdown({ readings }) {
  if (!readings || readings.length === 0) return null;

  return (
    <>
      <h3>Individual readings</h3>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr><th>Time slot</th><th>Value</th></tr>
          </thead>
          <tbody>
            {readings.map((r) => (
              <tr key={r.id}>
                <td>{SLOT_LABELS[r.time_slot]}</td>
                <td>{r.value} mg/dl</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}