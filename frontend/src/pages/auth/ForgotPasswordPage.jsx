import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import LanguageSelector from '../../components/common/LanguageSelector';

export default function ForgotPasswordPage() {
  const { t } = useTranslation();
  return (
    <div className="auth-wrapper">
      <div style={{ marginBottom: 16 }}>
        <LanguageSelector />
      </div>
      <div className="card auth-card">
        <h3 style={{ marginBottom: 12 }}>{t('auth.forgot_title')}</h3>
        <p style={{ color: 'var(--color-muted)', marginBottom: 16, fontSize: '0.92rem' }}>
          Password reset email delivery will connect to your university SMTP configuration.
        </p>
        <Link to="/login" className="btn btn-primary" style={{ width: '100%' }}>
          Back to Login
        </Link>
      </div>
    </div>
  );
}
