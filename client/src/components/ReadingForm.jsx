import { useId, useState } from 'react';
import { getErrorMessage, getFieldErrors } from '../services/api';
import { TIME_SLOTS, todayString } from '../utils/helpers';
import FormField from './FormField';
import Alert from './Alert';

// onSubmit(values) must return a promise that rejects on failure.
// The form shows the backend's validation messages itself.
export default function ReadingForm({
  initialValues,
  submitLabel,
  onSubmit,
  onCancel,
  resetOnSuccess = false,
}) {
  const uid = useId();
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFieldErrors({});
    setFormError('');

    try {
      await onSubmit({
        reading_date: values.reading_date,
        time_slot: values.time_slot,
        value: values.value.trim(),
      });
      if (resetOnSuccess) setValues((v) => ({ ...v, value: '' }));
    } catch (err) {
      const fields = getFieldErrors(err);
      setFieldErrors(fields);
      // Rule failures (duplicate slot, 4 per day) have no field, so show them at the top
      if (Object.keys(fields).length === 0) setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Alert type="error">{formError}</Alert>

      <div className="form-grid">
        <FormField label="Date" htmlFor={`${uid}-date`} error={fieldErrors.reading_date}>
          <input
            id={`${uid}-date`}
            name="reading_date"
            type="date"
            max={todayString()}
            value={values.reading_date}
            onChange={handleChange}
          />
        </FormField>

        <FormField label="Time slot" htmlFor={`${uid}-slot`} error={fieldErrors.time_slot}>
          <select id={`${uid}-slot`} name="time_slot" value={values.time_slot} onChange={handleChange}>
            {TIME_SLOTS.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </FormField>

        <FormField label="Glucose (mg/dl)" htmlFor={`${uid}-value`} error={fieldErrors.value}>
          <input
            id={`${uid}-value`}
            name="value"
            type="number"
            inputMode="numeric"
            step="1"
            placeholder="e.g. 110"
            value={values.value}
            onChange={handleChange}
          />
        </FormField>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving…' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-outline" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}