import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi, getErrorMessage, getFieldErrors } from '../services/api';
import Alert from '../components/Alert';
import FormField from '../components/FormField';

export default function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});
    setFormError('');

    try {
      await authApi.register(form);
      navigate('/login', { replace: true, state: { registered: true, email: form.email } });
    } catch (err) {
      const fields = getFieldErrors(err);
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <h1>Create your account</h1>
        <p className="muted">Track your blood glucose readings with Sweety.</p>

        <form onSubmit={handleSubmit} noValidate>
          <Alert type="error">{formError}</Alert>

          <FormField label="Name" htmlFor="name" error={errors.name}>
            <input id="name" name="name" type="text" autoComplete="name" value={form.name} onChange={handleChange} />
          </FormField>

          <FormField label="Email" htmlFor="email" error={errors.email}>
            <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} />
          </FormField>

          <FormField label="Password" htmlFor="password" error={errors.password} hint="At least 8 characters.">
            <input id="password" name="password" type="password" autoComplete="new-password" value={form.password} onChange={handleChange} />
          </FormField>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Creating account…' : 'Register'}
          </button>
        </form>

        <p className="auth-switch">Already have an account? <Link to="/login">Log in</Link></p>
      </div>
    </div>
  );
}