import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage, getFieldErrors } from '../services/api';
import Alert from '../components/Alert';
import FormField from '../components/FormField';

export default function Login() {
  const { login } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState({ email: location.state?.email || '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const justRegistered = Boolean(location.state?.registered);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});
    setFormError('');

    try {
      // On success the router's PublicOnlyRoute redirects automatically
      await login(form.email, form.password);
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
        <h1>Welcome back</h1>
        <p className="muted">Log in to see your glucose readings.</p>

        {justRegistered && <Alert type="success">Registration successful. Please log in.</Alert>}

        <form onSubmit={handleSubmit} noValidate>
          <Alert type="error">{formError}</Alert>

          <FormField label="Email" htmlFor="email" error={errors.email}>
            <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} />
          </FormField>

          <FormField label="Password" htmlFor="password" error={errors.password}>
            <input id="password" name="password" type="password" autoComplete="current-password" value={form.password} onChange={handleChange} />
          </FormField>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Logging in…' : 'Login'}
          </button>
        </form>

        <p className="auth-switch">New to Sweety? <Link to="/register">Create an account</Link></p>
      </div>
    </div>
  );
}