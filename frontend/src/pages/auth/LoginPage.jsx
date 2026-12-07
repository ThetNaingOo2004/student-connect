import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import LanguageSelector from '../../components/common/LanguageSelector';
import CampusOrbitScene from '../../components/3d/CampusOrbitScene';

export default function LoginPage() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid university email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split">
      <section className="auth-hero" style={{ position: 'relative', overflow: 'hidden' }}>
        {/* 3D WebGL Scene */}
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
            KBU 3D Collaborative Campus
          </span>
          <h1>Find your people. Build something meaningful.</h1>
          <p style={{ marginTop: 18, color: 'rgba(245, 218, 191, 0.92)', fontSize: '1rem', textShadow: '0 2px 8px rgba(23, 23, 22, 0.4)' }}>
            Discover student-led campus projects, form balanced teams with complementary skills, and collaborate in dedicated private workspaces.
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

        <div className="auth-card" style={{ backdropFilter: 'blur(8px)' }}>
          <div className="eyebrow" style={{ marginBottom: 6 }}>Member Sign In</div>
          <h2 style={{ marginBottom: 6 }}>{t('auth.login_title')}</h2>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem', marginBottom: 22 }}>
            Access your KBU projects, applications, and team workspaces.
          </p>

          {error && <div className="alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">{t('auth.email')}</label>
              <input
                type="email"
                className="input"
                placeholder="student@kbu.ac.th"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label">{t('auth.password')}</label>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  className="input"
                  style={{ paddingRight: 64 }}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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

            <button
              className="btn btn-primary"
              style={{ width: '100%', padding: '12px', marginTop: 6 }}
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : t('auth.login_btn')}
            </button>
          </form>

          <div style={{ marginTop: 20, fontSize: '0.88rem', display: 'flex', justifyContent: 'space-between' }}>
            <Link to="/register" style={{ color: 'var(--color-burgundy)', fontWeight: 700 }}>
              {t('auth.no_account')}
            </Link>
            <Link to="/forgot-password" style={{ color: 'var(--color-forest)', fontWeight: 600 }}>
              {t('auth.forgot_link')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
