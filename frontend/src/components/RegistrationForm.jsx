import { useState } from 'react';

// ---------------------------------------------------------------------------
// Static data — defined outside the component so they're never recreated.
// ---------------------------------------------------------------------------

const COUNTRIES = [
  'Argentina','Australia','Austria','Belgium','Bolivia','Brazil','Canada','Chile',
  'China','Colombia','Croatia','Czech Republic','Denmark','Ecuador','Egypt',
  'Finland','France','Germany','Greece','Hungary','India','Indonesia','Ireland',
  'Israel','Italy','Japan','Jordan','Kenya','Malaysia','Mexico','Morocco',
  'Netherlands','New Zealand','Nigeria','Norway','Pakistan','Panama','Peru',
  'Philippines','Poland','Portugal','Romania','Russia','Saudi Arabia',
  'South Africa','South Korea','Spain','Sweden','Switzerland','Taiwan',
  'Thailand','Turkey','Ukraine','United Arab Emirates','United Kingdom',
  'United States','Uruguay','Venezuela','Vietnam','Other',
];

const SOURCES = [
  'Social Media','Search Engine','Friend / Referral',
  'Advertisement','Blog / Article','Conference / Event','Other',
];

// Empty form shape — also used when resetting after a successful submission.
const INIT = { first_name: '', last_name: '', email: '', phone: '', country: '', source: '' };

