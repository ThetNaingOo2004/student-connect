import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authService } from '../../services/authService';
import LanguageSelector from '../../components/common/LanguageSelector';
import CampusOrbitScene from '../../components/3d/CampusOrbitScene';

export default function RegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    confirm_password: '',
    agree: false,
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.');
      return;
    }

    if (!form.agree) {
      setError('Please confirm that you are an eligible KBU community member.');
      return;
    }

    setSubmitting(true);
    try {
      const { data } = await authService.register({
        full_name: form.full_name,
        email: form.email,
        password: form.password,
      });
      if (data.is_verified) {
        navigate('/login');
      } else {
        navigate('/verify-email', {
          state: {
            email: form.email,
            devToken: data.dev_verification_token || '',
          },
        });
      }
    } catch (err) {
      const data = err.response?.data;
      const msg =
        data?.email?.[0] ||
        data?.password?.[0] ||
        data?.full_name?.[0] ||
        data?.detail ||
        'Registration failed. Please check your details.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split">
      <section className="auth-hero" style={{ position: 'relative', overflow: 'hidden' }}>
        <CampusOrbitScene />

        <div style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ fontSize: '0.74rem', letterSpacing: '0.18em', textTransform: 'uppercase', opacity: 0.85 }}>
            Kasem Bundit University
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '2.1rem', marginTop: 4 }}>
            Student Connect
          </div>
        </div>

        <div style={{ maxWidth: 460, position: 'relative', zIndex: 2 }}>
          <span
            className="badge"
            style={{ background: 'var(--color-forest)', color: 'var(--color-cream)', marginBottom: 20 }}
          >
            KBU Community Only
          </span>
          <h1>Start a project. Join a team.</h1>
          <p style={{ marginTop: 18, color: 'rgba(245, 218, 191, 0.92)', fontSize: '1rem', textShadow: '0 2px 8px rgba(23, 23, 22, 0.4)' }}>
            Create your student profile, showcase your skills and experience levels, and collaborate with teammates across faculties.
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', opacity: 0.8, position: 'relative', zIndex: 2 }}>
          <span>Romklao Campus • Bangkok</span>
          <span>English • ไทย • 简体中文</span>
        </div>
      </section>

      <section className="auth-pane">
        <div style={{ width: '100%', maxWidth: 440, display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <LanguageSelector />
        </div>

        <div className="auth-card">
          <div className="eyebrow" style={{ marginBottom: 6 }}>New Account</div>
          <h2 style={{ marginBottom: 6 }}>{t('auth.register_title')}</h2>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem', marginBottom: 20 }}>
            Register with your eligible KBU university email address.
          </p>

          {error && <div className="alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">{t('auth.full_name')}</label>
              <input
                type="text"
                className="input"
                placeholder="e.g., Somchai Prasert"
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">{t('auth.email')}</label>
              <input
                type="email"
                className="input"
                placeholder="student@kbu.ac.th"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">{t('auth.password')}</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  style={{ paddingRight: 64 }}
                  minLength={8}
                  placeholder="Minimum 8 characters"
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    color: 'var(--color-forest)',
                    cursor: 'pointer',
                  }}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                className="input"
                minLength={8}
                required
                value={form.confirm_password}
                onChange={(e) => setForm({ ...form, confirm_password: e.target.value })}
              />
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 10,
                fontSize: '0.84rem',
                color: 'var(--color-muted)',
                marginBottom: 18,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={form.agree}
                onChange={(e) => setForm({ ...form, agree: e.target.checked })}
                style={{ marginTop: 3 }}
              />
              <span>I confirm I am a Kasem Bundit University student and agree to the platform community guidelines.</span>
            </label>

            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px' }}
              disabled={submitting}
            >
              {submitting ? 'Creating account...' : t('auth.register_btn')}
            </button>
          </form>

          <div style={{ marginTop: 20, fontSize: '0.88rem', textAlign: 'center' }}>
            <span style={{ color: 'var(--color-muted)' }}>Already registered? </span>
            <Link to="/login" style={{ color: 'var(--color-burgundy)', fontWeight: 700 }}>
              {t('auth.have_account')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
