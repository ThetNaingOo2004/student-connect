import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { notificationService } from '../../services/notificationService';
import LanguageSelector from '../common/LanguageSelector';

export default function AppLayout() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const fetchUnread = () => {
      notificationService
        .getUnreadCount()
        .then(({ data }) => setUnreadCount(data.unread_count || 0))
        .catch(() => {});
    };

    fetchUnread();
    window.addEventListener('sc:notifications-updated', fetchUnread);
    return () => window.removeEventListener('sc:notifications-updated', fetchUnread);
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  const displayName = user?.profile?.full_name || user?.email || 'KBU Student';
  const initials = displayName.slice(0, 2).toUpperCase();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-title">Student Connect</div>
          <div className="brand-sub">Kasem Bundit University</div>
        </div>

        <nav className="nav-list">
          <NavLink to="/" end className="nav-link">{t('nav.dashboard')}</NavLink>
          <NavLink to="/projects" end className="nav-link">{t('nav.projects')}</NavLink>
          <NavLink to="/projects/new" className="nav-link">+ Create Project</NavLink>
          <NavLink to="/applications" className="nav-link">{t('nav.applications')}</NavLink>
          <NavLink to="/teams" className="nav-link">{t('nav.teams')}</NavLink>
          <NavLink to="/notifications" className="nav-link">
            Notifications
            {unreadCount > 0 && <span className="nav-pill-count">{unreadCount}</span>}
          </NavLink>
          <NavLink to="/profile" className="nav-link">{t('nav.profile')}</NavLink>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className="nav-link">{t('nav.admin')}</NavLink>
          )}
        </nav>

        <button
          type="button"
          className="sidebar-profile-btn"
          onClick={() => navigate('/profile')}
          title="Open My Profile"
        >
          <div className="avatar-circle">{initials}</div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: '0.86rem',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {displayName}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'rgba(245, 218, 191, 0.7)' }}>
              View Profile →
            </div>
          </div>
        </button>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="badge badge-match">KBU</span>
            <span style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--color-muted)' }}>
              University Project & Team Platform
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <LanguageSelector />

            <Link to="/notifications" className="btn btn-outline" style={{ padding: '7px 12px' }}>
              🔔 {unreadCount}
            </Link>

            <div style={{ position: 'relative' }}>
              <button
                type="button"
                className="avatar-circle"
                style={{ cursor: 'pointer' }}
                aria-label="Open profile menu"
                onClick={() => setMenuOpen((o) => !o)}
              >
                {initials}
              </button>

              {menuOpen && (
                <div className="dropdown-menu">
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/profile');
                    }}
                  >
                    My Profile
                  </button>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/profile/edit');
                    }}
                  >
                    Edit Profile
                  </button>
                  <button
                    type="button"
                    className="dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/teams');
                    }}
                  >
                    My Teams
                  </button>
                  <hr
                    style={{
                      border: 'none',
                      borderTop: '1px solid var(--color-border)',
                      margin: '4px 0',
                    }}
                  />
                  <button
                    type="button"
                    className="dropdown-item"
                    style={{ color: 'var(--color-danger)' }}
                    onClick={handleLogout}
                  >
                    {t('nav.logout')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
