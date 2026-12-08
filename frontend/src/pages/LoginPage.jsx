import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api';

export default function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (token) {
      navigate(role === 'agent' ? '/agent' : '/my-parcels', { replace: true });
    }
  }, [token, role, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    if (mode === 'register' && !name.trim()) {
      setError('Please enter your full name.');
      return;
    }

    setLoading(true);
    try {
      if (mode === 'login') {
        const data = await apiRequest('/api/v1/auth/login', {
          method: 'POST',
          body: { email: email.trim(), password },
        });
        login(data.customer, data.token);
        navigate(data.customer.role === 'agent' ? '/agent' : '/my-parcels', { replace: true });
      } else {
        await apiRequest('/api/v1/auth/register', {
          method: 'POST',
          body: {
            name: name.trim(),
            email: email.trim(),
            password,
            phone: phone.trim(),
          },
        });
        setSuccessMsg('Account created successfully. Please sign in with your credentials.');
        setMode('login');
        setPassword('');
      }
    } catch (err) {
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <section className="auth-hero" aria-label="SwiftParcel Overview">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
              <path d="m3.3 7 8.7 5 8.7-5" />
              <path d="M12 22V12" />
            </svg>
          </span>
          <span>SwiftParcel</span>
        </div>

        <div>
          <svg
            width="92"
            height="92"
            viewBox="0 0 96 96"
            fill="none"
            aria-hidden="true"
            style={{ marginBottom: '12px' }}
          >
            <rect x="8" y="16" width="80" height="64" rx="14" fill="#10232D" stroke="#00E5CC" strokeWidth="2" />
            <path d="M26 38h28l10 12v14H26V38Z" stroke="#35D9E8" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="35" cy="66" r="4" fill="#F2FAFC" />
            <circle cx="57" cy="66" r="4" fill="#F2FAFC" />
            <path d="M20 30h24" stroke="#00E5CC" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
          <h1 className="auth-hero-title">Reliable Courier Booking &amp; Real-Time Tracking</h1>
          <p className="auth-hero-text">
            Book standard or express shipments from operational hubs, calculate transparent rupee
            tariffs instantly, and track every delivery stage.
          </p>
        </div>

        <p style={{ fontSize: '0.84rem', color: 'rgba(255,255,255,0.6)', margin: 0 }}>
          SwiftParcel Logistics Portal
        </p>
      </section>

      <main className="auth-panel">
        <div className="auth-card">
          <div style={{ marginBottom: '20px' }}>
            <h2 style={{ margin: 0, fontSize: '1.4rem', color: 'var(--navy-deep)' }}>
              {mode === 'login' ? 'Sign in to SwiftParcel' : 'Create Customer Account'}
            </h2>
            <p className="page-subtitle" style={{ marginTop: '4px' }}>
              {mode === 'login'
                ? 'Enter your registered email and password'
                : 'Register to book and manage your courier shipments'}
            </p>
          </div>

          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={`auth-tab ${mode === 'login' ? 'active' : ''}`}
              onClick={() => {
                setMode('login');
                setError('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={`auth-tab ${mode === 'register' ? 'active' : ''}`}
              onClick={() => {
                setMode('register');
                setError('');
                setSuccessMsg('');
              }}
            >
              Register
            </button>
          </div>

          {error && <div className="alert alert-error">{error}</div>}
          {successMsg && <div className="alert alert-success">{successMsg}</div>}

          <form onSubmit={handleSubmit} className="form-grid" noValidate>
            {mode === 'register' && (
              <>
                <div className="form-group">
                  <label htmlFor="name" className="form-label">
                    Full Name
                  </label>
                  <input
                    id="name"
                    type="text"
                    className="form-control"
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="phone" className="form-label">
                    Phone Number
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    className="form-control"
                    placeholder="10-digit mobile number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className="form-group">
              <label htmlFor="email" className="form-label">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                className="form-control"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="password" className="form-label">
                Password
              </label>
              <div className="input-with-action">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="input-action-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
