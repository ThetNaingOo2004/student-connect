import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext';
import { matchingService } from '../../services/matchingService';
import { applicationService } from '../../services/applicationService';
import { teamService } from '../../services/teamService';
import ProjectCard from '../../components/projects/ProjectCard';
import HeroWaveCanvas from '../../components/3d/HeroWaveCanvas';
import CardTilt3D from '../../components/3d/CardTilt3D';

export default function DashboardPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [recommended, setRecommended] = useState([]);
  const [teams, setTeams] = useState([]);
  const [apps, setApps] = useState([]);

  useEffect(() => {
    matchingService.getRecommendedProjects().then(({ data }) => setRecommended((data || []).slice(0, 3))).catch(() => {});
    teamService.listMyTeams().then(({ data }) => setTeams(data || [])).catch(() => {});
    applicationService.getMine().then(({ data }) => setApps(data || [])).catch(() => {});
  }, []);

  const profile = user?.profile;
  const checks = [
    Boolean(profile?.full_name),
    Boolean(profile?.faculty),
    Boolean(profile?.major),
    Boolean(profile?.introduction),
    (profile?.skills?.length || 0) > 0,
  ];
  const completionPct = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  const pendingCount = apps.filter((a) => a.status === 'Pending').length;

  return (
    <div>
      <section className="editorial-banner" style={{ position: 'relative', overflow: 'hidden' }}>
        {/* 3D Undulating Wave Canvas */}
        <HeroWaveCanvas />

        <div style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ fontSize: '0.72rem', letterSpacing: '0.16em', textTransform: 'uppercase', opacity: 0.85, marginBottom: 8 }}>
            Kasem Bundit University • Workspace
          </div>
          <h1>{t('dashboard.welcome')}</h1>
          <p style={{ color: 'rgba(245, 218, 191, 0.92)', marginTop: 10, maxWidth: 520, textShadow: '0 1px 4px rgba(0,0,0,0.2)' }}>
            {t('dashboard.subtitle')}
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 22 }}>
            <Link to="/projects/new" className="btn btn-cream">+ Create Project</Link>
            <Link to="/projects" className="btn btn-secondary">{t('dashboard.view_all')}</Link>
          </div>
        </div>

        <div className="editorial-subpanel" style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ fontSize: '0.72rem', letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--color-cream)', opacity: 0.78 }}>
            {t('dashboard.profile_completion')}
          </div>
          <h3 style={{ fontSize: '1.8rem', marginTop: 6 }}>{completionPct}%</h3>
          <div className="progress-track" style={{ margin: '12px 0', background: 'rgba(255,249,241,0.16)' }}>
            <div className="progress-fill" style={{ width: `${completionPct}%`, background: 'var(--color-cream)' }} />
          </div>
          <Link to="/profile/edit" style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--color-cream)', textDecoration: 'underline' }}>
            Update skills & bio →
          </Link>
        </div>
      </section>

      <div className="stat-strip">
        <CardTilt3D maxTilt={6}>
          <Link to="/teams" className="stat-card" style={{ display: 'block', height: '100%' }}>
            <div className="eyebrow" style={{ color: 'var(--color-forest)' }}>Active Teams</div>
            <div className="stat-value">{teams.length}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--color-muted)' }}>Open private workspaces →</div>
          </Link>
        </CardTilt3D>

        <CardTilt3D maxTilt={6}>
          <Link to="/applications" className="stat-card" style={{ display: 'block', height: '100%' }}>
            <div className="eyebrow" style={{ color: 'var(--color-forest)' }}>Pending Applications</div>
            <div className="stat-value">{pendingCount}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--color-muted)' }}>Track or review applicants →</div>
          </Link>
        </CardTilt3D>

        <CardTilt3D maxTilt={6}>
          <Link to="/projects" className="stat-card" style={{ display: 'block', height: '100%' }}>
            <div className="eyebrow" style={{ color: 'var(--color-forest)' }}>Recommended Matches</div>
            <div className="stat-value">{recommended.length}</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--color-muted)' }}>Tailored to your skills →</div>
          </Link>
        </CardTilt3D>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 32 }}>
        <div>
          <div className="eyebrow">Curated For You</div>
          <h2 style={{ marginTop: 4 }}>Recommended Projects</h2>
        </div>
        <Link to="/projects" style={{ color: 'var(--color-burgundy)', fontWeight: 700, fontSize: '0.9rem' }}>
          {t('dashboard.view_all')} →
        </Link>
      </div>

      <div className="grid">
        {recommended.map((project) => (
          <CardTilt3D key={project.id} maxTilt={8}>
            <ProjectCard
              project={project}
              matchPercentage={project.match?.match_percentage}
            />
          </CardTilt3D>
        ))}
      </div>
    </div>
  );
}
