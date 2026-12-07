import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { applicationService } from '../../services/applicationService';
import ApplicationStatusBadge from '../../components/applications/ApplicationStatusBadge';

export default function MyApplicationsPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') === 'review' ? 'review' : 'mine');
  const [myApps, setMyApps] = useState([]);
  const [reviewApps, setReviewApps] = useState([]);
  const [error, setError] = useState('');

  const loadData = () => {
    Promise.all([
      applicationService.getMine(),
      applicationService.getReviewable().catch(() => ({ data: [] })),
    ]).then(([mineRes, revRes]) => {
      setMyApps(mineRes.data || []);
      setReviewApps(revRes.data || []);
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleWithdraw = async (id) => {
    if (!window.confirm('Withdraw this application?')) return;
    setError('');
    try {
      await applicationService.withdraw(id);
      loadData();
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not withdraw application.');
    }
  };

  const handleDecision = async (id, action) => {
    setError('');
    try {
      if (action === 'accept') await applicationService.accept(id);
      else await applicationService.reject(id);
      loadData();
    } catch (err) {
      const d = err.response?.data;
      setError((Array.isArray(d) ? d[0] : d?.detail) || `Failed to ${action} application.`);
    }
  };

  const showReviewTab = user?.role === 'ADMIN' || reviewApps.length > 0;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div className="eyebrow">Project Applications</div>
          <h1>Applications</h1>
        </div>
        <div className="tab-bar">
          <button className={`tab-pill ${tab === 'mine' ? 'active' : ''}`} onClick={() => setTab('mine')}>
            My Applications ({myApps.length})
          </button>
          {showReviewTab && (
            <button className={`tab-pill ${tab === 'review' ? 'active' : ''}`} onClick={() => setTab('review')}>
              Review Queue ({reviewApps.filter((a) => a.status === 'Pending').length})
            </button>
          )}
        </div>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {tab === 'mine' ? (
        myApps.length === 0 ? (
          <div className="card">
            <p style={{ color: 'var(--color-muted)' }}>
              You haven't applied to any projects yet.{' '}
              <Link to="/projects" style={{ color: 'var(--color-burgundy)', fontWeight: 700 }}>
                Discover open projects →
              </Link>
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {myApps.map((app) => (
              <div key={app.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
                <div>
                  <Link to={`/projects/${app.project}`} style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--color-burgundy)' }}>
                    {app.project_title}
                  </Link>
                  <p style={{ fontSize: '0.84rem', color: 'var(--color-muted)', marginTop: 4 }}>
                    Role: {app.preferred_role || 'Any'} • Submitted: {new Date(app.submitted_at).toLocaleDateString()}
                  </p>
                  <p style={{ fontSize: '0.9rem', marginTop: 6 }}>{app.application_message}</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <ApplicationStatusBadge status={app.status} />
                  {app.status === 'Accepted' && (
                    <Link to={`/teams/${app.project}`} className="btn btn-secondary">
                      Open Workspace →
                    </Link>
                  )}
                  {app.status === 'Pending' && (
                    <button className="btn btn-outline" onClick={() => handleWithdraw(app.id)}>
                      Withdraw
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : reviewApps.length === 0 ? (
        <div className="card">No applications in your review queue right now.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {reviewApps.map((app) => (
            <div key={app.id} className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
              <div>
                <strong>{app.student_name}</strong> applied to <strong>{app.project_title}</strong>
                <p style={{ fontSize: '0.84rem', color: 'var(--color-muted)', marginTop: 4 }}>
                  Preferred Role: {app.preferred_role || 'Any'}
                </p>
                <p style={{ fontSize: '0.9rem', marginTop: 6 }}>{app.application_message}</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ApplicationStatusBadge status={app.status} />
                {app.status === 'Pending' && (
                  <>
                    <button className="btn btn-secondary" onClick={() => handleDecision(app.id, 'accept')}>
                      Accept
                    </button>
                    <button className="btn btn-outline" onClick={() => handleDecision(app.id, 'reject')}>
                      Reject
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
