import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { readingsApi, getErrorMessage } from '../services/api';
import { SLOT_LABELS, formatDate, todayString } from '../utils/helpers';
import ReadingForm from '../components/ReadingForm';
import ReadingsTable from '../components/ReadingsTable';
import Modal from '../components/Modal';
import Alert from '../components/Alert';
import Loader from '../components/Loader';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export default function Readings() {
  const today = todayString();
  const [params] = useSearchParams();
  const requested = params.get('date');
  const initialDate = requested && DATE_REGEX.test(requested) && requested <= today ? requested : today;

  const [readings, setReadings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState(null);

  const loadReadings = useCallback(async () => {
    try {
      const res = await readingsApi.list();
      setReadings(res.data.data.readings);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadReadings(); }, [loadReadings]);

  // Success messages disappear after a few seconds
  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  // These throw on failure so ReadingForm can display the backend's message
  const handleAdd = async (values) => {
    await readingsApi.create(values);
    setNotice('Reading added successfully.');
    loadReadings();
  };

  const handleUpdate = async (values) => {
    await readingsApi.update(editing.id, values);
    setEditing(null);
    setNotice('Reading updated successfully.');
    loadReadings();
  };

  const handleDelete = async (reading) => {
    const label = `${SLOT_LABELS[reading.time_slot]} reading from ${formatDate(reading.reading_date)}`;
    if (!window.confirm(`Delete the ${label}?`)) return;

    try {
      await readingsApi.remove(reading.id);
      setNotice('Reading deleted successfully.');
      loadReadings();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Readings</h1>
          <p className="muted">Record up to four readings per day.</p>
        </div>
      </div>

      <div className="stack">
        <Alert type="success" onClose={() => setNotice('')}>{notice}</Alert>
        <Alert type="error" onClose={() => setError('')}>{error}</Alert>

        <section className="card">
          <div className="card-header"><h2>Add a reading</h2></div>
          <ReadingForm
            initialValues={{ reading_date: initialDate, time_slot: 'morning', value: '' }}
            submitLabel="Add reading"
            onSubmit={handleAdd}
            resetOnSuccess
          />
        </section>

        <section className="card">
          <div className="card-header"><h2>Your readings</h2></div>
          {loading ? (
            <Loader />
          ) : (
            <ReadingsTable readings={readings} onEdit={setEditing} onDelete={handleDelete} />
          )}
        </section>
      </div>

      {editing && (
        <Modal title="Edit reading" onClose={() => setEditing(null)}>
          <ReadingForm
            initialValues={{
              reading_date: editing.reading_date,
              time_slot: editing.time_slot,
              value: String(editing.value),
            }}
            submitLabel="Save changes"
            onSubmit={handleUpdate}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </>
  );
}