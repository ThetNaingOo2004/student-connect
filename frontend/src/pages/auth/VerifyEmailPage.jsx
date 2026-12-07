import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { authService } from '../../services/authService';
import LanguageSelector from '../../components/common/LanguageSelector';

export default function VerifyEmailPage() {
  const { t } = useTranslation();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const initialToken = searchParams.get('token') || location.state?.devToken || '';
  const [token, setToken] = useState(initialToken);
  const [resendEmail, setResendEmail] = useState(location.state?.email || '');
  const [verified, setVerified] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submitToken = async (tok) => {
    if (!tok.trim()) return;
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const { data } = await authService.verifyEmail(tok.trim());
      setVerified(true);
      setMessage(data.message || 'Your KBU email has been verified.');
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid or expired verification token.');
    } finally {
      setSubmitting(false);
    }
  };

  useEffect(() => {
    const urlToken = searchParams.get('token');
    if (urlToken) {
      submitToken(urlToken);
    }
  }, [searchParams]);

  const handleVerify = (e) => {
    e.preventDefault();
    submitToken(token);
  };

  const handleResend = async () => {
    if (!resendEmail.trim()) {
      setError('Enter your registered KBU email to resend a verification token.');
      return;
    }
    setError('');
    setMessage('');
    try {
      const { data } = await authService.resendVerification(resendEmail.trim());
      setMessage(data.message);
      if (data.dev_verification_token) {
        setToken(data.dev_verification_token);
      }
    } catch {
      setError('Too many requests. Please wait a minute before trying again.');
    }
  };

  return (
    <div className="auth-split">
      <section className="auth-hero" style={{ background: 'var(--color-forest)', borderRightColor: 'var(--color-burgundy)' }}>
        <div>
          <div style={{ fontSize: '0.74rem', letterSpacing: '0.18em', textTransform: 'uppercase', opacity: 0.78 }}>
            Kasem Bundit University
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', marginTop: 4 }}>
            Student Connect
          </div>
        </div>

        <div style={{ maxWidth: 460 }}>
          <span
            className="badge"
            style={{ background: 'var(--color-burgundy)', color: 'var(--color-cream)', marginBottom: 20 }}
          >
            Signed Token Verification
          </span>
          <h1>Verify your KBU account securely.</h1>
          <p style={{ marginTop: 18, color: 'rgba(245, 218, 191, 0.85)', fontSize: '1rem' }}>
            Every new account is verified with a time-limited cryptographic token sent to your university email.
          </p>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', opacity: 0.75 }}>
          <span>Romklao Campus • Bangkok</span>
          <span>English • ไทย • 简体中文</span>
        </div>
      </section>

      <section className="auth-pane">
        <div style={{ width: '100%', maxWidth: 440, display: 'flex', justifyContent: 'flex-end', marginBottom: 14 }}>
          <LanguageSelector />
        </div>

        <div className="auth-card">
          <div className="eyebrow" style={{ marginBottom: 6 }}>
            {verified ? 'Verification Complete' : 'Verify Your Email'}
          </div>
          <h2 style={{ marginBottom: 8 }}>{t('auth.verify_title')}</h2>

          {verified ? (
            <div>
              <div className="alert-success" style={{ marginTop: 12 }}>
                <strong>✓ Verified!</strong> {message}
              </div>
              <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem', marginBottom: 22 }}>
                Your account is now active. Sign in to create a team or apply to open KBU projects.
              </p>
              <Link to="/login" className="btn btn-primary" style={{ width: '100%', padding: '12px' }}>
                Continue to Sign In →
              </Link>
            </div>
          ) : (
            <div>
              <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem', marginBottom: 16 }}>
                Paste the signed verification token from your KBU email below (valid for 24 hours).
              </p>

              {message && <div className="alert-success">{message}</div>}
              {error && <div className="alert-error">{error}</div>}

              <form onSubmit={handleVerify}>
                <div className="form-group">
                  <label className="form-label">Verification Token</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Paste signed verification token"
                    required
                    value={token}
                    onChange={(e) => setToken(e.target.value)}
                  />
                </div>

                <button
                  className="btn btn-secondary"
                  style={{ width: '100%', padding: '12px' }}
                  disabled={submitting}
                >
                  {submitting ? 'Verifying...' : 'Confirm Verification'}
                </button>
              </form>

              <hr style={{ border: 'none', borderTop: '1px solid var(--color-border)', margin: '20px 0' }} />

              <div className="form-group">
                <label className="form-label">Need a fresh token?</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="email"
                    className="input"
                    placeholder="student@kbu.ac.th"
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                  />
                  <button type="button" className="btn btn-outline" onClick={handleResend}>
                    Resend
                  </button>
                </div>
              </div>

              <div style={{ marginTop: 16, fontSize: '0.88rem', textAlign: 'center' }}>
                <Link to="/login" style={{ color: 'var(--color-burgundy)', fontWeight: 700 }}>
                  ← Back to Sign In
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
