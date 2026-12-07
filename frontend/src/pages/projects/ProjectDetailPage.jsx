import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { projectService } from '../../services/projectService';
import { matchingService } from '../../services/matchingService';
import { applicationService } from '../../services/applicationService';
import SkillBadge from '../../components/common/SkillBadge';
import TeamCompositionChart from '../../components/matching/TeamCompositionChart';
import MatchScore from '../../components/matching/MatchScore';
import ApplicationModal from '../../components/applications/ApplicationModal';
import ApplicationStatusBadge from '../../components/applications/ApplicationStatusBadge';

export default function ProjectDetailPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [match, setMatch] = useState(null);
  const [existingApp, setExistingApp] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      projectService.detail(id),
      matchingService.getProjectMatch(id).catch(() => ({ data: null })),
      applicationService.getMine().catch(() => ({ data: [] })),
    ])
      .then(([projRes, matchRes, appsRes]) => {
        setProject(projRes.data);
        setMatch(matchRes.data);
        const found = (appsRes.data || []).find(
          (a) => a.project === Number(id) && a.status !== 'Withdrawn'
        );
        setExistingApp(found || null);
      })
      .catch(() => setError('Could not load project details.'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="card">Loading project...</div>;
  if (error || !project) return <div className="alert-error">{error || 'Project not found.'}</div>;

  const isMember =
    user?.role === 'ADMIN' ||
    project.team_members.some((m) => m.user_id === user?.id) ||
    existingApp?.status === 'Accepted';

  const isOpen = project.status === 'Open' || project.status === 'Almost Full';
  const canApply = isOpen && !existingApp && !isMember && Boolean(user?.is_verified);

  return (
    <div>
      <Link to="/projects" style={{ display: 'inline-block', marginBottom: 14, color: 'var(--color-indigo)', fontWeight: 600 }}>
        ← {t('projects.back_to_list')}
      </Link>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
          <div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
              <span className="badge badge-open">{project.status}</span>
              <span className="badge badge-neutral">{project.category_name}</span>
            </div>
            <h1>{project.title}</h1>
            <p style={{ color: 'var(--color-muted)', marginTop: 4 }}>
              Team {project.member_count}/{project.capacity} • Owner: {project.owner_name}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {isMember ? (
              <Link to={`/teams/${project.id}`} className="btn btn-secondary">
                Open Team Workspace →
              </Link>
            ) : existingApp ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: '0.88rem', color: 'var(--color-muted)' }}>Application Status:</span>
                <ApplicationStatusBadge status={existingApp.status} />
              </div>
            ) : (
              <button
                className="btn btn-primary"
                disabled={!canApply}
                onClick={() => setShowModal(true)}
              >
                {t('projects.apply')}
              </button>
            )}
          </div>
        </div>

        {!isMember && !user?.is_verified && (
          <div className="alert-error" style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <span>Verify your KBU email first before applying to this project.</span>
            <Link to="/verify-email" state={{ email: user?.email }} className="btn btn-primary" style={{ padding: '6px 12px' }}>
              Verify Email
            </Link>
          </div>
        )}

        {existingApp?.status === 'Pending' && (
          <div className="alert-info" style={{ marginTop: 16 }}>
            Your application is <strong>Pending Review</strong>. Once accepted by the Project Owner or Admin, you will automatically gain access to the private Team Workspace.
          </div>
        )}

        <MatchScore match={match} />

        <p style={{ marginTop: 18, fontSize: '0.97rem' }}>{project.description}</p>

        {project.goals && (
          <div style={{ marginTop: 18 }}>
            <h3>{t('projects.goals')}</h3>
            <p style={{ color: 'var(--color-muted)', marginTop: 4 }}>{project.goals}</p>
          </div>
        )}

        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginTop: 18, fontSize: '0.88rem', color: 'var(--color-muted)' }}>
          {project.application_deadline && (
            <span><strong>{t('projects.deadline')}:</strong> {project.application_deadline}</span>
          )}
          {project.project_deadline && (
            <span><strong>{t('projects.project_deadline')}:</strong> {project.project_deadline}</span>
          )}
        </div>

        <hr style={{ margin: '22px 0', border: 'none', borderTop: '1px solid var(--color-border)' }} />

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 24 }}>
          <div>
            <h3>{t('projects.required_skills')}</h3>
            <div className="chip-row">
              {project.required_skills.map((s) => (
                <SkillBadge key={s.id} name={s.name} level={s.preferred_level} />
              ))}
            </div>

            <h3 style={{ marginTop: 20 }}>{t('projects.roles')}</h3>
            <ul style={{ marginTop: 8, paddingLeft: 18, color: 'var(--color-muted)' }}>
              {project.roles.map((r) => (
                <li key={r.id}>
                  <strong>{r.role_name}</strong> ({r.available_positions} open)
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3>{t('projects.composition')}</h3>
            <TeamCompositionChart
              distribution={project.current_experience_distribution}
              targets={project.experience_targets}
              capacity={project.capacity}
            />
          </div>
        </div>

        <hr style={{ margin: '22px 0', border: 'none', borderTop: '1px solid var(--color-border)' }} />

        <h3>{t('projects.team_members')} ({project.team_members.length})</h3>
        <div className="chip-row" style={{ marginTop: 10 }}>
          {project.team_members.length > 0 ? (
            project.team_members.map((m) => (
              <Link key={m.id} to={`/students/${m.user_id}`} className="badge badge-neutral">
                {m.full_name} {m.role ? `• ${m.role}` : ''}
              </Link>
            ))
          ) : (
            <span style={{ color: 'var(--color-muted)', fontSize: '0.9rem' }}>No members yet.</span>
          )}
        </div>
      </div>

      {showModal && (
        <ApplicationModal
          project={project}
          onClose={() => setShowModal(false)}
          onSuccess={(newApp) => {
            setExistingApp(newApp);
            setShowModal(false);
          }}
        />
      )}
    </div>
  );
}
