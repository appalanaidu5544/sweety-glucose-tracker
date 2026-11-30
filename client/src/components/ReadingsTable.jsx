import { SLOT_LABELS, formatDate } from '../utils/helpers';

export default function ReadingsTable({ readings, onEdit, onDelete }) {
  if (readings.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-icon" aria-hidden="true">📋</div>
        <p>No readings yet. Add your first reading above.</p>
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Date</th>
            <th>Time slot</th>
            <th>Value</th>
            <th className="actions-col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {readings.map((r) => (
            <tr key={r.id}>
              <td>{formatDate(r.reading_date)}</td>
              <td>{SLOT_LABELS[r.time_slot]}</td>
              <td>{r.value} mg/dl</td>
              <td className="actions">
                <button type="button" className="btn btn-outline btn-sm" onClick={() => onEdit(r)}>Edit</button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => onDelete(r)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}