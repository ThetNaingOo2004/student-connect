import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationService } from '../../services/notificationService';

function timeAgo(dateString) {
  const diffSec = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return 'Yesterday';
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(dateString).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function getNotifMeta(n) {
  const t = (n.notification_type || '').toLowerCase();
  if (t === 'application_accepted') {
    return { kind: 'accepted', label: 'Accepted', icon: '✓', action: 'Open Workspace' };
  }
  if (t === 'application_submitted') {
    return { kind: 'submitted', label: 'New Applicant', icon: '✦', action: 'Review' };
  }
  if (t === 'application_rejected') {
    return { kind: 'rejected', label: 'Application', icon: '×', action: 'View Project' };
  }
  return { kind: 'team', label: 'Team Update', icon: '★', action: 'Open' };
}

function getTargetLink(n) {
  const type = (n.related_object_type || '').toLowerCase();
  if (n.notification_type === 'application_submitted') return '/applications?tab=review';
  if (type === 'team' && n.related_object_id) return `/teams/${n.related_object_id}`;
  if ((type === 'task' || type === 'announcement') && n.related_object_id) return `/teams/${n.related_object_id}`;
  if (type === 'project' && n.related_object_id) return `/projects/${n.related_object_id}`;
  if (type === 'application') return '/applications';
  return '/projects';
}

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const notifyBadgeSync = () => {
    window.dispatchEvent(new Event('sc:notifications-updated'));
  };

  const load = () => {
    notificationService
      .list()
      .then(({ data }) => setItems(data || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const handleMarkRead = async (e, id) => {
    e.stopPropagation();
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    await notificationService.markRead(id).catch(() => {});
    notifyBadgeSync();
  };

  const handleMarkAll = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    await notificationService.markAllRead().catch(() => {});
    notifyBadgeSync();
  };

  const handleOpen = async (n) => {
    const target = getTargetLink(n);
    if (!n.is_read) {
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
      await notificationService.markRead(n.id).catch(() => {});
      notifyBadgeSync();
    }
    navigate(target);
  };

  const unreadCount = items.filter((n) => !n.is_read).length;

  const filtered = useMemo(() => {
    return items.filter((n) => {
      if (filter === 'unread') return !n.is_read;
      if (filter === 'applications') return (n.notification_type || '').startsWith('application');
      if (filter === 'teams') return !(n.notification_type || '').startsWith('application');
      return true;
    });
  }, [items, filter]);

  const { todayItems, earlierItems } = useMemo(() => {
    const todayStr = new Date().toDateString();
    const today = [];
    const earlier = [];
    filtered.forEach((n) => {
      if (new Date(n.created_at).toDateString() === todayStr) today.push(n);
      else earlier.push(n);
    });
    return { todayItems: today, earlierItems: earlier };
  }, [filtered]);

  if (loading) return <div className="card notif-shell">Loading notifications...</div>;

  const renderGroup = (label, list) => {
    if (list.length === 0) return null;
    return (
      <div key={label}>
        <div className="notif-group-label">{label}</div>
        <div className="notif-list">
          {list.map((n) => {
            const meta = getNotifMeta(n);
            return (
              <div
                key={n.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpen(n)}
                onKeyDown={(e) => e.key === 'Enter' && handleOpen(n)}
                className={`notif-item ${n.is_read ? '' : 'unread'}`}
              >
                <div className={`notif-icon ${meta.kind}`}>{meta.icon}</div>

                <div className="notif-body">
                  <div className="notif-title-row">
                    {!n.is_read && <span className="notif-unread-dot" aria-label="Unread" />}
                    <span className="notif-title">{n.title}</span>
                  </div>
                  <p className="notif-msg">{n.message}</p>
                  <div className="notif-meta">
                    <span className="badge badge-neutral" style={{ padding: '2px 8px', fontSize: '0.7rem' }}>
                      {meta.label}
                    </span>
                    <span>•</span>
                    <span>{timeAgo(n.created_at)}</span>
                  </div>
                </div>

                <div className="notif-actions">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{ padding: '7px 14px', fontSize: '0.82rem' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpen(n);
                    }}
                  >
                    {meta.action} →
                  </button>
                  {!n.is_read && (
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: '7px 10px', fontSize: '0.8rem' }}
                      title="Mark as read"
                      onClick={(e) => handleMarkRead(e, n.id)}
                    >
                      ✓
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="notif-shell">
      <div className="notif-header">
        <div>
          <div className="eyebrow">Activity Center</div>
          <h1>Notifications</h1>
        </div>
        {unreadCount > 0 && (
          <button type="button" className="btn btn-outline" onClick={handleMarkAll}>
            Mark all as read ({unreadCount})
          </button>
        )}
      </div>

      <div className="notif-toolbar">
        <div className="tab-bar">
          {[
            ['all', `All (${items.length})`],
            ['unread', `Unread (${unreadCount})`],
            ['applications', 'Applications'],
            ['teams', 'Teams'],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`tab-pill ${filter === key ? 'active' : ''}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="notif-empty">
          <h3 style={{ marginBottom: 6 }}>You're all caught up</h3>
          <p style={{ color: 'var(--color-muted)', fontSize: '0.9rem' }}>
            {filter === 'unread'
              ? 'No unread notifications right now.'
              : 'Updates about your applications, teams, and tasks will appear here.'}
          </p>
        </div>
      ) : (
        <>
          {renderGroup('Today', todayItems)}
          {renderGroup('Earlier', earlierItems)}
        </>
      )}
    </div>
  );
}