// ---------------------------------------------------------------------------
// Client-side validation
// Runs before the API call to give instant feedback without a network round-trip.
// Returns an object keyed by field name; empty object means no errors.
// ---------------------------------------------------------------------------
function validate({ first_name, last_name, email, phone }) {
  const errors = {};
  if (!first_name.trim()) errors.first_name = 'First name is required';
  if (!last_name.trim())  errors.last_name  = 'Last name is required';
  if (!email.trim())      errors.email      = 'Email is required';
  // Same regex as the backend — local part must not begin with a dot.
  else if (!/^[^\s@.][^\s@]*@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email';
  if (phone && !/^[+\d\s\-(). ]{6,20}$/.test(phone))  errors.phone = 'Enter a valid phone number';
  return errors;
}

// ---------------------------------------------------------------------------
// Reusable sub-components — defined outside RegistrationForm so React never
// unmounts/remounts them on re-render (defining components inside another
// component causes this bug).
// ---------------------------------------------------------------------------

/** A labelled text/email/tel input with an icon and inline error message. */
function Field({ name, label, icon, placeholder, required, type = 'text',
                 value, onChange, error, autoComplete }) {
  return (
    <div className="field">
      <label htmlFor={name}>
        {label}{required && <span className="req">*</span>}
      </label>
      <div className="input-wrap">
        <span className="f-icon">{icon}</span>
        <input
          id={name}
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className={`f-input${error ? ' err' : ''}`}
          autoComplete={autoComplete ?? name} // hint the browser's autofill
        />
      </div>
      {error && <p className="f-err">⚠ {error}</p>}
    </div>
  );
}

/** A labelled <select> with an icon — same visual style as Field. */
function SelectField({ name, label, icon, options, defaultLabel, value, onChange }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <div className="input-wrap sel-wrap">
        <span className="f-icon">{icon}</span>
        <select id={name} name={name} value={value} onChange={onChange} className="f-select">
          <option value="">{defaultLabel}</option>
          {options.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <span className="sel-arrow">▾</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

/**
 * RegistrationForm
 * Renders a 6-field sign-up form, validates locally, POSTs to /api/registrations,
 * then shows a success screen. Calls `onSuccess` so the parent can refresh
 * the dashboard.
 */
export default function RegistrationForm({ onSuccess }) {
  const [form,        setForm]        = useState(INIT);
  const [errors,      setErrors]      = useState({});
  const [loading,     setLoading]     = useState(false);
  const [success,     setSuccess]     = useState(false);
  const [serverError, setServerError] = useState('');

  /** Keeps form state in sync and clears the error for the field being edited. */
  const handleChange = ({ target: { name, value } }) => {
    setForm(prev => ({ ...prev, [name]: value }));
    setErrors(prev => ({ ...prev, [name]: '' })); // clear stale error on edit
    setServerError('');
  };

  /** Validates, calls the API, and transitions to the success screen. */
  const handleSubmit = async (e) => {
    e.preventDefault(); // prevent the browser's default full-page form submit

    const errs = validate(form);
    if (Object.keys(errs).length) {
      setErrors(errs); // surface all validation errors at once
      return;
    }

    setLoading(true);
    try {
      const res  = await fetch('/api/registrations', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(form),
      });
      const data = await res.json();

      // fetch() doesn't throw on 4xx/5xx — we have to check res.ok ourselves.
      if (!res.ok) throw new Error(data.error);

      setSuccess(true);
      onSuccess?.(); // notify parent (increments refreshKey → remounts dashboard)
    } catch (err) {
      setServerError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false); // always re-enable the button, regardless of outcome
    }
  };

  /** Resets all state so the user can submit a second registration. */
  const handleReset = () => {
    setForm(INIT);
    setErrors({});
    setServerError('');
    setSuccess(false);
  };

  // ---------------------------------------------------------------------------
  // Success screen
  // ---------------------------------------------------------------------------
  if (success) {
    return (
      <div className="glass-card form-wrap">
        <div className="success-wrap">
          {/* Pulsing rings + checkmark — pure CSS animation */}
          <div className="success-icon">
            <div className="s-ring" />
            <div className="s-ring" />
            <div className="s-check">✓</div>
          </div>
          <h2 className="success-title">You're in! 🎉</h2>
          <p className="success-sub">
            Welcome aboard, <strong>{form.first_name}</strong>!<br />
            Your registration was saved successfully.
          </p>
          <button className="again-btn" onClick={handleReset}>
            ← Register another
          </button>
        </div>
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Registration form
  // ---------------------------------------------------------------------------
  return (
    <div className="glass-card form-wrap">
      <div className="form-top">
        <h2 className="form-title">Create your account</h2>
        <p className="form-subtitle">Join thousands of users already on the platform.</p>
      </div>

      {/* noValidate disables the browser's built-in popups so our custom
          validation messages are shown instead. */}
      <form className="reg-form" onSubmit={handleSubmit} noValidate>
        <div className="form-grid">
          <Field name="first_name" label="First Name" icon="👤" placeholder="John"
            required autoComplete="given-name"
            value={form.first_name} onChange={handleChange} error={errors.first_name} />

          <Field name="last_name" label="Last Name" icon="👤" placeholder="Doe"
            required autoComplete="family-name"
            value={form.last_name} onChange={handleChange} error={errors.last_name} />

          <Field name="email" label="Email Address" icon="✉️" placeholder="john@example.com"
            required type="email" autoComplete="email"
            value={form.email} onChange={handleChange} error={errors.email} />

          <Field name="phone" label="Phone" icon="📱" placeholder="+1 (555) 000-0000"
            type="tel" autoComplete="tel"
            value={form.phone} onChange={handleChange} error={errors.phone} />

          <SelectField name="country" label="Country" icon="🌍"
            options={COUNTRIES} defaultLabel="Select your country"
            value={form.country} onChange={handleChange} />

          <SelectField name="source" label="How did you find us?" icon="💡"
            options={SOURCES} defaultLabel="Select an option"
            value={form.source} onChange={handleChange} />
        </div>

        {/* Server-side error (e.g. duplicate email) shown below the fields */}
        {serverError && (
          <div className="server-err">
            <span>⚠️</span> {serverError}
          </div>
        )}

        <button type="submit" className="submit-btn" disabled={loading}>
          {loading
            ? <><span className="btn-spinner" />Registering...</>
            : 'Create Account →'}
        </button>
      </form>
    </div>
  );
}
